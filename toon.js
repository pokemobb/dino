// เสียงการ์ตูนของน้อง: หนูการ์ตูน "Mouse Squirrel" โดย dersuperanton (freesound.org, CC-BY 4.0)
// เด็กเล็ก: FunWithSound, wolfdoctor / จาม: DarkNightPrincess / คิกคัก: martian (freesound.org, CC0) / เอฟเฟกต์สร้างเอง
const SR = 24000, CI = {yeah: [0, 10966], woohoo: [10966, 9738], what: [20704, 4572], ohh: [25276, 5599], uhh: [30875, 8448], hey: [39323, 6789], hm: [46112, 12245], nice: [58357, 10152], aha: [68509, 8226], lol: [76735, 14872], ohoh: [91607, 6221], giggles: [97828, 18196], csneeze: [116024, 23366], raar: [139390, 24960], grunt: [164350, 9600], hum: [173950, 38880]};
const FXS = (() => { const sr = SR, S = Math.sin, PI2 = Math.PI * 2, mk = (d, f) => { const n = d * sr | 0, o = new Float32Array(n); let ph = 0; const osc = (hz, sh = 0) => { ph += hz / sr; const p = ph % 1; return sh ? S(PI2 * p) * (1 - sh) + sh * (p < .5 ? p * 4 - 1 : 3 - p * 4) : S(PI2 * p); }; for (let i = 0; i < n; i++) { const t = i / sr; o[i] = f(t, osc, t / d) * Math.min(1, i / 60, (n - i) / 200); } return o; }, nz = () => Math.random() * 2 - 1;
  let lp = 0; const N = k => lp += (nz() - lp) * k, E = Math.exp;
  return { sr,
    boing: () => mk(.75, (t, o) => (o(210 + 260 * t + 95 * S(PI2 * (13 - 5 * t) * t) * E(-t * 2.2), .5)) * E(-t * 4.2)),
    pop: () => mk(.09, (t, o) => o(420 + 9000 * t) * E(-t * 38)),
    ding: () => mk(.6, t => (S(PI2 * 2093 * t) + .5 * S(PI2 * 3136 * t) + .25 * S(PI2 * 5230 * t)) * E(-t * 7) * .6),
    sparkle: () => mk(.8, t => { let v = 0; [1568, 1976, 2349, 3136, 3951].forEach((f, i) => { const q = t - i * .07; if (q > 0) v += S(PI2 * f * q) * E(-q * 9); }); return v * .4; }),
    up: () => mk(.42, (t, o, u) => o(500 + 1500 * u * u + 18 * S(t * 60)) * (1 - u * .4)),
    down: () => mk(.75, (t, o, u) => o(1900 - 1500 * Math.sqrt(u) + 22 * S(t * 55)) * .9),
    squeak: () => mk(.13, (t, o, u) => o(900 + 900 * S(Math.PI * u), .4) * S(Math.PI * u)),
    bonk: () => mk(.28, (t, o) => (S(PI2 * 620 * t) * .7 + S(PI2 * 990 * t) * .4 + S(PI2 * 240 * t)) * E(-t * 17)),
    munch: () => mk(.17, (t, o, u) => N(.35) * 1.6 * (E(-t * 40) + .7 * E(-Math.pow((t - .09) * 60, 2))) + S(PI2 * (190 - 400 * t) * t) * E(-t * 30) * .7),
    gulp: () => mk(.2, (t, o, u) => o(170 + 420 * u * u) * S(Math.PI * u)),
    bubbles: () => mk(1, (() => { const B = Array.from({ length: 11 }, (_, i) => [i * .085 + Math.random() * .03, 420 + Math.random() * 700]); return t => { let v = 0; for (const [a, f] of B) { const q = t - a; if (q > 0 && q < .09) v += S(PI2 * (f * q + 5200 * q * q)) * E(-q * 28); } return v * .7; }; })()),
    tummy: () => mk(.8, (t, o, u) => o(85 + 45 * S(t * 17) + 25 * S(t * 31), .6) * (.55 + .45 * S(t * 48)) * S(Math.PI * u)),
    grr: () => mk(.7, (t, o, u) => o(190 + 40 * u, .7) * (.5 + .5 * S(PI2 * 27 * t)) * S(Math.PI * Math.min(1, u * 1.2 + .05))),
    steam: () => mk(.6, (t, o, u) => { const w = nz(); return (w - N(.4)) * .55 * E(-t * 5) + S(PI2 * 2600 * t + 3 * S(t * 90)) * .25 * E(-t * 6); }),
    wobble: () => mk(1.4, (t, o, u) => o(420 + 190 * S(PI2 * (5 - 2.4 * u) * t) - 130 * u, .3) * (1 - u) ** .6),
    tweet: () => mk(1.2, t => { const q = t % .3, k = q / .16; return k < 1 ? S(PI2 * (2300 * q + 5200 * q * q)) * S(Math.PI * k) : 0; }),
    chatter: () => mk(.6, t => { const q = t % .062; return (S(PI2 * 1500 * q) + .6 * nz()) * E(-q * 160); }),
    snorein: () => mk(.85, (t, o) => o(95, .8) * (.5 + .5 * S(PI2 * 24 * t)) * S(Math.PI * t / .85) * .9),
    whist: () => mk(1, t => S(PI2 * (1250 * t - 260 * t * t) + 2 * S(t * 40)) * S(Math.PI * t) * .35) }; })();
