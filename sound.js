import { growl, WORDS } from './growl.js?v=1798223344';
import { chaseMusic } from './chase-music.js';
import { makers, mix, BG, bed, SYN } from './ambience.js?v=1798223344';
// เสียงร้อง: จากชุดเสียงฟรี CC0 ของ OpenGameArt (baby-animals-sounds-pack, 80-cc0-creature-sfx, kitten-mew) รวมไว้ใน snd/voices.pcm (24 kHz โมโน 16 บิต)
// เสียงดิน น้ำ ลม และบรรยากาศ: สังเคราะห์ด้วยโค้ด และใช้แทนเสียงร้องได้ถ้าโหลดไฟล์ไม่สำเร็จ
const SR = 24000, { sin, cos, PI, exp, abs, min, max, pow, random, tanh, floor } = Math;
const mixf = (a, b, k) => a + (b - a) * k, rr = (a, b) => a + random() * (b - a);
// เส้นโค้งจากจุด [[เวลา0-1, ค่า], ...]
const curve = p => k => { if (k <= p[0][0]) return p[0][1]; for (let i = 1; i < p.length; i++) if (k <= p[i][0]) { const q = (k - p[i - 1][0]) / (p[i][0] - p[i - 1][0]); return mixf(p[i - 1][1], p[i][1], q * q * (3 - 2 * q)); } return p[p.length - 1][1]; };
const norm = (b, peak) => { let m = 1e-6, dc = 0; for (const v of b) dc += v; dc /= b.length; for (let i = 0; i < b.length; i++) { b[i] -= dc; m = max(m, abs(b[i])); } const n = min(200, b.length >> 1); for (let i = 0; i < b.length; i++) b[i] *= peak / m * min(1, i / n, (b.length - 1 - i) / n); return b; };

// เสียงร้อง: กล่องเสียงสั่นไม่สม่ำเสมอ + ลมหายใจ ผ่านโพรงปาก (ฟอร์แมนต์) ที่อ้าหุบได้
function vox({ dur, f, env, open = [[0, 1]], rough = .05, sub = 0, breath = .2, F = [[420, 90, 1], [950, 130, .6], [2100, 220, .25]], drive = 1.5, vib = 0, vr = 6, peak = .8 }) {
  const n = floor(dur * SR), out = new Float32Array(n), fc = curve(f), ec = curve(env), oc = curve(open), st = F.map(() => [0, 0]); let ph = 0, jit = 1, amp = 1, cyc = 0, lp = 0;
  for (let i = 0; i < n; i++) {
    const k = i / n, t = i / SR; ph += fc(k) * jit * (1 + vib * sin(2 * PI * vr * t)) / SR; if (ph >= 1) { ph -= 1; cyc++; jit = 1 + (random() - .5) * rough * 2; amp = (1 - (cyc & 1) * sub) * (1 - random() * rough); }
    const pulse = (ph < .6 ? sin(PI * ph / .6) ** 2 : -.35 * sin(PI * (ph - .6) / .4)) * amp, air = (random() * 2 - 1) * breath * (.35 + .65 * (ph < .6 ? 1 : .3)), o = oc(k), src = pulse - lp + air; lp = pulse;
    let s = pulse * .16; for (let j = 0; j < F.length; j++) { const [q, bw, g] = F[j], r = exp(-PI * bw / SR), z = st[j], v = src * (1 - r) * 6 + 2 * r * cos(2 * PI * min(.45, q * o / SR)) * z[0] - r * r * z[1]; z[1] = z[0]; z[0] = v; s += v * g; }
    out[i] = s;
  }
  // ปรับระดับก่อนอัดเสียงแตก แล้วค่อยใส่ความดัง-เบา เสียงจึงมีจังหวะพุ่งและจาง
  let e2 = 0; for (const v of out) e2 += v * v; const g = .33 / (Math.sqrt(e2 / n) + 1e-6); for (let i = 0; i < n; i++) out[i] = tanh(out[i] * g * drive) * pow(ec(i / n), 1.35); return norm(out, peak);
}
// เสียงลม/น้ำ/กระแทก: สัญญาณสุ่มผ่านตัวกรองที่เลื่อนได้
function gust({ dur, fc, q = .8, env, band = true, peak = .6, grain = 0 }) {
  const n = floor(dur * SR), out = new Float32Array(n), F = curve(fc), E = curve(env); let lo = 0, bp = 0, g = 1; for (let i = 0; i < n; i++) { const k = i / n, w = 2 * sin(PI * min(.16, F(k) / SR)); if (grain && random() < grain / SR) g = rr(.25, 1.6); g += ((grain ? .12 : 1) - g) * .004; const x = random() * 2 - 1; lo += w * bp; const hi = x - lo - bp / q; bp += w * hi; out[i] = (band ? bp : lo) * E(k) * g; } return norm(out, peak); }
const add = (a, b, at = 0, g = 1) => { const o = floor(at * SR), L = max(a.length, o + b.length), r = new Float32Array(L); r.set(a); for (let i = 0; i < b.length; i++) r[o + i] += b[i] * g; return r; };
const tone = (dur, f, env, peak = .6, h = 0) => { const n = floor(dur * SR), o = new Float32Array(n), F = curve(f), E = curve(env); let p = 0; for (let i = 0; i < n; i++) { p += F(i / n) / SR; o[i] = (sin(2 * PI * p) + h * sin(4 * PI * p)) * E(i / n); } return norm(o, peak); };
const hit = (f0, f1, d, pk) => tone(d, [[0, f0], [.25, f1], [1, f1 * .8]], [[0, 0], [.02, 1], [.25, .45], [1, 0]], pk);
const crack = (n, d, lo, hi, pk) => { let b = new Float32Array(floor(d * SR)); for (let i = 0; i < n; i++) { const w = rr(.006, .03), c = rr(lo, hi); b = add(b, gust({ dur: w, fc: [[0, c]], q: 2.5, env: [[0, 1], [1, 0]], peak: rr(.3, 1) }), pow(random(), 1.5) * (d - .04)); } return norm(b, pk); };
const chain = (...p) => p.reduce((b, [at, s, g]) => add(b, s, at, g), new Float32Array(1));

const BIG = [[330, 80, 1], [720, 120, .9], [1500, 200, .45], [2700, 350, .2]], KID = [[620, 110, 1], [1350, 170, .6], [2800, 300, .25]];
const chirp = (a, b, d = .24) => vox({ dur: d, f: [[0, a], [.45, b], [1, a * .85]], env: [[0, 0], [.12, 1], [.6, .8], [1, 0]], open: [[0, .7], [.4, 1.15], [1, .8]], rough: .03, breath: .12, F: KID, vib: .03, vr: 26, peak: .7 });
const ha = (a, d = .13) => vox({ dur: d, f: [[0, a * 1.15], [1, a * .8]], env: [[0, 0], [.1, 1], [.5, .6], [1, 0]], open: [[0, 1.1], [1, .85]], rough: .08, breath: .45, F: KID, peak: .7 });

