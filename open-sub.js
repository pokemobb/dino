// เสียงเรือดำน้ำตอนใส่ชุดเคลื่อนที่ใต้น้ำ: เครื่องยนต์ทุ้ม ใบพัดตีน้ำเป็นจังหวะ เร็วขึ้นตามความเร็ว
export function subVoice(ctx, out) {
  const G = (v, to) => { const g = ctx.createGain(); g.gain.value = v; g.connect(to); return g; }, L = [], master = G(0, out), eq = ctx.createBiquadFilter(); eq.type = 'lowpass'; eq.frequency.value = 300; eq.Q.value = .8; eq.connect(master);
  const osc = (type, f, v, to) => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; o.connect(G(v, to)); o.start(); L.push(o); return o; };
  // ใบพัดเปิดปิดเสียงเป็นจังหวะ ทั้งเครื่องยนต์และน้ำจึงเต้นไปด้วยกัน
  const beat = G(.72, eq), a = osc('sawtooth', 48, .34, beat), b = osc('sawtooth', 48.4, .30, beat), m = osc('triangle', 144, .42, beat);
  const n = ctx.sampleRate * 3 | 0, B = ctx.createBuffer(1, n, ctx.sampleRate), D = B.getChannelData(0); let p = 0; for (let i = 0; i < n; i++) { p = .55 * p + .45 * (Math.random() * 2 - 1); D[i] = p; } for (let i = 0; i < 4000; i++) { const k = i / 4000; D[i] = D[i] * k + D[n - 4000 + i] * (1 - k); }
  const w = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), wash = G(.5, master); w.buffer = B; w.loop = true; w.loopEnd = (n - 4000) / ctx.sampleRate; bp.type = 'bandpass'; bp.frequency.value = 420; bp.Q.value = .8; w.connect(bp); bp.connect(wash); w.start(); L.push(w);
  const lfo = ctx.createOscillator(); lfo.frequency.value = 5; lfo.connect(G(.28, beat.gain)); lfo.connect(G(.30, wash.gain)); lfo.start(); L.push(lfo); const wh = osc('sine', 300, .045, master);
  return { set(k, v) { const t = ctx.currentTime, s = (q, x, c = .22) => q.setTargetAtTime(x, t, c), f = 46 + 26 * k; s(a.frequency, f); s(b.frequency, f * 1.009); s(m.frequency, f * 3); s(wh.frequency, 270 + 230 * k, .4); s(eq.frequency, 240 + 420 * k); s(bp.frequency, 340 + 420 * k); s(lfo.frequency, 4.2 + 6.5 * k, .35); s(master.gain, v, v ? .16 : .35); }, stop() { const t = ctx.currentTime + 1.6; for (const o of L) o.stop(t); setTimeout(() => master.disconnect(), 1900); } };
}
export function createSub({ snd }) {
  let V = null, C = null, off = 0, k = 0;
  return { get on() { return !!V; }, tick(dt, on, v, dash) { const io = snd.io; if (V && (!io || io.ctx !== C)) V = null; if (!io) return; if (!on) { if (V) { if (!off) V.set(k, 0); if ((off += dt) > 1.4) { V.stop(); V = null; } } return; } if (!V) { V = subVoice(C = io.ctx, io.out); k = 0; } off = 0; const t = Math.min(1, v / 9) * .85 + (dash ? .3 : 0); k += (t - k) * (1 - Math.exp(-dt * 3)); V.set(k, .05 + .27 * Math.min(1, k * 1.4)); } };
}
