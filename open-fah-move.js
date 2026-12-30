// ท่าทางน้องฟ้า: ตารางท่า + สปริงประจำข้อ จึงต่อกันลื่นทุกคู่ เท้าวางพื้นด้วยการแก้สมการข้อต่อ
import * as THREE from 'three';
import { createLimber } from './limber.js';
const { sin, cos, PI, exp, min, max, atan2, acos, hypot } = Math, TAU = PI * 2;
const clamp = (v, a = 0, b = 1) => min(max(v, a), b), sm = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
const hump = (a, b, c, d, t) => sm(a, b, t) * (1 - sm(c, d, t)), wob = (t, s = 0) => .5 * sin(t * 1.13 + s) + .3 * sin(t * 2.07 + s * 2.3) + .2 * sin(t * 3.31 + s * 4.1);
export const ONE = { roar: 2.9, hop: 1.75 }, STR = .74, PER = .74, RSTR = 1.5, RPER = .46;
// py/pz ตัวขึ้นลง/หน้าหลัง hx ตัวก้ม sp อก nk คอ hd หัว(เทียบโลก) rl หัวเอียง jw อ้าปาก ar แขนหน้าหลัง as กางแขน fo งอศอก fy ปลายแขนกาง ha ข้อมือ fi นิ้ว tl หาง sq หรี่ตา sm ตายิ้ม br คิ้ว(+ดุ) pu ม่านตา
const Z = { py: 0, pz: 0, hx: 0, sp: 0, nk: 0, hd: 0, rl: 0, jw: .45, ar: 0, as: 0, fo: 0, fy: 0, ha: 0, fi: 0, tl: 0, sq: 0, sm: 0, br: 0, pu: .56 }, KEYS = Object.keys(Z);
export const POSE = {
  stand: {}, tilt: { hd: -.04, rl: .3, jw: .02, nk: .04, pu: .62 }, peek: { hx: .16, nk: .14, hd: .06, tl: .06, pu: .62, as: .1 },
  walk: { py: -.02, hx: .06, jw: .52, ar: -.15, as: .16, fy: .1, tl: .04 },
  run: { py: -.05, hx: .3, sp: .06, nk: .06, hd: .1, jw: .75, ar: -.5, as: 1.05, fo: .1, fy: .5, ha: -.15, fi: -.3, tl: .05, sm: .3 },
  inhale: { py: -.03, pz: -.06, hx: -.2, sp: -.08, nk: -.1, hd: -.28, jw: .06, ar: .2, as: .3, fo: -.5, ha: .4, sq: .75, tl: -.08 },
  roar: { py: -.05, pz: .07, hx: .16, sp: .02, nk: .06, hd: -.1, jw: 1.28, ar: -.2, as: .9, fo: .05, fy: .4, ha: -.1, fi: -.35, tl: .12, sq: .3, br: .25, pu: .5 },
  proud: { hx: -.08, hd: -.1, jw: .15, as: .25, ar: .15, fo: -.35, sm: .4, sq: .02, tl: .06 },
  sniff: { py: -.13, pz: -.12, hx: .5, sp: .2, nk: .34, hd: .7, jw: 0, ar: .3, as: .2, fo: -.5, ha: .5, tl: .02, sq: .1, pu: .6 },
  crouch: { py: -.2, pz: -.04, hx: .24, nk: -.04, hd: -.04, jw: .05, ar: .6, as: .3, fo: .1, tl: .1 },
  air: { hx: -.12, hd: -.16, jw: .95, ar: -.75, as: 1.35, fo: 0, fy: .5, ha: -.2, fi: -.35, tl: -.08, sm: .6 },
  land: { py: -.2, hx: .26, nk: .06, hd: .08, jw: .5, ar: -.15, as: .95, fy: .4, tl: .12, sq: .4 },
  happy: { py: -.02, hx: -.04, hd: -.12, jw: .8, ar: -.55, as: 1.2, fo: -.1, fy: .35, ha: -.1, fi: -.25, sm: .4, sq: .02, tl: .08 },
  swim: { hx: 1.12, sp: -.06, nk: -.62, hd: -.16, jw: .38, ar: -1.05, as: .75, fo: .25, fy: .35, ha: .1, fi: -.25, sm: .5, pu: .62 },
  float: { hx: 1.2, sp: .12, nk: .3, hd: -.62, jw: .3, ar: -.2, as: 1.35, fo: .1, fy: .5, fi: -.3, sm: .4, sq: .02 },
  bite: { py: -.2, pz: -.1, hx: .62, sp: .24, nk: .42, hd: .82, jw: .75, ar: .2, as: .15, fo: -.45, ha: .4, tl: .08 },
  chew: { py: -.03, hx: .06, nk: .02, hd: -.02, jw: .2, ar: .15, as: .1, fo: -.4, ha: .4, sm: .4, sq: .02 },
  sit: { py: -.4, pz: -.06, hx: -.2, sp: .1, nk: .08, hd: .02, jw: .3, ar: .1, as: .05, fo: -.45, ha: .4, tl: .2, sm: .4 },
  cower: { py: -.17, pz: -.05, hx: .2, sp: .1, nk: -.16, hd: .02, jw: .1, ar: .35, as: -.05, fo: -.65, ha: .5, tl: -.22, br: -.5, pu: .8 },
  nuzzle: { py: -.03, pz: .07, hx: .13, sp: .05, nk: .14, hd: .1, rl: .3, jw: .04, ar: .25, as: .1, fo: -.35, ha: .3, tl: .14, sq: .02, sm: .4, br: -.1 },
  beg: { py: -.07, hx: -.05, sp: 0, nk: .03, hd: -.03, rl: .24, jw: .1, ar: .15, as: -.05, fo: -.75, ha: .5, tl: .12, sm: .25, br: -.6, pu: .88 },
  lie: { sp: .4, nk: .45, hd: .5, jw: 0, ar: -.1, as: -.1, fo: -.7, ha: .7, fi: .2, tl: -.05, sq: 1 },
};
const VEC = Object.fromEntries(Object.entries(POSE).map(([k, o]) => [k, KEYS.map(n => o[n] ?? Z[n])]));
const SEQ = { eat: [[0, 'chew'], [.5, 'bite'], [1.05, 'bite'], [1.5, 'chew'], [3.3, 'chew']], roar: [[0, 'stand'], [.5, 'inhale'], [.62, 'inhale'], [.84, 'roar'], [1.75, 'roar'], [2.15, 'proud'], [2.5, 'proud'], [2.9, 'stand']], hop: [[0, 'stand'], [.3, 'crouch'], [.38, 'crouch'], [.55, 'air'], [.8, 'air'], [1.02, 'land'], [1.12, 'land'], [1.7, 'stand']] };
// [ความไว, ความหน่วง] หน่วงน้อย = ดีดเด้ง
const SPR = { py: [22, 1.3], pz: [15, 1.7], hx: [17, 1.35], sp: [15, 1.4], nk: [14, 1.2], hd: [13, 1.15], rl: [11, 1.2], jw: [24, 1.6], ar: [15, 1.05], as: [14, 1], fo: [13, 1], fy: [13, 1], ha: [12, .95], fi: [12, 1], tl: [12, 1.1], sq: [22, 2], sm: [14, 2], br: [14, 2], pu: [10, 2] };
const at = (q, t) => { let i = 0; while (i < q.length - 2 && t > q[i + 1][0]) i++; const A = VEC[q[i][1]], B = VEC[q[i + 1][1]], k = sm(q[i][0], q[i + 1][0], t); return A.map((a, j) => mix(a, B[j], k)); };
// ก้าวขา: ความเร็วตอนแตะพื้นกับตอนยกต่อกันพอดี
function stepf(ph, st, A, H, roll) {
  ph -= Math.floor(ph); if (ph < st) { const u = ph / st; return { z: A * (1 - 2 * u), y: 0, p: roll * sm(.55, 1, u) - .12 * sm(.18, 0, u), m: mix(.3, -.35, u), a: 0 }; }
  const q = (ph - st) / (1 - st), m = -2 * A * (1 - st) / st, q2 = q * q, q3 = q2 * q; return { z: -A * (2 * q3 - 3 * q2 + 1) + m * (q3 - 2 * q2 + q) + A * (3 * q2 - 2 * q3) + m * (q3 - q2), y: H * 16 * q2 * (1 - q) ** 2 * (1.25 - .5 * q), p: roll * (1 - sm(0, .7, q)) + .35 * sin(PI * q) ** 2 * (1 - q) - .12 * sm(.6, 1, q), m: mix(-.35, .3, sm(0, 1, q)) + .5 * hump(0, .3, .4, .9, q), a: sin(PI * q) };
}
// ขาเหยียดใกล้สุดแล้วค่อย ๆ ผ่อน เข่าไม่ดีดตอนยืดตรง
const soft = (d, L) => { const a = L * .90, b = L * .092; return d < a ? d : a + b * (1 - Math.exp(-(d - a) / b)); };
export function createMover(x) {
  const limb = createLimber(4.2, .8);
  x.bones.head.position.y += .15; x.bones.head.position.z += .05;   // ยืดคอ
  const B = x.bones, P = x.rest, base = Object.fromEntries(Object.entries(B).map(([k, b]) => [k, b.position.clone()])), d3 = (a, b) => [P[b][1] - P[a][1], P[b][2] - P[a][2]];
  const LG = ['L', 'R'].map((L, i) => { const s = i ? -1 : 1, a = d3('thigh' + L, 'shin' + L), b = d3('shin' + L, 'meta' + L), c = d3('meta' + L, 'foot' + L), an = q => atan2(q[1], -q[0]); return { L, s, la: hypot(...a), lb: hypot(...b), lc: hypot(...c), aa: an(a), ab: an(b), ac: an(c), hip: base['thigh' + L], x: P['foot' + L][0], h: P['foot' + L][1], z: P['foot' + L][2], tip: [['toe' + L, [0, -.05, .22]], ['toe' + L, [0, -.062, .08]], ['foot' + L, [0, -.105, -.1]]].map(([n, q]) => [n, new THREE.Vector3(...q)]) }; });
  const MODES = ['stand', 'walk', 'run', 'roar', 'sniff', 'hop', 'happy', 'lie', 'cower', 'swim', 'float', 'eat', 'sit', 'nuzzle', 'beg'], st = { sd: 1, mode: 'stand', q: '', t: 0, rt: 0, ph: 0, dp: 0, zz: 0, w: {}, w1: {}, sp: {}, g: '', gt: 9, gn: 2.5, look: [0, 0], lk: [0, 0], nxt: 1, blink: 2, bt: 9, dbl: 0, tail: Array.from({ length: 8 }, () => ({ y: 0, v: 0, p: 0, q: 0 })), last: null, ld: 0, hn: 0 };
  for (const k of MODES) st.w[k] = st.w1[k] = k === 'stand' ? 1 : 0;
  const R = (n, a = 0, b = 0, c = 0) => B[n].rotation.set(a, b, c, 'YXZ'), v = new THREE.Vector3(), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), e0 = new THREE.Euler();
  const HP = x.pts.filter(i => { const g = x.mesh.geometry.attributes, k = g.skinIndex.getX(i); return k === x.mesh.skeleton.bones.indexOf(B.head); }), BP = x.pts.filter(i => !HP.includes(i));
  const low = L => { x.group.updateMatrixWorld(true); x.mesh.skeleton.update(); let lo = 9; for (const i of L) { x.mesh.getVertexPosition(i, v); lo = min(lo, v.y); } return (lo - x.group.position.y) / x.group.scale.y; };
  function update(dt) {
    const W = st.w, one = ONE[st.mode]; st.t += dt; const T = st.t; if (one) { st.rt += dt; if (st.rt > one) st.mode = st.back || 'stand'; }
    const slow = st.mode === 'lie' || W.lie > .04, flip = (st.mode === 'float' || st.mode === 'swim' && W.float > .002) && !st.fast, rate = 1 - exp(-dt * (one ? 14 : slow ? 2.4 : flip ? 3.4 : 8)); for (const k of MODES) { st.w1[k] += ((st.mode === k ? 1 : 0) - st.w1[k]) * rate; W[k] += (st.w1[k] - W[k]) * rate; }
    if (st.q && W.lie < .05) { const n = st.q; st.q = ''; go(n); } st.zz = st.mode === 'lie' ? st.zz + dt : 0;
    const wk = min(1, W.walk + W.run), rk = wk > .001 ? W.run / (W.walk + W.run) : 0, id = W.stand, hp = W.happy, r = st.rt, l1 = sm(0, .55, W.lie), l2 = sm(.3, .97, W.lie);
    const lft = 1 + .8 * limb.s.pl; if (wk > .02) st.ph = (st.ph + dt * mix(1 / PER, 1 / RPER, rk) * max(.4, wk) * (st.rate ?? 1)) % 1; const ph = st.ph; if (hp > .01) st.dp = (st.dp + dt * 1.9) % 2; const dph = st.dp;
    /* ท่าย่อยตอนยืน: เอียงคอสงสัย ชะโงกดู สะบัดตัว */
    if ((st.gn -= dt) < 0 && st.mode === 'stand') { st.g = ['tilt', 'peek', 'tilt', 'shake'][Math.random() * 4 | 0]; st.gs = Math.random() < .5 ? -1 : 1; st.gt = 0; st.gn = 4.5 + Math.random() * 4; } st.gt += dt;
    const gl = st.g === 'shake' ? 1.1 : 2.2, gw = st.g ? hump(0, .25, gl - .4, gl, st.gt) : 0, SV = gw && st.g !== 'shake' ? VEC.stand.map((a, i) => mix(a, VEC[st.g][i] * (KEYS[i] === 'rl' ? st.gs : 1), gw)) : VEC.stand, shk = st.g === 'shake' ? gw * id : 0, shs = sin(st.gt * 30) * shk;
    const sw = W.swim, fb = W.float, wt = min(1, sw + fb); if (wt > .01) st.sph = ((st.sph || 0) + dt * 1.25 * (st.rate ?? 1) * mix(.45, 1, sw)) % 1; const sp0 = (st.sph || 0) * TAU; if (W.eat > .01) st.et = ((st.et || 0) + dt) % 3.3; else st.et = 0; const EV = at(SEQ.eat, st.et), chew = W.eat * sm(1.4, 1.7, st.et) * (.5 + .5 * sin(T * 13)); const RV = at(SEQ.roar, r), HV = at(SEQ.hop, r), N = {}; KEYS.forEach((k, i) => { const t = SV[i] * id + VEC.walk[i] * W.walk + VEC.run[i] * W.run + VEC.sniff[i] * W.sniff + VEC.happy[i] * hp + RV[i] * W.roar + HV[i] * W.hop + VEC.lie[i] * W.lie + VEC.cower[i] * W.cower + VEC.swim[i] * W.swim + VEC.float[i] * W.float + VEC.sit[i] * W.sit + (VEC.nuzzle[i] * W.nuzzle + VEC.beg[i] * W.beg) * (k === 'rl' ? st.sd : 1) + EV[i] * W.eat, [w, z] = SPR[k], q = st.sp[k] ||= { x: t, v: 0 }; const n = Math.ceil(dt / .012), h = dt / n; for (let j = 0; j < n; j++) { q.v += ((t - q.x) * w * w - q.v * z * w) * h; q.x += q.v * h; } N[k] = q.x + (st.add?.[k] || 0); }); if (st.dig) { N.ar += -.5 * st.dig; N.fo += .35 * st.dig; N.hd -= .3 * st.dig; N.py -= .05 * st.dig; N.pz += .05 * st.dig * sin(T * 26); }
    // ข้อต่อมีชีวิต + เอี้ยวตัวตามโค้ง + สีหน้า
    const mw = x.group.matrixWorld.elements, L0 = limb.step(dt, { idle: id, walk: W.walk, busy: !!st.say || st.busy, yaw: atan2(mw[8], mw[10]) }), LF = limb.f, fk = id + .7 * wt + .6 * wk, yr = limb.s.yr * (1 - .5 * wt);
    N.py -= .1 * L0.cr; N.pz += L0.fw; N.hx += .8 * L0.pt; N.sp += L0.ar * 1.5; N.nk += L0.np; N.hd += L0.hp + L0.np + .8 * L0.pt; N.rl += L0.hr + LF.rl * id; N.as += .7 * L0.am; N.ar -= .3 * L0.am; N.tl += L0.tl * .5; N.sm += LF.sm * fk; N.sq += LF.sq * fk * .8; N.br += LF.br * fk; N.pu += LF.pu * fk; N.jw = max(0, N.jw + LF.jw * fk);
    { const p = limb.s.pl, q = limb.s.sn, b = sin(ph * TAU * 2 + .6); N.py += .018 * p * b - .11 * q; N.hx += -.05 * p + .4 * q; N.sp += .1 * q; N.nk += -.1 * p + .3 * q; N.hd += -.1 * p + .04 * q; N.as += .35 * p - .1 * q; N.ar -= .2 * p; N.fo -= .15 * q; N.tl += .06 * p + .04 * q; N.sm += .5 * p; N.jw += .3 * p - .3 * q; N.jw = max(0, N.jw); }
    const und = sw * sin(sp0 - .5), und2 = sw * sin(sp0 - 1.3), und3 = sw * sin(sp0 * 2 - .8);
    /* อ้อน: เอาหัวถูไปมาช้า ๆ โยกตัวนิด ๆ */
    const nz = W.nuzzle, bg = W.beg, rub = sin(T * 3.6), rub2 = sin(T * 3.6 - 1.1);
    /* จังหวะลอยตัว */
    const T0 = .45, T1 = .97, hs = clamp((r - T0) / (T1 - T0)), hop = 4 * .5 * hs * (1 - hs) * W.hop, hb = (dph % 1), hh = hb < .3 ? 0 : (hb - .3) / .7, dance = 4 * .17 * hh * (1 - hh) * hp, dsq = hump(0, .12, .18, .34, hb) * hp, side = (dph < 1 ? 1 : -1);
    st.hn += ((dph < 1 ? 1 : -1) - st.hn) * (1 - exp(-dt * 9));
    /* มองไปมา กะพริบตา */
    if ((st.nxt -= dt) < 0) { st.nxt = .9 + Math.random() * 2.2; st.look = [(Math.random() * 2 - 1) * mix(.6, .15, wk), (Math.random() - .4) * .25]; } const kq = 1 - exp(-dt * 10), awake = 1 - W.lie; st.lk[0] += (st.look[0] - st.lk[0]) * kq; st.lk[1] += (st.look[1] - st.lk[1]) * kq;
    if ((st.blink -= dt) < 0) { st.blink = Math.random() < .25 ? .3 : 1.8 + Math.random() * 3; st.bt = 0; } st.bt += dt; const bl = hump(0, .06, .08, .2, st.bt);
    const out = hump(.72, .86, 1.7, 2.05, r) * W.roar, trem = (out + .55 * W.cower) * (sin(r * 61) * .5 + sin(r * 87) * .5), br = sin(T * mix(1.9, 1.35, W.lie)), snf = W.sniff * max(0, sin(T * 13)) * sm(.1, .5, sin(T * 1.9)), swp = W.sniff * (sin(T * .9) * (1 - (st.sweep || 0)) + 1.9 * (st.sweep || 0) * sin(T * 5.2) * (.6 + .4 * sin(T * 1.7)));
    /* ตัว: เดินเตาะแตะ โยกตัว เด้งขึ้นลง */
    const s1 = sin(ph * TAU), c1 = cos(ph * TAU), b2 = -cos((ph - mix(.1, .12, rk)) * TAU * 2), wad = wk * mix(.13, .075, rk), sway = wob(T * .7) * id, hx = B.hips; const S1 = L0.st, U1 = L0.up;
    const roll = wad * sin(ph * TAU - .5) + .025 * sway + .1 * st.hn * hp + shs * .05 + nz * .05 * rub2 + bg * .07 * sin(T * 2.2) - .05 * yr + .5 * L0.lx + .1 * und, ryaw = wk * mix(.18, .14, rk) * c1 + shs * .1, pit = N.hx + wk * .025 * sin(ph * TAU * 2) + trem * .012;
    hx.position.copy(base.hips); hx.position.x += L0.lx - wk * mix(.055, .025, rk) * sin(ph * TAU - .4) + .03 * sway; hx.position.y += N.py + hop + dance - .07 * dsq + wk * mix(.022, .05, rk) * b2 + .008 * br * awake - .4 * l1 - .06 * l2; hx.position.z += N.pz;
    R('hips', pit * (1 - l2) + .1 * l1 * (1 - l2) + .05 * und3, ryaw + L0.hy - .13 * und2, roll * (1 - l2) + 1.2 * l2); const hr = [hx.rotation.x, hx.rotation.y]; if (fb > .001) hx.rotateY(PI * sm(0, 1, fb) * (st.fs || 1));   // กลิ้งรอบลำตัวเป็นหงาย
    R('spine', N.sp * .5 + .01 * br - .07 * und3, -ryaw * .7 + shs * .08 + .06 * swp + .1 * yr + .5 * L0.tw + .17 * und, -roll * .3); R('chest', N.sp * .5 + trem * .015 + .04 * und3, -ryaw * .6 + shs * .1 + .06 * swp + .1 * yr + .5 * L0.tw + .1 * und, -roll * .3);
    B.belly.scale.setScalar(1 + .02 * br * (1 + W.lie) + .05 * hump(0, .5, .62, .85, r) * W.roar); B.belly.position.copy(base.belly); B.belly.position.y += (st.bv = (st.bv || 0)) * .5;
    /* คอ หัว: หัวตามตัวช้ากว่านิดเดียว */
    const lq = awake * (1 - W.roar) * (1 - .8 * W.sniff) * (1 - .6 * gw * id), gz = st.gz || { y: 0, p: 0, k: 0 }, ly = st.lk[0] * lq * (1 - gz.k) + .25 * swp + gz.y, lp = st.lk[1] * lq * (1 - gz.k) - gz.p * .8, pump = wk * mix(.085, .08, rk) * sin(ph * TAU * 2 + 1);
    R('neck', N.nk + pump, ly * .35 - ryaw * .1 + .14 * yr + .5 * L0.ny - .1 * und, -roll * .15 + shs * .15);
    const sum = (pit - 2.4 * fb) * (1 - l2) + .1 * l1 * (1 - l2) + N.sp + N.nk + pump; R('head', (N.hd - lp - pump * .3 + .06 * snf + .02 * trem + .015 * br * id) - sum * (1 - l2), ly * .65 + nz * .26 * rub + .12 * yr + .55 * L0.ny - .14 * und, N.rl + nz * .13 * rub2 - roll * .55 + shs * .3 + .05 * trem + .07 * wk * sin(ph * TAU - 1.1) * (1 - rk * .4) + .13 * st.hn * hp - .25 * l2);
    const jo = clamp(W.eat * (N.jw + .4 * chew) + (1 - W.eat) * .3 + 1.0 * (st.say || 0), 0, 1.4);   // ปากขยับเฉพาะตอนพูดหรือกิน
    R('jaw', -.42 + .55 * jo); { const u = .12 + .88 * sm(.02, .25, jo); for (const m of x.up) m.scale.set(1, u, 1); for (const m of x.low) m.scale.y = .1 + .9 * sm(.1, .4, jo); } x.tongue.rotation.x = .3 + .1 * out + .04 * trem;
    const sq = clamp(max(N.sq, bl, shk * .8)); x.lid(1 - sq * (1 - .35 * clamp(N.sm) * (1 - bl))); x.mood(N.br, .55 * clamp(N.sm)); x.pupil(N.pu + .02 * wob(T * .8, 4)); x.look(st.lk[0] * .35 * lq, st.lk[1] * .3 * lq);
    /* หาง: คลื่นไล่จากโคน มีแรงเฉื่อย ดีใจแล้วกระดิก */
    const cur = [hr[0], hr[1], hx.position.y], h = st.last ? cur.map((c, i) => c - st.last[i]) : [0, 0, 0]; st.last = cur; const wag = (hp * .2 + .1 * W.run * 0 + .12 * W.roar * sm(2, 2.3, r)) * sin(T * 15) + (nz * .15 + bg * .2) * sin(T * 8.5);
    st.tail.forEach((q, i) => { const k = i / 7, ta = -wk * mix(.1, .07, rk) * (.5 + k) * cos(ph * TAU - .4 - k * 2) + (id + W.sniff) * (.04 + .08 * k) * wob(T * 1.1 - k * 1.8, 3) + (wag + .16 * L0.wg * sin(T * 14)) * cos(k * 1.4) + shs * .16 - .07 * yr + .2 * L0.ty + (sw * .2 + fb * .07) * (.35 + k) * sin(sp0 * 1 - k * 2.5), tp = N.tl - (i < 4 ? .25 * sw - .2 * fb : 0) * (1 - k * .5) + .018 * sin(T * 1.2 - k * 2) + wk * .03 * sin(ph * TAU * 2 - k * 3) - N.hx * .12 * (i < 3) - .3 * l2 * (.5 + k), f = mix(260, 130, k), d = mix(18, 10, k); q.p += clamp(h[2], -.05, .05) * .55 * (.3 + k); q.y -= h[1] * .25; q.p -= h[0] * .15; q.v += ((ta - q.y) * f - q.v * d) * dt; q.y += q.v * dt; q.q += ((tp - q.p) * f - q.q * d) * dt; q.p += q.q * dt; R('tail' + (i + 1), clamp(q.p, -.5, .5), q.y); });
    /* แขน */
    for (const [s, L, o] of [[1, 'L', 0], [-1, 'R', PI]]) { const pd = sw * .75 * sin(sp0 + o) + fb * .12 * sin(sp0 + o), sw1 = wk * mix(.28, .12, rk) * sin(ph * TAU + o + .3), tw = id * .05 * wob(T * 1.3, s * 3), fl = hp * .3 * sin(dph * TAU + s * .4) + W.run * .1 * sin(ph * TAU * 2 + s) + trem * .05, un = l2 * (s < 0 ? 1 : 0);
      R('arm' + L, N.ar + .75 * (st.dig || 0) * sin(T * 26 + o) + pd + sw1 + tw + fl - .35 * un, 0, s * (N.as * .85 - .43 + .03 * br * id + fl * .3)); R('fore' + L, N.fo + .35 * sw * cos(sp0 + o) + sw1 * .4 + tw - .15 * hump(3, 3.3, 4, 4.3, (T + s) % 6) * id, s * (N.fy - .42), 0); R('hand' + L, N.ha + tw * 1.5 + fl * .5, 0, 0); for (let i = 0; i < 3; i++) R('fin' + L + i, N.fi + .1 * wob(T * 1.4, i + s * 4) * id, 0, s * (i - 1) * .9 * max(0, -N.fi)); }
    /* ขา */
    const tuck = hump(T0 + .02, T0 + .2, T1 - .24, T1 - .03, r) * W.hop;
    for (const g of LG) { const i = g.s < 0 ? 1 : 0, f0 = stepf(ph + i * .5, .6, STR * .3, .17, .55), f1 = stepf(ph + i * .5, st.gs || .36, st.gA || RSTR * .18, .3, .75), f = {}; for (const k in f0) f[k] = mix(f0[k], f1[k], rk) * wk;
      const up1 = dance * (.75 + .5 * (side === g.s ? 1 : 0)), leave = .45 * hump(T0 - .07, T0 + .03, T0 + .08, T0 + .24, r) * W.hop, sz = (i ? -.05 : .05) * (id + W.roar) + .02;
      let up = 0; const fx = g.x * mix(1, .72, wk) + g.s * (.04 * W.roar + .03 * hp + .11 * S1), pw = max(0, g.s * U1), fz = g.z + sz * (1 - wk) + f.z + .06 * tuck + .1 * tuck * -1, meta = mix(g.ac + f.m + .1 * W.sniff, .9, tuck), pitch = f.p + .45 * pw + leave + .35 * tuck + .3 * min(1, dance * 7) * (dance > 0 ? 1 : 0);
      const tri = [0, 0, 0]; for (let pass = 0; pass < 2; pass++) {
        v.set(fx, g.h + (st.ft ? st.ft[g.s > 0 ? 0 : 1] : 0) + f.y + up1 + up + .24 * pw + f.y * (lft - 1) + max(0, hop - .1) + .1 * tuck, fz + .12 * pw); x.group.updateMatrixWorld(true); hx.worldToLocal(x.group.localToWorld(v)); const ab = atan2(v.x - g.hip.x - g.s * (g.lc ? .055 : 0), -(v.y - g.hip.y)), mt = meta + pit, cy = v.y + g.lc * cos(mt), cz = v.z - g.lc * sin(mt), vy = (cy - g.hip.y) / cos(ab), vz = cz - g.hip.z, d = soft(max(hypot(vy, vz), .16), g.la + g.lb), dir = atan2(vz, -vy);
        const A = acos(clamp((g.la ** 2 + d * d - g.lb ** 2) / (2 * g.la * d), -1, 1)), K = acos(clamp((g.la ** 2 + g.lb ** 2 - d * d) / (2 * g.la * g.lb), -1, 1)), t1 = dir + A, t2 = t1 - (PI - K); let r1 = g.aa - t1, r2 = g.ab - t2, r3 = g.ac - mt;
        // นอน: พับขาเก็บ
        const F = i ? [-.75, .55, -.45] : [-.95, .75, -.5], kk = sin(sp0 + (i ? PI : 0)), kl = sin(sp0 + (i ? PI : 0) - .9), S = [mix(.4 + .42 * kk, .25 + .16 * kk, fb), mix(-.12 - .38 * max(0, kl), .3, fb), mix(.2 + .2 * kl, .1, fb)], lw = max(l1, wt), H = F.map((f, n) => mix(f, S[n], wt)), a1 = mix(r1, H[0], lw), a2 = mix(r2 - r1, H[1], lw), a3 = mix(r3 - r2, H[2], lw); B['thigh' + g.L].rotation.set(a1, 0, mix(ab, wt > .01 ? g.s * .1 : g.s * (i ? .1 : -.12), lw), 'ZXY'); R('shin' + g.L, a2); R('meta' + g.L, a3);
        B['meta' + g.L].updateWorldMatrix(true, false); B['meta' + g.L].getWorldQuaternion(q0); x.group.getWorldQuaternion(q1); q1.multiply(new THREE.Quaternion().setFromEuler(e0.set(pitch, g.s * .12 * (1 - wk), 0, 'YXZ'))); q0.invert().multiply(q1); B['foot' + g.L].quaternion.copy(q0).slerp(q1.setFromEuler(e0.set(mix(.35, .9 + .3 * kl, wt), 0, 0)), lw);
        R('toe' + g.L, mix(-min(f.p, .6) * .9 * (1 - f.a) + .5 * f.a + .4 * tuck - leave * .8, .25, lw)); if (pass || lw > .5) break;
        B['foot' + g.L].updateMatrixWorld(true); let lo = 9; for (const [n, q] of g.tip) lo = min(lo, x.group.worldToLocal(B[n].localToWorld(v.copy(q))).y); up = max(0, .004 - lo); if (up < 1e-4) break; } }
    /* นอน: ทั้งตัวแตะพื้นพอดี แก้มแนบพื้น */
    if (W.lie > .02) { const lo = low(BP), tg = -lo * sm(.05, .5, l2) + (l2 < .05 ? 0 : 0); st.ld += ((lo < 0 ? -lo : tg) - st.ld) * (1 - exp(-dt * 30)); if (st.ld < -lo) st.ld = -lo; hx.position.y += st.ld; if (l2 > .02) { for (let n = 0; n < 4; n++) { const e = low(HP), a = clamp(e * 1.1, -.4, .4) * l2; if (Math.abs(e) < .004) break; B.neck.rotation.z += a * 1.1; B.head.rotation.z -= a * .8; } } } else st.ld = 0;
  }
  function go(n) { if (n !== 'lie' && st.w.lie > .25 && n !== 'stand') { st.mode = 'stand'; st.q = n; return; } st.q = ''; if (ONE[n]) { if (ONE[st.mode]) return; st.back = st.mode === 'sniff' || st.mode === 'lie' ? 'stand' : st.mode; st.rt = 0; if (st.on) st.on(n); } st.mode = n; st.gt = 9; st.g = ''; st.gn = 2.5; }
  const shake = () => { if (st.mode === 'stand') { st.g = 'shake'; st.gs = 1; st.gt = 0; } };
  return { limb, st, update, go, shake, low: () => low(x.pts), out: () => ({ speed: STR / PER * st.w.walk + RSTR / RPER * st.w.run, ph: st.ph }) };
}