const MAKE = {
  splash: () => add(gust({ dur: 1.1, fc: [[0, 3000], [.2, 1500], [1, 500]], env: [[0, 0], [.03, 1], [.3, .4], [1, 0]], peak: .8 }), hit(150, 70, .3, .45)),
  blub: () => chain([0, tone(.13, [[0, 240], [1, 620]], [[0, 0], [.2, 1], [1, 0]], .5)], [.11, tone(.1, [[0, 320], [1, 760]], [[0, 0], [.2, 1], [1, 0]], .35)]),
  slosh: () => gust({ dur: .55, fc: [[0, 500], [.4, 1300], [1, 450]], env: [[0, 0], [.35, 1], [1, 0]], peak: .5 }),
  roar: () => { const a = vox({ dur: 1.75, f: [[0, 95], [.14, 172], [.4, 150], [.75, 104], [1, 58]], env: [[0, 0], [.08, .75], [.25, 1], [.62, .85], [1, 0]], open: [[0, .6], [.2, 1.25], [.6, 1.1], [1, .6]], rough: .2, sub: .55, breath: .75, F: BIG, drive: 3.2, peak: .8 }), b = vox({ dur: 1.75, f: [[0, 48], [.2, 82], [1, 34]], env: [[0, 0], [.12, 1], [.7, .8], [1, 0]], rough: .3, sub: .4, breath: .3, F: [[160, 60, 1], [380, 90, .5]], drive: 2.5, peak: .6 }); return norm(add(a, b), .95); },
  growl: () => vox({ dur: 1.5, f: [[0, 46], [.3, 62], [.8, 54], [1, 40]], env: [[0, 0], [.15, .9], [.7, 1], [1, 0]], open: [[0, .7], [.5, .95], [1, .7]], rough: .28, sub: .5, breath: .4, F: BIG, drive: 2.6, peak: .8 }),
  bark: () => vox({ dur: .5, f: [[0, 120], [.2, 190], [1, 80]], env: [[0, 0], [.08, 1], [.5, .7], [1, 0]], open: [[0, .7], [.25, 1.25], [1, .7]], rough: .18, sub: .4, breath: .6, F: BIG, drive: 3, peak: .85 }),
  chirp: () => chain([0, chirp(rr(300, 340), rr(520, 580), .2)], [.21, chirp(360, rr(620, 700), .28)]),
  chirp1: () => chirp(rr(300, 360), rr(500, 620), .26),
  joy: () => chain([0, chirp(320, 560, .17)], [.17, chirp(360, 640, .17)], [.34, chirp(420, 760, .34)]),
  pal: () => chain([0, chirp(480, 820, .16)], [.18, chirp(520, 940, .26)]),
  laugh: () => chain(...[0, .15, .3, .45, .61, .78].map((t, i) => [t, ha(430 - i * 22 + rr(-15, 15)), 1 - i * .1])),
  mrrp: () => vox({ dur: .42, f: [[0, 190], [.4, 230], [1, 430]], env: [[0, 0], [.15, .7], [.8, 1], [1, 0]], open: [[0, .7], [1, 1.1]], rough: .05, breath: .15, F: KID, vib: .09, vr: 24, peak: .65 }),
  purr: () => vox({ dur: 1.7, f: [[0, 25], [.5, 27], [1, 24]], env: [[0, 0], [.15, 1], [.8, .9], [1, 0]], rough: .1, breath: .35, F: [[210, 70, 1], [480, 110, .5], [900, 200, .15]], drive: 1.4, peak: .6 }),
  whine: () => vox({ dur: 1.15, f: [[0, 390], [.25, 500], [.6, 430], [1, 270]], env: [[0, 0], [.2, .8], [.6, .7], [1, 0]], open: [[0, .65], [.4, .85], [1, .6]], rough: .02, breath: .12, F: KID, vib: .025, vr: 5.5, peak: .55 }),
  sob: () => chain([0, gust({ dur: .22, fc: [[0, 1300], [1, 2100]], q: 1.6, env: [[0, 0], [.6, 1], [1, 0]], peak: .22 })], [.24, vox({ dur: .75, f: [[0, 460], [.2, 540], [1, 300]], env: [[0, 0], [.1, 1], [.5, .55], [1, 0]], open: [[0, .9], [1, .7]], rough: .05, breath: .3, F: KID, vib: .07, vr: 8, peak: .65 })]),
  yelp: () => vox({ dur: .34, f: [[0, 420], [.22, 880], [1, 380]], env: [[0, 0], [.06, 1], [.4, .7], [1, 0]], open: [[0, .8], [.2, 1.25], [1, .8]], rough: .06, breath: .25, F: KID, drive: 2, peak: .75 }),
  grunt: () => vox({ dur: .36, f: [[0, 110], [.3, 130], [1, 78]], env: [[0, 0], [.15, 1], [1, 0]], open: [[0, .7]], rough: .12, breath: .4, F: BIG, peak: .55 }),
  yawn: () => vox({ dur: 1.9, f: [[0, 210], [.35, 330], [.6, 290], [1, 110]], env: [[0, 0], [.2, .6], [.5, 1], [.8, .5], [1, 0]], open: [[0, .55], [.45, 1.3], [1, .6]], rough: .07, breath: .7, F: KID, peak: .6 }),
  sigh: () => gust({ dur: 1, fc: [[0, 900], [.3, 1100], [1, 420]], q: 1.4, env: [[0, 0], [.2, 1], [1, 0]], peak: .32 }),
  sniff: () => chain(...[0, .17].map(t => [t, gust({ dur: .14, fc: [[0, 1700], [1, 2900]], q: 1.8, env: [[0, 0], [.6, 1], [1, 0]], peak: .3 })])),
  snort: () => add(gust({ dur: .42, fc: [[0, 1500], [.2, 1000], [1, 420]], q: 1.2, env: [[0, 0], [.06, 1], [.4, .5], [1, 0]], peak: .55 }), vox({ dur: .3, f: [[0, 80], [1, 50]], env: [[0, 0], [.1, 1], [1, 0]], rough: .3, breath: .6, F: BIG, peak: .4 })),
  inhale: () => vox({ dur: .5, f: [[0, 260], [1, 430]], env: [[0, 0], [.8, 1], [1, 0]], open: [[0, .7], [1, 1.2]], rough: .08, breath: 1.6, F: KID, peak: .4 }),
  sneeze: () => chain([0, gust({ dur: .4, fc: [[0, 4200], [.2, 2600], [1, 900]], q: .7, env: [[0, 0], [.03, 1], [.25, .5], [1, 0]], peak: .8 })], [0, vox({ dur: .3, f: [[0, 520], [1, 210]], env: [[0, 0], [.05, 1], [1, 0]], open: [[0, 1.2], [1, .7]], rough: .15, breath: 1, F: KID, drive: 2.5, peak: .7 })]),
  snore: () => vox({ dur: 1.5, f: [[0, 27], [.5, 34], [1, 25]], env: [[0, 0], [.35, .8], [.75, 1], [1, 0]], rough: .3, breath: .9, F: [[260, 90, 1], [620, 140, .6], [1500, 300, .2]], drive: 1.5, peak: .42 }),
  exhale: () => gust({ dur: 1.5, fc: [[0, 700], [1, 380]], q: 1.2, env: [[0, 0], [.25, 1], [1, 0]], peak: .17 }),
  step: () => norm(add(hit(rr(88, 100), 48, .2, .8), crack(7, .13, 700, 2600, .16), .01), .5),
  // ฝีเท้าสัตว์ใหญ่: น้ำหนักตัวกระแทกดิน (เติมเสียงกลางให้ลำโพงมือถือได้ยิน) แล้วกรวดกับเล็บครูดดังแกรก ๆ
  stomp: () => { const w = rr(.9, 1.12), body = add(hit(74 * w, 34, .4, 1), hit(168 * w, 74, .17, .62)); for (let i = 0; i < body.length; i++) body[i] = tanh(body[i] * 2.1);
    return norm(chain([0, body, .9], [.012, crack(24, .16, 380, 1700, .5)], [.05, gust({ dur: rr(.2, .27), fc: [[0, 1250], [.4, 800], [1, 380]], q: 1.5, env: [[0, 0], [.18, 1], [.5, .55], [1, 0]], peak: .62, grain: 210 })], [.13, crack(12, .24, 700, 2600, .22)]), .85); },
  // ลุยน้ำ: เท้าจุ่มดังจ๋อม น้ำแหวกออก แล้วหยดตามหลัง
  wade: () => { let b = chain([0, hit(rr(180, 215), 78, .16, .6)], [.01, gust({ dur: .2, fc: [[0, 2600], [.3, 1500], [1, 700]], q: .8, env: [[0, 0], [.08, 1], [1, 0]], peak: .55 })], [.06, gust({ dur: rr(.55, .7), fc: [[0, 480], [.35, 1150], [1, 420]], q: 1.1, env: [[0, 0], [.25, 1], [.6, .5], [1, 0]], peak: .6, grain: 45 })]); for (let i = 0; i < 6; i++) { const f = rr(480, 1150); b = add(b, tone(rr(.04, .08), [[0, f], [1, f * 1.6]], [[0, 0], [.12, 1], [1, 0]], rr(.06, .17)), rr(.16, .6)); } return norm(b, .8); },
  wadeDeep: () => { let b = chain([0, hit(rr(120, 145), 50, .3, .8)], [.03, gust({ dur: rr(.85, 1.05), fc: [[0, 300], [.3, 820], [.65, 560], [1, 260]], q: 1, env: [[0, 0], [.22, 1], [.6, .6], [1, 0]], peak: .8, grain: 26 })]); for (let i = 0; i < 5; i++) { const f = rr(220, 480); b = add(b, tone(rr(.07, .13), [[0, f], [1, f * 1.8]], [[0, 0], [.2, 1], [1, 0]], rr(.1, .24)), rr(.14, .75)); } return norm(b, .82); },
  // ลมหายใจครางต่ำในคอระหว่างเดิน
  grr: () => vox({ dur: rr(.6, .8), f: [[0, 40], [.35, 52], [1, 36]], env: [[0, 0], [.25, 1], [.65, .7], [1, 0]], open: [[0, .7], [.5, .85], [1, .65]], rough: .3, sub: .5, breath: .5, F: BIG, drive: 2.2, peak: .5 }),
  thud: () => norm(add(hit(92, 38, .5, 1), crack(16, .3, 500, 2200, .3), .01), .9),
  snap: () => norm(chain([0, crack(4, .05, 1800, 4200, .8)], [.004, hit(240, 90, .1, .8)]), .75),
  chomp: () => norm(chain([0, crack(20, .24, 900, 3600, .8)], [0, hit(190, 85, .13, .6)], [.05, gust({ dur: .2, fc: [[0, 500], [.5, 1300], [1, 420]], q: 2.2, env: [[0, 0], [.3, 1], [1, 0]], peak: .4 })]), .75),
  chew: () => norm(chain(...[0, .19, .38].map(t => [t, add(gust({ dur: .13, fc: [[0, 380], [.5, rr(900, 1300)], [1, 420]], q: 3, env: [[0, 0], [.35, 1], [1, 0]], peak: .5 }), crack(5, .1, 900, 2600, .3))])), .42),
  gulp: () => norm(add(tone(.2, [[0, 210], [.4, 130], [1, 330]], [[0, 0], [.2, 1], [.6, .5], [1, 0]], .6, .3), gust({ dur: .12, fc: [[0, 420], [1, 900]], q: 4, env: [[0, 0], [.4, 1], [1, 0]], peak: .3 })), .55),
  lap: () => norm(add(tone(.09, [[0, rr(420, 560)], [1, rr(900, 1250)]], [[0, 0], [.1, 1], [1, 0]], .5), gust({ dur: .14, fc: [[0, 1600], [1, 3200]], q: 1.2, env: [[0, 0], [.1, 1], [1, 0]], peak: .25 })), .4),
  shower: () => { let b = gust({ dur: 4.4, fc: [[0, 3000], [.5, 3600], [1, 2800]], q: .6, env: [[0, 0], [.08, 1], [.88, .9], [1, 0]], peak: .4, grain: 900 }); for (let i = 0; i < 70; i++) { const f = rr(500, 1500); b = add(b, tone(rr(.03, .07), [[0, f], [1, f * 1.7]], [[0, 0], [.1, 1], [1, 0]], rr(.03, .13)), rr(.2, 4.1)); } b = b.slice(0, floor(4.4 * SR)); for (let i = 0; i < b.length; i++) b[i] = tanh(b[i] * 3.2); return norm(b, .42); },
  // ฉากไล่ล่าใต้น้ำ: ตัวเรือลั่น น้ำพุ่งวูบ และหินถล่ม (ไม่มีเสียงร้องของสัตว์)
  creak: () => { const n = floor(SR * 1.5), o = new Float32Array(n); let ph = 0, l = 0; for (let i = 0; i < n; i++) { const t = i / SR, k = i / n, f = 46 + 34 * sin(2 * PI * .9 * t) + 22 * sin(2 * PI * 2.3 * t + 1); ph += f / SR; const c = ph % 1 < .06 ? 1 - (ph % 1) / .06 : 0; l += (c - l) * .4; o[i] = (l * .5 + l * sin(2 * PI * 310 * t) + .7 * l * sin(2 * PI * 522 * t) + .4 * l * sin(2 * PI * 890 * t)) * min(1, k * 8) * pow(1 - k, 1.2); } return norm(o, .5); },
  // ขากรรไกรงับแบบจระเข้: อากาศ/น้ำโดนบีบดังปับ กระดูกกระทบกันแน่น ๆ แล้วโพรงปากก้องต่ำ ตามด้วยน้ำกระฉอก
  ...Object.fromEntries([[1, 1], [2, .9], [3, 1.1]].map(([i, m]) => ['bite' + i, () => { const n = floor(SR * .95), o = new Float32Array(n), H = [[74, 1.25, 13], [128, .95, 20], [212, .7, 30], [355, .5, 46], [610, .34, 70], [1040, .22, 105], [1730, .13, 150]], put = (at, g, f) => { let a = 0; at = floor(at * SR); for (let i = 0; at + i < n && i < SR * .6; i++) { const t = i / SR, x = random() * 2 - 1; a += (x - a) * .42; let v = 0; for (const [h, w, d] of H) v += w * sin(2 * PI * h * m * f * (t + .012 * (1 - exp(-t * 60)))) * exp(-t * d); o[at + i] += g * (v + 1.5 * a * exp(-t * 210) + .8 * x * exp(-t * 900)) * min(1, t * 6000); } }; put(.002, 1, 1); put(.016, .55, 1.28); put(.031, .30, 1.5); put(.052, .16, 1.1); let a = 0, b = 0; for (let i = 0; i < n; i++) { const t = i / SR, x = random() * 2 - 1, e = min(1, t * 60) * exp(-t * 6.5); a += (x - a) * (.03 + .12 * e); b += (a - b) * .10; o[i] = tanh(1.7 * o[i]) + 1.5 * (a - b) * e; } return norm(o, .97); }])),
  // แรงกระแทกทุ้มลึกใต้เสียงงับ และน้ำที่ถูกดูดเข้าปากก่อนงับ
  bang: () => { const n = floor(SR * 1.5), o = new Float32Array(n); let a = 0, b = 0, p = 0; for (let i = 0; i < n; i++) { const t = i / SR, x = random() * 2 - 1; p += (36 + 95 * exp(-t * 26)) / SR; a += (x - a) * .16; b += (a - b) * .03; o[i] = tanh(2.6 * sin(2 * PI * p) * exp(-t * 4.2)) + 1.3 * (a - b) * exp(-t * 17) + .7 * (a - b) * min(1, t * 9) * exp(-t * 4) + tanh(4 * x) * .5 * exp(-t * 420); } return norm(o, .97); },
  suck: () => { const n = floor(SR * .55), o = new Float32Array(n); let a = 0, b = 0; for (let i = 0; i < n; i++) { const k = i / n, x = random() * 2 - 1, c = .02 + .16 * k * k; a += (x - a) * c; b += (a - b) * c * .5; o[i] = (a - b) * k * k * min(1, (1 - k) * 14); } return norm(o, .7); },
  // เรดาร์ในเรือ เตือนภัย ชาร์จพลัง ปล่อยคลื่นพลัง และไอพ่นเร่ง
  ping: () => { const n = floor(SR * 2.2), o = new Float32Array(n); for (let i = 0; i < n; i++) { const t = i / SR; o[i] = (sin(2 * PI * 1180 * t) + .35 * sin(2 * PI * 1186 * t) + .2 * sin(2 * PI * 2360 * t)) * min(1, t * 500) * (exp(-t * 7) + .22 * exp(-t * 1.8)); } return norm(o, .5); },
  alarm: () => { const n = floor(SR * .5), o = new Float32Array(n); let l = 0; for (let i = 0; i < n; i++) { const t = i / SR, f = t < .2 ? 520 : 415, x = tanh(2.5 * sin(2 * PI * f * t)) + .3 * sin(4 * PI * f * t); l += (x - l) * .22; o[i] = l * min(1, t * 120) * min(1, max(0, .42 - t) * 40); } return norm(o, .5); },
  charge: () => { const n = floor(SR * 1.7), o = new Float32Array(n); let p = 0, q = 0, a = 0; for (let i = 0; i < n; i++) { const k = i / n, f = 70 + 900 * k * k * k, x = random() * 2 - 1; p += f / SR; q += f * 1.503 / SR; a += (x - a) * (.02 + .3 * k); o[i] = (sin(2 * PI * p) + .6 * sin(2 * PI * q) + .5 * a * k) * (.15 + .85 * k * k) * (.75 + .25 * sin(2 * PI * (9 * k + 22 * k * k))) * min(1, (1 - k) * 60) * min(1, k * 20); } return norm(o, .7); },
  pulse: () => { const n = floor(SR * 3), o = new Float32Array(n); let a = 0, b = 0, p = 0; for (let i = 0; i < n; i++) { const t = i / SR, x = random() * 2 - 1; p += (32 + 150 * exp(-t * 7)) / SR; a += (x - a) * (.02 + .5 * exp(-t * 5)); b += (a - b) * .02; o[i] = tanh(2.2 * sin(2 * PI * p) * exp(-t * 1.7)) + 1.1 * (a - b) * exp(-t * 2.6) + .16 * sin(2 * PI * (1900 * t - 420 * t * t)) * exp(-t * 4.5); } return norm(o, .95); },
  stall: () => { const n = floor(SR * 2.6), o = new Float32Array(n); let p = 0, a = 0; for (let i = 0; i < n; i++) { const t = i / SR, f = 18 + 150 * exp(-t * 1.5), x = random() * 2 - 1; p += f / SR; a += (x - a) * .05; o[i] = (sin(2 * PI * p) + .5 * sin(4 * PI * p) + .3 * sin(6 * PI * p) + a) * exp(-t * 1.25) * (t < 1.1 ? 1 - .5 * (sin(2 * PI * 13 * t) > .3 ? 1 : 0) : 1); } return norm(o, .7); },
  crank: () => { const n = floor(SR * .8), o = new Float32Array(n); let a = 0; for (let i = 0; i < n; i++) { const t = i / SR, k = i / n, c = (t * 15) % 1, x = random() * 2 - 1; a += (x - a) * .3; o[i] = (sin(2 * PI * (62 + 40 * k) * t) * .9 + a * exp(-c * 9) + .4 * sin(2 * PI * 410 * t) * exp(-c * 14)) * exp(-c * 3) * min(1, t * 40) * min(1, (1 - k) * 8); } return norm(o, .7); },
  jet: () => { const n = floor(SR * 2.8), o = new Float32Array(n); let a = 0, b = 0, c = 0, p = 0; for (let i = 0; i < n; i++) { const t = i / SR, k = i / n, x = random() * 2 - 1, e = min(1, t * 9) * pow(1 - k, 1.3); p += (48 + 60 * min(1, t * 2.5)) / SR; a += (x - a) * (.03 + .16 * e); b += (a - b) * .02; c += (x - c) * .006; o[i] = ((a - b) * 1.5 + c * 5 + .5 * sin(2 * PI * p) + .2 * sin(6 * PI * p)) * e * (.85 + .15 * sin(2 * PI * 17 * t)); } return norm(o, .85); },
  surge: () => { const n = floor(SR * 1.7), o = new Float32Array(n); let a = 0, b = 0; for (let i = 0; i < n; i++) { const k = i / n, x = random() * 2 - 1, e = pow(sin(PI * pow(k, .7)), 2), c = .015 + .10 * e; a += (x - a) * c; b += (a - b) * c; o[i] = (b * 3 + (a - b)) * e; } return norm(o, .75); },
  slam: () => { const n = floor(SR * 3.6), o = new Float32Array(n); let a = 0, b = 0; for (let i = 0; i < n; i++) { const t = i / SR, x = random() * 2 - 1; a += (x - a) * .05; b += (a - b) * .12; o[i] = 1.2 * sin(2 * PI * (44 * t + 9 * (1 - exp(-t * 9)))) * exp(-t * 2.6) + tanh(b * 9) * exp(-t * 3.5) + a * 1.2 * exp(-t * 1.1) * .5; } for (let j = 0; j < 46; j++) { const at = floor((.12 + 2.7 * pow(random(), 1.5)) * SR), f = 90 + random() * 330, g = .5 * random() * (1 - at / n); for (let i = 0; i < 2600 && at + i < n; i++) o[at + i] += g * sin(2 * PI * f * i / SR) * exp(-i / 520); } return norm(o, .9); },
  lub: () => { const n = floor(SR * .42), o = new Float32Array(n); for (const [d, g, f] of [[0, 1, 62], [.16, .7, 74]]) for (let i = floor(d * SR); i < n; i++) { const t = i / SR - d; o[i] += g * (sin(2 * PI * (f * t + 2.2 * (1 - exp(-t * 40)))) + .35 * sin(2 * PI * f * 2.5 * t)) * min(1, t * 200) * exp(-t * 17); } return norm(o, .9); },
  whoosh: () => gust({ dur: .62, fc: [[0, 260], [.45, 1500], [1, 320]], q: 1.5, env: [[0, 0], [.45, 1], [1, 0]], peak: .5 }),
  ball: () => norm(add(tone(.26, [[0, 250], [.12, 150], [1, 128]], [[0, 0], [.02, 1], [.3, .4], [1, 0]], .7, .35), crack(3, .03, 600, 1500, .2)), .5),
  rustle: () => norm(add(gust({ dur: .75, fc: [[0, 3400], [.5, 4300], [1, 3000]], q: .7, env: [[0, 0], [.15, 1], [.5, .55], [.7, .8], [1, 0]], peak: .5, grain: 260 }), crack(26, .65, 1600, 4300, .3)), .42),
  tap: () => hit(420, 300, .06, .22),
  // บรรยากาศ: เสียงร้องไกล ๆ และแผ่นดินครางจากภูเขาไฟ
  cryA: () => vox({ dur: 1.7, f: [[0, 520], [.2, 900], [.55, 760], [1, 430]], env: [[0, 0], [.15, 1], [.6, .7], [1, 0]], rough: .04, breath: .3, F: KID, vib: .05, vr: 11, peak: .5 }),
  cryB: () => vox({ dur: 2.6, f: [[0, 70], [.3, 118], [.7, 96], [1, 60]], env: [[0, 0], [.3, 1], [.7, .8], [1, 0]], rough: .08, breath: .2, F: [[240, 70, 1], [520, 100, .4]], peak: .6 }),
  rumble: () => gust({ dur: 5, fc: [[0, 45], [.4, 80], [1, 40]], q: .9, band: false, env: [[0, 0], [.3, 1], [.6, .6], [1, 0]], peak: .8, grain: 9 }),
  twig: () => crack(5, .22, 900, 3000, .5),
};
const VO = {};
// ไดโนเสาร์ตัวใหญ่ที่อยู่ลึกในป่า: เสียงแหลมหายไปตามระยะทาง แล้วสะท้อนกลับมาจากหุบเขา
const PK = o => { let m = 1e-6; for (const v of o) m = max(m, abs(v)); return m; };
const distant = (b, fc, ec) => { const k = 1 - exp(-2 * PI * fc / SR), o = new Float32Array(b.length + SR * 2.2 | 0); let x = 0, y = 0; for (let i = 0; i < b.length; i++) { x += (b[i] - x) * k; y += (x - y) * k; o[i] = y; } let q = 0; const d1 = SR * .46 | 0, d2 = SR * .83 | 0; for (let i = d1; i < o.length; i++) { q += ((o[i - d1] * ec + (i >= d2 ? o[i - d2] * ec * .6 : 0)) - q) * .16; o[i] += q; } const pk = PK(o); return norm(o.map(v => tanh(v * 2.6 / pk)), .85); };
MAKE.farRoar = () => distant(vox({ dur: 3.4, f: [[0, 62], [.16, 118], [.42, 104], [.75, 70], [1, 40]], env: [[0, 0], [.1, .7], [.28, 1], [.65, .8], [1, 0]], open: [[0, .55], [.22, 1.15], [.6, 1], [1, .5]], rough: .22, sub: .55, breath: .6, F: BIG, drive: 2.8, peak: .8 }), 2700, .4);
MAKE.farCall = () => distant(vox({ dur: 3.8, f: [[0, 88], [.25, 150], [.55, 138], [1, 66]], env: [[0, 0], [.25, 1], [.7, .75], [1, 0]], open: [[0, .6], [.35, 1], [1, .55]], rough: .07, sub: .3, breath: .25, F: [[260, 70, 1], [560, 100, .6], [1100, 180, .2]], drive: 1.8, vib: .02, vr: 5, peak: .8 }), 2300, .5);
MAKE.farGrowl = () => distant(vox({ dur: 2.8, f: [[0, 44], [.3, 58], [.8, 50], [1, 36]], env: [[0, 0], [.25, .9], [.7, 1], [1, 0]], open: [[0, .7], [.5, 1], [1, .7]], rough: .3, sub: .5, breath: .4, F: BIG, drive: 2.4, peak: .8 }), 2200, .25);
// เสียงสิงโตจริง: 'G12-47-Lions Roaring' โดย craigsmith (freesound.org/s/437980) CC0 ตัดมา 6 ช่วงไว้ใน snd/lion.pcm / ยืดให้ช้าและทุ้มเหมือนตัวใหญ่กว่า
let LION = null; const LI = [[0,52800],[52800,52800],[105600,80400],[186000,86400],[272400,32400],[304800,31201]];
const lion = (i, k0, k1) => { const [a, L] = LI[i], o = []; let p = 0; while (p < L - 1) { const q = p | 0, f = p - q; o.push((LION[a + q] * (1 - f) + LION[a + q + 1] * f) / 32768); p += mixf(k0, k1, p / L); } return Float32Array.from(o); };
const lions = (ids, k0, k1, fc, ec) => () => distant(lion(ids[floor(random() * ids.length)], k0, k1), fc, ec);
const LV = { farRoar: lions([0, 1, 2], .84, .76, 3800, .32), farCall: lions([3], .88, .8, 3200, .36), farGrowl: lions([4, 5], .7, .62, 3400, .3) };
// ตัวใหญ่เดินบุกป่า: ฝีเท้าหนักห่าง ๆ ใบไม้ลู่ กิ่งหัก / ต้นไม้ล้ม: ลำต้นลั่น ฉีก แล้วฟาดพื้น
const footfall = g => { const b = add(hit(82 * rr(.9, 1.1), 36, .55, 1), hit(190, 80, .16, .5)); return add(b.map(v => tanh(v * 2) * g), crack(floor(rr(6, 12)), .4, 500, 2600, .4 * g), .03); };
const brush = (d, g) => gust({ dur: d, fc: [[0, 1500], [.4, 2900], [1, 1300]], q: .7, env: [[0, 0], [.35, 1], [.6, .6], [1, 0]], peak: g, grain: 170 });
const snap = g => add(crack(4, .07, 500, 1800, g), hit(420 * rr(.8, 1.2), 150, .09, g * .7));
MAKE.farWalk = () => { const p = []; let t = .05; const n = 4 + floor(random() * 2); for (let i = 0; i < n; i++) { const g = .55 + .45 * sin(PI * (i + .7) / n); p.push([t, footfall(g)], [t + .12, brush(rr(.7, 1), .3 * g)]); if (random() < .6) p.push([t + rr(.15, .5), snap(rr(.4, .8))]); t += rr(.92, 1.12); } return distant(chain(...p), 3600, .22); };
MAKE.farTree = () => { const p = [[0, footfall(.6)], [.15, brush(1, .25)], [.9, footfall(.8)], [1, snap(.7)]]; let t = 1.15; for (let i = 0; i < 9; i++) { p.push([t, snap(.25 + i * .07)]); t += rr(.05, .2) * (1.25 - i * .08); }   // ลำต้นลั่นถี่ขึ้นเรื่อย ๆ
  p.push([1.3, vox({ dur: 1.3, f: [[0, 58], [.5, 84], [1, 128]], env: [[0, 0], [.3, .7], [.9, 1], [1, 0]], rough: .5, sub: .3, breath: .3, F: [[480, 90, 1], [1150, 160, .6]], drive: 2, peak: .3 })], [t, snap(1)], [t + .05, crack(34, .5, 400, 2600, .8)], [t + .1, brush(1.3, .5)], [t + 1.05, add(hit(70, 30, .8, 1).map(v => tanh(v * 2.2)), crack(60, .9, 350, 3000, .75), .01)], [t + 1.1, brush(1.6, .55)], [t + 1.6, crack(12, 1, 700, 3000, .3)]);
  return distant(chain(...p), 3900, .28); };
