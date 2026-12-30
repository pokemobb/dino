// จอมขย้ำเหมันต์ในสนามล่า: รับสถานะการต่อสู้ของเกม แล้วเลือกท่ากับจังหวะเวลาให้ตรงกับตอนโดนจริง
import * as THREE from 'three';
import { makeBeast, CLIPS, GK } from './ice-body.js?v=1798638468';
const { sin, min, max, abs, exp, PI } = Math, cl = (v, a = 0, b = 1) => min(max(v, a), b), ss = v => { v = cl(v); return v * v * (3 - 2 * v); }, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const SIZE = 5.4; /* ตัวมหึมา: ระยะต่าง ๆ ใน open-monster.js คิดจากค่านี้ผ่าน G = SIZE / 2 */
// ท่าของตัวนี้เอง: at = เวลาที่โดนนับจากจบการง้าง, x/z/r = จุดกับรัศมีที่โดน (หน่วยของตัว)
export const MOVES = {
  slap: { end: 1.5, hits: [{ t: .26, x: -.1, z: 1.75, r: 1.25, k: .9, dm: 1 }] },
  combo: { end: 4.5, hits: [{ t: .26, x: -.1, z: 1.75, r: 1.25, k: .5, dm: .8 }, { t: 1.51, x: .1, z: 1.75, r: 1.25, k: .5, dm: .8 }, { t: 3.17, x: 0, z: 1.55, r: 1.6, k: 1.2, dm: 1.1, slam: 1 }] },
  tail: { end: 2.35, hits: [], sweep: [.18, 1.42] },
  ice: { end: 1.5, hits: [{ t: .22, ice: 1 }] },
  skid: { end: 1.7, hits: [] } };
export const WAIT = { slap: 1.0, combo: 1.0, tail: .98, ice: 1.0, wrath: 1.4, club: 1.35, leap: 1.15, snap: .85 };
const PRE = { snap: ['bite', .61], leap: ['leap', .95], club: ['slam', 1.36], slap: ['slap', .80], combo: ['combo', .80], tail: ['tail', .70], ice: ['ice', .80] };

