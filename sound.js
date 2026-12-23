// เสียงทั้งหมดสังเคราะห์ด้วยโค้ด ไม่มีไฟล์เสียง: คำนวณคลื่นทีละตัวอย่างแล้วเก็บเป็นบัฟเฟอร์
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
  thud: () => norm(add(hit(92, 38, .5, 1), crack(16, .3, 500, 2200, .3), .01), .9),
  snap: () => norm(chain([0, crack(4, .05, 1800, 4200, .8)], [.004, hit(240, 90, .1, .8)]), .75),
  chomp: () => norm(chain([0, crack(20, .24, 900, 3600, .8)], [0, hit(190, 85, .13, .6)], [.05, gust({ dur: .2, fc: [[0, 500], [.5, 1300], [1, 420]], q: 2.2, env: [[0, 0], [.3, 1], [1, 0]], peak: .4 })]), .75),
  chew: () => norm(chain(...[0, .19, .38].map(t => [t, add(gust({ dur: .13, fc: [[0, 380], [.5, rr(900, 1300)], [1, 420]], q: 3, env: [[0, 0], [.35, 1], [1, 0]], peak: .5 }), crack(5, .1, 900, 2600, .3))])), .42),
  gulp: () => norm(add(tone(.2, [[0, 210], [.4, 130], [1, 330]], [[0, 0], [.2, 1], [.6, .5], [1, 0]], .6, .3), gust({ dur: .12, fc: [[0, 420], [1, 900]], q: 4, env: [[0, 0], [.4, 1], [1, 0]], peak: .3 })), .55),
  lap: () => norm(add(tone(.09, [[0, rr(420, 560)], [1, rr(900, 1250)]], [[0, 0], [.1, 1], [1, 0]], .5), gust({ dur: .14, fc: [[0, 1600], [1, 3200]], q: 1.2, env: [[0, 0], [.1, 1], [1, 0]], peak: .25 })), .4),
  shower: () => { let b = gust({ dur: 4.4, fc: [[0, 3000], [.5, 3600], [1, 2800]], q: .6, env: [[0, 0], [.08, 1], [.88, .9], [1, 0]], peak: .4, grain: 900 }); for (let i = 0; i < 70; i++) { const f = rr(500, 1500); b = add(b, tone(rr(.03, .07), [[0, f], [1, f * 1.7]], [[0, 0], [.1, 1], [1, 0]], rr(.03, .13)), rr(.2, 4.1)); } b = b.slice(0, floor(4.4 * SR)); for (let i = 0; i < b.length; i++) b[i] = tanh(b[i] * 3.2); return norm(b, .42); },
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
const loopify = (b, x) => { const n = floor(x * SR), L = b.length - n, r = b.slice(0, L); for (let i = 0; i < n; i++) { const k = i / n; r[i] = b[i] * Math.sqrt(k) + b[L + i] * Math.sqrt(1 - k); } return r; };
const wind = () => { const n = SR * 13, o = new Float32Array(n); let lo = 0, bp = 0; for (let i = 0; i < n; i++) { const t = i / SR, f = 300 + 170 * sin(t * .97) + 90 * sin(t * 2.3 + 1), w = 2 * sin(PI * f / SR), x = random() * 2 - 1; lo += w * bp; bp += w * (x - lo - bp / 1.1); o[i] = bp * (.6 + .28 * sin(t * .7 + 2) + .12 * sin(t * 1.9)); } return norm(loopify(o, 2), .5); };
const bugs = () => { const n = SR * 8, o = new Float32Array(n); for (const [f, r, d, g] of [[4300, 21, 1.9, 1], [5100, 31, 2.7, .6], [3300, 14, 4, .5]]) for (let i = 0; i < n; i++) { const t = i / SR, c = (t % d) / d; o[i] += g * sin(2 * PI * f * t) * pow(max(0, sin(PI * r * t)), 4) * max(0, sin(PI * min(1, c * 1.9))); } return norm(o, .4); };

