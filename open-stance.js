// ท่าทางของบอสชุดใหม่ในเกม: แปลงสถานะการต่อสู้เป็นท่าขยับทั้งตัว
const { sin, cos, max, min, abs, PI } = Math, sm = (a, b, v) => { const t = min(max((v - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };
export const LEAP = { air: .74, at: .08 }, HOP = { air: .46 };
// วิ่งเข้าประชิดแล้วหมุนทั้งตัว เหวี่ยงหางฟาดรอบตัว: 0 ง้าง → วิ่ง → บิดตัวสวน → หมุนรอบ → ตั้งหลัก
export const SPIN = { pre: .55, load: .34, turn: .84, end: .8 };
const adiff = (a, b) => { let d = (b - a) % (2 * PI); if (d > PI) d -= 2 * PI; if (d < -PI) d += 2 * PI; return d; };
export function spinMove(f, dt, o) {
  const { p, D, a, A, run, ground, blocked } = o, r = { v: 0, w: 0, low: 0, jaw: 0, over: false }; if (f.t <= dt * 1.01 || f.sp > f.t) f.sp = 0; const da = adiff(f.yaw, a), aim = m => max(-m, min(m, da * 2.2));
  if (!f.sp) { r.low = sm(0, .4, f.t); if (f.t < SPIN.pre) { r.w = aim(1.6); if (Math.random() < dt * 14) o.dust(f.yaw + PI, sin(f.yaw + PI) * A, cos(f.yaw + PI) * A); return r; }
    r.v = run; r.w = aim(.9); r.jaw = .55; const x = p.x + sin(f.yaw) * 1.9 * A, z = p.z + cos(f.yaw) * 1.9 * A; if (D < 2.35 * A + .22 * f.v || f.t > 2.9 || blocked(x, z) || abs(ground(x, z) - p.y) > 2.2) { f.sp = f.t; f.sg = da > 0 ? -1 : 1; f.sw = 0; o.start(); } return r; }
  const t = f.t - f.sp, L = SPIN.load, T = SPIN.turn, k = (t - L) / T; r.v = max(0, 5 * (1 - t / (L + .3)));
  if (t < L) { r.w = -f.sg * 1.9 * sin(t / L * PI); r.low = .5; }
  else if (k < 1) { r.w = f.sg * (2 * PI + .42) * PI / 2 / T * sin(k * PI); r.jaw = .7; if (!f.sw) { f.sw = 1; o.whoosh(); } const R1 = 3.5 * A, ta = f.yaw + PI - f.sg * .35, tx = cos(ta) * f.sg, tz = -sin(ta) * f.sg; for (let i = Math.random() < dt * 60 ? 2 : 0; i--;) { const m = (.5 + .45 * Math.random()) * R1; o.dust(ta + f.sg * PI / 2, sin(ta) * m, cos(ta) * m); }
    if (k > .1 && k < .93) for (const d of o.DN) { const e = o.P(d), ex = e.x - p.x, ez = e.z - p.z, q = Math.hypot(ex, ez) || 1; if (q > R1 + .3 || e.y - p.y > 2 || abs(adiff(ta, Math.atan2(ex, ez))) > .3 + abs(r.w) * dt * .6) continue; o.hit(d, tx * .55 + ex / q * .85, tz * .55 + ez / q * .85); } }
  else { r.low = .25 * (1 - sm(L + T, L + T + SPIN.end, t)); if (t > L + T + SPIN.end) r.over = true; }
  return r;
}
export function poseAct(b, C, f, dt, isle) {
  const x = C.x ||= {}, base = b.K.b, s = f.st, t = f.t, mv = b.mv; for (const k in x) x[k] = 0; C.mode = null; C.pk = undefined;
  let op = null, fl = 0; const bump = (a, b, c, d) => sm(a, b, t) * (1 - sm(c, d, t)), leg = (f.leg = f.leg || 1) > 0 ? 'fl' : 'fr', side = f.leg;
  const hop = (t0, L, H) => { if (t > t0 && t < t0 + L) { const a = sin((t - t0) / L * PI); x.y = H * a; x.air = sm(0, .5, a); } C.kn = max(C.kn, .8 * bump(t0 + L - .03, t0 + L + .06, t0 + L + .1, t0 + L + .42)); };
  const windup = (m, u) => {
    if (m === 'stomp' || m === 'club') { x[leg] = .52 * sm(0, .6, u); x.rl = .16 * side * sm(0, .6, u); fl = .4; }
    else if (m === 'charge') { op = u > .4 ? 1 : null; if (base === 't') { C.mode = 'paw'; C.pk = min(1, u); } else { const q = t * 5.2; x.paw = .7 * sin(q); x[sin(q / 2) > 0 ? 'fl' : 'fr'] = .2 * max(0, sin(q)); x.sn = .2; } }
    else if (m === 'leap') { x.sit = .42 * sm(0, .7, u); x.sn = .2 * u; op = .6 * u; }
    else if (m === 'volley') { op = .8; fl = .4; }
    else if (m === 'spin') { x.ny = -.5 * (f.sg || 1) * sm(0, .5, u); x.sit = .2 * sm(0, .6, u); op = .6; }
    else if (m === 'swing') x.ny = -.7 * (f.sg || 1) * sm(0, .5, u);
    else if (m === 'wrath') { op = 1; fl = 1; x.arm = 1 + .4 * sin(t * 9); if (base === 't') C.mode = 'rear'; } };
  if (s === 'idle') { const u = t % 24; if (f.v < .4) { if (u < 7) { if (base === 'r') { x.sn = 1.2 * sm(.5, 2, u) * (1 - sm(5.4, 6.8, u)); x.ny = .3 * sin(t * 1.3); } else C.mode = u < 6 ? 'eat' : null; } else { x.ny = .8 * sin(t * .9); if (base === 't') C.mode = 'alert'; } } else x.ny = .4 * sin(t * .8); }
  else if (s === 'warn') windup(f.mv, t / f.wt);
  else if (s === 'aim') windup('charge', t / 1.1);
  else if (s === 'charge' || s === 'rush') { op = 1; fl = .6; x.arm = .8; x.rl = -.12 * f.w; }
  else if (s === 'spin') { if (!f.sp) { op = 1; fl = .5; x.arm = .7; x.rl = -.12 * f.w; } else { const q = t - f.sp, L = SPIN.load, k = sm(L, L + .12, q) * (1 - sm(L + SPIN.turn - .15, L + SPIN.turn + .3, q)), l = sm(0, L * .7, q) * (1 - sm(L, L + .15, q)); x.ny = -.75 * f.sg * l + .45 * f.sg * k; x.sit = .28 * l; x.rl = -.13 * f.sg * k + .08 * f.sg * l; x.arm = k; op = .5 + .5 * k; fl = .5 * k; C.kn = max(C.kn, .55 * sm(L + SPIN.turn - .05, L + SPIN.turn + .1, q) * (1 - sm(L + SPIN.turn + .15, L + SPIN.turn + .6, q))); } }
  else if (s === 'stomp' || s === 'club') { const h = isle ? .62 : .12, up = isle ? sm(.05, .42, t) : 1, d = 1 - sm(h - .1, h, t); x[leg] = .52 * up * d; x.rl = .16 * side * up * d; C.kn = max(C.kn, .5 * bump(h, h + .07, h + .1, h + .4)); }
  else if (s === 'leap') { hop(LEAP.at, LEAP.air, .82); if (t < LEAP.at + LEAP.air) { x.arm = 1; op = 1; fl = 1; } }
  else if (s === 'dodge') { hop(.1, HOP.air, .42); C.kn = max(C.kn, .7 * bump(0, .08, .09, .16)); x.rl = .75 * f.dg * bump(.08, .2, .42, .62); x.ny = -.6 * f.dg * bump(.1, .3, .7, 1); x.arm = bump(.05, .2, .5, .7); op = t < .7 ? 1 : null; fl = .7; }
  else if (s === 'rage' || s === 'roar') { const u = bump(.1, .6, 2.6, 3.3); op = u > .1 ? 1 : null; fl = u; x.arm = u * (1 + .4 * sin(t * 9)); if (base === 't' && t < 2.8) C.mode = 'rear'; if (t > 2.6) x[leg] = .4 * bump(2.6, 2.9, 2.95, 3.1); C.h += .35 * u; C.hs += .16 * sin(t * 6) * u; }
  else if (s === 'taunt') { const u = bump(.1, .5, 1.6, 2.2); op = 1; fl = .8 * u; x.arm = u * (1 + .4 * sin(t * 9)); C.h += .4 * u; C.hs += .25 * sin(t * 6) * u; C.jaw = max(C.jaw, u * (.5 + .4 * sin(t * 13))); if (base === 't') C.mode = 'rear'; }
  else if (s === 'fire' || s === 'volley') { op = .8; fl = .5; }
  else if (s === 'wrath') { op = 1; fl = 1; x.arm = f.wk === 'laser' ? .5 : 1 + .4 * sin(t * 9); if (base === 't' && f.wk !== 'laser' && t < 2) C.mode = 'rear'; }
  else if (s === 'tired') { const u = sm(0, .6, t); x.sit = (f.long ? .55 : .22) * u; x.sn = (f.long ? .3 : .1) * u; x.y = .012 * sin(t * 6); x.shut = f.long ? .3 : 0; if (base !== 'r' && f.long) C.mode = 'sit'; }
  else if (s === 'sleep') { C.kn = .1; x.shut = sm(.6, 1.6, t); op = 0; if (base === 'r') { x.sit = .88 * sm(.1, 1.4, t); x.sn = .75 * sm(.8, 2, t) + .03 * sin(t * 1.6); } else { C.mode = base === 't' ? 'sleep' : 'sit'; if (base === 'f') x.sn = 1.05 * sm(.8, 2.2, t); } }
  else if (s === 'down') { const u = bump(.6, 1, 3.6, 4.4), a = max(0, t - .6), l = sm(.02, .6, t) ** 1.5 * (1 - .07 * Math.exp(-5 * a) * abs(sin(9 * a))) * (1 - sm(4.1, 5.3, t)); x.lie = l; x.lhd = sm(.35, .95, t) * (1 - sm(3.7, 4.6, t)) * (1 - .35 * u * max(0, sin(t * 5))); if (base === 't' && t < 4.1) C.mode = 'sleep'; op = .25; x.shut = 0; x.fl = .3 * u * max(0, sin(t * 9)); x.fr = .3 * u * max(0, -sin(t * 9)); C.hs += .5 * sin(t * 6) * u; C.jaw = max(C.jaw, .5 * u); }
  else if (s === 'beat') { /* เข่าทรุด อกกระแทก แล้วคอกับหัวค่อยทิ้งน้ำหนักลง */ const a = max(0, t - 2.35), b2 = max(0, t - 3.1); x.lie = .28 * sm(.7, 1.3, t) + .72 * sm(1.5, 2.35, t) ** 1.7 - .06 * Math.exp(-5 * a) * abs(sin(9 * a)); x.lhd = sm(2.2, 3.1, t) ** 1.6 - .10 * Math.exp(-5 * b2) * abs(sin(8 * b2)); if (base === 't' && t > 1.2) C.mode = 'sleep'; op = .4 * (1 - sm(1.6, 3.4, t)); x.shut = sm(3.2, 4.6, t); x.arm = .6 * bump(.1, .4, 1.6, 2.4); }
  else if (f.v > 6) { fl = .35; x.rl = -.14 * f.w; const q = (t % 1.9) / 1.9; C.jaw = max(C.jaw, .18 + .7 * sm(.45, .62, q) * (1 - sm(.7, .76, q))); C.low = max(C.low, .2); }
  if (s === 'hurt') op = .5; mv.op = op; mv.fl = fl; mv.rage = f.an > 0 ? 1 : 0; void dt; void abs;
}