export async function makeIceBoss() {
  const q = await makeBeast('./tex/ib-'), { group, B, rest } = q, S = SIZE, root = { x: 0, z: 0, yaw: 0 }, add = {}; q.add = add;
  // แสงวาบตอนโดนยิงและสีโกรธ: เกมเขียนลงวัสดุหุ่น แล้วส่งต่อเข้าผิวจริง
  const mat = new THREE.MeshStandardMaterial({ emissive: '#000' }), fl = { value: mat.emissive }; { const m = q.mats.skin, old = m.onBeforeCompile, key = m.customProgramCacheKey.call(m) + 'fl'; m.onBeforeCompile = (s, r) => { old.call(m, s, r); s.uniforms.uFl = fl; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uFl;').replace('#include <lights_fragment_begin>', 'totalEmissiveRadiance += uFl * (.5 + diffuseColor.rgb);\n#include <lights_fragment_begin>'); }; m.customProgramCacheKey = () => key; }
  const muzzle = new THREE.Object3D(); muzzle.position.set(0, .54 - rest.head.y, 2.30 - rest.head.z); B.head.add(muzzle);
  let f = null, C = {}, t = 0, lay = 0; const o = V();
  // เดิน วิ่ง เดินข้าง: จังหวะก้าวและความยาวก้าวคิดจากความเร็วจริง เท้าจึงไม่ไถล
  const loco = (v, w, side, dt) => { GK.r = 0; if (side > .05 && v < .5) { GK.s = 1; return ['stalk', t + dt * side / .62]; } if (v > (q.cur === 'run' ? 1.25 : 1.55)) { const n = v / CLIPS.run.v, r = cl(Math.pow(n, .5), .55, 1.25); GK.s = n / r; GK.r = cl(w * .36 / (1.9 * r), -.4, .4); return ['run', t + dt * r]; }
    if (v > .12 || abs(w) > .28) { const n = v / CLIPS.walk.v, r = cl(max(Math.pow(n, .62), .55 + .45 * min(1, abs(w))), .55, 1.75); GK.s = n / r; GK.r = cl(w * .64 / (.82 * r), -.8, .8); return ['walk', t + dt * r]; } return ['idle', t + dt]; };
  const pick = dt => { const s = f?.st, u = f?.t || 0, L = c => [c, q.cur === c ? t + dt : 0]; if (!f) return L('idle');
    if (s === 'warn') { const k = cl(u / f.wt), p = PRE[f.mv]; if (p) return [p[0], p[1] * k]; if (f.mv === 'wrath') return ['roar', 1.3 * k]; if (f.mv === 'charge') return ['idle', 5 + k]; }
    switch (s) {
      case 'snap': return ['bite', .61 + u]; case 'club': return ['slam', 1.36 + u * 1.33]; case 'slap': case 'combo': case 'ice': return [s, .80 + u]; case 'tail': return ['tail', .70 + u]; case 'skid': return ['skid', u * 1.35];
      case 'leap': return ['leap', u < .82 ? .95 + max(0, u - .06) / .76 * .61 : 1.56 + (u - .82)]; case 'hurt': return ['hit', u]; case 'rage': return ['roar', u * 1.25]; case 'wrath': return ['roar', 1.3 + u]; case 'taunt': return ['idle', 5 + u * .9];
      case 'tired': return L('tired'); case 'down': return ['down', u < .55 ? u * 1.73 : .95 + (u - .55) * .794]; case 'sleep': return ['down', min(2.2, u * .9)]; case 'beat': return ['die', u]; }
    const [c, x] = loco(abs(C.v || 0), C.w || 0, (f.side || 0) / S, dt); return [c, q.cur === c ? x : c === 'idle' ? 0 : t % 60]; };
  const mv = { root, L: [], th: 0, aim: null, op: null, ctl(c) { C = c; }, call() {}, fire() {}, open() {},
    step(dt) { let [c, x] = pick(dt); const d = CLIPS[c]; if (!d.loop) x = min(x, d.d - (d.stay ? 0 : .001)); if (c !== q.cur || !d.loop && x < t - .3 || c === 'idle' && abs(x - t) > 1) q.play(c); t = x;
      const s = f?.st, hy = /tail|down|beat|sleep|skid|tired/.test(s) ? 0 : C.hy || 0, e = 1 - exp(-dt * 7), A = (k, v, r = e) => add[k] = (add[k] || 0) + (v - (add[k] || 0)) * r;
      A('nw', .42 * hy); A('dw', .36 * hy); A('j', s === 'sprint' ? .15 : 0); A('gl', f?.an > 0 ? .55 : 0);
      A('hy', s === 'flee' ? -.08 : s === 'sprint' && f.t < .5 ? -.12 : 0); { const h = s === 'dodge' ? sin(cl((f.t - .1) / .46) * PI) : 0; A('tp', s === 'tail' ? -.052 * ss((f.t - .05) / .2) * (1 - ss((f.t - 1.4) / .3)) : s === 'down' || s === 'sleep' ? -.028 * ss((f.t - .8) / .4) : 0, .5); add.y = .34 * h + (s === 'leap' ? (f.rise || 0) / S * sin(cl((f.t - .06) / .76) * PI) : 0); A('hr', s === 'dodge' ? -.22 * f.dg * sin(cl(f.t / .7) * PI) : 0, .4); for (const k of ['fly', 'fry', 'bly', 'bry']) add[k] = .10 * h; }
      q.shutK = s === 'sleep' ? ss((f.t - .8) / 1.2) : 0; const sy = Math.sin(root.yaw), cy = Math.cos(root.yaw), ox = q.out.x || 0; group.position.set(root.x + cy * ox, q.out.y, root.z - sy * ox); group.rotation.set(0, root.yaw + q.out.ry, 0); q.step(dt, t); group.position.y = q.out.y; group.rotation.y = root.yaw + q.out.ry; group.updateMatrixWorld(true); void lay; } };
  const NK = [B.neck, B.neck2, B.head], F = V(), Q = new THREE.Quaternion(), P = new THREE.Quaternion(), D = V(0, 0, 1); let hA = 0;
  const aimHead = (d, dt) => { hA += ((d ? 1 : 0) - hA) * (1 - exp(-dt * (d ? 9 : 5))); if (hA < .01) { hA = 0; return; } if (d) D.copy(d); NK.forEach((b, i) => { B.head.updateWorldMatrix(true, false); F.set(0, 0, 1).transformDirection(B.head.matrixWorld); Q.setFromUnitVectors(F, D); const n = 2 * Math.acos(min(1, abs(Q.w))), m = .7, k = hA * [.35, .5, 1][i] * (n > m ? m / n : 1); P.identity().slerp(Q, k); b.parent.getWorldQuaternion(Q); b.quaternion.premultiply(P.premultiply(Q.clone().invert()).multiply(Q)); b.updateMatrixWorld(true); }); };
  const gaze = w => { if (!w) { q.look(0, 0); return; } o.copy(w); B.head.worldToLocal(o); q.look(Math.atan2(o.x, max(.2, o.z)) * .6, Math.atan2(o.y, Math.hypot(o.x, o.z)) * .6); };
  const p3 = n => [rest[n].x, rest[n].y, rest[n].z];
  return { q, K: { S, b: 'i' }, group, bones: B, mv, mat, M: { J: { hips: { p: p3('hips') }, chest: { p: p3('chest') }, head: { p: p3('head') } }, S: { quad: true }, U: 1 }, moves: MOVES, wait: WAIT, bind(x) { f = x; }, act() {}, body: [[.75, .66], [-.25, .58], [-1.15, .5], [1.75, .42]],
    hull: [[2.0, .95, .36], [1.4, 1.05, .40], [.7, 1.05, .62], [0, 1.1, .60], [-.9, 1.0, .52], [-1.7, .85, .30], [-2.6, .7, .2]], guns: [], wings: [], muzzle, tailEnd: B.tail4, gaze, aimHead, foot(l, v) { return B[(l[0] === 'f' ? 'hand' : 'foot') + (l[1] === 'l' ? 'L' : 'R')].getWorldPosition(v); }, hand: v => B.handR.getWorldPosition(v), get ry() { return q.out.ry; },
    // จุดบนหาง: 0 = ปลาย, 1 = กลางหาง และรัศมีเนื้อหางตรงนั้น
    tailR: [.26, .42], tailAt(k, v) { return k <= 0 ? B.tail4.localToWorld(v.set(0, -.05, -.5)) : (B.tail4.getWorldPosition(v), v.lerp(B.tail3.getWorldPosition(o), min(1, k * 1.0))); }, tris: 66353 };
}
