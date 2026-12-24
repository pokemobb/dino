// เสียงพื้นหลังประจำฉากตอนเดินทาง: สังเคราะห์ด้วยโค้ดทั้งหมด (ไม่มีไฟล์เสียงจากที่อื่น) เปลี่ยนไล่ตามระยะที่เดิน
const { sin, cos, PI, exp, abs, min, max, random, floor, sqrt, tanh } = Math, TAU = 2 * PI, rr = (a, b) => a + random() * (b - a);
const sm = (a, b, v) => { const k = min(1, max(0, (v - a) / (b - a))); return k * k * (3 - 2 * k); };
const level = (b, r) => { let m = 0, e = 0; for (const v of b) m += v; m /= b.length; for (let i = 0; i < b.length; i++) { b[i] -= m; e += b[i] * b[i]; } const g = r / (sqrt(e / b.length) + 1e-9); for (let i = 0; i < b.length; i++) b[i] = tanh(b[i] * g * 1.1) / 1.1; return b; };
const peak = (b, p) => { let m = 1e-9; for (const v of b) m = max(m, abs(v)); const n = min(120, b.length >> 1); for (let i = 0; i < b.length; i++) b[i] *= p / m * min(1, i / n, (b.length - 1 - i) / n); return b; };
export function makers(SR) {
  // วนต่อเนื่องไม่มีรอยต่อ: ทำยาวเกินไว้ 1.5 วินาทีแล้วไล่ทับหัวท้าย
  const loop = (D, f, r) => { const n = SR * D, x = SR * 1.5 | 0, o = new Float32Array(n + x); f(o, i => i / n); const q = new Float32Array(n); for (let i = 0; i < n; i++) q[i] = i < x ? o[i] * sqrt(i / x) + o[n + i] * sqrt(1 - i / x) : o[i]; return level(q, r); };
  const lp = fc => { const k = 1 - exp(-TAU * fc / SR); let y = 0; return x => y += (x - y) * k; }, N = () => random() * 2 - 1, W = (p, n, ph) => .5 + .5 * sin(TAU * (n * p) + ph);
  const osc = (d, f, e, h = [1]) => { const n = SR * d | 0, o = new Float32Array(n); let p = 0; for (let i = 0; i < n; i++) { const k = i / n; p += f(k, i / SR) / SR; let s = 0; for (let j = 0; j < h.length; j++) s += h[j] * sin(TAU * p * (j + 1)); o[i] = s * e(k, i / SR); } return o; };
  const cat = (...L) => { const n = max(...L.map(([t, b]) => (t * SR | 0) + b.length)), o = new Float32Array(n); for (const [t, b, g = 1] of L) { const a = t * SR | 0; for (let i = 0; i < b.length; i++) o[a + i] += b[i] * g; } return o; }, bell = k => sin(PI * min(1, k)) ** 1.2;
  const ONE = {
    bird: () => { const f = rr(2500, 3900), n = 2 + random() * 5 | 0, L = []; let t = 0; const up = random() < .5, w = rr(.07, .13); for (let i = 0; i < n; i++) { const a = f * rr(.9, 1.12), b = a * (up ? rr(1.12, 1.35) : rr(.72, .9)); L.push([t, osc(w, k => a + (b - a) * k + 90 * sin(k * 28), bell), rr(.6, 1)]); t += w + rr(.03, .09); } return peak(cat(...L), .5); },
    warble: () => { const f = rr(1700, 2500); return peak(osc(rr(.7, 1.1), (k, t) => f * (1 + .16 * sin(TAU * 11 * t) + .2 * sin(PI * k)), k => bell(k) * (.6 + .4 * sin(k * 60)), [1, .12]), .42); },
    bee: () => { const f = rr(165, 215), d = rr(2, 3.4); return peak(osc(d, (k, t) => f * (1.08 - .14 * k + .03 * sin(TAU * 5.3 * t)), k => bell(k) ** 1.6, [1, .6, .45, .3, .2, .12]), .4); },
    knock: () => { const L = [], n = 7 + random() * 5 | 0; for (let i = 0; i < n; i++) L.push([i * .062, osc(.05, k => 900 - 380 * k, k => exp(-k * 7), [1, .5, .25]), .6 + .4 * sin(PI * i / n)]); return peak(cat(...L), .5); },
    creak: () => { const n = SR * rr(.7, 1.2) | 0, o = new Float32Array(n), f0 = rr(26, 40); let p = 0, y1 = 0, y2 = 0, z1 = 0, z2 = 0; for (let i = 0; i < n; i++) { const k = i / n; p += f0 * (1 + .9 * sin(PI * k)) / SR; let x = 0; if (p > 1) { p -= 1; x = rr(.5, 1); } const r = .985, a = 2 * r * cos(TAU * 520 / SR), b = 2 * r * cos(TAU * 1150 / SR), y = x + a * y1 - r * r * y2, z = x + b * z1 - r * r * z2; y2 = y1; y1 = y; z2 = z1; z1 = z; o[i] = (y + .5 * z) * bell(k); } return peak(o, .45); },
    drip: () => { const f = rr(620, 1500), one = g => osc(.09, k => f * (.82 + .75 * k), k => min(1, k * 14) * exp(-k * 5)); return peak(random() < .4 ? cat([0, one()], [rr(.12, .3), one(), .5]) : one(), .5); },
    chime: () => { const S = [523.25, 587.33, 659.26, 783.99, 880, 1046.5], f = S[random() * 6 | 0] * (random() < .5 ? 2 : 1); return peak(cat(...[[1, 1], [2.76, .35], [5.4, .12], [1.003, .5]].map(([m, g]) => [0, osc(2.6 / sqrt(m), () => f * m, k => min(1, k * 60) * exp(-k * 5.5)), g])), .34); },
    gull: () => { const f = rr(1050, 1350), n = 2 + random() * 3 | 0, L = []; let t = 0; for (let i = 0; i < n; i++) { const d = rr(.24, .42), q = f * (1 - i * .035); L.push([t, osc(d, (k, u) => q * (.78 + .42 * sin(PI * min(1, k * 1.5)) - .25 * k + .012 * sin(TAU * 34 * u)), bell, [1, .7, .42, .2]), 1 - i * .14]); t += d + rr(.06, .16); } return peak(cat(...L), .42); },
    hoot: () => { const f = rr(330, 390), one = d => osc(d, k => f * (1 + .05 * sin(PI * k)), bell, [1, .12]); return peak(cat([0, one(.22)], [.42, one(.18), .8], [.72, one(.6)]), .5); },
    twinkle: () => { const S = [1046.5, 1174.7, 1318.5, 1568, 1760, 2093], L = []; for (let i = 0; i < 4; i++) { const f = S[random() * 6 | 0]; L.push([i * rr(.09, .16), osc(1.1, () => f, k => min(1, k * 40) * exp(-k * 6), [1, .18]), rr(.4, 1)]); } return peak(cat(...L), .3); },
  };
  return { ONE };
}
// เสียงอัดจริงประจำฉาก (CC0 ดู snd/CREDITS.txt): ชื่อไฟล์ snd/bg-*.m4a กับความยาวหนึ่งรอบเป็นวินาที
export const BG = { meadow: 36, burrow: 36, tree: 40, fall: 34, cave: 40, stream: 36, beach: 44, night: 40 };
// แต่ละฉากมีเสียงของตัวเองล้วน ๆ ไล่ทับกันเฉพาะช่วงรอยต่อ ป่าเดิมได้ยินแค่ที่บ้านกับช่วงแรกของทาง
export const mix = s => { const b = (a, wa, z, wz) => sm(a - wa, a + wa, s) * (1 - sm(z - wz, z + wz, s));
  const meadow = b(23, 5, 58, 2.5), burrow = b(58, 2.5, 71, 2.5), tree = b(71, 2.5, 104, 6), fall = b(106, 8, 145, 5), cave = b(146, 5, 194, 5) * (1 - .6 * sm(165, 171, s)), stream = b(168, 4, 197, 5), beach = b(197, 6, 229, 6), night = b(230, 6, 279, 5), tun = b(258, 3, 276, 3);
  return { loop: { meadow, burrow, tree, fall, cave, stream, beach, night },
    one: { creak: [.2 * tree, 5, 12], chime: [.17 * b(146, 5, 190, 6) + .06 * burrow, 3, 7], twinkle: [.14 * tun + .05 * night, 2.2, 5] },
    bed: 1 - sm(18, 28, s) * (1 - sm(274, 284, s)) }; };
