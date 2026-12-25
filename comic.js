// เสียงเชื่อมบทสนทนาแบบการ์ตูนเด็ก: รับมุกท้ายประโยค เด้งตามท่าทาง ดนตรีดีดเบา ๆ คลอช่วงคุย และเสียงเปลี่ยนฉาก
// โน้ตทุกเสียงอยู่ในบันไดเสียงโดห้าเสียง จึงเข้ากันเสมอ เบาลงเองตอนน้องพูด (ช่อง fx ของ sound.js)
const R = Math.random, rr = (a, b) => a + (b - a) * R(), one = a => a[R() * a.length | 0], st = n => Math.pow(2, n / 12);
const VO = { r: ['mb', -5], t: ['cl', 0], f: ['gl', 0] };   // เสียงประจำตัว: ส้มระนาดทุ้ม เขียวขลุ่ยนุ่ม ฟ้ากระดิ่งใส
const _ = null;
// ทำนองคลอ: แต่ละห้อง 8 จังหวะ [คอร์ด, ทำนอง]
const SONG = {
  happy: { d: .225, S: [
    [[0, [0, _, 4, 7, _, 4, 9, 7]], [-3, [4, _, 0, 4, _, 7, 4, _]], [5, [9, _, 5, 9, 12, _, 9, _]], [7, [7, 9, 7, 4, 2, _, _, _]]],
    [[0, [7, 7, _, 9, 7, _, 4, _]], [5, [9, 9, _, 12, 9, _, 5, _]], [0, [7, _, 4, _, 0, 2, 4, _]], [7, [2, _, 7, _, 2, _, _, _]]],
    [[0, [12, _, 9, 7, _, 4, 7, _]], [7, [2, _, 7, 9, _, 7, 2, _]], [-3, [4, _, 9, 7, 4, _, 0, _]], [5, [5, 9, 12, _, 9, _, _, _]]]] },
  curious: { d: .26, S: [
    [[-3, [_, -3, _, 0, _, 4, _, _]], [2, [_, 2, _, 5, _, 9, _, _]], [-3, [_, 4, _, 0, -3, _, _, _]], [7, [_, 2, _, 7, _, _, 2, _]]],
    [[-3, [-3, _, 0, 2, 4, _, _, _]], [5, [5, _, 0, _, 9, _, _, _]], [2, [2, _, 5, 9, _, 5, _, _]], [7, [7, _, 2, _, _, _, _, _]]]] },
  cozy: { d: .31, S: [
    [[0, [4, _, 7, _, 12, _, 7, _]], [5, [9, _, 12, _, 9, _, 5, _]], [-3, [4, _, 0, _, 4, _, 9, _]], [7, [7, _, _, _, 2, _, _, _]]],
    [[5, [12, _, _, 9, _, _, 5, _]], [0, [7, _, _, 4, _, _, 0, _]], [2, [5, _, _, 9, _, _, 5, _]], [7, [7, _, _, _, 2, _, _, _]]]] } };
