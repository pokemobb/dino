// เสียงเตือนพลังงานใกล้หมด: ต่ำกว่า 25 ติ๊ดสองครั้ง ต่ำกว่า 10 ถี่ขึ้น หมดแล้วเสียงไล่ลงหนึ่งครั้ง
export function warnTone(ctx, out, kind) {
  const t0 = ctx.currentTime + .02, N = { low: [[880, 0, .09], [880, .16, .09]], crit: [[1175, 0, .07], [1175, .11, .07], [1175, .22, .07]], out: [[660, 0, .13], [494, .15, .13], [330, .30, .26]] }[kind], g = ctx.createGain(); g.gain.value = { low: .20, crit: .24, out: .24 }[kind]; g.connect(out);
  for (const [f, a, d] of N) for (const [type, m, v] of [['triangle', 1, 1], ['sine', 2, .3]]) { const o = ctx.createOscillator(), e = ctx.createGain(), t = t0 + a; o.type = type; o.frequency.value = f * m; e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(v, t + .008); e.gain.setValueAtTime(v, t + d * .6); e.gain.linearRampToValueAtTime(0, t + d); o.connect(e); e.connect(g); o.start(t); o.stop(t + d + .02); }
  setTimeout(() => g.disconnect(), 1200);
}
export function createWarn({ snd }) {
  let suit = null, st = 0, T = 0, idle = 9, last = 100; const play = k => { const io = snd.io; if (io) warnTone(io.ctx, io.out, k); me.n[k]++; };
  const me = { n: { low: 0, crit: 0, out: 0 }, tick(dt, on, k, en, use) {
    if (!on || !k) { suit = null; return; } if (k !== suit) { suit = k; st = en < use ? 3 : 0; last = en; T = 0; idle = 9; }
    idle = en < last - .01 ? 0 : idle + dt; last = en; T -= dt;
    if (en > 30) st = 0; else if (st === 3 && en > 15) st = 1; /* เติมกลับมาแล้ว พร้อมเตือนรอบใหม่ */
    const s = en < use ? 3 : en < 10 ? 2 : en < 25 ? 1 : 0; if (idle > 1.2 && s < 3) return; /* เตือนเฉพาะตอนกำลังใช้พลังงาน */
    if (s > st) { st = s; T = [0, 5, 1.5, 0][s]; play(['', 'low', 'crit', 'out'][s]); } else if (s === 2 && T <= 0) { T = 1.5; play('crit'); }
  } }; return me;
}