const FAR = new Set(['farRoar', 'farCall', 'farGrowl', 'farWalk', 'farTree']);
// เพลงวาฬกับโซนาร์โลมา สังเคราะห์เองทั้งหมด: วาฬไถลเสียงยาว ๆ มีเสียงสะท้อนตามหลัง โลมาคลิกถี่ขึ้นแล้วหวีด
const echo = (o, L) => { const r = o.slice(); for (const [t, g] of L) { const d = floor(t * SR); let y = 0; for (let i = d; i < o.length; i++) { y += (o[i - d] - y) * .45; r[i] += y * g; } } return r; };
const whale = N => { let len = 3.2; for (const n of N) len = Math.max(len, n[0] + n[1] + 3); const o = new Float32Array(floor(SR * len)); for (const [at, d, F, g = 1, br = .3] of N) { let p = 0; const i0 = floor(at * SR), n = floor(d * SR), ph = random() * 6; for (let i = 0; i < n; i++) { const u = i / n, q = u * (F.length - 1), j = min(F.length - 2, floor(q)), w = q - j, k = w * w * (3 - 2 * w), t = i / SR, f = (F[j] + (F[j + 1] - F[j]) * k) * (1 + .010 * sin(2 * PI * 4.6 * t + ph) * u); p += 2 * PI * f / SR; const e = Math.pow(sin(PI * Math.pow(u, .72)), 1.3) * (1 - .22 * sin(2 * PI * 7 * t + ph) * br); o[i0 + i] += g * e * (sin(p) + .42 * sin(2 * p + .4) + .20 * br * sin(3 * p) + .10 * br * sin(4 * p + 1)); } } return norm(echo(o, [[.55, .42], [1.15, .28], [1.9, .18], [2.7, .10]]), .8); };
const dolphin = (N, W) => { const o = new Float32Array(floor(SR * 3.6)); let t = .05; for (let c = 0; c < N; c++) { const u = c / N, i0 = floor(t * SR), f = 3600 + 1500 * u; for (let i = 0; i < SR * .004; i++) o[i0 + i] += (.35 + .5 * sin(PI * u)) * sin(2 * PI * f * i / SR) * Math.exp(-i / (SR * .0007)); t += .085 * Math.pow(1 - u, 1.5) + .011; } for (const [d, F] of W) { let p = 0; const i0 = floor(t * SR), n = floor(d * SR); for (let i = 0; i < n && i0 + i < o.length; i++) { const u = i / n, q = u * (F.length - 1), j = min(F.length - 2, floor(q)), w = q - j, k = w * w * (3 - 2 * w); p += 2 * PI * (F[j] + (F[j + 1] - F[j]) * k) / SR; o[i0 + i] += .20 * Math.pow(sin(PI * u), .8) * (sin(p) + .12 * sin(2 * p)); } t += d + .10; } return norm(echo(o, [[.31, .34], [.67, .20], [1.1, .11]]), .6); };
Object.assign(MAKE, {
  whale1: () => whale([[0, 2.6, [210, 260, 330, 300, 190], 1], [3.1, 1.9, [300, 420, 520, 410], .7, .5], [5.5, 3.2, [240, 200, 165, 140, 120], .9]]),
  whale2: () => whale([[0, 3.6, [150, 175, 240, 235, 160], 1], [4.3, 1.2, [420, 610, 560], .5, .6], [5.8, 1.3, [440, 660, 600], .45, .6], [7.4, 3, [260, 210, 170, 130], .9]]),
  whale3: () => whale([[0, 4.4, [330, 290, 300, 220, 160, 135], 1, .4], [5.0, 2.4, [180, 260, 390, 370], .7]]),
  dolphin1: () => dolphin(34, [[.55, [3000, 4600, 5400, 4300]], [.42, [3600, 5600, 5200]]]),
  dolphin2: () => dolphin(52, [[.8, [4200, 3200, 5200, 5800, 3900]]]),
});
// เสียงทุ้มต่ำคลออยู่ใต้ป่า ความถี่ลงรอบพอดี 16 วินาที จึงวนได้ไม่มีรอยต่อ
const drone = () => { const D = 16, n = SR * D, o = new Float32Array(n); for (const [f, g, m, p] of [[55, 1, 1, 0], [58.25, .8, 2, 1], [82.5, .5, 1, 2.4], [110.0625, .42, 3, .6], [116.5, .3, 2, 3.6], [164.875, .16, 3, 5]]) for (let i = 0; i < n; i++) { const t = i / SR; o[i] += g * sin(2 * PI * f * t) * (.55 + .45 * sin(2 * PI * m * t / D + p)); } let k = 0; for (const v of o) k = max(k, abs(v)); return o.map(v => v * .5 / k); };
// เสียงตื่นเต้น สังเคราะห์เองทั้งหมด (ใช้ใน thrill.js) เติมฮาร์มอนิกให้ลำโพงมือถือได้ยินเสียงต่ำ
const fat = (b, k = 2.4) => b.map(v => tanh(v * k)), strings = (dur, F, trem, env, pk) => { const n = floor(dur * SR), o = new Float32Array(n), E = curve(env); let l = 0, l2 = 0; for (let i = 0; i < n; i++) { const t = i / SR; let v = 0; for (const [f, g] of F) { const p = t * f * (1 + .003 * sin(t * 31 + f)); v += g * (2 * (p - floor(p)) - 1); } l += (v - l) * .16; l2 += (l - l2) * .16; o[i] = l2 * (1 - .55 * (.5 + .5 * sin(2 * PI * trem * t))) * E(i / n); } return norm(o, pk); };
MAKE.heart = () => norm(add(fat(hit(92, 58, .2, 1)), fat(hit(80, 52, .22, .75)), .19), .8);
MAKE.tomL = () => norm(add(fat(hit(150 * rr(.97, 1.03), 88, .34, 1), 1.8), gust({ dur: .05, fc: [[0, 1400]], q: .8, env: [[0, 1], [1, 0]], peak: .25 })), .85);
MAKE.tomH = () => norm(add(fat(hit(225 * rr(.97, 1.03), 150, .22, 1), 1.6), gust({ dur: .035, fc: [[0, 2600]], q: .8, env: [[0, 1], [1, 0]], peak: .22 })), .7);
MAKE.sting = () => norm(add(add(fat(hit(120, 46, 1.1, 1)), strings(1.7, [[220, 1], [233, .9], [311, .7], [466, .5]], 13, [[0, 0], [.02, 1], [.2, .55], [1, 0]], .75), .01), gust({ dur: .5, fc: [[0, 3800], [1, 500]], q: .6, env: [[0, 1], [1, 0]], peak: .4 })), .85);
MAKE.tense = () => strings(3.2, [[110, 1], [116.5, .8], [164.8, .45], [220, .3]], 9.5, [[0, 0], [.2, .8], [.75, 1], [1, 0]], .7);
MAKE.riser = () => norm(add(gust({ dur: 1.5, fc: [[0, 300], [1, 4200]], q: .9, env: [[0, 0], [.85, 1], [1, 0]], peak: .7 }), tone(1.5, [[0, 130], [1, 420]], [[0, 0], [.85, .8], [1, 0]], .4, .5)), .75);
MAKE.rush = () => gust({ dur: 1.5, fc: [[0, 500], [.5, 1500], [1, 600]], q: .6, env: [[0, 0], [.45, 1], [1, 0]], peak: .6 });
MAKE.flush = () => { let b = new Float32Array(1); const N = floor(rr(16, 24)); for (let i = 0; i < N; i++) { const at = pow(i / N, .8) * 1.5 + rr(0, .05); b = add(b, gust({ dur: rr(.035, .06), fc: [[0, rr(900, 1900)]], q: .9, env: [[0, 0], [.25, 1], [1, 0]], peak: rr(.4, 1) * (1 - .6 * i / N) }), at); } for (let i = 0; i < 4; i++) { const f = rr(1900, 2900); b = add(b, tone(.1, [[0, f], [.5, f * 1.25], [1, f * .9]], [[0, 0], [.2, 1], [1, 0]], .22), rr(.05, 1)); } return norm(b, .7); };
MAKE.snap2 = () => norm(chain([0, snap(1)], [.09, snap(.6)], [.16, brush(.7, .35)], [.55, hit(130, 70, .2, .6)]), .75);
MAKE.scurry = () => { const p = []; let t = 0; for (let i = 0; i < 11; i++) { p.push([t, brush(rr(.06, .11), rr(.3, .8))]); t += rr(.07, .13); } return norm(chain(...p), .6); };
MAKE.thunder = () => distant(norm(add(fat(gust({ dur: 3.6, fc: [[0, 190], [.15, 130], [1, 70]], q: .7, env: [[0, 0], [.04, 1], [.18, .5], [.32, .85], [.6, .35], [1, 0]], band: false, peak: 1 }), 1.8), gust({ dur: 1.2, fc: [[0, 520], [1, 160]], q: .7, env: [[0, 0], [.05, 1], [1, 0]], peak: .6 })), .9), 1500, .35);
const wood = (f, g) => norm(add(tone(.42, [[0, f], [1, f]], [[0, 0], [.012, 1], [.2, .3], [1, 0]], 1), tone(.09, [[0, f * 3.9], [1, f * 3.9]], [[0, 0], [.03, 1], [1, 0]], .35)), g);
MAKE.hum = () => distant(norm(add(tone(2.6, [[0, 150], [.35, 208], [.7, 190], [1, 140]], [[0, 0], [.22, 1], [.65, .8], [1, 0]], 1, .22), tone(2.6, [[0, 300], [.35, 416], [.7, 380], [1, 280]], [[0, 0], [.3, 1], [.6, .6], [1, 0]], .22)), .8), 2600, .4);   // คอยาวร้องฮัมนุ่ม ๆ ไม่ใช่คำราม
MAKE.breeze = () => gust({ dur: 3.2, fc: [[0, 700], [.45, 1900], [1, 600]], q: .5, env: [[0, 0], [.4, 1], [1, 0]], peak: .5, grain: 60 });
MAKE.knock = () => { const p = []; let t = 0; for (let i = 0; i < 9; i++) { p.push([t, add(tone(.05, [[0, 880], [1, 640]], [[0, 0], [.04, 1], [1, 0]], .8 - i * .05), crack(1, .02, 1400, 2400, .3))]); t += .062 + i * .002; } return norm(chain(...p), .6); };
// เครื่องดนตรีและเสียงการ์ตูน (ใช้ใน comic.js) ทุกเสียงดีดตั้งไว้ที่โน้ตโดกลาง 261.6 กระดิ่งสูงกว่าหนึ่งช่วง
const pluck = (f, dur, br, dec) => { const n = floor(dur * SR), N = Math.round(SR / f - .5), o = new Float32Array(n), r = new Float32Array(N); let l = 0; for (let i = 0; i < N; i++) { l += ((random() * 2 - 1) - l) * br; r[i] = l; } let k = 0; for (let i = 0; i < n; i++) { const v = r[k], w = r[(k + 1) % N]; o[i] = v * min(1, (n - i) / 2000); r[k] = (v + w) * .5 * dec; k = (k + 1) % N; } return o; };
const bell = (f, d, P) => { const n = floor(d * SR), o = new Float32Array(n); for (const [m, g, t] of P) for (let i = 0; i < n; i++) o[i] += g * sin(2 * PI * f * m * i / SR) * exp(-i / SR / t) * min(1, i / 30); const e = floor(.02 * SR); for (let i = 0; i < e; i++) o[n - 1 - i] *= i / e; return o; };
const GL = (f, d = 1.1) => bell(f, d, [[1, 1, .38], [2.76, .35, .16], [5.4, .12, .06]]), MB = (f, d = .55) => bell(f, d, [[1, 1, .15], [3.93, .28, .04], [9.2, .08, .015]]);
const slide = (a, b, d, vb = .02) => { const n = floor(d * SR), o = new Float32Array(n); let p = 0; for (let i = 0; i < n; i++) { const k = i / n; p += (a * pow(b / a, k * k * (3 - 2 * k))) * (1 + vb * sin(2 * PI * 7 * i / SR)) / SR; o[i] = (sin(2 * PI * p) + .12 * sin(6 * PI * p) + .03 * (random() * 2 - 1)) * min(1, k * 14, (1 - k) * 7); } return o; };
MAKE.pz = () => norm(pluck(261.6, .7, .42, .985), .8); MAKE.mb = () => norm(MB(261.6), .8); MAKE.gl = () => norm(GL(523.25), .6); MAKE.shk = () => gust({ dur: .05, fc: [[0, 3800]], q: .9, env: [[0, 0], [.3, 1], [1, 0]], peak: .5 });
MAKE.cl = () => { const n = floor(.42 * SR), o = new Float32Array(n); for (let i = 0; i < n; i++) { const t = i / SR, k = i / n, p = 2 * PI * 261.6 * t + .05 * sin(2 * PI * 5 * t) * k; o[i] = (sin(p) + .3 * sin(3 * p) + .1 * sin(5 * p) + .05 * sin(2 * p)) * min(1, t / .025) * pow(1 - k, .7); } return norm(o, .6); };
MAKE.boing = () => { const n = floor(.62 * SR), o = new Float32Array(n); let p = 0; for (let i = 0; i < n; i++) { const t = i / SR, k = i / n; p += (190 + 210 * k + 95 * sin(2 * PI * (15 - 5 * k) * t) * (1 - k)) / SR; o[i] = (sin(2 * PI * p) + .35 * sin(4 * PI * p) + .15 * sin(6 * PI * p)) * min(1, t / .006) * pow(1 - k, 1.6); } return norm(o, .7); };
MAKE.slideUp = () => norm(slide(520, 1240, .42), .5); MAKE.slideDn = () => norm(add(slide(1180, 330, .6), tone(.12, [[0, 420], [1, 190]], [[0, 0], [.1, 1], [1, 0]], .7), .58), .5);
MAKE.zip = () => norm(add(gust({ dur: .32, fc: [[0, 900], [1, 5200]], q: 1.4, env: [[0, 0], [.7, 1], [1, 0]], peak: .6 }), slide(420, 1500, .26, 0), .03, .35), .55);
MAKE.plop = () => norm(chain([0, tone(.11, [[0, 300], [1, 900]], [[0, 0], [.1, 1], [1, 0]], .8)], [.13, tone(.09, [[0, 420], [1, 1150]], [[0, 0], [.1, 1], [1, 0]], .5)]), .65);
MAKE.gulp = () => norm(chain([0, tone(.13, [[0, 420], [1, 170]], [[0, 0], [.1, 1], [1, 0]], .9)], [.15, tone(.12, [[0, 190], [1, 520]], [[0, 0], [.15, 1], [1, 0]], .7)]), .65);
MAKE.twinkle = () => norm(chain(...[0, 4, 7, 9, 12, 16, 19].map((s, i) => [i * .062, GL(1046.5 * pow(2, s / 12), .9), .55 + .06 * i])), .5);
MAKE.giggle = () => norm(chain(...[12, 9, 12, 9, 7, 4, 7, 4, 0].map((s, i) => [i * .068, MB(523.25 * pow(2, s / 12), .4), 1 - .04 * i])), .65);
MAKE.tada = () => { const C = (L, d) => L.reduce((b, s) => add(b, add(MB(261.6 * pow(2, s / 12), .7), pluck(261.6 * pow(2, s / 12), d, .5, .99), 0, .9)), new Float32Array(1)); return norm(add(chain([0, C([0, 4, 7], .3), .7], [.16, C([4, 7, 12], 1.1)]), MAKE.twinkle(), .2, .45), .7); };
MAKE.wah = () => { const W = (f, d, w) => { const n = floor(d * SR), o = new Float32Array(n); let p = 0, l = 0; for (let i = 0; i < n; i++) { const t = i / SR, k = i / n; p += f * (1 - .03 * k + w * sin(2 * PI * 5.5 * t)) / SR; const s = 2 * (p - floor(p)) - 1; l += (s - l) * (.05 + .07 * sin(PI * min(1, k * 1.6))); o[i] = l * min(1, t / .03, (1 - k) * 6); } return o; }; return norm(chain([0, W(233, .26, .003)], [.29, W(220, .26, .003)], [.58, W(207.6, .75, .02)]), .5); };
MAKE.win = () => norm(chain([0, wood(523, .7)], [.09, wood(659, .75)], [.18, wood(784, .8)], [.29, wood(1047, .95)]), .7);
MAKE.pop = () => norm(chain([0, wood(392, .8)], [.07, wood(587, .95)]), .7);
MAKE.sparkle = () => makers(SR).ONE.drip();
const STEPS = new Set(['footT', 'stomp', 'step', 'wade', 'wadeDeep']);
MAKE.burp = () => MAKE.grunt();
const loopify = (b, x) => { const n = floor(x * SR), L = b.length - n, r = b.slice(0, L); for (let i = 0; i < n; i++) { const k = i / n; r[i] = b[i] * Math.sqrt(k) + b[L + i] * Math.sqrt(1 - k); } return r; };
const wind = () => { const n = SR * 13, o = new Float32Array(n); let lo = 0, bp = 0; for (let i = 0; i < n; i++) { const t = i / SR, f = 300 + 45 * sin(t * .97) + 25 * sin(t * 2.3 + 1), w = 2 * sin(PI * f / SR), x = random() * 2 - 1; lo += w * bp; bp += w * (x - lo - bp / 1.1); o[i] = bp * (.88 + .08 * sin(t * .7 + 2) + .04 * sin(t * 1.9)); } return norm(loopify(o, 2), .5); };
const bugs = () => { const n = SR * 8, o = new Float32Array(n); for (const [f, r, d, g] of [[4300, 21, 1.9, 1], [5100, 31, 2.7, .6], [3300, 14, 4, .5]]) for (let i = 0; i < n; i++) { const t = i / SR, c = (t % d) / d; o[i] += g * sin(2 * PI * f * t) * pow(max(0, sin(PI * r * t)), 4) * max(0, sin(PI * min(1, c * 1.9))); } return norm(o, .4); };

