// เกมหาชิ้นส่วน: ครบ 5 ชิ้นในโซนไหนได้ชุดเกราะของโซนนั้น ซ่อนตามโคนไม้ หลังหิน ในถ้ำ และในฉากใต้น้ำลึก
import * as THREE from 'three';
import { PARTS as MAKE, SETS } from './open-gear.js?v=1798611674';
import { groundY, ZONES as LAND, SEAS, HOUSE as H, CAVE, inCave, lidY } from './open-world.js?v=1798604091';
const ZONES = [...LAND, ...SEAS];
const { sin, cos, min, max, abs, hypot, atan2, PI, sqrt } = Math, TAU = PI * 2;
// [ชนิด สี ชื่อ ที่พิเศษ]
const LIST = {
  home: [['helm', 0, 'หมวกเพลิง'], ['plate', 0, 'เกราะอกเพลิง'], ['jet', 0, 'ไอพ่นเพลิง'], ['boot', 0, 'รองเท้าเพลิง'], 'fossil'],
  pine: [['helm', 0, 'หมวกสายฟ้า'], ['core', 0, 'แกนสายฟ้า'], ['glove', 0, 'ถุงมือสายฟ้า', 'house'], ['boot', 0, 'รองเท้าสายฟ้า'], 'fruit'],
  lake: [['tank', 0, 'ถังอากาศ', 'water'], ['prop', 0, 'ใบพัดน้ำ'], ['fin', 0, 'ครีบใบเรือ'], ['plate', 0, 'เกราะอกพิฆาตสมุทร'], 'pearl'],
  fall: [['jet', 0, 'ไอพ่นเวหา'], ['helm', 0, 'หมวกเวหา', 'top'], ['fin', 0, 'ปีกเวหา'], ['core', 0, 'แกนเวหา'], 'fossil'],
  fern: [['helm', 0, 'หมวกเงา'], ['plate', 0, 'เกราะอกเงา'], ['glove', 0, 'ถุงมือยิงเชือก'], ['boot', 0, 'รองเท้าเงา'], 'gem'],
  open: [['core', 0, 'เตาลาวา'], ['plate', 0, 'เกราะอกลาวา'], ['glove', 0, 'ถุงมือพ่นไฟ'], ['boot', 0, 'รองเท้ากันลาวา'], 'egg'],
  beach: [['core', 0, 'แกนแรงดึงดารา'], ['helm', 0, 'หมวกแรงดึงดารา'], ['jet', 0, 'ไอพ่นแรงดึงดารา'], ['boot', 0, 'รองเท้าวิ่งบนน้ำ'], 'shell'],
  cave: [['helm', 0, 'หมวกไททัน', 'cave'], ['plate', 0, 'เกราะอกไททัน', 'cave'], ['boot', 0, 'เท้าไททัน', 'cave'], ['glove', 0, 'กำปั้นไททัน', 'cave'], 'gem'],
  manta: [['fin', 0, 'ปีกกระเบน', 'deep'], ['helm', 0, 'หมวกกระเบน', 'deep'], ['prop', 0, 'ใบพัดกระเบน', 'deep'], ['tank', 0, 'ถังอากาศกระเบน', 'deep'], ['core', 0, 'แกนกระเบน', 'deep']],
  shark: [['fin', 0, 'ครีบฉลาม', 'deep'], ['helm', 0, 'หมวกฉลาม', 'deep'], ['prop', 0, 'ใบพัดฉลาม', 'deep'], ['plate', 0, 'เกราะอกฉลาม', 'deep'], ['glove', 0, 'ถุงมือฉลาม', 'deep']],
  abyss: [['helm', 0, 'หมวกดำน้ำลึก', 'deep'], ['tank', 0, 'ถังอากาศทองเหลือง', 'deep'], ['plate', 0, 'เกราะทนแรงดัน', 'deep'], ['boot', 0, 'รองเท้าถ่วงน้ำ', 'deep'], ['core', 0, 'แกนไฟหน้า', 'deep']],
  jelly: [['core', 0, 'แกนเรืองแสง', 'deep'], ['helm', 0, 'หมวกแมงกะพรุน', 'deep'], ['tank', 0, 'ถังอากาศเรืองแสง', 'deep'], ['glove', 0, 'ถุงมือไฟฟ้า', 'deep'], ['boot', 0, 'ตีนกบเรืองแสง', 'deep']] };

