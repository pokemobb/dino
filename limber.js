// ข้อต่อมีชีวิต: ท่าย่อยตอนยืน (กางขา หมอบชวนเล่น บิดตัวเหลียวหลัง ถ่ายน้ำหนัก ยกเท้า ยืดตัว ก้มส่อง)
// กับการเอี้ยวตัวตอนเลี้ยว — ให้ค่ากลาง ๆ แล้วแต่ละตัวเอาไปบวกกับโครงกระดูกของตัวเอง
const { sin, cos, PI, exp, min, max, abs } = Math, cl = (v, a, b) => min(max(v, a), b);
const h = (a, b, c, d, t) => { const e = (p, q) => { const k = cl((t - p) / (q - p), 0, 1); return k * k * (3 - 2 * k); }; return e(a, b) * (1 - e(c, d)); };
// st กางขา  cr ย่อตัว  fw โยกหน้าหลัง  lx ถ่ายน้ำหนักซ้ายขวา  hy หมุนสะโพก  tw บิดอก  ny คอหัน  np คอก้ม  hp หัวก้ม  hr เอียงหัว  pt ตัวก้ม  ar งอหลัง  up ยกเท้า(+ซ้าย -ขวา)  tl ยกหาง  ty หางเบน  wg กระดิกหาง  am กางแขน
const Z = { st: 0, cr: 0, fw: 0, lx: 0, hy: 0, tw: 0, ny: 0, np: 0, hp: 0, hr: 0, pt: 0, ar: 0, up: 0, tl: 0, ty: 0, wg: 0, am: 0 }, K = Object.keys(Z);
const G = {
  wide: [2.9, (t, s) => { const k = h(0, .5, 2.2, 2.9, t), q = sin((t - .4) * 7) * h(.4, .8, 1.8, 2.3, t); return { st: k, cr: .75 * k, pt: .06 * k, hy: .13 * q, tw: -.14 * q, lx: .05 * q, ty: -.4 * q, np: -.08 * k, hr: .1 * q, am: .6 * k, wg: .5 * k }; }],
  bow: [3.1, (t, s) => { const k = h(0, .55, 2.3, 3, t), b = max(0, sin((t - .7) * 6.5)) * h(.6, .9, 2, 2.4, t); return { st: .8 * k, cr: k * (.7 - .35 * b), pt: .3 * k, fw: -.07 * k, np: -.16 * k, hp: -.2 * k, tl: .3 * k, wg: k, am: .5 * k, hr: .12 * s * k }; }],
  back: [4.2, (t, s) => { const k = h(0, .95, 2.7, 3.9, t), n = h(.1, 1.1, 2.3, 3.4, t); return { hy: .1 * s * k, tw: .42 * s * k, ny: .72 * s * n, np: .04 * n, hr: -.1 * s * n, lx: .05 * s * k, ty: .55 * s * k, st: .35 * k, ar: .03 * k }; }],
  shift: [4, (t, s) => { const q = sin(t / 4 * 2 * PI) * s, k = h(0, .5, 3.4, 4, t); return { lx: .085 * q * k, hy: .07 * q * k, tw: -.12 * q * k, ny: .1 * q * k, hr: -.09 * q * k, up: -q * k * .5, ty: -.25 * q * k, st: .25 * k }; }],
  paw: [2.7, (t, s) => { const k = h(.1, .5, 2, 2.6, t), w = sin(t * 13) * h(.6, .8, 1.5, 1.8, t); return { lx: -.075 * s * k, up: s * k * (1 + .22 * w), hr: .1 * s * k, np: .1 * k, hp: .12 * k, hy: .06 * s * k, ty: .3 * s * k, am: .3 * k }; }],
  reach: [3.9, (t, s) => { const a = h(0, .8, 1.3, 1.9, t), b = h(1.5, 2.2, 2.9, 3.8, t); return { fw: -.1 * a + .1 * b, pt: .14 * a - .12 * b, ar: -.09 * a + .07 * b, np: .12 * a - .26 * b, hp: -.12 * a - .16 * b, cr: .55 * a, st: .4 * a, tl: .28 * a - .1 * b, am: .8 * a + .25 * b }; }],
  prowl: [4.6, (t, s) => { const k = h(0, .8, 3.6, 4.5, t), q = sin((t - .6) * 2.1) * k * s; return { cr: .6 * k, pt: .2 * k, np: .3 * k, hp: -.18 * k, ny: .4 * q, tw: .13 * q, hy: -.05 * q, lx: .05 * q, ty: -.3 * q, st: .3 * k }; }],
};
const NAMES = Object.keys(G), QUIET = ['shift', 'wide', 'paw'];
// สีหน้า: sm ยิ้ม sq หรี่ตา br คิ้ว(+เข้ม -กังวล) pu ม่านตา jw ปาก rl เอียงหัว
const F0 = { sm: 0, sq: 0, br: 0, pu: 0, jw: 0, rl: 0 }, FK = Object.keys(F0), FC = [{}, { sm: .9, sq: .28, jw: .25 }, { br: -.35, pu: .12, rl: .16 }, { sm: 1, sq: .45, jw: .5 }, { pu: .16, jw: .3, br: -.2 }, { br: .28, sq: .22, jw: -.2 }, { sq: .5, br: -.25, sm: .25, jw: -.2 }, { sm: .5, rl: -.18, pu: .08 }];
export function createLimber(gap = 5, seed = 0) {
  const o = { ...Z }, v = { ...Z }, f = { ...F0 }, s = { n: '', t: 0, d: 1, wait: gap * (.5 + seed), last: '', yr: 0, y0: null, vy: 0, ft: 2 + seed, fi: 0, k: 0, gait: 0, gt: 3 + 4 * seed, pl: 0, sn: 0, pv: 0, sv: 0 };
  return { o, f, s, play(n, d = 1) { if (G[n]) { s.n = n; s.t = 0; s.d = d; } },
    // idle 0..1 ยืนเฉย, busy กำลังคุย, yaw ทิศตัวจริง
    step(dt, { idle = 0, busy = false, yaw = 0, calm = 1, walk = 0 }) {
      // จังหวะเดิน: ปกติ / ร่าเริงยกเท้าสูง (pl) / ย่องตัวต่ำ (sn) สลับเองระหว่างทาง
      if (walk > .5 && (s.gt -= dt) < 0) { const r = Math.random(); s.gait = s.force ?? (s.gait ? 0 : r < .62 ? 1 : 2); s.gt = s.gait === 2 ? 3 + Math.random() * 2 : 4 + Math.random() * 4; }
      for (const [a, b, i] of [['pl', 'pv', 1], ['sn', 'sv', 2]]) { const to = s.gait === i ? walk : 0; s[b] += ((to - s[a]) * 20 - 9 * s[b]) * dt; s[a] = cl(s[a] + s[b] * dt, 0, 1); }
      if (s.y0 === null) s.y0 = yaw; const dy = Math.atan2(sin(yaw - s.y0), cos(yaw - s.y0)); s.y0 = yaw; const w = cl(abs(dy) > .6 ? 0 : dy / max(dt, .004), -2.6, 2.6); s.vy += (w - s.vy) * (1 - exp(-dt * 7)); s.yr += (s.vy - s.yr) * (1 - exp(-dt * 7));
      const on = idle > .8; s.k += ((on ? 1 : 0) - s.k) * (1 - exp(-dt * (on ? 3 : 7)));
      if (s.n) { s.t += dt; if (s.t > G[s.n][0] || !on) { s.n = ''; s.wait = gap * (.55 + Math.random() * .8); } } else if (on && (s.wait -= dt) < 0) { const L = (busy ? QUIET : NAMES).filter(n => n !== s.last); s.n = s.last = L[Math.random() * L.length | 0]; s.t = 0; s.d = Math.random() < .5 ? -1 : 1; }
      const g = s.n ? G[s.n][1](s.t, s.d) : Z, W = 11, n = Math.ceil(dt / .012), e = dt / n;
      for (const k of K) { const to = (g[k] || 0) * s.k; for (let i = 0; i < n; i++) { v[k] += ((to - o[k]) * W * W - 2 * W * v[k]) * e; o[k] += v[k] * e; } }
      if ((s.ft -= dt) < 0) { s.ft = 1.8 + Math.random() * 2.6; s.fi = Math.random() * FC.length | 0; } const c = FC[s.fi], q = 1 - exp(-dt * 5); for (const k of FK) f[k] += ((c[k] || 0) * calm - f[k]) * q; return o; } };
}
