// เสียงตื่นเต้น: หัวใจเต้น กลองเร่งจังหวะ เครื่องสายสั่น เสียงกระแทกตอนตกใจ และเหตุการณ์ในป่าแทรกเป็นระยะ
export function createThrill(snd) {
  const R = Math.random, rr = (a, b) => a + (b - a) * R(), fx = (k, o) => snd.fx(k, o);
  let beat = 0, n = 0, drum = 0, heart = 0, ht = 0, pad = 0, rush = 0, wild = rr(5, 9), was = {}, acc = 9, lastW = '', cool = {};
  const once = (k, gap, f) => { if ((cool[k] || 0) > 0) return; cool[k] = gap; f(); };
  const log = [];
  return { log,
    // ประโยคอารมณ์แรง: แทรกเสียงสั้น ๆ รับมุก ไม่ทุกประโยค
    line(tone, far) { if (acc > 0) return; if (tone === 'surprise') { acc = 5; fx('pop', { gain: .3, rate: rr(.95, 1.1) }); } else if (['woohoo', 'yeah', 'laugh', 'lol'].includes(tone) && R() < .6) { acc = 8; fx('win', { gain: .24, rate: rr(.96, 1.08) }); } },
    // s: {quiet, fear 0..1, hide, run 0..1, rush, low, under, wild}
    step(dt, s) {
      acc -= dt; for (const k in cool) cool[k] -= dt; if (s.quiet) { drum = heart = 0; was = {}; return; }
      const ease = (v, to, a, b) => v + (to - v) * (1 - Math.exp(-dt * (to > v ? a : b)));
      if (s.shock && !was.shock) once('shock', 4, () => { fx('sting', { gain: .75, far: .5 }); log.push('sting'); setTimeout(() => fx('flush', { gain: .5, pan: rr(-.6, .6), far: .4 }), 260); });
      if (s.run > .3 && !(was.run > .3)) once('rise', 6, () => { fx('riser', { gain: .4, far: .3 }); log.push('riser'); });
      if (was.hide && !s.hide && !s.shock && !(s.run > .3)) once('safe', 12, () => { fx('win', { gain: .4, rate: .92 }); log.push('safe'); });
      // กลองวิ่ง: ยิ่งตื่นเต้นยิ่งถี่และดัง
      drum = ease(drum, s.run, 3, 1.2); if (drum > .12) { if ((beat -= dt) <= 0) { const k = n++ % 8; beat += (.236 - .05 * drum); if (beat < 0) beat = .02; const g = [1, .25, .5, .7, .9, .3, .75, .55][k]; if (g > .28 || drum > .6) fx(k % 4 === 0 ? 'tomL' : 'tomH', { gain: g * (.2 + .42 * drum), rate: k % 3 === 0 ? 1 : 1.12, pan: k % 2 ? .25 : -.25, far: .2 }); if (k === 0) log.push('drum'); } } else { beat = 0; n = 0; }
      // แอบเงียบ ๆ: หัวใจเต้น กับเครื่องสายสั่นต่ำ
      heart = ease(heart, s.hide ? 1 : 0, 2, 1); if (heart > .15 && (ht -= dt) <= 0) { ht = s.low ? .66 : .82; fx('heart', { gain: .75 * heart, far: .08 }); log.push('heart'); }
      if ((s.hide || s.run > .75) && (pad -= dt) <= 0) { pad = 2.7; fx('tense', { gain: s.hide ? .3 : .24, rate: s.run > .75 ? 1.12 : 1, far: .35 }); log.push('tense'); }
      if (s.rush && (rush -= dt) <= 0) { rush = .75; fx('rush', { gain: .55, pan: rr(-.3, .3) }); log.push('rush'); }
      // ป่ามีชีวิต: ฝูงนกแตกตื่น กิ่งหัก ลมวูบ นกหัวขวาน แทรกเป็นระยะ
      if (s.wild && (wild -= dt) <= 0) { wild = rr(8, 17); let k; do k = ['flush', 'snap2', 'breeze', 'scurry', 'knock'][R() * 5 | 0]; while (k === lastW); lastW = k; fx(k, { gain: { flush: .42, snap2: .5, breeze: .5, scurry: .4, knock: .4 }[k], pan: rr(-.8, .8), far: .6 }); log.push(k); }
      if (log.length > 200) log.splice(0, 100); was = { ...s }; } };
}
