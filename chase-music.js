// เพลงไล่ล่า แต่งและสังเคราะห์เองทั้งหมด: 150 จังหวะต่อนาที 8 ห้อง วนต่อกันสนิท
// แยกสามชั้น low = กลองใหญ่กับเครื่องสายกระชั้น, perc = กลองรัว, top = ทองเหลืองกับสายสูง เปิดเพิ่มตามความใกล้
const { sin, exp, min, max, PI, floor, pow, tanh, random } = Math, hz = m => 440 * pow(2, (m - 69) / 12), saw = p => 2 * (p - floor(p)) - 1;
export function* chaseMusic(SR) {
  const B = floor(SR * .4), Q = B / 4, N = B * 32, mk = () => new Float32Array(N), put = (o, at, i, v) => { o[(at + i) % N] += v; };
  const ROOT = [38, 38, 39, 38, 34, 36, 31 + 12 - 5, 33];   // เร เร มีแฟลต เร ทีแฟลต โด เร ลา
  const drum = (o, at, g, f, d = 7) => { let l = 0; at = floor(at); for (let i = 0, n = SR * .55; i < n; i++) { const t = i / SR; l += ((random() * 2 - 1) - l) * .2; put(o, at, i, g * (sin(2 * PI * (f * t + f * .045 * (1 - exp(-t * 30)))) * exp(-t * d) + .8 * l * exp(-t * 38))); } };
  const tick = (o, at, g, d = 45, c = .55) => { let l = 0; at = floor(at); for (let i = 0, n = SR * .14; i < n; i++) { const t = i / SR, x = random() * 2 - 1; l += (x - l) * c; put(o, at, i, g * (x - l) * exp(-t * d) * min(1, t * 900)); } };
  const string = (o, at, m, g, len, cut = .3) => { const f = hz(m); let l = 0, l2 = 0; at = floor(at); for (let i = 0, n = SR * len; i < n; i++) { const t = i / SR, x = saw(f * t) + saw(f * 1.006 * t + .3) + saw(f * .994 * t + .6), e = min(1, t * 160) * exp(-t * 9) * min(1, (n - i) / 200); l += (x - l) * cut * (.35 + .65 * exp(-t * 14)); l2 += (l - l2) * .55; put(o, at, i, g * l2 * e); } };
  const brass = (o, at, m, g, len, swell) => { const f = hz(m); let l = 0, l2 = 0; at = floor(at); for (let i = 0, n = SR * len; i < n; i++) { const t = i / SR, k = t / len, v = 1 + .004 * sin(2 * PI * 5.5 * t) * min(1, t * 3), x = saw(f * v * t) + saw(f * 1.004 * t + .4) + saw(f * .996 * t + .7), e = (swell ? .35 + .65 * k * k : exp(-t * 2.2)) * min(1, t * 45) * min(1, (n - i) / (SR * .05)); l += (x - l) * (.07 + .26 * e); l2 += (l - l2) * .5; put(o, at, i, g * tanh(l2 * .9) * e); } };
  // ชั้นล่าง: เครื่องสายสิบหกพยางค์ เน้น 3-3-3-3-2-2 กับกลองใหญ่
  const low = mk(), FIG = [0, 0, 7, 0, 0, 7, 0, 0, 7, 0, 0, 7, 0, 7, 8, 7], ACC = [1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 1, 0];
  for (let b = 0; b < 8; b++) { for (let s = 0; s < 16; s++) { const at = (b * 16 + s) * Q, g = ACC[s] ? .34 : .17; string(low, at, ROOT[b] + 12 + FIG[s], g, .13); string(low, at, ROOT[b] + FIG[s], g * 1.1, .15, .2); } if (b % 4 === 3) yield; }
  for (let b = 0; b < 8; b++) { for (const [s, g] of [[0, 1], [3, .62], [6, .8], [9, .6], [12, .9], [14, .7]]) drum(low, (b * 16 + s) * Q, g * .8, 54, 6); if (b % 4 === 0) drum(low, b * 16 * Q, .7, 41, 3.2); }
  yield;
  // ชั้นกลองรัว: ทอมไล่เสียง ไม้เคาะ และรัวส่งท้ายห้องที่ 4 กับ 8
  const perc = mk();
  for (let b = 0; b < 8; b++) { const fill = b % 4 === 3; for (let s = 0; s < 16; s++) { const at = (b * 16 + s) * Q; tick(perc, at, s % 4 === 2 ? .34 : .16); if (s === 4 || s === 12) { tick(perc, at, .75, 17, .3); drum(perc, at, .35, 170, 16); } if (fill && s >= 8) drum(perc, at, .4 + .05 * (s - 8), 165 - 10 * (s - 8), 11); else if ([2, 5, 7, 10, 11, 15].includes(s)) drum(perc, at, .34, s % 2 ? 118 : 96, 12); } if (fill) for (let s = 0; s < 8; s++) tick(perc, (b * 16 + 12 + s / 2) * Q, .25 + .07 * s, 26, .3); }
  yield;
  // ชั้นบน: ทำนองทองเหลือง คอร์ดกระแทก และสายสูงสั่นไต่ขึ้นก่อนวนรอบ
  const top = mk(), MEL = [[[62, 0, 6], [65, 6, 6], [64, 12, 4]], [[62, 0, 12], [57, 12, 4]], [[63, 0, 6], [67, 6, 6], [65, 12, 4]], [[62, 0, 16, 1]], [[65, 0, 6], [70, 6, 6], [69, 12, 4]], [[67, 0, 8], [64, 8, 8]], [[65, 0, 6], [62, 6, 6], [65, 12, 4]], [[64, 0, 8], [61, 8, 8, 1]]];
  for (let b = 0; b < 8; b++) { for (const [m, s, n, sw] of MEL[b]) { const at = (b * 16 + s) * Q, len = n * Q / SR * .96; brass(top, at, m, .30, len, sw); brass(top, at, m - 12, .26, len, sw); } const r = ROOT[b] + 12; for (const s of [0, 6]) for (const q of [0, 7, 12]) brass(top, (b * 16 + s) * Q, r + q, .15, .26, 0); if (b % 4 === 3) yield; }
  for (let i = 0; i < N; i++) { const t = i / SR, k = i / N % .5 * 2, tr = .55 + .45 * sin(2 * PI * 20 * i / (B * 2) * 1), h = b => hz(b); const m = i / N < .5 ? [74, 75] : [76, 77]; top[i] += .035 * (.25 + .75 * k * k) * tr * min(1, k * 40, (1 - k) * 60) * (sin(2 * PI * h(m[0]) * t) + sin(2 * PI * h(m[1]) * t) + .4 * sin(4 * PI * h(m[0]) * t)); }
  { let l = 0; const n = B * 4; for (const e of [16, 32]) for (let i = 0; i < n; i++) { const k = i / n, x = random() * 2 - 1; l += (x - l) * (.04 + .5 * k * k); top[(e * B - n + i) % N] += .16 * k * k * l * min(1, (1 - k) * 80); } }
  const fit = (o, p) => { let m = 0; for (const v of o) m = max(m, v < 0 ? -v : v); const g = 1.7 / m; for (let i = 0; i < N; i++) o[i] = p * tanh(o[i] * g) / tanh(1.7); return o; };
  yield; return { low: fit(low, .85), perc: fit(perc, .7), top: fit(top, .7) };
}
