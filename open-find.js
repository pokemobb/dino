// เกมหาชิ้นส่วน: แต่ละโซนซ่อนชิ้นส่วน 4 ชิ้น กับแกนพลัง 1 อัน ครบแล้วได้ยานหรือชุดเกราะ ซ่อนตามโคนไม้ หลังหิน ใต้น้ำ
import * as THREE from 'three';
import { PARTS as MAKE, SETS } from './open-gear.js?v=1798399834';
import { groundY, ZONES, HOUSE as H, CAVE, inCave, lidY } from './open-world.js?v=1798399834';
const { sin, cos, min, max, abs, hypot, atan2, PI, sqrt } = Math, TAU = PI * 2;
// [ชนิด สี ชื่อ ที่พิเศษ]
const LIST = {
  home: [['helmet', '#747a80', 'หมวกเกราะ'], ['plate', '#747a80', 'แผ่นเกราะอก'], ['jet', '#747a80', 'ไอพ่นหลัง'], ['boot', '#747a80', 'รองเท้าเกราะ'], 'fossil'],
  pine: [['wheel', '#55524f', 'แท่นแม่เหล็กลอย'], ['boiler', '#55524f', 'เตาพลังงาน'], ['funnel', '#1f2326', 'หัวฉีดไอออน', 'house'], ['lamp', '#c8963e', 'ไฟหน้ารถไฟ'], 'fruit'],
  lake: [['tube', '#7f878c', 'ทุ่นใบมีด', 'water'], ['prop', '#7f878c', 'ใบพัด'], ['steer', '#7f878c', 'พวงมาลัยเรือ'], ['engine', '#d9dcd8', 'เครื่องยนต์เรือ'], 'pearl'],
  fall: [['fin', '#8d939a', 'ปีกยาน'], ['dome', '#2a3b52', 'กระจกยาน', 'top'], ['panel', '#8d939a', 'แผงควบคุม'], ['jet', '#8d939a', 'ไอพ่นยาน'], 'fossil'],
  fern: [['helmet', '#2b333b', 'หมวกเรืองแสง'], ['plate', '#2b333b', 'เกราะเรืองแสง'], ['neon', '#7dff6a', 'หลอดแสง'], ['boot', '#2b333b', 'รองเท้าเรืองแสง'], 'gem'],
  open: [['tyre', '#6e5a38', 'ล้อรถลุย'], ['engine', '#6e5a38', 'เครื่องยนต์รถ'], ['steer', '#6e5a38', 'พวงมาลัยรถ'], ['lamp', '#6e5a38', 'ไฟหน้ารถ'], 'egg'],
  beach: [['board', '#7a7e88', 'แผ่นกระดาน'], ['magnet', '#6b3a3a', 'แม่เหล็กลอยตัว'], ['fin', '#7a7e88', 'หางกระดาน'], ['jet', '#7a7e88', 'ไอพ่นกระดาน'], 'shell'],
  cave: [['helmet', '#8a6a2a', 'หมวกไททัน', 'cave'], ['plate', '#8a6a2a', 'เกราะไททัน', 'cave'], ['boot', '#8a6a2a', 'เท้าไททัน', 'cave'], ['panel', '#8a6a2a', 'สมองกลไททัน', 'cave'], 'gem'] };