const FEEL = { love: 'cozy', nice: 'cozy', uhh: 'cozy', cry: 'cozy', yawn: 'cozy', hm: 'curious', curious: 'curious', surprise: 'curious' };
export function createComic(snd) {
  const SAID = new Map(), log = [], fx = (k, gain, o = {}) => { snd.fx(k, { gain, far: .14, ...o }); log.push(k); if (log.length > 200) log.splice(0, 100); };
  const note = (k, n, g, when = 0, far = .16, pan = 0) => snd.fx(k, { gain: g, rate: st(n), when, far, pan, tune: true });
  const run = (w, L, g = .3, gap = .085) => { const [k, o] = VO[w] || VO.r; L.forEach((n, i) => n !== _ && note(k, n + o + (o ? 5 : 0), g * (1 - .06 * i), .02 + i * gap)); log.push('run-' + w); };
  let cur = null, last = '', since = 9, talkT = 9, gap = 0, scared = false, feel = 'happy', bar = 0, song = null, tEnd = 0, lvl = 0, rest = 0, was = {}, at = null, act = {}, cool = {};
  const can = (k, s) => { if ((cool[k] || 0) > 0) return false; cool[k] = s; return true; };
  // คำในประโยคที่มีเสียงของตัวเอง
  const WORD = [[/บุ๋ง|ดำน้ำ|ฟอง|ปลา/, () => fx('plop', .34)], [/กระโดด|เด้ง|โดด/, () => fx('boing', .3)], [/วิ่ง|เร็ว|รีบ|แซง/, () => fx('zip', .3)], [/ดาว|วิบ|คริสตัล|หิ่งห้อย|สวย|เรืองแสง|รุ้ง/, () => fx('twinkle', .28)], [/กิน|หิว|อร่อย|ขนม|ผลไม้/, () => fx('gulp', .34)], [/นอน|ง่วง|ฝัน/, w => run(w, [7, 4, 2, 0], .24, .17)], [/ลื่น|ตก|หล่น|กลิ้ง/, () => fx('slideDn', .22)], [/สูง|บิน|ลอย|ขึ้นไป/, () => fx('slideUp', .2)]];
  // ท้ายประโยค: รับอารมณ์ แล้วส่งต่อให้ประโยคถัดไป
  const bridge = o => {
    const { who: w, tone, text } = o; if (scared) { if (R() < .4) note('pz', one([-12, -15]), .3, .05); return; }
    const hitW = WORD.find(q => q[0].test(text)); if (hitW && can('w' + WORD.indexOf(hitW), 14)) return hitW[1](w);
    if (/laugh|lol/.test(tone)) return R() < .55 ? fx('giggle', .3, { rate: { r: .84, t: .95, f: 1.12 }[w] }) : run(w, one([[12, 9, 7, 4], [7, 9, 7, 9, 12]]), .3, .07);
    if (/woohoo|yeah|play|happy/.test(tone)) return can('tada', 16) && R() < .7 ? fx('tada', .32) : run(w, one([[0, 4, 7, 12], [7, _, 7, 12], [4, 7, 9]]), .3);
    if (tone === 'love') return can('tw', 12) ? fx('twinkle', .26) : run(w, [4, 7, 12], .24, .13);
    if (/cry|uhh/.test(tone)) return can('wah', 18) ? fx('wah', .24) : run(w, [4, 2, 0], .22, .17);
    if (tone === 'surprise') return run(w, one([[0, 12], [7, 12]]), .3, .1);
    if (tone === 'curious' || /ไหม|มั้ย|หรอ|เหรอ|นะ\?|\?/.test(text)) return run(w, one([[4, 9], [2, 7], [0, 2, 7]]), .28, .13);
    if (R() < .62) run(w, one([[4, 0], [7, 4], [2, 4], [0, 4]]), .24, .12); };
  // ท่าทาง: กระโดด ดีใจ นั่งลง หันมอง
  const ACT = { jump: () => fx('boing', .32), hop: () => fx('boing', .22, { rate: 1.35 }), happy: () => fx(R() < .5 ? 'boing' : 'twinkle', .2, { rate: 1.1 }), celebrate: () => can('tada', 14) && fx('tada', .32), surprise: () => fx('slideUp', .2), wink: () => note('gl', 12, .26), curious: () => run('t', [2, 7], .2, .1), roll: () => fx('slideDn', .22), shake: () => fx('zip', .16) };
  return { log, get level() { return lvl; }, get song() { return song ? feel : ''; },
    line(who, text, tone) { SAID.set(text, tone); if (SAID.size > 40) SAID.delete(SAID.keys().next().value); const f = FEEL[tone] || 'happy'; if (f !== feel && (since > 3 || f !== 'curious')) was.next = f;
      if (!scared && tone === 'surprise' && can('sur', 6)) fx(R() < .5 ? 'slideUp' : 'boing', .2, { rate: 1.15 }); },
    // now: เสียงพูดตอนนี้ / fear: กำลังซ่อนหรือหนี / quiet: หลับหรือปิดเสียง / soft: ใต้น้ำหรือกลางคืน / acts: ท่าของแต่ละตัว / at: ฉาก
    step(dt, s) {
      for (const k in cool) cool[k] -= dt; since += dt; scared = s.fear; if (s.quiet) { cur = null; lvl = 0; song = null; at = s.at; act = { ...s.acts }; return; }
      const live = !!s.now; talkT = live || s.talk ? 0 : talkT + dt;
      // จบประโยคหนึ่ง (เงียบ หรือมีคนรับต่อทันที) = จังหวะใส่เสียงเชื่อม
      const nt = s.now && s.now.who !== 'all' ? s.now.text : ''; if (cur && cur.text !== nt) { const o = cur; cur = null; if (since > .5) { since = 0; bridge(o); } } if (nt && !cur && s.now.live) cur = { who: s.now.who, text: nt, tone: SAID.get(nt) || '' };
      if (s.at !== at) { if (at !== null && s.at && !s.fear && can('scene', 8)) { [0, 2, 4, 7, 9, 12, 16].forEach((n, i) => note(i > 3 ? 'gl' : 'mb', i > 3 ? n - 12 : n, .3, .05 + i * .075, .3)); fx('breeze', .2, { far: .5 }); log.push('scene'); } at = s.at; }
      if (!s.fear) for (const w in s.acts) { const a = s.acts[w]; if (a !== act[w] && ACT[a] && can('a' + w, 2.6) && can('any', .8)) ACT[a](); } act = { ...s.acts };
      // ดนตรีคลอ: มาเมื่อเริ่มคุย จบวรรคเพลงแล้วค่อยพัก ตกใจหรือซ่อนอยู่ให้เงียบทันที
      const want = s.fear || s.busy ? 0 : talkT < 2.6 ? 1 : 0; lvl += (want - lvl) * (1 - Math.exp(-dt * (s.fear ? 6 : want ? 2 : .8))); rest -= dt;
      if (s.fear) { song = null; return; } const t = snd.time; if (!song) { if (want && rest <= 0 && lvl > .3) { song = 1; bar = 0; tEnd = t + .1; } else return; }
      if (t < tEnd - .22) return; if (tEnd < t) tEnd = t + .05;
      if (bar % 4 === 0) { if (bar >= 12 || lvl < .25) { log.push('rest'); song = null; rest = bar >= 12 ? rr(9, 16) : 2; return; } feel = s.soft ? 'cozy' : was.next || feel; was.next = null; let q; do q = one(SONG[feel].S); while (q === last && SONG[feel].S.length > 1); last = song = q; log.push('song-' + feel); }
      const { d } = SONG[feel], [ch, m] = song[bar % 4], w0 = tEnd - t, g = .3 * lvl, cozy = feel === 'cozy', lead = cozy ? 'gl' : feel === 'curious' ? 'cl' : 'mb';
      const minor = ch === -3 || ch === 2, third = minor ? 3 : 4; note('pz', ch - 12, g * 1.15, w0, .1, -.12); if (!cozy) note('pz', ch - 5, g * .8, w0 + d * 4, .1, -.12); for (const i of cozy ? [4] : [2, 6]) { note('pz', ch + third, g * .5, w0 + d * i, .15, .2); note('pz', ch + 7, g * .5, w0 + d * i + .012, .15, .2); }
      if (feel === 'happy') for (const i of [1, 3, 5, 7]) snd.fx('shk', { gain: g * (i % 4 === 3 ? .5 : .3), when: w0 + d * i, tune: true, pan: .3, far: .05 });
      m.forEach((n, i) => n !== _ && note(lead, n - (lead === 'gl' ? 0 : 0), g * (lead === 'gl' ? .5 : lead === 'cl' ? .6 : .85), w0 + d * i + rr(0, .008), .22, .08)); tEnd += d * 8; bar++; } };
}
