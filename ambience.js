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
    // เสียงทุ้มก้องไกลแบบปิดปาก เหมือนจระเข้กับคาสโซวารี สะท้อนหุบเขา
    boom: () => { const f = rr(52, 78), n = 1 + random() * 3 | 0, L = []; let t = 0; for (let i = 0; i < n; i++) { const d = rr(.9, 1.7), b = osc(d, (k, u) => f * (.82 + .3 * sin(PI * min(1, k * 1.3)) - .16 * k), (k, u) => bell(k) * (1 - .4 * (.5 + .5 * sin(TAU * 19 * u))), [1, .85, .6, .42, .3, .2, .12, .08]); L.push([t, b, 1 - i * .2], [t + .47, b, .26], [t + .92, b, .13]); t += d + rr(.25, .7); } return peak(cat(...L), .6); },
    // เทอโรซอร์: เสียงแหบสั้น ไม่ใช่นกนางนวล
    ptero: () => { const n = 1 + random() * 3 | 0, L = []; let t = 0; for (let i = 0; i < n; i++) { const d = rr(.32, .6), f = rr(300, 420), c = osc(d, (k, u) => f * (1.15 - .4 * k) * (1 + .10 * (random() - .5)), (k, u) => bell(k) * (.45 + .55 * abs(sin(TAU * 31 * u))), [.6, 1, .9, .7, .5, .32, .2]); L.push([t, c], [t + .38, c, .16]); t += d + rr(.12, .35); } return peak(cat(...L), .42); },
    // กบโบราณ: ครอกทุ้มเป็นพัลส์
    frog: () => { const f = rr(230, 420), n = 2 + random() * 4 | 0, L = []; for (let i = 0; i < n; i++) L.push([i * rr(.34, .42), osc(.2, () => f, (k, u) => bell(k) * max(0, sin(TAU * 38 * u)) ** 2, [1, .7, .9, .4, .2])]); return peak(cat(...L), .4); },
    // กิ่งใหญ่หักไกล ๆ
    crash: () => { const n = SR * 1.6 | 0, o = new Float32Array(n); let y = 0; for (let j = 0; j < 26; j++) { const a = (random() ** 1.6 * 1.3 * SR) | 0, g = rr(.2, 1), m = rr(200, 900); for (let i = 0; i < m && a + i < n; i++) o[a + i] += (random() * 2 - 1) * g * exp(-i / m * 5); } for (let i = 0; i < n; i++) { y += (o[i] - y) * .22; o[i] = y; } return peak(o, .5); },
  };
  return { ONE };
}
// พื้นเสียงสังเคราะห์ของฉากที่ไฟล์เดิมมีเสียงนกยุคปัจจุบันปน คำนวณทีละท่อนไม่ให้ภาพสะดุด (24 วินาทีต่อรอบ)
export const SYN = {};   // ทุกฉากใช้เสียงอัดจริง ฟังแล้วรู้ว่าอยู่ที่ไหน (bed ด้านล่างเก็บไว้เผื่อใช้)
export const LV = { meadow: 2.2, burrow: 1.6, tree: .6, fall: .85, cave: 1.6, stream: 1.3, beach: 1.25, night: 2 };   // ปรับแต่ละไฟล์ให้ดังใกล้กัน
const LOUD = { forest: .046, meadow: .043, tree: .047, beach: .086, night: .038 };
export async function bed(SR, kind) {
  const D = 24, n = SR * D, X = SR * 1.5 | 0, o = new Float32Array(n + X), lp = fc => { const k = 1 - exp(-TAU * fc / SR); let y = 0; return x => y += (x - y) * k; }, bpf = (fc, q) => { let lo = 0, b = 0; const w = 2 * sin(PI * fc / SR); return x => { lo += w * b; b += w * (x - lo - b / q); return b; }; }, slow = (p, a) => t => .5 + .5 * sin(TAU * t * p / D + a), N = () => random() * 2 - 1;
  const low = bpf(210, .8), mid = bpf(520, .7), leaf = bpf(3100, .6), air = lp(90), hum = bpf(1900, .9), g1 = slow(2, .4), g2 = slow(5, 2.1), g3 = slow(3, 4), wB = { forest: [.9, .8, .16], meadow: [.55, .8, .26], tree: [1.25, .7, .30], beach: [.7, .55, .05], night: [.6, .35, .07] }[kind];
  // จิ้งหรีดยักษ์ยุคจูราสสิก: เสียงบริสุทธิ์ 6.4 kHz เป็นพัลส์สั้น 16 มิลลิวินาที เว้นช่วงเหมือนตอบกัน
  const bugs = Array.from({ length: { forest: 3, meadow: 4, tree: 3, beach: 0, night: 7 }[kind] }, () => ({ f: 6400 * rr(.96, 1.04), r: rr(1.6, 3), a: rr(0, 9), g: rr(.25, 1), per: [2, 3, 4, 6][random() * 4 | 0], on: rr(.25, .6) })), bg = { forest: .016, meadow: .019, tree: .013, beach: 0, night: .044 }[kind], buzz = { forest: .010, meadow: .020, tree: .012, beach: 0, night: .010 }[kind];
  const W = kind === 'beach' ? [[4, 0, 1], [3, 2.3, .7], [5, 4.1, .5]] : [], s1 = bpf(420, .6), s2 = lp(130), s3 = bpf(2600, .5), drops = []; if (kind === 'forest' || kind === 'tree') for (let i = 0; i < 26; i++) drops.push([rr(0, D) * SR | 0, rr(700, 1900), rr(.03, .10)]);
  for (let i = 0; i < n + X; i++) { const t = i / SR, x = N(), a = .35 + .65 * g1(t) * (.5 + .5 * g2(t)), b = .3 + .7 * g3(t) * g2(t); let v = low(x) * wB[0] * a + mid(x) * wB[1] * .5 * a * b + leaf(x) * wB[2] * b * b + air(x) * .5;
    if (buzz) v += hum(x) * buzz * 9 * max(0, sin(TAU * 58 * t)) * g3(t); for (const q of bugs) { const u = (t / q.per + q.a) % 1; if (u < q.on) { const p = (t * q.r * 4) % 1 / (q.r * 4); if (p < .016) v += bg * q.g * sin(TAU * q.f * t) * sin(PI * p / .016) * sin(PI * u / q.on); } }
    for (const [c, ph, g] of W) { const u = (t * c / D + ph) % 1, sw = u < .32 ? (u / .32) ** 2.4 : exp(-(u - .32) * 5.2), fz = u < .3 ? 0 : exp(-(u - .3) * 3.4) * min(1, (u - .3) * 12); v += g * (s1(x) * sw * 1.5 + s2(x) * sw * 3.2 + s3(x) * fz * .34); }
    o[i] = v; if (i % 9000 === 8999) await new Promise(r => setTimeout(r, 12)); }
  for (const [a, f, g] of drops) for (let i = 0; i < 1900 && a + i < n; i++) o[a + i] += g * sin(TAU * f * (1 + .35 * i / 1900) * i / SR) * exp(-i / 330) * min(1, i / 30);
  const q = new Float32Array(n); for (let i = 0; i < n; i++) q[i] = i < X ? o[i] * sqrt(i / X) + o[n + i] * sqrt(1 - i / X) : o[i]; return level(q, LOUD[kind]);
}
// เสียงอัดจริงประจำฉาก (CC0 ดู snd/CREDITS.txt): ชื่อไฟล์ snd/bg-*.m4a กับความยาวหนึ่งรอบเป็นวินาที
export const BG = { desert: 28, snow: 40, swamp: 40, meadow: 36, burrow: 36, tree: 40, fall: 34, cave: 40, stream: 36, beach: 44, night: 40, shore: 40, lap: 36, lava: 32, pine: 40, reef: 40, deep: 40 };
// แต่ละฉากมีเสียงของตัวเองล้วน ๆ ไล่ทับกันเฉพาะช่วงรอยต่อ ป่าเดิมได้ยินแค่ที่บ้านกับช่วงแรกของทาง
export const mix = s => { const b = (a, wa, z, wz) => sm(a - wa, a + wa, s) * (1 - sm(z - wz, z + wz, s));
  const meadow = b(23, 5, 58, 2.5), burrow = b(58, 2.5, 71, 2.5), tree = b(71, 2.5, 104, 6), fall = b(106, 8, 145, 5), cave = b(146, 5, 194, 5) * (1 - .6 * sm(165, 171, s)), stream = b(168, 4, 197, 5), beach = b(197, 6, 229, 6), night = b(230, 6, 279, 5), tun = b(258, 3, 276, 3);
  const loop = { meadow, burrow, tree, fall, cave, stream, beach, night }; for (const k in loop) loop[k] *= LV[k];
  return { loop,
    one: { drip: [.2 * b(146, 5, 190, 6) + .06 * burrow, 2.5, 7] },   // นาน ๆ ที ไม่กลบเสียงฉาก
    bed: 1 - sm(18, 28, s) * (1 - sm(274, 284, s)) }; };
