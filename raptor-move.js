// ท่าแร็ปเตอร์: ยืน เดิน วิ่ง คำราม ก้มดม กระโจน – เท้าวางพื้นจริงด้วยการแก้สมการข้อต่อ
import * as THREE from 'three';
const { sin, cos, PI, exp, min, max, abs, atan2, acos, hypot, sqrt } = Math, TAU = PI * 2;
const clamp = (v, a = 0, b = 1) => min(max(v, a), b), sm = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
const hump = (a, b, c, d, t) => sm(a, b, t) * (1 - sm(c, d, t)), wob = (t, s = 0) => .5 * sin(t * 1.13 + s) + .3 * sin(t * 2.07 + s * 2.3) + .2 * sin(t * 3.31 + s * 4.1);
export const STRIDE = 1.42, PERIOD = 1.28, SPEED = STRIDE / PERIOD, ROAR = 4.6, RSTR = 2.7, RPER = .6, LEAP = 2.3, CALL = 3.7, ONE = { roar: ROAR, leap: LEAP, call: CALL }, T0 = .5, T1 = 1.14;
// ตารางท่า: มุมข้อหลักของแต่ละท่า (บวก = ก้มลง, แขนลบ = ยื่นหน้า, หางบวก = ยกขึ้น)
const KEYS = ['py', 'pz', 'hx', 's1', 's2', 'ch', 'n1', 'n2', 'n3', 'n4', 'hd', 'jw', 'ar', 'as', 'fo', 'ha', 'fi', 'tb', 'tm', 'sq', 'rl', 'cu', 'pr', 'gr'];
export const POSE = {
  stand: { py: -0.11, hx: -0.19, s1: 0, s2: 0, ch: 0, n1: -0.44, n2: -0.16, n3: 0.2, n4: 0.46, hd: 0.1, jw: -.06, ar: .66, as: .13, fo: -.16, ha: .52, fi: .16, tb: 0.13, tm: -0.035, pr: 0.95 },
  walk: { py: -0.12, hx: -0.19, s1: 0, s2: 0, ch: 0, n1: -0.44, n2: -0.16, n3: 0.2, n4: 0.46, hd: 0.1, jw: -.06, ar: .66, as: .13, fo: -.16, ha: .52, fi: .16, tb: 0.13, tm: -0.035, pr: 0.95 },
  run: { py: -.02, hx: .1, s1: 0, s2: .02, ch: .04, n1: .3, n2: .06, n3: -.02, n4: -.04, hd: .26, jw: -.04, ar: -.72, as: .66, fo: .1, ha: .12, fi: .06, tb: 0, tm: -.004, pr: 1.35, gr: 1 },
  rear: { py: 0.02, pz: -.12, hx: -.5, s1: -.06, s2: -.06, ch: -.06, n1: -.42, n2: -.28, n3: .16, n4: .5, hd: .02, jw: .16, ar: 0.5, as: 0.14, fo: -0.6, ha: 1.0, fi: 0.18, tb: .07, tm: .012, sq: .1, pr: 0.95 },
  thrust: { py: -0.05, pz: .14, hx: .07, s1: -.02, s2: -.04, ch: -.05, n1: -.2, n2: -.12, n3: .04, n4: .12, hd: .02, jw: .95, ar: -0.42, as: 0.56, fo: 0.02, ha: 0.12, fi: 0.06, tb: .04, tm: .008, sq: .3, pr: 1.3, gr: 1 },
  settle: { py: -0.03, pz: .06, hx: .02, s1: -.03, s2: -.05, ch: -.05, n1: -.42, n2: -.32, n3: .08, n4: .36, hd: .26, jw: .62, ar: 0.1, as: 0.36, fo: -0.2, ha: 0.4, fi: 0.12, tb: .04, tm: .004, sq: .25, pr: 1.15, gr: 0.5 },
  sniff: { py: -0.06, pz: -.04, hx: .4, s1: .08, s2: .1, ch: .12, n1: .3, n2: .3, n3: .3, n4: .24, hd: 0.95, jw: -.06, ar: .66, as: .13, fo: -.16, ha: .52, fi: .16, tb: -.09, tm: -.018, pr: 0.95 },
  crouch: { py: -0.34, pz: -.1, hx: .16, s1: .02, s2: 0, ch: -.04, n1: -.42, n2: -.34, n3: .12, n4: .4, hd: .12, jw: -.06, ar: .4, as: .06, fo: -.7, ha: .8, fi: .3, tb: .05, tm: .006, sq: .25, pr: 1 },
  air: { py: 0.06, hx: -.82, s1: .02, s2: .04, ch: .06, n1: -.02, n2: .02, n3: .14, n4: .3, hd: .1, jw: .6, ar: -0.62, as: 0.62, fo: 0.1, ha: 0.12, fi: 0.06, tb: .03, tm: .02, sq: .3, pr: 1.35, gr: 1 },
  land: { py: -0.32, pz: .04, hx: .02, s1: .02, s2: 0, ch: 0, n1: -.3, n2: -.26, n3: .1, n4: .36, hd: .3, jw: .3, ar: -0.42, as: 0.5, fo: 0, ha: 0.15, fi: 0.06, tb: .06, tm: .012, sq: .2, pr: 1.3, gr: 0.9 },
  peek: { py: -0.03, pz: .08, hx: 0.04, s1: 0, s2: 0, ch: 0, n1: .02, n2: -.02, n3: -.04, n4: -.02, hd: .06, jw: -.06, ar: .66, as: .13, fo: -.16, ha: .52, fi: .16, tb: .01, tm: 0, pr: 0.95 },
  lie: { py: -1.1, pz: -.1, hx: .02, s1: .02, s2: .02, ch: .03, n1: -.3, n2: .06, n3: .34, n4: .4, hd: .36, jw: -.06, ar: .05, as: .3, fo: -.85, ha: .3, fi: .12, tb: -.05, tm: .0165, sq: .2, rl: 0.8, cu: 0.14, pr: 0 },
  howl: { py: .06, pz: -.08, hx: -.5, s1: -.05, s2: -.06, ch: -.07, n1: -.4, n2: .02, n3: 0, n4: -.02, hd: -1, jw: .62, ar: 0.62, as: 0.1, fo: -0.62, ha: 1.1, fi: 0.18, tb: .02, tm: .004, sq: .12, pr: 0.95 },
  look: { py: -0.11, hx: -0.19, s1: 0, s2: 0, ch: 0, n1: -0.46, n2: -0.08, n3: 0.12, n4: 0.55, hd: .98, jw: -.06, ar: .66, as: .13, fo: -.16, ha: .52, fi: .16, tb: 0.13, tm: -0.035, pr: 0.95 },
  shake: { py: -0.04, hx: .06, s1: .03, s2: .03, ch: .04, n1: -.1, n2: -.02, n3: .12, n4: .2, hd: .5, jw: -.06, ar: .66, as: .13, fo: -.16, ha: .52, fi: .16, tb: -.02, tm: -.01, pr: 0.95 },
};
const VEC = Object.fromEntries(Object.entries(POSE).map(([k, o]) => [k, KEYS.map(n => o[n] || 0)]));
// ลำดับท่าย่อยของท่าที่เล่นครั้งเดียว [เวลา, ท่า]
const SEQ = { roar: [[0, 'stand'], [.62, 'rear'], [.86, 'rear'], [1.14, 'thrust'], [2.7, 'thrust'], [3.35, 'settle'], [3.7, 'settle'], [4.4, 'stand']], call: [[0, 'stand'], [.75, 'howl'], [2.7, 'howl'], [3.5, 'stand']], leap: [[0, 'stand'], [.34, 'crouch'], [.42, 'crouch'], [.62, 'air'], [.92, 'air'], [1.2, 'land'], [1.3, 'land'], [1.95, 'stand']] };
// ความหน่วงของแต่ละข้อ: โคนไปก่อน ปลายตามทีหลังแล้วแกว่งเข้าที่
const SPR = { s1: 17, s2: 16, ch: 15, n1: 16, n2: 14, n3: 12.5, n4: 11.5, ar: 14, fo: 11, ha: 9, fi: 9, pr: 9, gr: 9, tb: 12, tm: 9 };
const at = (q, t, o) => { let i = 0; while (i < q.length - 2 && t > q[i + 1][0]) i++; const A = VEC[q[i][1]], B = VEC[q[i + 1][1]], k = sm(q[i][0], q[i + 1][0], t); return o.map((_, j) => mix(A[j], B[j], k)); };
export function createRaptorMover(x) {
  const B = x.bones, P = x.rest, V = (a, b) => new THREE.Vector3(...P[b]).sub(new THREE.Vector3(...P[a]));
  const base = Object.fromEntries(Object.entries(B).map(([k, b]) => [k, b.position.clone()])), OP = .42;
  const leg = L => { const s = L === 'L' ? 1 : -1, a = V('thigh' + L, 'shin' + L), b = V('shin' + L, 'meta' + L), c = V('meta' + L, 'foot' + L); return { L, s, a, b, c, la: hypot(a.y, a.z), lb: hypot(b.y, b.z), lc: hypot(c.y, c.z), aa: atan2(a.z, -a.y), ab: atan2(b.z, -b.y), ac: atan2(c.z, -c.y), hip: base['thigh' + L], x: P['foot' + L][0], h: P['foot' + L][1] * 1.14 }; };
  const LG = [leg('L'), leg('R')], st = { mode: 'stand', w: { stand: 1, walk: 0, run: 0, roar: 0, sniff: 0, leap: 0, call: 0, lie: 0 }, w1: { stand: 1, walk: 0, run: 0, roar: 0, sniff: 0, leap: 0, call: 0, lie: 0 }, sp: {}, ph0: null, q: '', zz: 0, g: '', gt: 9, gn: 4, t: 0, ph: 0, rt: 0, spd: 0, look: [0, 0], lk: [0, 0], roll: 0, rl: 0, nxt: 1, blink: 2, bt: 9, tap: 3, tt: 9, tail: [], head: { p: 0, y: 0 } };
  for (const g of LG) { g.tip = [['t3b' + g.L, new THREE.Vector3(.008 * g.s, -.03, .23)], ['t4b' + g.L, new THREE.Vector3(.06 * g.s, -.03, .2)], ['foot' + g.L, new THREE.Vector3(0, -.09, .03)], ['t3b' + g.L, new THREE.Vector3(0, -.05, .1)], ['t2b' + g.L, new THREE.Vector3(0, -.03, .1)]]; }
  for (let i = 0; i < 12; i++) st.tail.push({ y: 0, v: 0, p: 0, q: 0 });
  const R = (n, rx = 0, ry = 0, rz = 0) => B[n].rotation.set(rx, ry, rz, 'YXZ'), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), e0 = new THREE.Euler(), v = new THREE.Vector3(), a = new THREE.Vector3(), m = new THREE.Matrix4();
  // เส้นทางเท้าในหนึ่งก้าว p 0..1: วางพื้น 0..D แล้วยกไปข้างหน้า
  const D = .64, foot = (p, A) => {
    const c = STRIDE * D / 2; if (p < D) { const u = p / D, lift = sm(.72, 1, u); return { z: mix(c, -c, u), y: .055 * lift, pitch: .62 * lift - .16 * (1 - sm(0, .1, u)), meta: mix(.78, .02, sm(0, .85, u)) - .0 * lift, curl: -.62 * lift, air: 0, load: sm(0, .12, u) * (1 - sm(.8, 1, u)) }; }
    const u = (p - D) / (1 - D), k = u * u * (3 - 2 * u); return { z: mix(-c, c, mix(u, k, .75)) - .05 * sin(u * PI) * (1 - u), y: .055 * (1 - sm(0, .3, u)) + .27 * sin(PI * u ** .74) * (1 - .3 * u), pitch: mix(.62, -.16, sm(.3, .95, u)) + .5 * hump(.05, .42, .45, .85, u), meta: mix(.02, .78, sm(.15, .9, u)) + .75 * hump(0, .4, .45, .95, u), curl: -.62 * (1 - sm(0, .34, u)) + .6 * hump(.16, .48, .55, .9, u), air: sin(PI * u), load: 0 };
  };
  const DR = .36, footR = p => {
    const c = RSTR * DR / 2; if (p < DR) { const u = p / DR, l = sm(.55, 1, u); return { z: mix(c * .8, -c * 1.2, u), y: .06 * l, pitch: .75 * l - .1 * (1 - sm(0, .15, u)), meta: mix(.95, -.05, sm(0, .95, u)), curl: -.7 * l, air: 0 }; }
    const u = (p - DR) / (1 - DR), k = u * u * (3 - 2 * u); return { z: mix(-c * 1.2, c * .8, mix(u, k, .8)) - .3 * hump(0, .22, .26, .6, u), y: .06 * (1 - sm(0, .25, u)) + .46 * sin(PI * u ** .72) * (1 - .35 * u), pitch: mix(.75, -.1, sm(.35, .95, u)) + .85 * hump(0, .3, .4, .85, u), meta: mix(-.05, .95, sm(.1, .85, u)) + 1.0 * hump(0, .35, .45, .95, u), curl: -.7 * (1 - sm(0, .15, u)) + .8 * hump(.05, .35, .5, .9, u), air: sin(PI * u) };
  };
  // ระยะข้อคอวัดจากภาพอ้างอิงที่สเกลเดียวกัน (เมตร)
  B.neck1.position.set(0, .064, .319); for (const [k, l] of [['neck2', .127], ['neck3', .129], ['neck4', .135], ['head', .197]]) B[k].position.setLength(l);
  B.head.scale.set(1.12, 1.33, 1.1); for (const k of ['L', 'R']) { B['arm' + k].position.y += .03; base['arm' + k].copy(B['arm' + k].position); B['arm' + k].scale.setScalar(1.07); B['hand' + k].scale.setScalar(1.34); B['foot' + k].scale.setScalar(1.14); }
  // แกนบิดปลายแขนและข้อมือ (พลิกฝ่ามือเข้าหากัน)
  const AXF = {}, AXH = {}; for (const k of ['L', 'R']) { AXF[k] = V('fore' + k, 'hand' + k).normalize(); AXH[k] = V('hand' + k, 'f2a' + k).normalize(); }
  const SN = [new THREE.Vector3(0, .02, .56), new THREE.Vector3(0, -.09, .5)];
  const W0 = st.w, TEND = new THREE.Vector3(0, .02, -.285), TRD = [.22, .195, .18, .16, .14, .118, .1, .087, .075, .06, .04, .018];
  function update(dt) {
    const W = st.w; st.t += dt; const T = st.t; if (ONE[st.mode]) { st.rt += dt; if (st.rt > ONE[st.mode]) st.mode = st.back || 'stand'; }
    const rate = 1 - exp(-dt * (ONE[st.mode] ? 13 : st.mode === 'lie' || W.lie > .05 ? 2.6 : 7)); for (const k in W) { st.w1[k] += ((st.mode === k ? 1 : 0) - st.w1[k]) * rate; W[k] += (st.w1[k] - W[k]) * rate; }
    if (st.q && W.lie < .05) { const n = st.q; st.q = ''; go(n); } st.zz = st.mode === 'lie' ? st.zz + dt : 0;
    const wa = W.walk, rn = W.run, wk = min(1, wa + rn), rk = wk > .001 ? rn / (wa + rn) : 0, ro = W.roar, lp = W.leap, cl = W.call, ly = W.lie, sn = W.sniff, id = W.stand; st.spd = wk > .02 ? wk : 0; st.ph = (st.ph + dt * mix(1 / PERIOD, 1 / RPER, rk) * (st.spd ? max(.35, st.spd) : 0)) % 1; const ph = st.ph, c1 = cos(ph * TAU), s1 = sin(ph * TAU), s2 = sin(ph * TAU * 2 + 2.3);
    /* ผสมท่าจากตาราง + ท่าย่อยตอนยืน */
    const r = st.rt; let Z = VEC.stand; if ((st.gn -= dt) < 0 && st.mode === 'stand') { st.g = ['peek', 'look', 'shake', 'look', 'peek'][Math.random() * 5 | 0]; st.gt = 0; st.gn = 5 + Math.random() * 5; } st.gt += dt;
    const gl = st.g === 'shake' ? 1.7 : 2.6, gw = st.g ? hump(0, .45, gl - .6, gl, st.gt) : 0, SV = gw > 0 ? VEC.stand.map((a, i) => mix(a, VEC[st.g][i], gw)) : VEC.stand, SR = lp + ro + cl > .001 ? 1 : 0, RV = SR ? at(SEQ.roar, r, KEYS) : SV, LV = SR ? at(SEQ.leap, r, KEYS) : SV, CV = SR ? at(SEQ.call, r, KEYS) : SV, N = {};
    KEYS.forEach((k, i) => N[k] = SV[i] * id + VEC.walk[i] * wa + VEC.run[i] * rn + VEC.sniff[i] * sn + RV[i] * ro + LV[i] * lp + CV[i] * cl + VEC.lie[i] * ly); for (const k in SPR) { const w = SPR[k], q = st.sp[k] ||= { x: N[k], v: 0 }; q.v += ((N[k] - q.x) * w * w - q.v * 1.25 * w) * dt; q.x += q.v * dt; N[k] = q.x; } { const sl = ly * sm(1.2, 5.5, st.zz); N.n1 += .4 * sl; N.n2 += .16 * sl; N.n4 -= .12 * sl; N.hd -= .2 * sl; } const shk = st.g === 'shake' ? gw * id : 0, shs = sin(st.gt * 26) * shk;
    const hs = clamp((r - T0) / (T1 - T0)), hop = 4 * .84 * hs * (1 - hs) * sm(-.1, .2, hs) * lp, tuck = hump(T0 + .04, T0 + .2, T1 - .2, T1 - .02, r) * lp;
    /* มองไปมา: หันเร็วแล้วค้างแบบนก */
    if ((st.nxt -= dt) < 0) { st.nxt = 1 + Math.random() * 2.6; st.look = [(Math.random() * 2 - 1) * mix(.75, .22, wk), (Math.random() - .45) * .3]; st.rl = (Math.random() - .5) * .32; } const kq = 1 - exp(-dt * 9); st.lk[0] += (st.look[0] - st.lk[0]) * kq; st.lk[1] += (st.look[1] - st.lk[1]) * kq; st.roll += (st.rl - st.roll) * kq;
    /* คำราม: ผงกตัวขึ้นหดคอ → พุ่งลงหน้า อ้าสุด → ค่อยหุบ */
    const out = hump(.88, 1.14, 3, 3.7, r) * ro, inh = hump(0, .6, .86, 1.1, r) * ro, sh = sin(r * 57) * .5 + sin(r * 83) * .5;
    const br = sin(T * mix(1.75, 3.1, wk)), hx = B.hips, sway = wob(T * .55) * id, cry = hump(.55, .85, 2.4, 2.9, r) * cl, qu = clamp(1 - ro - lp - cl - ly), sweep = sn * sin(T * .75), snf = sn * max(0, sin(T * 11)) * sm(.1, .5, sin(T * 1.7));
    /* สะโพก */
    const bnc = mix(.018, .05, rk); hx.position.copy(base.hips).add(v.set(wk * mix(.03, .012, rk) * sin(ph * TAU - .55) + .05 * sway, N.py + hop + .012 * br * (id + ly) + wk * bnc * s2, N.pz));
    R('hips', N.hx + wk * mix(.02, .045, rk) * sin(ph * TAU * 2 + 1.2) + .012 * br * id, wk * mix(.085, .06, rk) * c1 + .045 * sway + shs * .03, wk * .035 * sin(ph * TAU - .4) - .03 * sway + shs * .05 + N.rl); hx.updateWorldMatrix(true, false);
    /* ลำตัว คอ หัว */
    const yaw = -wk * mix(.085, .06, rk) * c1 - .035 * wob(T * .55 - .5) * id, sp = (n, k, kk) => R(n, k, yaw * kk, -wk * .012 * s1 + shs * .07 * kk); sp('spine1', N.s1 + .012 * br, .6); sp('spine2', N.s2, .7); sp('chest', N.ch + .01 * sh * out, .5);
    B.ribL.scale.setScalar(1 + (.022 + .02 * ly) * br * (1 - out) + .05 * inh); B.ribR.scale.copy(B.ribL.scale); B.belly.position.copy(base.belly).y += .008 * br + .012 * inh - .02 * out;
    const L = st.lk, lq = qu * (1 - .8 * sn) * (1 - .7 * gw * id), ny = (L[0] * lq + .12 * wob(T * 1.4, 2) * out + sweep * .5) / 5 + N.cu, np = L[1] * lq / 5, pump = wk * mix(.05, .035, rk) * sin(ph * TAU * 2 + .9);
    x.fold.value = clamp(-(N.n1 + N.n2) * .8 + .1, 0, 1.1);
    R('neck1', N.n1 + pump * 1.4 + np + .02 * br * id, ny * .7, shs * .1); R('neck2', N.n2 + np, ny, shs * .12); R('neck3', N.n3 - pump * .8 + np, ny, shs * .14); R('neck4', N.n4 + np, ny * 1.1, shs * .16);
    const sum = ['hips', 'spine1', 'spine2', 'chest', 'neck1', 'neck2', 'neck3', 'neck4'].reduce((s, n) => s + B[n].rotation.x, 0), want = N.hd + L[1] * lq - .02 * br * id + .03 * sh * out + .05 * snf;
    R('head', want - sum, ny * 1.2, st.roll * qu * (1 + 1.1 * (st.g === 'look' ? gw * id : 0)) + .05 * out * wob(r * 3, 1) + shs * .3 - N.rl * 1.25);
    x.group.updateWorldMatrix(true, false); B.hips.updateMatrixWorld(true);
    { const sl = ly * sm(1.2, 5.5, st.zz); if (sl > .001) for (let n = 0; n < 5; n++) { let lo = 9; for (const q of SN) lo = min(lo, x.group.worldToLocal(B.head.localToWorld(v.copy(q))).y); const a = (lo - .13) * sl * .8; const cr = cos(N.rl), sr = sin(N.rl); B.neck1.rotation.x += a * .6 * cr; B.neck1.rotation.y -= a * .6 * sr; B.neck2.rotation.x += a * .4 * cr; B.neck2.rotation.y -= a * .4 * sr; B.head.rotation.x -= a * .75 * cr; B.head.rotation.y += a * .75 * sr; B.neck1.updateMatrixWorld(true); } }   // หลับแล้ววางคางถึงพื้น
    let dip = 0; for (const q of SN) dip = max(dip, .072 - x.group.worldToLocal(B.head.localToWorld(v.copy(q))).y); st.dip = dip; hx.position.y += dip;
    B.throat.position.copy(base.throat); B.throat.position.z += .006 * br * id + out * (.02 + .006 * sh); B.throat.scale.setScalar(1 + .18 * max(out, cry * (.7 + .3 * sin(r * 9))));
    R('jaw', -OP + N.jw + .008 * max(0, br) * qu + .025 * sh * out + .05 * sin(r * 9) * cry + .02 * snf); { const a = B.jaw.rotation.x + OP, q = 1.33 / 1.1; B.jaw.scale.z = 1 / hypot(cos(a), q * sin(a)); B.jaw.scale.y = 1 / hypot(cos(a), sin(a) / q); } x.bare(sm(.1, .4, B.jaw.rotation.x + OP)); x.bones.tongue.rotation.x = .06 * out + .03 * sh * out; x.pupil.value = .32 - .2 * max(out, lp) + .04 * wob(T * .7, 5);
    /* ตา */
    if ((st.blink -= dt) < 0) { st.blink = 2 + Math.random() * 4; st.bt = 0; } st.bt += dt; const bl = max(hump(0, .06, .09, .2, st.bt), 0), sq = max(bl, N.sq, shk * .8, ly * sm(2.5, 6, st.zz) * 1.12); for (const k of ['L', 'R']) { x.lids[k][0].rotation.x = mix(-.5, .5, max(sq * .9, .0)); x.lids[k][1].rotation.x = mix(.85, -.3, max(bl, ly * sm(2.5, 6, st.zz))); }
    /* หาง: คลื่นไล่จากโคน มีแรงเฉื่อย */
    const hv = st.ph0 ? [B.hips.rotation.x - st.ph0[0], B.hips.rotation.y - st.ph0[1]] : [0, 0]; st.ph0 = [B.hips.rotation.x, B.hips.rotation.y]; for (let i = 0; i < 12; i++) { const k = i / 11, q = st.tail[i], ta = wk * mix(.075, .045, rk) * (.5 + k) * cos(ph * TAU + PI - k * 2.4) + (id + sn) * (.045 + .07 * k) * wob(T * .8 - k * 1.9, 3) + out * .05 * sin(r * 7 - k * 3) + shs * .1, tp = .018 * sin(T * .9 - k * 2.2) + wk * .012 * sin(ph * TAU * 2 - k * 3) + (i < 3 ? N.tb : N.tm) - N.hx * (i < 3 ? .12 : 0); const f = mix(120, 45, k), dd = mix(16, 8, k); q.p -= hv[0] * .2 * (1 - k * .6); q.y -= hv[1] * .22 * (1 - k * .6); q.v += ((ta - q.y) * f - q.v * dd) * dt; q.y += q.v * dt; q.q += ((tp - q.p) * f - q.q * dd) * dt; q.p += q.q * dt; const ca = -N.cu * mix(1, 1.75, k), cr = cos(N.rl), srl = sin(N.rl); R('tail' + (i + 1), q.p + ca * srl, q.y + ca * cr);
      const b = B['tail' + (i + 1)]; for (let n = 0; n < 2; n++) { b.updateWorldMatrix(!i, false); v.copy(i < 11 ? base['tail' + (i + 2)] : TEND); const h = x.group.worldToLocal(b.localToWorld(v)).y, need = TRD[i] - h; if (need < .002) { if (ly > .01 && need < -.004) { const dn = max(-.32, need / .285) * ly; b.rotation.x += dn * cr; b.rotation.y -= dn * srl; } break; } const up = min(.4, need / .285); b.rotation.x += up * cr; b.rotation.y -= up * srl; } }   // หางไม่จมพื้น
    /* แขน */
    for (const [s, k, o] of [[1, 'L', 0], [-1, 'R', PI]]) { const sw = wk * .1 * sin(ph * TAU + o), tw = id * .04 * wob(T * 1.2, s * 3); R('arm' + k, N.ar + sw + tw - (s < 0 ? .95 : 0) * ly, 0, s * N.as + (s > 0 ? -.85 : .95) * ly); R('fore' + k, N.fo + (s < 0 ? .6 : 0) * ly + sw * .5 + .04 * sh * out, s * .1, 0); R('hand' + k, N.ha + tw * 2 + .04 * sh * out, s * (-.1 - .5 * N.gr), s * .15); B['fore' + k].quaternion.multiply(q0.setFromAxisAngle(AXF[k], -s * N.pr * .35)); B['hand' + k].quaternion.multiply(q0.setFromAxisAngle(AXH[k], -s * N.pr * .65)); ['f1', 'f2', 'f3'].forEach((f, i) => { const c = N.fi + .09 * wob(T * 1.1, i + s * 4) * id; const sp = (i - 1) * s * (.4 * max(0, -N.fi) + .42 * N.gr); R(f + 'a' + k, c, sp * .75, sp * .66); R(f + 'b' + k, (c > 0 ? c * 2.8 : c * 1.3) + .1 + .25 * N.gr); });
      if (ly > .01) for (let n = 0; n < 5; n++) { B['arm' + k].updateWorldMatrix(true, true); let lo = 9; for (const f of ['f1', 'f2', 'f3']) lo = min(lo, x.group.worldToLocal(B[f + 'b' + k].localToWorld(v.set(0, -.1, .03))).y); const need = .055 - lo; if (need < .003) break; B['fore' + k].rotation.x -= min(.5, need / .4); } }   // มือไม่จมพื้น
    /* ขา */
    if ((st.tap -= dt) < 0) { st.tap = 2.5 + Math.random() * 4; st.tt = 0; } st.tt += dt; const tap = hump(0, .1, .14, .24, st.tt) + hump(.3, .4, .44, .54, st.tt);
    LG.forEach((g, i) => { for (let pass = 0, up = 0; pass < 2; pass++) {
      const q = (ph + i * .5) % 1, fa = foot(q), fb = footR(q), f = Object.fromEntries(Object.keys(fb).map(k => [k, mix(fa[k], fb[k], rk)])), sz = i ? -.17 : .15, S = { z: sz + P.footL[2] - .02, y: 0, pitch: 0, meta: .42, curl: 0 }, k = wk, z = mix(mix(S.z, f.z + .05, k), hx.position.z + (i ? .26 : .4), tuck), y = mix(mix(0, f.y, k) + max(0, hop - .16), hx.position.y - g.h - (i ? .78 : .66), tuck) + up, lz = i ? .62 : .2, pitch = mix(f.pitch * k + .7 * hump(T0 - .06, T0 + .04, T0 + .1, T0 + .25, r) * lp, -.75, tuck), meta = mix(mix(S.meta + (i ? .13 : -.02) + .12 * inh - .1 * out, f.meta, k), .35, tuck) * (1 - ly) + 1.36 * ly, fx = mix(mix(g.x * 1.02, g.s * .105, k), i ? .3 : .5, ly);
      // ข้อเท้าจากจุดวางเท้า แล้วแก้สองท่อน
      v.set(fx, g.h + y, mix(z, lz, ly)); hx.worldToLocal(x.group.localToWorld(v)); const dx = v.x - g.hip.x, ab = atan2(dx - g.s * .04, -(v.y - g.hip.y)); const Hx = hx.rotation.x, mt = meta - Hx * 0; /**/ const cy = v.y + g.lc * cos(mt + Hx) , cz = v.z - g.lc * sin(mt + Hx) , vy = (cy - g.hip.y) / cos(ab), vz = cz - g.hip.z, d = min(hypot(vy, vz), (g.la + g.lb) * .995), dir = atan2(vz, -vy);
      const A = acos(clamp((g.la * g.la + d * d - g.lb * g.lb) / (2 * g.la * d), -1, 1)), K = acos(clamp((g.la * g.la + g.lb * g.lb - d * d) / (2 * g.la * g.lb), -1, 1)), t1 = dir + A, t2 = t1 - (PI - K), t3 = mt + Hx;
      const r1 = -(t1 - g.aa), r2 = -(t2 - g.ab), r3 = -(t3 - g.ac); B['thigh' + g.L].rotation.set(r1, 0, ab, 'ZXY'); R('shin' + g.L, r2 - r1); R('meta' + g.L, r3 - r2);
      B['meta' + g.L].updateWorldMatrix(true, false); B['meta' + g.L].getWorldQuaternion(q0); x.group.getWorldQuaternion(q1); q1.multiply(new THREE.Quaternion().setFromEuler(e0.set(pitch, g.s * .1, 0, 'YXZ'))); B['foot' + g.L].quaternion.copy(q0.invert().multiply(q1));
      const cu = f.curl * k, air = max(f.air * k, tuck); for (const n of ['t3', 't4']) { R(n + 'a' + g.L, cu * (cu < 0 ? .95 : .6), n === 't4' ? g.s * -.12 * air : 0); R(n + 'b' + g.L, max(cu, 0) * 1.1 + (cu < 0 ? cu * .05 : 0)); } R('t2a' + g.L, .25 * air - .16 * ro * out - (i ? 0 : tap * .28 * id)); R('t2b' + g.L, .3 * air - (i ? 0 : tap * .35 * id)); R('t1a' + g.L, .3 * air);
      if (!pass) { B['foot' + g.L].updateMatrixWorld(true); let lo = 9; for (const [n, q] of g.tip) lo = min(lo, x.group.worldToLocal(B[n].localToWorld(v.copy(q))).y); up = max(0, .012 - lo); if (up < 1e-4) break; } }
    });
  }
  function go(n) { if (n === 'lie' ? false : W0.lie > .3 && n !== 'stand') { st.mode = 'stand'; st.q = n; return; } st.q = ''; if (ONE[n]) { if (ONE[st.mode]) return; st.back = st.mode === 'sniff' || st.mode === 'lie' ? 'stand' : st.mode; st.rt = 0; if (st.on) st.on(n); } st.mode = n; st.gt = 9; }
  return { st, update, go, out };
  function out() { const r = st.rt; return { speed: SPEED * st.w.walk + RSTR / RPER * st.w.run + 3 * hump(T0 - .02, T0 + .06, T1 - .08, T1, r) * st.w.leap, ph: st.ph }; }
}