// เสียงร้องของทั้งสามตัว: t_ = ส้ม, b_ = เขียว, f_ = ฟ้า
for (const k of WORDS) { MAKE['t_' + k] = () => growl('r', k); MAKE['b_' + k] = () => growl('b', k); MAKE['f_' + k] = () => growl('f', k); }
for (const [k, w] of Object.entries({ chirp: 'happy', chirp1: 'yeah', joy: 'woohoo', pal: 'friend', laugh: 'laugh', mrrp: 'curious', purr: 'love', whine: 'lonely', sob: 'cry', yelp: 'surprise', grunt: 'hm', yawn: 'yawn', snore: 'snore', sneeze: 'sick', growl: 'stern', bark: 'angry', inhale: 'ah' })) MAKE[k] = () => growl('r', w);
MAKE.roar = () => growl('r', 'roar'); MAKE.snort = () => growl('b', 'ah');
MAKE.bellow = () => MAKE.roar(); MAKE.footT = () => MAKE.step();
// เสียงธรรมชาติที่เลือกไว้ (CC0 ทั้งหมด จาก OpenGameArt): bear-growls, 80-cc0-creature-sfx-2, 25-cc0-mud-sfx, 40-cc0-water-splash-slime-sfx, water-splash-and-sand-footsteps
// รวมไว้ใน snd/nature.pcm (24 kHz โมโน 16 บิต) / NG = ความดังของแต่ละเสียง
let NAT = null; const NI = {bellow: [0, 35062], huff: [35062, 10780], chirp: [45842, 5336], footR: [51178, 2349], footT: [53527, 10080], splash: [63607, 22233], slosh: [85840, 14571], bubbles: [100411, 120208]};
const NG = { chirp: 1.35, huff: 1.25, footR: 1.3, splash: 1.35, slosh: 1.1 }, nat = (k, a = 1, z = a, g = 1) => { const [s, n] = NI[k], o = []; let p = 0; g *= NG[k] || 1; while (p < n - 1) { const q = p | 0, f = p - q; o.push((NAT[s + q] * (1 - f) + NAT[s + q + 1] * f) / 32768 * g); p += mixf(a, z, p / n); } return Float32Array.from(o); };
const NV = {
  bellow: () => { const a = nat('bellow', rr(.86, .92), rr(.80, .85), .55); return norm(add(a, growl('b', 'roar'), .05), .9); },
  stomp: () => nat('footR', rr(.92, 1.08)), step: () => nat('footR', rr(1, 1.14), undefined, .8), footT: () => nat('footT', rr(.93, 1.08)),
  splash: () => nat('splash', rr(.95, 1.04)), slosh: () => nat('slosh', rr(.92, 1.08)),
  blub: () => { const [s, n] = NI.bubbles, L = floor(SR * rr(.8, 1.1)), a = s + floor(random() * (n - L)), o = new Float32Array(L); for (let i = 0; i < L; i++) o[i] = NAT[a + i] / 32768 * .65 * min(1, i / 1400, (L - i) / 5000); return o; } };
