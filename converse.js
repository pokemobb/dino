// คุยกัน: ใครพูดกับใคร ปากตามคลื่นเสียงจริง และหันหัวหาคนที่คุยด้วยแบบวัดจากทิศหัวจริงทุกเฟรม
import * as THREE from 'three';
const { min, max, exp, atan2, hypot, abs } = Math, clamp = (v, a, b) => min(b, max(a, v)), WHO = ['r', 't', 'f'];
const NAME = { r: /พี่ส้ม|ส้ม/, t: /พี่เขียว|เขียว/, f: /น้องฟ้า|ฟ้า/ }, COLOR = /(สี|ท้อง|ลูก|ใบ|ปลา)(ส้ม|เขียว|ฟ้า)|ส้มโอ|ขอบฟ้า|บนฟ้า/g;
// heads: กระดูกหัวของแต่ละตัว / cam: กล้อง (พูดกับคนดู)
export function createConverse(heads, cam, toCam) {
  const Q = new THREE.Quaternion(), P = {}, D = new THREE.Vector3(), V = () => new THREE.Vector3(); for (const w of WHO) P[w] = V();
  const mk = () => ({ y: 0, p: 0, vy: 0, vp: 0, k: 0, err: 0, over: 0, ot: 0, to: null }), G = { r: mk(), t: mk(), f: mk() };
  const lip = { r: 0, t: 0, f: 0 }, cv = { who: '', to: '', text: '', prev: '', idle: 9, last: 0 };
  // ผู้ฟังของประโยค: คนดู > ชื่อที่เรียก > คนที่เพิ่งพูด > คนที่จะตอบ > คนที่อยู่ใกล้สุด
  const pick = (w, text, prev, next) => {
    if (toCam(text)) return 'p'; const t = text.replace(COLOR, ''); let b = '', at = 1e9; for (const o of WHO) if (o !== w) { const i = t.search(NAME[o]); if (i >= 0 && i < at) { at = i; b = o; } } if (b) return b;
    if (prev && prev !== w) return prev; if (next && next !== w) return next; return WHO.filter(o => o !== w).sort((a, c) => P[a].distanceTo(P[w]) - P[c].distanceTo(P[w]))[0]; };
  return {
    lip, G, cv, P,
    // now: {who, text, live, level} จากเสียงจริง / still: {who, text, beat} ตอนปิดเสียงและอ่านจากกล่องข้อความ
    step(dt, { now, still, next, free, lim, pend }) {
      for (const w of WHO) heads[w].getWorldPosition(P[w]);
      for (const w of WHO) { const v = now && now.all ? now.all[w] || 0 : now && now.live && now.who === w ? now.level : !now && still && still.who === w ? still.beat : 0, d = v - lip[w]; lip[w] += d * (1 - exp(-dt * (d > 0 ? 46 : 26))); if (lip[w] < .012 && !v) lip[w] = 0; }
      const s = now || still; if (s && s.all) { cv.idle = 9; cv.who = cv.text = ''; } else if (s) { if (s.who !== cv.who || s.text !== cv.text) { const prev = cv.idle < 7 ? (cv.who && cv.who !== s.who ? cv.who : cv.prev) : ''; cv.prev = prev; cv.who = s.who; cv.text = s.text; cv.to = pick(s.who, s.text || '', prev, next); } cv.idle = 0; } else cv.idle += dt;
      const on = cv.idle < (pend ? 2.4 : .9);
      for (const w of WHO) { const g = G[w], o = on && free[w] > 0 ? (w === cv.who ? cv.to : cv.who) : null; g.to = o; const L = (lim[w] || 1.1) * (free[w] || 0);
        if (o) { D.copy(o === 'p' ? cam.position : P[o]).sub(P[w]).applyQuaternion(heads[w].getWorldQuaternion(Q).invert()); let e = atan2(D.x, D.z); const pe = atan2(-D.y, hypot(D.x, D.z)); if (abs(e) > 2.5 && abs(g.y) > .2) e = abs(e) * Math.sign(g.y); g.err = e;
          const a = 1 - exp(-dt * 11); g.vy += (clamp(e * 4.2, -3, 3) - g.vy) * a; g.vp += (clamp(pe * 2.4, -1, 1) - g.vp) * a; g.k += (1 - g.k) * (1 - exp(-dt * 7)); g.y = clamp(g.y + g.vy * dt, -L, L); g.p = clamp(g.p + g.vp * dt, -.32, .34); if (abs(g.y) >= L - .01 && g.vy * g.y > 0) g.vy *= .5;
          g.over = abs(g.y) >= L - .02 && e * g.y > 0 ? e : 0; g.ot = abs(g.over) > .3 ? g.ot + dt : 0; g.dir = atan2((o === 'p' ? cam.position : P[o]).x - P[w].x, (o === 'p' ? cam.position : P[o]).z - P[w].z); }
        else { g.vy *= exp(-dt * 10); g.vp *= exp(-dt * 10); g.y *= exp(-dt * 2.8); g.p *= exp(-dt * 2.8); g.k *= exp(-dt * 2.8); g.err = g.over = g.ot = 0; } }
    } };
}
