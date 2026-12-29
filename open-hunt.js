// อารมณ์การล่า: ตัวเลขความแรง ป้ายอวัยวะแตก ชื่อบอสตอนเปิดตัว สรุปผลตอนชนะ และการพุ่งหลบ
import * as THREE from 'three';
import { groundY } from './open-world.js?v=1798557079';
import { ELEM, FOE_EL, DODGE } from './open-rules.js?v=1798557079';
const { sin, cos, min, max, hypot, exp, random, PI } = Math, V3 = THREE.Vector3;
export function createHunt({ P, cam, lead, gear, guns, snd, fx, play, stick }) {
  const root = document.createElement('div'); root.id = 'hunt'; root.innerHTML = '<div id="hbig"><b></b><span></span></div><div id="htag"></div>'; document.body.append(root);
  const big = root.querySelector('#hbig'), tagB = root.querySelector('#htag'), N = Array.from({ length: 16 }, () => { const e = document.createElement('i'); root.append(e); return { e, t: 9, p: new V3() }; }), acc = new Map(), v = new V3(); let bT = 0, tT = 0, cd = 0, buff = 0, vx = 0, vz = 0, go = 0, T0 = 0, T = 0, broke = [];
  const show = (p, n, hot) => { const c = N.find(c => c.t > .9) || N.reduce((a, b) => a.t > b.t ? a : b); c.t = 0; c.p.copy(p); c.ox = (random() - .5) * 46; c.hot = hot; c.e.textContent = Math.round(n); c.e.className = hot < 0 ? 'dim' : hot ? 'hot' : ''; if (hot < 0) c.hot = 0; };
  const me = { get buff() { return buff > 0 ? 1.25 : 1; },
    // รวมกระสุนถี่ ๆ เป็นตัวเลขเดียว อ่านง่าย ไม่รก
    num(k, q, dm, hot) { let a = acc.get(k); if (!a) acc.set(k, a = { n: 0, t: 0, p: new V3() }); if (!a.n) a.t = .13; a.n += dm; a.hot = guns.el < 0 ? -1 : hot || guns.el > 0; a.p.set(q.x, q.y, q.z); },
    tag(s, c) { if (snd.has?.('bossSting') && /โกรธ|ล้มแล้ว|มึน/.test(s)) snd.play('bossSting', { gain: .62, rate: /โกรธ/.test(s) ? 1.1 : .9 }); tagB.textContent = s; tagB.style.color = c || '#ffd46a'; tagB.classList.remove('on'); void tagB.offsetWidth; tagB.classList.add('on'); tT = 1.7; },
    intro(n, w) { /* เปิดศึก: แตรยักษ์กับกลองใหญ่ */ if (snd.has?.('bossBraam')) { snd.play('bossBraam', { gain: .85 }); snd.duck?.(true); setTimeout(() => snd.duck?.(false), 1500); } big.className = 'on'; big.querySelector('b').textContent = n; big.querySelector('span').textContent = FOE_EL[w] ? 'แพ้ธาตุ' + ELEM[FOE_EL[w][0]].n : 'เริ่มการล่า'; bT = 3; T0 = T; broke = []; },
    part(n) { broke.push(n); me.tag(n + 'แตก!'); snd.play('boom_rail', { gain: .45, rate: 1.5 }); fx.hit?.(.09, .2); },
    clear() { const s = Math.round(T - T0), m = s / 60 | 0; big.className = 'on win'; big.querySelector('b').textContent = 'ล่าสำเร็จ'; big.querySelector('span').textContent = `เวลา ${m}:${String(s % 60).padStart(2, '0')}` + (broke.length ? ` · ${[...new Set(broke)].join(' ')}แตก` : ''); bT = 4.6; },
    // พุ่งหลบ: ไอพ่นดันตัวไปตามทิศที่เดิน ช่วงสั้น ๆ โดนอะไรก็ไม่เจ็บ
    dodge() { const l = lead(); if (cd > 0 || l.kn > 0 || l.ride || l.lift || l.seat) return false; const f = me.foe?.(); let a = l.wyaw; if (l.want0 < .05 && f) { const p = P(l); a = Math.atan2(p.x - f.p.x, p.z - f.p.z) + PI * .42 * (random() < .5 ? -1 : 1); } cd = .72; l.inv = .46; l.good = 0; vx = sin(a) * 17; vz = cos(a) * 17; go = 0; l.dip = 1; const p = P(l), wet = l.dp > .1; play.puff({ x: p.x, y: p.y + (wet ? .8 : .2), z: p.z }, 14, wet ? { c: '#e6fbff', sp: 2.6, up: .8, g: .5, s: .16, L: 1.2, o: .7 } : { c: '#c9bfa8', sp: 3, up: .7, s: .5, L: .7, o: .32 }); snd.play('whoosh', { gain: .4, rate: 1.35 }); snd.play('jet', { gain: .28, rate: 1.4 }); return true; },
    // โดนตอนกำลังหลบพอดี: เวลาช้าลงแวบเดียว ได้เลือดคืนเล็กน้อย ยิงแรงขึ้นชั่วครู่
    saved() { const l = lead(); if (!(l.inv > 0)) return false; if (!l.good) { l.good = 1; buff = 4; guns.mend?.(DODGE); fx.hit?.(.3, .3); me.tag('หลบสวย!', '#8fe8ff'); snd.play('ping', { gain: .6, rate: 1.3 }); } return true; },
    pre(dt) { const l = lead(); cd -= dt; if (l.inv > 0) l.inv -= dt; if (vx || vz) { const p = P(l), g = min(1, (go += dt) / .1), x = p.x + vx * g * dt, z = p.z + vz * g * dt; if (l.dp > .1 || Math.abs(groundY(x, z) - groundY(p.x, p.z)) < .8 + 2.2 * hypot(x - p.x, z - p.z)) { p.x = x; p.z = z; if (l.dp > .1) { l.px = x; l.pz = z; } } const k = exp(-dt * 5.2); vx *= k; vz *= k; if (hypot(vx, vz) < .3) vx = vz = 0; } },
    tick(dt) { T += dt; buff -= dt; if (bT > 0 && (bT -= dt) <= 0) big.className = big.className.replace('on', ''); if (tT > 0 && (tT -= dt) <= 0) tagB.classList.remove('on'); for (const a of acc.values()) if (a.n && (a.t -= dt) <= 0) { show(a.p, a.n, a.hot); a.n = 0; }
      for (const c of N) { if (c.t > .95) { if (c.on) { c.on = 0; c.e.style.opacity = 0; } continue; } c.t += dt; c.on = 1; v.copy(c.p).project(cam); if (v.z > 1) { c.e.style.opacity = 0; continue; } const k = min(1, c.t / .12), y = -v.y * .5 + .5; c.e.style.transform = `translate(${((v.x * .5 + .5) * innerWidth + c.ox).toFixed(1)}px,${(min(.62, max(.2, y)) * innerHeight - 46 * (1 - exp(-c.t * 4))).toFixed(1)}px) translate(-50%,-50%) scale(${(c.hot ? 1.5 - .5 * k : .7 + .3 * k).toFixed(2)})`; c.e.style.opacity = min(1, (.95 - c.t) * 3.4).toFixed(2); } } };
  return me;
}