export function createFind({ scene, isle, play, P, lead, snd, toast, DN }) {
  const S = play.save, root = new THREE.Group(); scene.add(root); S.seed ||= 1;
  const model = f => { const g = new THREE.Group(), q = new THREE.Group(); MAKE[f.t](f.zone, q); g.add(q); g.scale.setScalar(1.3); return g; };

  /* ---------- เลือกที่ซ่อน: ชิดโคนไม้ พุ่มไม้ หรือก้อนหินในโซนนั้น ---------- */
  const finds = []; let me = null; let sd = 1; const rr = (a = 0, b = 1) => (sd = sd * 16807 % 2147483647, a + (b - a) * sd / 2147483647);
  const solids = []; for (const k in isle.trees) for (const [x, , z, s] of isle.trees[k].L) if (k !== 'rock1' && k !== 'rock2' && k !== 'rock3' || s > .5) solids.push([x, z, isle.trees[k].r * s, k]);
  const spot = (Z, sp, used) => { const R = Z.k === 'home' ? 27 : Z.r * .92, ok = (x, z, g) => used.every(q => hypot(q[0] - x, q[2] - z) > g) && play.items.every(i => hypot(i.p.x - x, i.p.z - z) > 2.4);
    // ฉากใต้น้ำลึก: กระจายห่างกันทั่วฉาก บนพื้นที่ไม่ชันเกินไป
    if (sp === 'deep') { for (let i = 0; i < 900; i++) { const a = rr(0, TAU), r = 62 * sqrt(rr(.05, 1)), x = Z.x + cos(a) * r, z = Z.z + sin(a) * r, h = groundY(x, z); if (abs(groundY(x + .6, z) - groundY(x - .6, z)) + abs(groundY(x, z + .6) - groundY(x, z - .6)) < .9 && used.every(q => hypot(q[0] - x, q[2] - z) > (i < 600 ? 30 : 14)) && !(me?.solid?.(Z.k, x, z))) return [x, h, z]; } return [Z.x, groundY(Z.x, Z.z), Z.z]; }
    if (sp === 'house') { const a = PI * 1.25 + rr(-.5, .5); return [H.x + cos(a) * 8.4, H.y + H.h, H.z + sin(a) * 8.4]; }
    if (sp === 'cave') { for (let i = 0; i < 900; i++) { const q = CAVE[12 + rr(0, CAVE.length - 24) | 0], a = rr(0, TAU), r = rr(1.5, 9), x = q[0] + cos(a) * r, z = q[1] + sin(a) * r, h = groundY(x, z); if (inCave(x, z) > .97 && lidY(x, z) > 0 && h > .5 && isle.free(x, z, .8) && ok(x, z, i < 600 ? 7 : 3)) return [x, h, z]; } }
    for (let i = 0; i < 1500; i++) { const gap = i < 700 ? 9 : 5; let x, z; if (sp === 'water') { const a = rr(0, TAU), r = 17 * sqrt(rr()); x = 74 + cos(a) * r; z = -25 + sin(a) * r; const h = groundY(x, z); if (h < -3.5 && isle.free(x, z, .4) && ok(x, z, 4)) return [x, h, z]; continue; }
      const s = solids[rr(0, solids.length) | 0], a = rr(0, TAU), d = s[3] === 'bush' ? 1.5 : s[2] + 1.15; /* วางห่างพอให้เห็นทั้งชิ้น ไม่จมในหินหรือพุ่มไม้ */ if (hypot(s[0] - Z.x, s[1] - Z.z) > R) continue; x = s[0] + cos(a) * d; z = s[1] + sin(a) * d; const h = groundY(x, z), fl = abs(groundY(x + .6, z) - groundY(x - .6, z)) + abs(groundY(x, z + .6) - groundY(x, z - .6)); if (h < .4 || fl > .7 || sp === 'top' && h < 12.5 || Z.k === 'fall' && !sp && h > 6 || !isle.free(x, z, .8) || !ok(x, z, gap)) continue; return [x, h, z]; }
    // ป่าโล่ง: ไม่มีโคนไม้เหลือพอ ให้วางในทุ่งหญ้าห่างจากชิ้นอื่น
    for (let i = 0; i < 1500; i++) { const a = rr(0, TAU), r = R * sqrt(rr(.08, 1)), x = Z.x + cos(a) * r, z = Z.z + sin(a) * r, h = groundY(x, z), fl = abs(groundY(x + .6, z) - groundY(x - .6, z)) + abs(groundY(x, z + .6) - groundY(x, z - .6)); if (h < .5 || fl > .7 || sp === 'top' && h < 12.5 || Z.k === 'fall' && !sp && h > 6 || inCave(x, z) > .02 || !isle.free(x, z, .5) || !ok(x, z, i < 900 ? 8 : 4)) continue; return [x, h, z]; }
    return [Z.x, groundY(Z.x, Z.z), Z.z]; };
  const hideAll = () => { sd = 4001 + S.seed * 977; for (const Z of ZONES) { const used = []; for (const f of finds) if (f.zone === Z.k && f.g) { const p = spot(Z, f.sp, used); used.push(p); f.p.set(...p); f.g.position.copy(f.p); f.g.rotation.set(0, rr(0, TAU), 0); f.g.scale.setScalar(1.7); f.got = S.got[f.id] ? 1 : 0; f.fly = -1; f.g.visible = !f.got; } } };
  for (const Z of ZONES) LIST[Z.k].forEach((q, i) => { const id = `q-${Z.k}-${i}`; if (typeof q === 'string') { const near = play.items.filter(o => o.k === q).sort((a, b) => hypot(a.p.x - Z.x, a.p.z - Z.z) - hypot(b.p.x - Z.x, b.p.z - Z.z)), L = near.filter(o => hypot(o.p.x - Z.x, o.p.z - Z.z) < Z.r + 12); finds.push({ id, zone: Z.k, i, t: q, n: play.KINDS.find(o => o.k === q).n, L: L.length ? L : near.slice(0, 1) }); return; } const f = { id, zone: Z.k, i, t: q[0], c: q[1], n: q[2], sp: q[3], p: new THREE.Vector3() }; f.g = model(f); root.add(f.g); finds.push(f); }); hideAll();
  const done = f => f.L ? f.L.some(o => o.got) : !!f.got, of = k => finds.filter(f => f.zone === k), num = k => of(k).filter(done).length;
  const where = f => { if (!f.L) return f.p; const l = P(lead()); return f.L.filter(o => !o.got).sort((a, b) => hypot(a.p.x - l.x, a.p.z - l.z) - hypot(b.p.x - l.x, b.p.z - l.z))[0]?.p || f.L[0].p; };
  let zone = 'home', seen = {}; for (const Z of ZONES) seen[Z.k] = num(Z.k);
  me = { zones: ZONES, finds, of, num, done, where, model, changed: true, hint: null, get zone() { return zone; }, get all() { return ZONES.every(Z => num(Z.k) === 5); },
    enter(k) { if (k && k !== zone) { zone = k; me.hint = null; me.changed = true; } },
    // ตัวช่วย: แตะครั้งแรกเป็นวงกว้าง แตะซ้ำเป็นจุดตรงตัว
    ask(f) { if (done(f)) { toast(`เจอ${f.n}แล้ว`); return; } me.hint = { f, lv: 2 }; const y = where(f).y, tip = f.sp === 'deep' ? '' : y < -1 ? ' อยู่ใต้น้ำนะ' : f.sp === 'house' || y > 10.5 && f.zone === 'pine' ? ' อยู่บนบ้านต้นไม้' : y > 11 ? ' อยู่บนยอดผา' : ''; toast(`${f.n}อยู่ตรงจุดกะพริบ${tip}`, 3.6); snd.play('ping', { gain: .22, rate: 1.4 }); me.changed = true; },
    give(f) { f.got = 1; f.fly = 0; S.got[f.id] = 1; f.p.copy(P(lead())); f.g.position.copy(f.p); f.g.visible = true; play.store(); me.changed = true; },
    again() { for (const f of finds) if (!f.L) delete S.got[f.id]; S.seed++; play.store(); hideAll(); for (const Z of ZONES) seen[Z.k] = num(Z.k); me.hint = null; me.changed = true; },
    tick(dt) { const l = P(lead()); for (const f of finds) { if (f.L) continue; if (f.fly >= 0) { f.fly += dt / .8; const k = f.fly; f.g.position.y = f.p.y + 1.9 * min(1, k * 1.6); f.g.rotation.y += dt * 9; f.g.scale.setScalar(max(.001, 1.7 * (1 + .35 * sin(PI * min(1, k))) * (1 - max(0, k * 2.5 - 1.5)))); if (k >= 1) { f.fly = -1; f.g.visible = false; } continue; } if (f.got) continue; const d = hypot(f.p.x - l.x, f.p.z - l.z); f.g.visible = d < 60; if (d < 40) { f.sp0 = (f.sp0 || 0) + dt; f.g.rotation.y += dt * .8; f.g.position.y = f.p.y + .16 + .06 * sin(f.sp0 * 1.7); } /* หมุนช้า ๆ ให้เห็นทุกด้าน */ if (d < .95 + lead().rad * .6 && abs(l.y + .6 - f.p.y) < 1.7) { f.got = 1; f.fly = 0; S.got[f.id] = 1; play.store(); play.puff(f.p, 16, { c: SETS[f.zone].c, up: 2.2 }); snd.play('got', { gain: .9, rate: 1 + .04 * num(f.zone) }); if (num(f.zone) < 5) toast(`เจอ${f.n}แล้ว ${num(f.zone)}/5`); for (const e of DN) e.joy = max(e.joy, 1.2); me.changed = true; } }
      for (const Z of ZONES) { const n = num(Z.k); if (n === seen[Z.k]) continue; seen[Z.k] = n; me.changed = true; if (me.hint && done(me.hint.f)) me.hint = null; if (n === 5) { for (const d of DN) { d.joy = 4; play.puff(P(d), 18, { c: ['#ffd36b', '#9fe0ff', '#ff9d7a'][DN.indexOf(d)], up: 4, sp: 2.4, L: 1.5 }); } snd.play('gotAll', { gain: .9 }); me.ready = Z.k; toast(`ได้${SETS[Z.k].n}แล้ว! ${SETS[Z.k].w}`, 5.5); } } } };
  return me;
}