export function createSound() {
  let ctx = null, out, wet, amb, bugG, muted = false, idle = rr(4, 9), last = {}; const bank = {}, log = [];
  const toBuf = d => { const b = ctx.createBuffer(1, d.length, SR); b.copyToChannel(d, 0); return b; };
  // แต่ละเสียงมี 2 แบบ สลับสุ่มกันไม่ให้ซ้ำหู
  const get = k => { const v = bank[k] ||= []; if (v.length < 2 && (v.length === 0 || random() < .5)) v.push(toBuf(MAKE[k]())); return v[floor(random() * v.length)]; };
  function boot() {
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return; ctx = new C(); const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -10; lim.ratio.value = 6; lim.connect(ctx.destination); out = ctx.createGain(); out.gain.value = muted ? 0 : .9; out.connect(lim);
    // เสียงก้องในป่า
    const n = floor(ctx.sampleRate * 1.9), ir = ctx.createBuffer(2, n, ctx.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let l = 0; for (let i = 0; i < n; i++) { const k = i / n; l += ((random() * 2 - 1) - l) * (.55 - .45 * k); d[i] = l * pow(1 - k, 3.2) * (i < 500 ? i / 500 : 1); } }
    const rev = ctx.createConvolver(); rev.buffer = ir; wet = ctx.createGain(); wet.gain.value = 1; wet.connect(rev); rev.connect(out);
    amb = ctx.createGain(); amb.gain.value = 0; amb.connect(out); amb.gain.linearRampToValueAtTime(1, ctx.currentTime + 4); bugG = ctx.createGain(); bugG.gain.value = .02; bugG.connect(amb);
    const loop = (d, g, to) => { const s = ctx.createBufferSource(), q = ctx.createGain(); s.buffer = toBuf(d); s.loop = true; q.gain.value = g; s.connect(q).connect(to); s.start(); };
    setTimeout(() => loop(wind(), .2, amb), 60); setTimeout(() => loop(bugs(), 1, bugG), 260);
    // เตรียมเสียงล่วงหน้าทีละเสียง ไม่ให้ภาพสะดุด
    const ks = Object.keys(MAKE); const warm = () => { const k = ks.shift(); if (!k) return; if (!bank[k]) get(k); setTimeout(warm, 45); }; setTimeout(warm, 500);
  }
  const play = (k, { gain = 1, rate = 1, pan = 0, far = .16, dest } = {}) => {
    log.push(k); if (log.length > 400) log.shift(); if (!ctx || muted || ctx.state !== 'running' || document.hidden) return; const now = ctx.currentTime; if (now - (last[k] ?? -9) < .05) return; last[k] = now;
    const s = ctx.createBufferSource(), g = ctx.createGain(), w = ctx.createGain(); s.buffer = get(k); s.playbackRate.value = rate * rr(.95, 1.06); g.gain.value = gain; w.gain.value = far; let tail = g; if (pan && ctx.createStereoPanner) { tail = ctx.createStereoPanner(); tail.pan.value = pan; g.connect(tail); }
    s.connect(g); tail.connect(dest || out); tail.connect(w).connect(wet); s.start();
  };
  const wake = () => { if (muted) return; if (!ctx) boot(); if (ctx && ctx.state !== 'running') ctx.resume().catch(() => {}); };
  for (const e of ['pointerup', 'touchend', 'click', 'keydown']) addEventListener(e, wake, { passive: true, capture: true });
  document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : muted || ctx.resume().catch(() => {}); });
  return {
    play, log, MAKE, SR, get state() { return ctx ? ctx.state : 'none'; }, tapOut() { const a = ctx.createAnalyser(); a.fftSize = 2048; out.connect(a); return a; },
    mute(v) { muted = v; if (ctx) { out.gain.setTargetAtTime(v ? 0 : .9, ctx.currentTime, .04); if (!v) ctx.resume().catch(() => {}); } },
    // เสียงป่า: กลางคืนแมลงดังขึ้น นาน ๆ ทีมีเสียงร้องไกล ๆ
    ambient(dt, night) { if (!ctx || muted) return; bugG.gain.value = .018 + .07 * night; idle -= dt; if (idle < 0) { idle = rr(9, 21); const k = ['cryA', 'cryB', 'rumble', 'twig', 'cryB', 'rustle'][floor(random() * 6)], p = rr(-.8, .8); play(k, { gain: { cryA: .1, cryB: .2, rumble: .4, twig: .22, rustle: .16 }[k], rate: rr(.8, 1.1), pan: p, far: .9 }); } },
  };
}
