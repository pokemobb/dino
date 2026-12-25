// กล้องแบบการ์ตูน: บางบทสนทนา กล้องไปอยู่หลังไหล่คนฟัง โคลสอัพหน้าคนพูด สลับมุมตามคนพูด แล้วกลับมุมกว้าง
import * as THREE from 'three';
const { sin, cos, tan, atan2, hypot, min, max, abs, exp, PI } = Math, cl = (v, a, b) => min(b, max(a, v)), WHO = ['r', 't', 'f'];
const RAD = { r: .72, t: .78, f: .42 }, UP = { r: .12, t: .02, f: .08 };   // ขนาดหัว และจุดกลางหน้าเทียบกระดูกหัว
export function createShots(cam, P) {
  const V = () => new THREE.Vector3(), T = V(), C = V(), U = V(), M = V(), Q = V(); let on = false, cool = 7, age = 0, tot = 0, cuts = 0, key = '', side = 1, sh = null, gone = 0, fade = 0;
  const log = [], seg = (a, b, c) => { U.subVectors(b, a); const L = U.lengthSq(), k = cl(Q.subVectors(c, a).dot(U) / L, 0, 1); return Q.copy(a).addScaledVector(U, k).distanceTo(c); };
  // วางกล้องหลังคนฟัง b มองหน้าคนพูด a: หามุมที่ไหล่คนฟังอยู่ขอบจอพอดี ไม่บังหน้าคนพูด
  const over = (a, b, sd, s) => {
    const A = P[a], B = P[b], ax = B.x - A.x, az = B.z - A.z, L = hypot(ax, az); if (L < .9 || L > 6.5 || abs(A.y - B.y) > 2.6) return null; const th = tan(cam.fov * PI / 360) * cam.aspect, D = max(3.7 * RAD[a] / (2 * th), L * .96 + RAD[b] * 1.5 + .35), a0 = atan2(ax, az); let q = .3;
    for (q = .14; q < 1.05; q += .03) { const dep = D - L * cos(q), half = max(.05, dep) * th; if (L * sin(q) > half * .52 + RAD[b] * .9) break; }
    return place(a, a0 + sd * q, D, max(B.y + .28 * RAD[b] + .12, A.y + .2), s, b); };
  const front = (a, sd, s) => { const A = P[a], th = tan(cam.fov * PI / 360) * cam.aspect; return place(a, atan2(M.x - A.x, M.z - A.z) + sd * .16, 4.3 * RAD[a] / (2 * th), A.y + .25, s, null); };
  const place = (a, ang, D, y, s, b) => { const A = P[a]; T.copy(A); T.y += UP[a]; C.set(A.x + sin(ang) * D, cl(y, A.y - .2, A.y + D * .42), A.z + cos(ang) * D); C.y = max(C.y, s.ground(C.x, C.z) + .55);
    for (const w of WHO) if (w !== a && w !== b && s.near[w] && (seg(C, T, P[w]) < RAD[w] * 1.25 || C.distanceTo(P[w]) < RAD[w] * 2)) return null; if (b && C.distanceTo(P[b]) < RAD[b] * 1.5) return null; if (s.blocked(C, T)) return null; return { a, b, ang, D, y: C.y - A.y }; };
  const pickShot = s => { const to = s.to === 'p' ? null : s.to; const n = to ? atan2(P[to].x - P[s.who].x, P[to].z - P[s.who].z) : 0, main = atan2(M.x - P[s.who].x, M.z - P[s.who].z), d = Math.atan2(sin(main - n), cos(main - n)), sd = cuts && on ? null : d >= 0 ? 1 : -1;
    // กล้องอยู่ฝั่งเดียวกับมุมกว้างเสมอ คนดูจึงไม่สับสนซ้ายขวา
    const k = sd ?? (d >= 0 ? 1 : -1); return to ? over(s.who, to, k, s) || over(s.who, to, -k, s) : front(s.who, k, s); };
  return { log, get on() { return on; }, get shot() { return sh; }, stop() { on = false; key = ''; cool = max(cool, 6); }, soon() { cool = 0; },
    // s: {ok, who, to, text, live, pend, near, ground, blocked}
    step(dt, s) {
      cool -= dt; M.copy(cam.position); if (!s.ok) { if (on) { on = false; cool = max(cool, 9); } key = ''; return false; }
      const k = s.live ? s.who + s.text : ''; gone = s.live ? 0 : gone + dt;
      if (on) { age += dt; tot += dt; if (gone > (s.pend ? 1.5 : .55) || tot > 17 || cuts > 5 && k && k !== key) { on = false; cool = 15 + Math.random() * 12; key = k; return false; } }
      if (k && k !== key && s.text.length > 5) { if (on ? age > .9 : cool <= 0 && s.pend) { const n = pickShot(s); if (n) { if (!on) { tot = 0; cuts = 0; } sh = n; sh.t = P[n.a].clone(); on = true; age = 0; cuts++; log.push([s.who, s.to, +n.D.toFixed(1)]); } else if (on) { on = false; cool = 5; } else cool = 1.5; } key = k; }
      if (!on) return false;
      // ค่อย ๆ ดันเข้าไปทีละนิด หัวขยับกล้องตามนุ่ม ๆ
      const A = P[sh.a]; sh.t.lerp(A, 1 - exp(-dt * 5)); const D = sh.D * (1 - .05 * min(1, age / 4)); cam.position.set(sh.t.x + sin(sh.ang) * D, sh.t.y + sh.y, sh.t.z + cos(sh.ang) * D); T.copy(sh.t); T.y += UP[sh.a] - RAD[sh.a] * .1; cam.lookAt(T); return true; } };
}