export function createFind({ scene, isle, play, P, lead, snd, toast, DN }) {
  const S = play.save, root = new THREE.Group(); scene.add(root); S.seed ||= 1;
  const model = f => { const g = new THREE.Group(), q = new THREE.Group(); MAKE[f.t](f.c, q); g.add(q); g.scale.setScalar(1.3); return g; };

  /* ---------- เลือกที่ซ่อน: ชิดโคนไม้ พุ่มไม้ หรือก้อนหินในโซนนั้น ---------- */
  const finds = []; let sd = 1; const rr = (a = 0, b = 1) => (sd = sd * 16807 % 2147483647, a + (b - a) * sd / 2147483647);
  const solids = []; for (const k in isle.trees) for (const [x, , z, s] of isle.trees[k].L) if (k !== 'rock1' && k !== 'rock2' && k !== 'rock3' || s > .5) solids.push([x, z, isle.trees[k].r * s, k]);
  const spot = (Z, sp, used) => { const R = Z.k === 'home' ? 27 : Z.r * .92, ok = (x, z, g) => used.every(q => hypot(q[0] - x, q[2] - z) > g) && play.items.every(i => hypot(i.p.x - x, i.p.z - z) > 2.4);
    if (sp === 'house') { const a = PI * 1.25 + rr(-.5, .5); return [H.x + cos(a) * 8.4, H.y + H.h, H.z + sin(a) * 8.4]; }
    if (sp === 'cave') { for (let i = 0; i < 900; i++) { const q = CAVE[12 + rr(0, CAVE.length - 24) | 0], a = rr(0, TAU), r = rr(1.5, 9), x = q[0] + cos(a) * r, z = q[1] + sin(a) * r, h = groundY(x, z); if (inCave(x, z) > .97 && lidY(x, z) > 0 && h > .5 && isle.free(x, z, .3) && ok(x, z, i < 600 ? 7 : 3)) return [x, h, z]; } }
    for (let i = 0; i < 1500; i++) { const gap = i < 700 ? 9 : 5; let x, z; if (sp === 'water') { const a = rr(0, TAU), r = 17 * sqrt(rr()); x = 74 + cos(a) * r; z = -25 + sin(a) * r; const h = groundY(x, z); if (h < -3.5 && isle.free(x, z, .4) && ok(x, z, 4)) return [x, h, z]; continue; }
      const s = solids[rr(0, solids.length) | 0], a = rr(0, TAU), d = s[3] === 'bush' ? .55 : s[2] + .32; if (hypot(s[0] - Z.x, s[1] - Z.z) > R) continue; x = s[0] + cos(a) * d; z = s[1] + sin(a) * d; const h = groundY(x, z), fl = abs(groundY(x + .6, z) - groundY(x - .6, z)) + abs(groundY(x, z + .6) - groundY(x, z - .6)); if (h < .4 || fl > .7 || sp === 'top' && h < 12.5 || Z.k === 'fall' && !sp && h > 6 || !isle.free(x, z, .02) || !ok(x, z, gap)) continue; return [x, h, z]; }
    // ป่าโล่ง: ไม่มีโคนไม้เหลือพอ ให้วางในทุ่งหญ้าห่างจากชิ้นอื่น
    for (let i = 0; i < 1500; i++) { const a = rr(0, TAU), r = R * sqrt(rr(.08, 1)), x = Z.x + cos(a) * r, z = Z.z + sin(a) * r, h = groundY(x, z), fl = abs(groundY(x + .6, z) - groundY(x - .6, z)) + abs(groundY(x, z + .6) - groundY(x, z - .6)); if (h < .5 || fl > .7 || sp === 'top' && h < 12.5 || Z.k === 'fall' && !sp && h > 6 || inCave(x, z) > .02 || !isle.free(x, z, .5) || !ok(x, z, i < 900 ? 8 : 4)) continue; return [x, h, z]; }
    return [Z.x, groundY(Z.x, Z.z), Z.z]; };
  const hideAll = () => { sd = 4001 + S.seed * 977; for (const Z of ZONES) { const used = []; for (const f of finds) if (f.zone === Z.k && f.g) { const p = spot(Z, f.sp, used); used.push(p); f.p.set(...p); f.g.position.copy(f.p); f.g.rotation.set(0, rr(0, TAU), 0); f.g.scale.setScalar(1.3); f.got = S.got[f.id] ? 1 : 0; f.fly = -1; f.g.visible = !f.got; } } };
  for (const Z of ZONES) LIST[Z.k].forEach((q, i) => { const id = `q-${Z.k}-${i}`; if (typeof q === 'string') { const near = play.items.filter(o => o.k === q).sort((a, b) => hypot(a.p.x - Z.x, a.p.z - Z.z) - hypot(b.p.x - Z.x, b.p.z - Z.z)), L = near.filter(o => hypot(o.p.x - Z.x, o.p.z - Z.z) < Z.r + 12); finds.push({ id, zone: Z.k, i, t: q, n: play.KINDS.find(o => o.k === q).n, L: L.length ? L : near.slice(0, 1) }); return; } const f = { id, zone: Z.k, i, t: q[0], c: q[1], n: q[2], sp: q[3], p: new THREE.Vector3() }; f.g = model(f); root.add(f.g); finds.push(f); }); hideAll();
  const done = f => f.L ? f.L.some(o => o.got) : !!f.got, of = k => finds.filter(f => f.zone === k), num = k => of(k).filter(done).length;
  const where = f => { if (!f.L) return f.p; const l = P(lead()); return f.L.filter(o => !o.got).sort((a, b) => hypot(a.p.x - l.x, a.p.z - l.z) - hypot(b.p.x - l.x, b.p.z - l.z))[0]?.p || f.L[0].p; };
  let zone = 'home', seen = {}; for (const Z of ZONES) seen[Z.k] = num(Z.k);
  const me = { finds, of, num, done, where, model, changed: true, hint: null, get zone() { return zone; }, get all() { return ZONES.every(Z => num(Z.k) === 5); },
    enter(k) { if (k && k !== zone) { zone = k; me.hint = null; me.changed = true; } },
    // ตัวช่วย: แตะครั้งแรกเป็นวงกว้าง แตะซ้ำเป็นจุดตรงตัว
    ask(f) { if (done(f)) { toast(`เจอ${f.n}แล้ว`); return; } me.hint = { f, lv: 2 }; const y = where(f).y, tip = y < -1 ? ' อยู่ใต้น้ำนะ' : f.sp === 'house' || y > 10.5 && f.zone === 'pine' ? ' อยู่บนบ้านต้นไม้' : y > 11 ? ' อยู่บนยอดผา' : ''; toast(`${f.n}อยู่ตรงจุดกะพริบ${tip}`, 3.6); snd.play('ping', { gain: .22, rate: 1.4 }); me.changed = true; },
    give(f) { f.got = 1; f.fly = 0; S.got[f.id] = 1; f.p.copy(P(lead())); f.g.position.copy(f.p); f.g.visible = true; play.store(); me.changed = true; },
    again() { for (const f of finds) if (!f.L) delete S.got[f.id]; S.seed++; play.store(); hideAll(); for (const Z of ZONES) seen[Z.k] = num(Z.k); me.hint = null; me.changed = true; },
    tick(dt) { const l = P(lead()); for (const f of finds) { if (f.L) continue; if (f.fly >= 0) { f.fly += dt / .8; const k = f.fly; f.g.position.y = f.p.y + 1.9 * min(1, k * 1.6); f.g.rotation.y += dt * 9; f.g.scale.setScalar(max(.001, 1.3 * (1 + .5 * sin(PI * min(1, k))) * (1 - max(0, k * 2.5 - 1.5)))); if (k >= 1) { f.fly = -1; f.g.visible = false; } continue; } if (f.got) continue; const d = hypot(f.p.x - l.x, f.p.z - l.z); f.g.visible = d < 60; if (d < .95 + lead().rad * .6 && abs(l.y + .6 - f.p.y) < 1.7) { f.got = 1; f.fly = 0; S.got[f.id] = 1; play.store(); play.puff(f.p, 16, { c: SETS[f.zone].c, up: 2.2 }); snd.play('ping', { gain: .5, rate: 1 + .1 * num(f.zone) }); if (num(f.zone) < 5) toast(`เจอ${f.n}แล้ว ${num(f.zone)}/5`); for (const e of DN) e.joy = max(e.joy, 1.2); me.changed = true; } }
      for (const Z of ZONES) { const n = num(Z.k); if (n === seen[Z.k]) continue; seen[Z.k] = n; me.changed = true; if (me.hint && done(me.hint.f)) me.hint = null; if (n === 5) { for (const d of DN) { d.joy = 4; play.puff(P(d), 18, { c: ['#ffd36b', '#9fe0ff', '#ff9d7a'][DN.indexOf(d)], up: 4, sp: 2.4, L: 1.5 }); } snd.play('ping', { gain: .5, rate: 1.9 }); me.ready = Z.k; toast(`ได้${SETS[Z.k].n}แล้ว! ${SETS[Z.k].w}`, 5.5); } } } };
  return me;
}