const FX = (k, w = 0, g = .6, a = 1, z = a) => ['fx:' + k, a, z, w, g], M = (k, a = 1, z = a, w = 0, g = 1, len = 9) => [k, a, z, w, g, len];   // [เสียง, ความเร็วต้น, ท้าย, เว้นก่อนเริ่ม, ความดัง, ยาวสุด]
const TOON = {
  s1: [M('what', 1, 1.12)], s2: [M('ohh', 1.05, .95, 0, 1, .22)], s3: [M('hey', 1.05, 1.2, 0, 1, .22)], s4: [M('ohoh', 1, 1.1)], s5: [M('hm', 1.1, 1.2, 0, 1, .24)], s6: [M('aha', 1.12, 1, 0, 1, .26)], s7: [M('yeah', 1.12, 1.22, 0, 1, .22)], s8: [M('nice', 1.1, 1, 0, 1, .24)],   // พยางค์สั้น ๆ ไว้ต่อเป็นประโยคตอนคุย
  greet: [FX('pop'), M('hey', 1, 1.15)], look: [M('hm', 1, 1.15)], curious: [M('what', 1, 1.25), FX('up', .02, .35)], walk: [M('hm', 1, 1.1), FX('squeak', .08, .4), M('hm', 1.15, 1.25, .1), FX('squeak', .08, .4, 1.15)],
  laugh: [M('lol'), M('lol', 1.08, 1.18, -.08)], belly: [FX('boing', 0, .5), M('lol', 1.05, 1.15, -.2), M('lol', 1.15, 1.28, -.06), M('giggles', 1.05, 1.15, -.05)], happy: [M('woohoo', 1, 1.12), FX('sparkle', -.15, .45)], love: [M('ohh', .98, 1.1), FX('sparkle', -.05, .45)],
  wink: [FX('ding', 0, .5), M('aha', 1.05, 1.2, -.35)], play: [FX('boing', 0, .6), M('woohoo', 1.02, 1.15, -.15)], jump: [FX('boing', 0, .7), M('ohh', 1.1, 1.5, -.3, .9)], chase: [M('hey', 1, 1.15), M('hey', 1.12, 1.3, .1), FX('squeak', .05, .4), FX('squeak', .06, .4, 1.15)],
  hide: [M('lol', 1.12, 1.2, 0, .5)], surprise: [FX('pop', 0, .8), M('hey', 1.1, 1.3), M('lol', 1.05, 1.18, .04)], friend: [M('hey', 1, 1.1), M('hey', 1.35, 1.5, .1, .8), M('nice', 1, 1.1, .1), M('yeah', 1.35, 1.5, .08, .8)],
  beg: [FX('tummy', 0, .7), M('uhh', 1, .85, .08)], bath: [FX('bubbles', 0, .6), M('woohoo', 1.05, 1.15, -.2)], swim: [FX('down', 0, .5), FX('bubbles', -.02, .6)],
  roar: [M('raar', 1.2, 1.1)], bite: [FX('munch', 0, .9, .9), FX('pop', 0, .5, .8)], angry: [M('grunt', 1.26, 1.18), M('grunt', 1.32, 1.2, .05), FX('steam', .05, .5)], stern: [M('hm', .82, .74)],
  hurt: [FX('bonk', 0, .8), M('ohh', 1.25, .85, .02), M('uhh', 1, .85, .08, .8)], fall: [FX('down', 0, .5), FX('bonk', 0, .8), M('ohoh', 1, 1, .15)], dizzy: [FX('wobble', 0, .5), M('what', 1, .7, -.9), M('uhh', .95, .7, .2)],
  cry: [M('uhh', 1.2, .9), M('uhh', 1.25, .9, .05), M('ohh', 1.2, .7, .05)], sad: [M('grunt', 1.2, 1.08), M('ohh', .95, .72, .1, .85)], lonely: [M('hm', .88, .7, 0, .75), M('uhh', .85, .68, .2, .6)], sick: [M('csneeze', 1.05), FX('boing', 0, .5)], fright: [M('what', 1.15, 1.45), FX('chatter', .05, .55)],
  yawn: [M('hum', 1.18, .84, 0, .85)], wake: [FX('ding', 0, .5), M('aha', 1, 1.15, -.35), M('hey', 1.05, 1.2, .1)], snore: [FX('snorein', 0, .6)], whist: [FX('whist', 0, .6)],
  munch: [FX('munch', 0, .7)], gulp: [FX('gulp', 0, .7)], ah: [M('ohh', 1.02, .92)], nice: [M('nice', 1, 1.12)], lol: [M('lol', 1.05, 1.15)], yeah: [M('yeah', 1, 1.15)], hey: [M('hey', 1, 1.15)], woohoo: [M('woohoo', 1.05, 1.18)], hm: [M('hm', 1, 1.05)], uhh: [M('uhh', 1, .85)], aha: [M('aha', 1.05, 1.2)], shiver: [FX('chatter', 0, .5), M('uhh', 1.05, .9, .05, .6)], down: [FX('down', 0, .5)],
};
// เสียงฝีเท้า: "Soft Little Cartoon Steps" โดย Pablobd (freesound.org, CC-BY 3.0) ช้าลงให้ดูตัวหนัก
const PAT = [[212830, 8160], [220990, 8160], [229150, 8160], [237310, 8160], [245470, 8160], [253630, 8160], [261790, 8160], [269950, 8160]];
export function pat(pcm, rate = .8) { const [a, n] = PAT[Math.random() * PAT.length | 0], N = n / rate | 0, o = new Float32Array(N); for (let i = 0; i < N; i++) { const p = i * rate, q = p | 0, f = p - q; o[i] = (pcm[a + q] * (1 - f) + (q + 1 < n ? pcm[a + q + 1] : 0) * f) / 32768 * 1.15; } return o; }
export const TOONS = Object.keys(TOON);
// ต่อเสียงตามจังหวะ ไล่ความเร็วจากต้นไปท้าย แล้วรวมเป็นเสียงเดียว
export function toon(k, pcm) {
  const L = []; let t = 0, end = 0;
  for (const [n, r0, r1, gap, g, len = 9] of TOON[k]) {
    let d; if (n.startsWith('fx:')) d = FXS[n.slice(3)](); else { const [a, c] = CI[n]; d = new Float32Array(Math.min(c, len * SR)); for (let i = 0; i < d.length; i++) d[i] = pcm[a + i] / 32768; }
    let m = .001; for (const v of d) m = Math.max(m, Math.abs(v)); const T = d.length / SR / ((r0 + r1) / 2), N = T * SR | 0, G = g * .75 / m, o = new Float32Array(N);
    for (let i = 0; i < N; i++) { const s = i / SR, p = (r0 * s + (r1 - r0) * s * s / (2 * T)) * SR, q = p | 0, f = p - q; o[i] = ((d[q] || 0) * (1 - f) + (d[q + 1] || 0) * f) * G * Math.min(1, i / 280, (N - i) / 1900); }
    t = Math.max(0, t + gap); L.push([t, o]); t += T; end = Math.max(end, t);
  }
  const out = new Float32Array(end * SR + 10 | 0); for (const [a, o] of L) { const b = a * SR | 0; for (let i = 0; i < o.length && b + i < out.length; i++) out[b + i] += o[i]; }
  for (let i = 0; i < out.length; i++) out[i] = Math.tanh(out[i] * 1.1) * .82; return out;
}