// ฝากงานคำนวณเสียงให้เธรดเบื้องหลัง ถ้าเครื่องไม่รองรับก็คำนวณตรงนี้แทน
let WK = null, wid = 0; const WQ = new Map(), local = (f, a) => f === 'bed' ? bed(...a) : Promise.resolve(growl(...a));
const work = (f, ...a) => { if (WK === null) { try { WK = new Worker(new URL('./soundw.js', import.meta.url), { type: 'module' }); WK.onmessage = e => { const q = WQ.get(e.data.id); WQ.delete(e.data.id); if (q) e.data.d ? q.ok(e.data.d) : q.ok(local(q.f, q.a)); }; WK.onerror = () => { WK = false; const L = [...WQ.values()]; WQ.clear(); for (const q of L) q.ok(local(q.f, q.a)); }; } catch { WK = false; } } if (!WK) return local(f, a); return new Promise(ok => { WQ.set(++wid, { ok, f, a }); WK.postMessage({ id: wid, f, a }); }); };
const WHO = { t: 'r', b: 'b', f: 'f' };
export function createSound() {
  const MUS = .75, AIR = 6500; let tune = null, still = 1, prowl = rr(22, 36), hush = 0, bust = rr(9, 16), mus, mf, deep = false, aby = false, aG = null, wh = 5, dl = 14;
  let bedG, scF, scG, scene = null, SM = null; const SL = {}, SO = {}, SN = {};
  let rainG = null, ctx = null, out, wet, amb, bugG, LV = .9, muted = false, idle = rr(4, 9), last = {}; const bank = {}, log = [];
  const ready = Promise.resolve(true);
  fetch(new URL('snd/lion.pcm', import.meta.url)).then(r => r.ok ? r.arrayBuffer() : Promise.reject(r.status)).then(b => { LION = new Int16Array(b); for (const k in LV) { VO[k] = LV[k]; delete bank[k]; } }).catch(e => console.warn('lion', e));
  let uL = null, uG = null; const useNat = () => { if (!NAT) return; for (const k in NV) { VO[k] = NV[k]; delete bank[k]; } };
  fetch(new URL('snd/nature.pcm', import.meta.url)).then(r => r.ok ? r.arrayBuffer() : Promise.reject(r.status)).then(b => { NAT = new Int16Array(b); useNat(); api.nat = true; }).catch(e => console.warn('nature', e));
  // ฟองอากาศวนเบา ๆ ตลอดที่อยู่ใต้น้ำ
  const pool = v => { if (!ctx || !NAT) return; if (!uL && v) { uG = ctx.createGain(); uG.gain.value = 0; uG.connect(out); uL = ctx.createBufferSource(); uL.buffer = toBuf(nat('bubbles')); uL.loop = true; uL.connect(uG); uL.start(); } if (uG) uG.gain.setTargetAtTime(v ? .32 : 0, ctx.currentTime, v ? .9 : .25); };
  const bgLoad = k => { const o = SL[k] = { g: null, v: 0 }, C = ctx; (SYN[k] ? work('bed', SR, k).then(d => toBuf(d)) : fetch(new URL('snd/bg-' + k + '.m4a', import.meta.url)).then(r => r.ok ? r.arrayBuffer() : Promise.reject(r.status)).then(b => C.decodeAudioData(b))).then(b => { if (ctx !== C || SL[k] !== o) return; o.g = C.createGain(); o.g.gain.value = 0; o.g.connect(scG); o.src = [-.6, .6].map((p, i) => { const q = C.createBufferSource(); q.buffer = b; q.loop = true; if (!SYN[k]) { q.loopStart = .2; q.loopEnd = .2 + BG[k]; } let t = o.g; if (C.createStereoPanner) { t = C.createStereoPanner(); t.pan.value = p; t.connect(o.g); } q.connect(t); q.start(0, .2 + i * BG[k] * .43); return q; }); }).catch(e => { console.warn('bg', k, e); setTimeout(() => { if (SL[k] === o) delete SL[k]; }, 8000); }); };
  const bgDrop = k => { const o = SL[k]; delete SL[k]; for (const q of o.src || []) { try { q.stop(); } catch { } q.disconnect(); q.buffer = null; } o.g?.disconnect(); };
  let hG = null, hF = null, hS = null, hD = null, hB = null, hW = 0, hI = 0, hL = 0, hT = 0, cT = 1, sT = .5;
  const toBuf = d => { const b = ctx.createBuffer(1, d.length, SR); b.copyToChannel(d, 0); return b; };
  // แต่ละเสียงมี 2 แบบ สลับสุ่มกันไม่ให้ซ้ำหู
  const more = (k, n) => { const v = bank[k] ||= [], C = ctx; v.wait = (v.wait || 0) + 1; return work('growl', WHO[k[0]], k.slice(2)).then(d => { v.wait--; if (ctx === C && bank[k] === v && v.length < n) v.push(toBuf(d)); }); };
  const get = k => { const v = bank[k] ||= []; if (k[1] === '_') { const n = /_s\d$/.test(k) ? 4 : 3; if (!v.length) v.push(toBuf(MAKE[k]())); else if (v.length < n && !v.wait) more(k, n); return v[floor(random() * v.length)]; } if (v.length < (FAR.has(k) ? 1 : VO[k] || STEPS.has(k) || k[1] === '_' ? 5 : 2) && (v.length === 0 || random() < .6)) v.push(toBuf((VO[k] || MAKE[k])())); return v[floor(random() * v.length)]; };
  let dkG = null;   // หรี่เสียงฉากลงตอนน้องพูด จะได้ฟังชัด
  function boot() {
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return; ctx = new C(); const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -10; lim.ratio.value = 6; lim.connect(ctx.destination); out = ctx.createGain(); out.gain.value = muted ? 0 : LV; out.connect(lim);
    // เสียงก้องในป่า
    const n = floor(ctx.sampleRate * 1.9), ir = ctx.createBuffer(2, n, ctx.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let l = 0; for (let i = 0; i < n; i++) { const k = i / n; l += ((random() * 2 - 1) - l) * (.55 - .45 * k); d[i] = l * pow(1 - k, 3.2) * (i < 500 ? i / 500 : 1); } }
    const rev = ctx.createConvolver(); rev.buffer = ir; wet = ctx.createGain(); wet.gain.value = 1; wet.connect(rev); rev.connect(out);
    dkG = ctx.createGain(); dkG.connect(out); bedG = ctx.createGain(); bedG.connect(dkG); scF = ctx.createBiquadFilter(); scF.type = 'lowpass'; scF.frequency.value = 11000; scG = ctx.createGain(); scG.connect(scF).connect(dkG); amb = ctx.createGain(); amb.gain.value = 0; amb.connect(bedG); amb.gain.linearRampToValueAtTime(1, ctx.currentTime + 4); bugG = ctx.createGain(); bugG.gain.value = 0; bugG.connect(amb);
    const loop = (d, g, to) => { const s = ctx.createBufferSource(), q = ctx.createGain(); s.buffer = toBuf(d); s.loop = true; q.gain.value = g; s.connect(q).connect(to); s.start(); };
    setTimeout(() => loop(wind(), .1, amb), 60); setTimeout(() => loop(bugs(), 1, bugG), 260); setTimeout(() => loop(drone(), .13, amb), 420);
    // ป่าดงดิบรอบบ้าน: เสียงอัดจริง (RTB45, CC-BY 4.0) กรองเสียงแมลงแหลมลงให้ฟังสบาย
    tune = new Audio(new URL('snd/jungle.m4a', import.meta.url)); tune.loop = true; tune.preload = 'auto'; mus = ctx.createGain(); mus.gain.value = 0; mf = ctx.createBiquadFilter(); mf.type = 'lowpass'; mf.frequency.value = AIR; const hs = ctx.createBiquadFilter(); hs.type = 'highshelf'; hs.frequency.value = 2300; hs.gain.value = -11; ctx.createMediaElementSource(tune).connect(mf).connect(hs).connect(mus).connect(bedG); if (!muted) tune.play().catch(() => {}); mus.gain.setTargetAtTime(MUS, ctx.currentTime + .5, 2);
    // เตรียมเสียงล่วงหน้าทีละเสียง ไม่ให้ภาพสะดุด
    const vk = Object.keys(MAKE).filter(k => k[1] === '_'), pri = k => /_(s\d|greet|hm|happy|yeah|nice|laugh|curious)$/.test(k) ? 0 : 1; vk.sort((a, b) => pri(a) - pri(b)); (async () => { const C = ctx; for (const k of vk) { if (ctx !== C) return; if (!bank[k]?.length) await more(k, 3); } })(); const ks = Object.keys(MAKE).filter(k => k[1] !== '_'); const warm = () => { const k = ks.shift(); if (!k) return; if (!bank[k]) get(k); setTimeout(warm, 45); }; setTimeout(warm, 500);
  }
  const CRY = {};   // น้องที่ยังร้องและคำรามได้ ตอนนี้ปิดทั้งสามตัว อยากได้คืนเติม r: 1, t: 1, f: 1
  const play = (k, { gain = 1, rate = 1, pan = 0, far = .16, dest, who, when = 0, tune: exact } = {}) => {
    if (k[0] === 't' && k[1] === '_') { who ||= rate <= .9 ? 't' : rate >= 1.18 ? 'f' : 'r'; if (!CRY[who]) return; if (who === 't') { k = 'b' + k.slice(1); rate /= .8; gain *= .9; } else if (who === 'f') { k = 'f' + k.slice(1); rate /= 1.25; gain *= .8; } }
    if (aby && /roar|growl|bellow|farCall|farWalk|farTree|sting|rumble|twig|rustle|boing|snap|flush|breeze|scurry/i.test(k)) return;   // ใต้ทะเลไม่มีเสียงคำรามและเสียงป่า
    if (!VO[k] && !MAKE[k]) { if (!last['?' + k]) { last['?' + k] = 1; console.warn('ไม่มีเสียง', k); } (api.miss ||= new Set()).add(k); return; }   // ชื่อเสียงผิดต้องไม่ทำให้เรื่องหยุด
    if (!exact) { log.push(k); if (log.length > 400) log.shift(); } if (!ctx || muted || ctx.state !== 'running' || document.hidden) return; const now = ctx.currentTime; if (!exact) { if (now - (last[k] ?? -9) < .05) return; last[k] = now; } if (VO[k] && gain > .35 && !FAR.has(k) && !STEPS.has(k)) { mus.gain.cancelScheduledValues(now); mus.gain.setTargetAtTime(MUS * still * .55, now, .08); mus.gain.setTargetAtTime(MUS * still, now + 1.1, .6); }
    const s = ctx.createBufferSource(), g = ctx.createGain(), w = ctx.createGain(); s.buffer = get(k); s.playbackRate.value = exact ? rate : rate * rr(.95, 1.06); g.gain.value = gain; w.gain.value = far; let tail = g; if (pan && ctx.createStereoPanner) { tail = ctx.createStereoPanner(); tail.pan.value = pan; g.connect(tail); }
    s.connect(g); tail.connect(dest || out); tail.connect(w).connect(wet); s.start(when ? now + when : 0); return s.buffer.duration / s.playbackRate.value;
  };
  const wake = () => { if (muted) return; if (!ctx) boot(); if (ctx && ctx.state !== 'running') ctx.resume().catch(() => {}); if (tune && tune.paused) tune.play().catch(() => {}); };
  for (const e of ['pointerup', 'touchend', 'click', 'keydown']) addEventListener(e, wake, { passive: true, capture: true });
  document.addEventListener('visibilitychange', () => { if (ctx) { if (document.hidden) { tune?.pause(); ctx.suspend(); } else if (!muted) { ctx.resume().catch(() => {}); tune?.play().catch(() => {}); } } });
  const api = {
    play, fx: (k, o = {}) => play(k, { ...o, dest: dkG }), log, MAKE, VO, ready, SR, get state() { return ctx ? ctx.state : 'none'; }, get time() { return ctx ? ctx.currentTime : 0; }, tapOut() { const a = ctx.createAnalyser(); a.fftSize = 2048; out.connect(a); return a; },
    set level(v) { LV = v; if (ctx && !muted) out.gain.setTargetAtTime(v, ctx.currentTime, .1); }, get level() { return LV; },
    mute(v) { muted = v; if (!v && !ctx && navigator.userActivation?.hasBeenActive) boot(); if (ctx) { out.gain.setTargetAtTime(v ? 0 : LV, ctx.currentTime, .04); if (v) tune?.pause(); else { ctx.resume().catch(() => {}); tune?.play().catch(() => {}); } } },
    // เล่นคำพูดของน้อง: ถอดเสียงก่อน แล้วค่อยพูด คืน null ถ้าเครื่องยังไม่ยอมให้มีเสียง
    decode(ab) { return ctx ? new Promise((ok, no) => { const p = ctx.decodeAudioData(ab, ok, no); if (p?.catch) p.catch(no); }) : Promise.reject('no ctx'); },
    speak(buf, end, gain = 1, rate = 1, from = 0) { if (!ctx || muted || ctx.state !== 'running' || document.hidden) return null; const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buf; s.playbackRate.value = rate; g.gain.value = gain; s.connect(g).connect(out); s.onended = end; const t0 = ctx.currentTime + .005; s.start(t0, from); return { at: () => { const e = ctx ? ctx.currentTime - t0 - (ctx.outputLatency || ctx.baseLatency || 0) : 0; return e > 0 ? from + e * rate : 0; }, stop() { s.onended = null; g.gain.setTargetAtTime(0, ctx?.currentTime || 0, .02); try { s.stop((ctx?.currentTime || 0) + .1); } catch {} } }; },
    duck(v) { if (ctx && dkG) dkG.gain.setTargetAtTime(v ? .38 : 1, ctx.currentTime, v ? .12 : .5); if (ctx && hD) hD.gain.setTargetAtTime(v ? .5 : 1, ctx.currentTime, v ? .08 : .35); },
    get io() { return ctx && ctx.state === 'running' && !muted && dkG ? { ctx, out: dkG, wet } : null; }, get tune() { return tune; }, close() { muted = true; if (tune) { tune.pause(); tune.removeAttribute('src'); tune.load(); } for (const k in bank) delete bank[k]; ctx?.close().catch(() => {}); ctx = null; hG = hD = hS = hB = null; hW = 0; }, prowlIn(s) { prowl = s; }, bustIn(s) { bust = s; }, get quiet() { return still; }, rain(k) { if (!ctx || muted) return; if (!rainG) { if (k < .02) return; rainG = ctx.createGain(); rainG.gain.value = 0; rainG.connect(out); const n = SR * 6, o = new Float32Array(n); let a = 0, b = 0; for (let i = 0; i < n; i++) { const x = random() * 2 - 1; a += (x - a) * .55; b += (a - b) * .05; o[i] = (a - b) * .5; } for (let j = 0; j < 520; j++) { const at = floor(random() * (n - 900)), f = 900 + random() * 2600, g = .15 + random() * .5; for (let i = 0; i < 800; i++) o[at + i] += g * sin(2 * PI * f * i / SR) * Math.exp(-i / 130); } const s = ctx.createBufferSource(); s.buffer = toBuf(norm(loopify(o, 1), .6)); s.loop = true; s.connect(rainG); s.start(); } rainG.gain.setTargetAtTime(.2 * k, ctx.currentTime, .4); }, abyss(v, dt = 0) {
      if (v && aby && ctx?.state === 'running' && !muted) { if ((wh -= dt) < 0) { wh = rr(17, 30); play('whale' + (1 + floor(random() * 3)), { gain: rr(.30, .48), rate: rr(.82, 1.02), pan: rr(-.7, .7), far: 1 }); } if ((dl -= dt) < 0) { dl = rr(14, 34); play('dolphin' + (1 + floor(random() * 2)), { gain: rr(.10, .18), rate: rr(.9, 1.1), pan: rr(-.85, .85), far: .8 }); } }
      if (v && !aby) { wh = 5; dl = 14; }   // ใต้ทะเลลึก: ปิดเสียงป่ากับชายหาด เหลือเสียงน้ำทุ้มไหลวน ฟองอากาศ และเสียงตัวเรือ
      if (!ctx || v === aby) return; aby = v; if (v) this.chaseReady(); const now = ctx.currentTime;
      if (v && !aG) { aG = ctx.createGain(); aG.gain.value = 0; aG.connect(out); const n = SR * 16, o = new Float32Array(n); let a = 0, c = 0, h = 0; for (let i = 0; i < n; i++) { const t = i / SR, x = random() * 2 - 1; a += (x - a) * .012; c += (a - c) * .03; h += (x - h) * .05; const w = .62 + .38 * sin(2 * PI * t / 16), u = .5 + .5 * sin(2 * PI * t / 8 + 2); o[i] = c * 9 * w + (h - a) * .10 * u + .05 * sin(2 * PI * 46 * t) * w + .035 * sin(2 * PI * 69 * t) * u; } const s = ctx.createBufferSource(); s.buffer = toBuf(norm(loopify(o, 2), .7)); s.loop = true; s.connect(aG); s.start(); }
      aG?.gain.setTargetAtTime(v ? .42 : 0, now, v ? 1.6 : .5); scF.frequency.setTargetAtTime(v ? 25 : deep ? 420 : 11000, now, .5); mf.frequency.setTargetAtTime(v ? 25 : deep ? 650 : AIR, now, .5); },
    punch() { if (!ctx || !hD) return; const g = hD.gain, t = ctx.currentTime, v = g.value; g.cancelScheduledValues(t); g.setValueAtTime(v, t); g.linearRampToValueAtTime(.22, t + .015); g.setTargetAtTime(v > .4 ? 1 : .5, t + .16, .12); },
    // ดนตรีไล่ล่า: กลองรัวกับสายต่ำเสียดกัน ยิ่งใกล้ยิ่งเร่ง  lv = ความเดือด 0-1  hb = หัวใจ 0-1  nr = ความใกล้ 0-1
    hunt(lv, hb, nr, dt) {
      if (!ctx || muted || ctx.state !== 'running') return; const now = ctx.currentTime;
      if (hb > .02 && (hT -= dt) < 0) { hT = 60 / (66 + 34 * lv + 52 * nr); play('lub', { gain: .75 * hb, rate: 1 + .12 * lv }); }
      if (lv > .3) { wh = max(wh, 5); dl = max(dl, 7); if ((cT -= dt * (.4 + nr)) < 0) { cT = rr(1.4, 3.2); play('creak', { gain: .16 + .30 * nr, rate: rr(.7, 1.15), pan: rr(-.5, .5) }); } if ((sT -= dt * (.35 + nr)) < 0) { sT = rr(1.0, 2.1); play('surge', { gain: .25 + .45 * nr, rate: rr(.75, 1.3), pan: rr(-.7, .7) }); } }
      api.hv = lv; if (!hB) { api.chaseReady(); return; }
      if (!hG) { hG = ctx.createGain(); hG.gain.value = 0; hF = ctx.createBiquadFilter(); hF.type = 'lowpass'; hF.frequency.value = 900; hD = ctx.createGain(); hF.connect(hG).connect(hD).connect(out); }
      // เริ่มต้นเพลงพร้อมกันทั้งสามชั้นตอนถูกไล่ เงียบสนิทแล้วค่อยปิด รอบหน้าจึงขึ้นต้นเพลงใหม่
      if (!hS && lv > .06) { hS = {}; const at = now + .04; for (const k in hB) { const q = ctx.createBufferSource(), g = ctx.createGain(); q.buffer = hB[k]; q.loop = true; g.gain.value = k === 'low' ? .8 : 0; q.connect(g).connect(hF); q.start(at); hS[k] = { q, g }; } hI = 0; }
      if (!hS) return; if (lv < .01) { if ((hI += dt) > 3) { for (const k in hS) hS[k].q.stop(); hS = null; hL = 0; hG.gain.value = 0; return; } } else hI = 0;
      const u = lv > hL ? .22 : .8, hot = max(0, min(1, (lv - .55) / .35)), all = min(1, hot * (.55 + .75 * nr)); hL = lv;
      hG.gain.setTargetAtTime(.62 * min(1, lv * 1.15), now, u); hF.frequency.setTargetAtTime(1100 + 7000 * lv * (.5 + .5 * nr), now, .3);
      hS.perc.g.gain.setTargetAtTime(.25 * lv + .5 * all, now, .4); hS.top.g.gain.setTargetAtTime(.75 * all, now, .5); for (const k in hS) hS[k].q.playbackRate.setTargetAtTime(1 + .05 * nr, now, .8); },
    // ปั้นเพลงไล่ล่าไว้ล่วงหน้าทีละนิด ภาพไม่สะดุด
    chaseReady() { if (hW || !ctx) return; hW = 1; const C = ctx, g = chaseMusic(SR), step = () => { if (ctx !== C) return; const q = g.next(); if (!q.done) return setTimeout(step, 60); const o = {}; for (const k in q.value) o[k] = toBuf(q.value[k]); hB = o; }; setTimeout(step, 60); }, get chase() { return hS && { ready: !!hB, on: hG.gain.value, perc: hS.perc.g.gain.value, top: hS.top.g.gain.value, duck: hD.gain.value }; },
    get aby() { return aby; }, under(v) { if (!ctx || v === deep) return; deep = v; pool(v); scF.frequency.setTargetAtTime(v ? 420 : 11000, ctx.currentTime, .3); mf.frequency.setTargetAtTime(v ? 650 : AIR, ctx.currentTime, .35); },
    // เสียงประจำฉากตอนเดินทาง: s = ระยะตามทาง, null = อยู่บ้าน
    scene(s, dt) {
      if (!ctx || muted) return; const now = ctx.currentTime; if (s === null) { if (scene) { scene = null; bedG.gain.setTargetAtTime(1, now, 1.2); for (const k in SL) if (SL[k].g) { SL[k].v = 0; SL[k].g.gain.setTargetAtTime(0, now, .7); } setTimeout(() => { if (!scene) for (const k in SL) bgDrop(k); }, 6000); } return; }
      SM ||= makers(SR); const m = scene = mix(s); if ((this.st = (this.st || 0) - dt) > 0) return; this.st = .15; bedG.gain.setTargetAtTime(m.bed, now, .8);
      // โหลดเฉพาะเสียงของฉากนี้กับฉากถัดไป ผ่านไปแล้วก็ทิ้ง ไม่ให้กินหน่วยความจำ
      const nx = mix(s + 24).loop; for (const k in BG) { const v = m.loop[k], o = SL[k]; if (!o) { if (v > .01 || nx[k] > .01) bgLoad(k); continue; } if (!o.g) continue; if (abs(v - o.v) > .004 || v === 0 && o.v) { o.v = v; o.g.gain.setTargetAtTime(v * .8, now, .5); } if (v > .01 || nx[k] > .01) o.idle = 0; else if ((o.idle = (o.idle || 0) + .15) > 5) bgDrop(k); }
      for (const k in m.one) { const [v, a, b] = m.one[k]; if (v < .02) { SN[k] = min(SN[k] ?? 9, rr(.5, a + 1)); continue; } if ((SN[k] = (SN[k] ?? rr(.3, a)) - .15) > 0 || deep) continue; SN[k] = rr(a, b); const L = SO[k] ||= []; if (L.length < 5) L.push(toBuf(SM.ONE[k]())); const q = ctx.createBufferSource(), g = ctx.createGain(), w = ctx.createGain(); q.buffer = L[floor(random() * L.length)]; q.playbackRate.value = rr(.94, 1.06); g.gain.value = v * rr(.65, 1) * 1.5; w.gain.value = /drip|boom|crash|ptero/.test(k) ? 1.1 : .35; let t = g; if (ctx.createStereoPanner) { t = ctx.createStereoPanner(); t.pan.value = rr(-.85, .85); g.connect(t); } q.connect(g); t.connect(scG); t.connect(w).connect(wet); q.start(); this.ones = (this.ones || []).slice(-60); this.ones.push(k); }
    }, get SL() { return SL; }, get bed() { return bedG?.gain.value; },
    // เสียงป่า: กลางคืนแมลงดังขึ้น นาน ๆ ทีมีเสียงร้องไกล ๆ
    ambient(dt, night) { if (!ctx || muted) return; bugG.gain.value = 0; // แมลงสังเคราะห์ใช้เฉพาะตอนโหลดเสียงป่าจริงไม่ได้
      if (scene && scene.bed < .6 && !hush) return;   // อยู่ในฉากอื่น ไม่ใช้เสียงป่าที่บ้าน
      idle -= dt; if (idle < 0) { idle = rr(16, 34); const k = [scene ? 'twig' : 'rumble', 'twig', 'twig', 'rustle'][floor(random() * 4)], p = rr(-.8, .8); play(k, { gain: { rumble: .4, twig: .2, rustle: .14 }[k], rate: rr(.7, .95), pan: p, far: .9 }); }
      // เสียงคำรามไกล ๆ: แมลงเงียบลงก่อนราว 3 วินาที แล้วจึงคำราม ป่าค่อย ๆ กลับมาส่งเสียงทีหลัง
      const calm = (v, tc) => { still = v; mus.gain.cancelScheduledValues(ctx.currentTime); mus.gain.setTargetAtTime(MUS * v, ctx.currentTime, tc); amb.gain.cancelScheduledValues(ctx.currentTime); amb.gain.setTargetAtTime(.25 + .75 * v, ctx.currentTime, tc); };
      // ออกเดินทางแล้วไม่มีเสียงคำรามหรือเสียงบุกป่าสุ่ม เหลือแค่ที่บ้าน (บ้านต้นไม้สั่งเองตอนตัวใหญ่มา)
      if (scene) { if (hush) { hush = 0; calm(1, 1.5); } prowl = max(prowl, 24); bust = max(bust, 14); return; }
      // บุกป่า: เดินผ่านไปหรือต้นไม้หัก เว้นช่วงที่ป่ากำลังเงียบรอคำราม
      if (!deep && !hush) { bust -= dt; if (bust < 0) { bust = rr(26, 60); prowl = max(prowl, 8.5); idle = max(idle, 6); const k = random() < .6 ? 'farWalk' : 'farTree'; play(k, { gain: { farWalk: .6, farTree: .7 }[k], rate: rr(.9, 1.05), pan: rr(-.65, .65), far: .6 }); this.stir?.(k); setTimeout(() => { delete bank[k]; get(k); }, 11000); } }
      if (deep && !hush) return; prowl -= dt; if (!hush && prowl < 3.2) { hush = 1; calm(.12, .7); idle = max(idle, 9); }
      if (hush === 1 && prowl < 0) { hush = 2; const k = ['farRoar', 'farRoar', 'farCall', 'farGrowl'][floor(random() * 4)]; play(k, { gain: { farRoar: .95, farCall: .75, farGrowl: 1 }[k], rate: rr(.88, 1.06), pan: rr(-.55, .55), far: .7 }); this.heard?.(k); setTimeout(() => { delete bank[k]; get(k); }, 9000); }
      if (hush === 2 && prowl < -5) { hush = 0; prowl = rr(60, 130); calm(1, 3); } },
  };
  return api;
}
