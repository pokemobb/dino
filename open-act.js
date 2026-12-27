// ท่าเด่นแบบเต็มตัวของสามพี่น้อง: ง้างช้า → ค้าง → ระเบิดเร็ว → ผ่อนช้า และให้เพื่อนข้าง ๆ ลุ้นตาม
import * as THREE from 'three';
import { groundY } from './open-world.js?v=1798386168';
const { sin, cos, min, max, abs, hypot, atan2, exp, PI } = Math, sm = (a, b, v) => { const t = min(max((v - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };
// ช่วงง้าง (วินาที) และความยาวทั้งท่า ตอนถูกไล่จะง้างสั้นลงให้ทันใช้
const WIND = { r: .82, t: .86, f: 1.25 }, FAST = { r: .34, t: .3, f: .8 }, LEN = { r: 2.9, t: 2.6, f: 2.7 };
export function createAct({ DN, P, lead, snd, play, wild, fx, toast, jump, chasing, still, view, isle }) {
  let A = null; const V = new THREE.Vector3(), turn = (d, x, z) => { d.wyaw = atan2(x - P(d).x, z - P(d).z); };
  const pals = () => DN.filter(d => d !== A?.d && hypot(P(d).x - P(A.d).x, P(d).z - P(A.d).z) < 9 && !d.air && !d.ride && d.sw < .5);
  const free = d => { d.fm = null; d.snap = 0; if (d.k === 'r') { d.mv.roar = -1; } if (d.k === 'f') { d.mv.st.add = null; d.mv.st.sweep = 0; d.mv.st.dig = 0; } if (d.k === 't') { d.mv.lip = 0; d.mv.snap = 0; } };
  const stop = () => { if (!A) return; free(A.d); for (const e of DN) if (e !== A.d) { e.fm = null; if (e.k === 'f') e.mv.st.add = null; if (e.k === 'r') e.mv.peek = 0; } A = null; };
  // มองเฉียงจากด้านที่โล่งกว่า จะได้เห็นหน้าและปากตอนออกท่า
  const side = d => { const p = P(d), ok = s => { let n = 0; for (const q of [1, .55]) for (const r of [2.5, 4.5, 6.5, 8.5]) { const a = view.yaw + s * q, x = p.x + sin(a) * r, z = p.z + cos(a) * r; n += isle.free(x, z, .35) ? 0 : 1; n += groundY(x, z) > p.y + 1.2 + r * .15 ? 2 : 0; } return n; }, W = d.k === 'r' ? 1.5 : 1.05, l = ok(W), r = ok(-W); return (l < r || l === r && Math.random() < .5 ? 1 : -1) * (min(l, r) > 3 ? .5 : W); };
  const start = d => { if (A || d.air || d.ride) return false; const hot = chasing(); A = { d, k: d.k, t: 0, W: (hot ? FAST : WIND)[d.k], hot, sd: hot || d.want0 > .2 ? 0 : side(d), hit: 0, ev: {}, end: LEN[d.k] - (hot ? .4 : 0) };
    if (d.k === 'r') { snd.play('somIn', { gain: .5, rate: hot ? 1.8 : 1 }); play.tease('egg', P(d), 7.5, A.W); } else if (d.k === 't') { d.dash = 0; A.aim = play.aim(d); snd.play('snort', { gain: .3, rate: .8 }); }
    else { A.look = play.peek(d); A.dig = A.look?.dig; snd.play('sniff', { gain: .55, rate: .9 }); }
    return true; };
  const once = (n, f) => { if (A.ev[n]) return; A.ev[n] = 1; f(); };
  // จังหวะระเบิดแรง
  const burst = () => { const { d, k } = A, p = P(d); A.hit = 1; A.t0 = A.t;
    if (k === 'r') { fx.roar(p, d.yaw, 1, d.x.bones.head); play.act(d); wild.act(d); for (const e of pals()) A.ev['b' + e.k] = .04 + .05 * hypot(P(e).x - p.x, P(e).z - p.z); }
    else if (k === 't') { play.act(d); wild.act(d); d.v = 6.5; fx.dust(p, d.yaw + PI, 12, 2.6); fx.kick(.35); fx.buzz(25); fx.say('khiaoGo', { gain: .55 }); }
    else { play.act(d, A.look); fx.kick(.12); } };
  return {
    start, stop, get on() { return A; }, get lock() { return !!A && !A.hot && (A.t < A.W + (A.k === 'r' ? A.d.want0 > .2 ? .1 : .95 : 0)) && A.k !== 'f'; },
    // กล้องขยับเข้าใกล้ตอนออกท่า แล้วถอยกลับที่เดิมเอง
    get side() { return A && A.t < A.end - .5 && A.d.want0 < .2 ? A.sd : 0; },
    get zoom() { return A && !A.hot ? A.t < A.end - .55 ? 1 : 0 : 0; },
    // เรียกหลังคำนวณการเดิน ก่อนขยับตัว
    pre(dt) { if (!A) return; const { d, k } = A; if (d !== lead() || d.sw > .5 || d.ride) return stop(); /* ดันจอยระหว่างตั้งท่า: เร่งให้จบแล้วออกตัวทันที */ A.t += dt * (!A.hot && !A.hit && d.want0 > .2 ? 3 : 1); const t = A.t, W = A.W, still0 = d.want0 < .2;
      if (this.lock) { d.want = 0; d.v *= exp(-dt * 9); if (k === 'r') d.wyaw = d.yaw; } if (k === 'f' && t < W && !A.hot) d.want = min(d.want, 1.1);
      if (!A.hit && t >= W) burst(); const u = A.hit ? t - W : -1;
      if (k === 'r') { d.mv.roar = t; d.mv.rw = W; if (A.hit && u < 1.05) fx.breath(d, dt, 1); if (u > 1.45) once('huff', () => { snd.play('snort', { gain: .22 }); fx.nose(d); }); }
      else if (k === 't') { const m = d.mv; if (A.aim && (!A.hit || d.dash > 0)) turn(d, A.aim.x, A.aim.z); if (!A.hit) { d.fm = 'paw'; m.pawK = t / W; m.snap = 1.7; const c = (t / W * 2) % 1; if (!A.hot && c > .5 && A.ev.sc !== (t / W * 2 | 0)) { A.ev.sc = t / W * 2 | 0; V.copy(P(d)).x += sin(d.yaw) * .45 - cos(d.yaw) * .35; V.z += cos(d.yaw) * .45 + sin(d.yaw) * .35; fx.dust(V, d.yaw + PI, 5, 1.7); snd.play('step', { gain: .4, rate: .7 }); } if (t / W > .55) fx.nose(d, dt * 9); }
        else if (d.dash > 0) { d.fm = 'ram'; m.snap = 2.2; d.want = 8.6; } else { once('end', () => { A.te = t; A.smash = d.crash || 0; if (!A.smash) { fx.dust(P(d), d.yaw, 14, 2.4); snd.play('rustle', { gain: .35, rate: .7 }); } d.crash = 0; }); const q = t - A.te; d.fm = 'crash'; m.crashK = A.smash; m.snap = 2; if (q > .62) once('win', () => { fx.say('khiaoWin', { gain: .5 }); }); m.lip = q > .62 ? .9 * sm(.62, .72, q) * (1 - sm(1.1, 1.4, q)) : 0; if (q < .3 && still0) d.v *= exp(-dt * 7); if (q > 1.55) A.end = 0; } }
      else { const s = d.mv.st, g = A.dig, T = A.look?.p; if (!A.hit) { d.fm = 'sniff'; s.sweep = still0 ? sm(0, .3, t) : .4; if (g) { turn(d, g.x, g.z); s.dig = sm(.3, .45, t); if (t > .4 && t - (A.ev.d || 0) > .11) { A.ev.d = t; fx.dirt(g, d.yaw + PI); snd.play('step', { gain: .3, rate: 1.7 }); } } else if (still0 && T) d.wyaw = d.yaw; if (t > W * .45) once('sn2', () => snd.play('sniff', { gain: .5, rate: 1.15 })); }
        else { s.sweep = s.dig = 0; if (T && still0) turn(d, T.x, T.z); const pt = sm(.55, .7, u) * (1 - sm(1.15, 1.4, u)); // สะดุ้งเงยหน้า ค้างแป๊บ แล้วกระโดดชี้ทาง
          s.add = { hx: -.16 * sm(0, .06, u) * (1 - sm(.2, .3, u)) + .22 * pt, hd: -.22 * sm(0, .06, u) * (1 - sm(.25, .4, u)) - .06 * pt, nk: .12 * pt, pu: .16 * (1 - sm(.3, .6, u)), as: .35 * sm(0, .08, u) * (1 - sm(1.1, 1.4, u)), ar: -.35 * pt, tl: -.16 * pt - .2 * sm(0, .06, u) * (1 - sm(.3, .5, u)) }; d.fm = u < 1.25 ? 'stand' : null;
          if (u > .02) once('gasp', () => { fx.say('fahHey', { gain: .55 }); s.say = 1; }); s.say = u < .4 ? .9 * (1 - u / .4) : 0; if (u > .2 && T) once('hop', () => { if (still0 && !d.air) { d.vy = 5.6; d.air = true; d.airT = 0; } }); } }
      // เพื่อนสองตัว: หันมาลุ้น สะดุ้งตอนแรงมาถึง แล้วกระโดดดีใจ
      for (const e of pals()) { const s0 = still() > .4 || this.lock; if (!s0) { e.fm = null; if (e.k === 'f') e.mv.st.add = null; continue; } e.want = 0;
        // ยืนบังกล้อง: เดินหลบออกข้างก่อน แล้วค่อยหันมาลุ้น
        { const ca = view.yaw + A.sd, rx = P(e).x - P(d).x, rz = P(e).z - P(d).z, dep = rx * sin(ca) + rz * cos(ca), lat = rx * cos(ca) - rz * sin(ca); if (!A.hot && dep > -.2 && dep < 7 && abs(lat) < 2.3) { const s = lat < 0 ? -1 : 1; e.fm = null; if (e.k === 'f') e.mv.st.add = null; e.want = 3.4; e.wyaw = atan2(cos(ca) * s - .5 * sin(ca), -sin(ca) * s - .5 * cos(ca)); continue; } }
        turn(e, P(d).x, P(d).z); { const p = P(e), dx = p.x - P(d).x, dz = p.z - P(d).z, q = hypot(dx, dz) || 1, r = k === 't' ? 3.1 : 2.9, go = A.hit ? (k === 'r' && t - W > .03 && t - W < .4 ? 2.6 : 0) : min(2.2, max(0, r - q) * 5); if (go && e.sw < .5 && !e.deck && abs(groundY(p.x + dx / q, p.z + dz / q) - p.y) < .5) { p.x += dx / q * go * dt; p.z += dz / q * go * dt; } } const w = A.hit ? 0 : sm(.1, .45, t);
        if (!A.hit) { if (e.k === 't') e.fm = 'alert'; else if (e.k === 'f') { e.fm = 'stand'; e.mv.st.add = { hx: .2 * w, nk: .16 * w, pu: .14 * w, py: -.06 * w, tl: .1 * w * sin(t * 9) }; } else e.mv.peek = w; }
        else { const at = A.ev['b' + e.k] ?? .05, q = u - at, big = k === 'r' ? 1 : .5, h = max(0, q) , rec = sm(0, .07, h) * (1 - sm(.35, .7, h)) * big; if (q > 0) once('j' + e.k, () => { if (e.k === 't') e.mv.jolt(big); else if (e.k === 'f' && big === 1) { e.vy = 3.6; e.air = true; e.airT = 0; } });
          if (e.k === 'f') { e.mv.st.add = { hx: -.22 * rec, hd: -.12 * rec, as: .8 * rec, pu: .25 * rec, tl: -.2 * rec, ar: -.4 * rec }; if (q > .8 && e.fm) e.fm = null; } if (e.k === 'r') e.mv.peek = -rec; if (q > .8) once('y' + e.k, () => { e.fm = null; e.joy = max(e.joy, k === 'f' ? 1.3 : 2); if (e.k !== 't') jump(e); fx.say(e.k === 'f' ? 'fahJoy' : e.k === 't' ? 'khiaoWin' : 'somJoy', { gain: .28 }); }); if (e.k === 't' && q > .8 && !e.air) e.fm = e.joy > .1 ? 'hop' : null; } }
      if (t > A.end && A.hit) { if (k !== 'f') d.joy = max(d.joy, k === 'r' ? 1 : .8); stop(); } },
  };
}
