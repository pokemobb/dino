// การว่ายของสัตว์ทะเลลึก (กระดูกคำนวณในตัวเอง ว่ายจริงในโลก จึงเลื่อนตำแหน่งผ่าน s.p ไม่ใช่ mesh.position)
//   const s = createSea('lev'); scene.add(s.mesh); ทุกเฟรม: s.update(dt); s.light(camera)
//   s.act() = อ้าปาก/พุ่งจับ/ม้วนตัว   s.steer = { yaw, pitch } บังคับทิศเอง (null = ว่ายวนเอง)
import * as THREE from 'three';
import * as F from './fauna.js';
import { U, sm, cl, V3 } from './deep.js?v=1798252016';
import { wob, spring } from './bones.js?v=1798223344';
const { sin, cos, PI, exp, max, min } = Math;
U.uDay.value = 0; U.uHz.value = .42; U.uLI.value = 0; U.uKy.value = 3.2;
export const SEA = { ang: [() => F.angler(), 5.2, 1, .30], srp: [() => F.serpent(), 9.5, 1, .17], lev: [() => F.leviathan(), 8.5, 1, .22], sqd: [() => F.squid(), 5.4, 0, .5], vel: [() => F.veil(1), 7.5, 1, .16], amo: [() => F.ammonite(1), 1.5, 0, .5] };
export function createSea(k, size) {
  const [mk, S0, spine, V] = SEA[k], S = size || S0, o = mk(), mesh = o.q || o, u = {}, p = V3(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), A = V3(), D = V3(0, 0, 1), iq = new THREE.Quaternion(), lure = V3(), m = mesh.userData, sp = spine && m.sp; let t = Math.random() * 40, yr = 0, y = 0, x = 0, v = V * S * .5, bite = -9;
  if (spine) { sp.S = S; sp.u.uSS.value = S; mesh.scale.setScalar(1); if (m.K) m.K.value = S; } else mesh.scale.setScalar(S);
  const api = { mesh, p, S, center: V3(), lure: k === 'ang' ? lure : null, steer: null, pace: 1, get yaw() { return y; }, act() { bite = t; }, head(out) { return spine ? sp.head(0, k === 'lev' ? .04 : 0, sp.zn * .4 + .3, out) : out.copy(mesh.position).addScaledVector(D, S * (k === 'sqd' ? .02 : .72)); },
    update(dt0) { for (let i = 0, n = Math.max(1, Math.ceil(dt0 / .02)); i < n; i++) step(dt0 / n); },
    light(cam) { const B = U.uB.value, C = U.uBC.value, c = api.center, a = Math.atan2(cam.position.x - c.x, cam.position.z - c.z), r = A.set(1, 0, 0).applyQuaternion(cam.quaternion), q = (i, X, Y, Z, w, col) => { B[i].set(c.x + (r.x * X + sin(a) * Z) * S, c.y + Y * S, c.z + (r.z * X + cos(a) * Z) * S, w); C[i].set(col); }; q(0, -.5, 1.1, .8, 2.6 + S * .5, '#fff2e2'); q(1, .8, .7, -.8, 2 + S * .4, '#86a8e0'); for (let i = 2; i < B.length; i++) B[i].set(0, 9999, 0, 0); if (api.lure) { B[2].set(lure.x, lure.y, lure.z, 1.6); C[2].set('#9affd8'); } } };
  function step(dt) {
    t += dt; U.uT.value = t; const open = t - bite < 1.7, st = api.steer; yr += ((st ? cl(Math.atan2(sin(st.yaw - y), cos(st.yaw - y)) * .9, -.6, .6) : .20 * wob(t * .33, 2) + .07) - yr) * (1 - exp(-dt * .8)); y += yr * dt; x += ((st ? st.pitch || 0 : .16 * wob(t * .27, 6)) - x) * (1 - exp(-dt * .5)); if (api.force) { y = api.force.y; x = api.force.x; yr *= .9; } E.set(x, y, -yr * .9 + (api.roll || 0)); if (k === 'vel') { E.x += spring(u, 'px', open ? -.55 : .10 * wob(t * .3, 5), 1.3, .8, dt); E.z += spring(u, 'pz', open ? .9 : .12 * wob(t * .35, 8), 1.4, .8, dt); } Q.setFromEuler(E); D.set(0, 0, 1).applyQuaternion(Q);
    if (spine) {
      const thr = cl(.75 + .35 * wob(t * .23, 4) + (open && k === 'ang' ? .6 : 0), .3, 1.4) * api.pace, am = sp.beat, pf = k === 'lev' ? .55 + .9 * (m.flip.push || 0) : 1; v += (V * S * (.25 + 1.5 * am * am) * pf - v) * (1 - exp(-dt * (am > .5 ? 1.1 : .45))); p.addScaledVector(D, v * dt); if (api.force) p.lerp(api.force.p, min(1, dt * 40)); sp.update(p, Q, dt, thr);
      m.jaw.value = max(k === 'ang' ? -.2 : .01, spring(u, 'j', (k === 'ang' ? -.04 : .03) + .03 * sin(t * 1.25) + (open ? { srp: .80, lev: 1.02 }[k] || .62 : 0), k === 'lev' ? 3.6 : 6, .55, dt));
      if (k === 'lev') { m.flip.update(am, yr * 2, t, dt); m.fl.value.set(0, 0, 0, .35 + .3 * sin(t * .8) + 1.5 * m.jaw.value); sp.hx = spring(u, 'hx', (open ? -.35 : 0) + .10 * wob(t * .4, 11), 3, .7, dt); sp.hy = spring(u, 'hy', .30 * wob(t * .31, 12) + yr * .8, 1.8, .8, dt); }
      if (k === 'vel') { u.lp = (u.lp || 0) + dt * (1.1 + .9 * am); const e = .30 + .32 * am; m.limb.update((K, j) => { const s = K < 3 ? -1 : 1; if (K % 3 === 0) { const q = u.lp - j * .55, a = e * [.62, .22, .20, .18, .16, .1][j]; return [s * a * sin(q) * 1.25, s * a * -.55 * sin(q - .7), a * .5 * cos(q)]; } const q = u.lp * .8 - j * .62 + K * 1.7, a = .05 + .028 * j; return [a * .5 * sin(q * .83 + 1), a * sin(q) - yr * .10, a * .8 * sin(q * .9 + K)]; }); }
      if (k === 'ang') { const f = m.fl.value, l = m.lu.value; f.x += dt * (1.6 + 2.2 * am); f.w = .25 + .22 * sin(t * 1.25) + 1.6 * m.jaw.value; sp.head(...F.LURE, A); if (!u.lg) u.lg = A.clone(); u.lg.lerp(A, 1 - exp(-dt * 2.6)); A.sub(u.lg).multiplyScalar(-1 / S).applyQuaternion(iq.copy(sp.Q[0]).invert()); if (A.length() > .16) A.setLength(.16); A.x += .022 * sin(t * 1.3); A.y += .016 * sin(t * 1.9 + 1); l.lerp(A, 1 - exp(-dt * 6)); sp.head(F.LURE[0] + l.x, F.LURE[1] + l.y, F.LURE[2] + l.z, lure); }
      api.center.copy(sp.P[k === 'ang' ? 2 : k === 'vel' ? 10 : (sp.N * (k === 'srp' ? .30 : .20)) | 0]);
    } else {
      u.c = (u.c ?? .3) + dt / 4.6 * api.pace; const ph = u.c % 1, j = sm(0, .07, ph) * (1 - sm(.10, .55, ph)), sq = k === 'sqd'; if (sq) { o.jet.value = j; o.fin.value += dt * (2 + 1.6 * (1 - j)); o.be.set(spring(u, 'bx', -yr * 2.2 + .30 * wob(t * .5, 3), 2.4, .6, dt), spring(u, 'by', .32 * wob(t * .43, 4), 2.4, .6, dt)); o.bk.value = max(0, spring(u, 'bk', open ? 1 : .1, 7, .6, dt)); } else Q.multiply(iq.setFromAxisAngle(A.set(1, 0, 0), spring(u, 'rk', -.30 * j + .10 * wob(t * .6, 7), 2.6, .35, dt)));
      v += (j > .6 && ph < .12 ? 5.5 * S * (sq ? .34 : .62) : 0) * dt; v = max(v * exp(-dt * .75), .05 * S); A.copy(D).multiplyScalar(-v); p.addScaledVector(A, dt); mesh.position.copy(p); mesh.quaternion.copy(Q); if (!sq) mesh.quaternion.multiply(iq.setFromAxisAngle(A.set(0, 1, 0), -PI / 2)); A.copy(D).multiplyScalar(-v); mesh.updateMatrixWorld(true); const hit = open && t - bite < .85, ext = sq ? max(.8, spring(u, 'ex', hit ? 2.5 : 1, hit ? 8 : 2.2, .8, dt)) : 1, want = open ? (sq ? .8 : 1.05) : (sq ? .06 : .42) + (sq ? .78 : .34) * sm(.26, .62, ph) * (1 - sm(.90, 1, ph)); o.update(A.multiplyScalar(1.76 / S), max(0, spring(u, 'op', want, want > (u.op || 0) ? 2.2 : 4.6, .8, dt)), t, dt, ext); api.center.copy(p).addScaledVector(D, S * (sq ? .02 + .12 * (ext - 1) : .30));
    }
  }
  step(.02); return api;
}
