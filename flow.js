// ความไหลลื่นแบบงานแอนิเมชัน: ข้อต่อไม่เปลี่ยนความเร็วพรวดพราด ส่วนที่ต่างจากท่าจริงค่อย ๆ จางหาย / กล้องมีน้ำหนัก
import * as THREE from 'three';
const { min, hypot, sin, acos, exp, sqrt, abs } = Math, Q = new THREE.Quaternion(), P = new THREE.Quaternion();
const log = (q, o) => { const s = q.w < 0 ? -1 : 1, v = sqrt(q.x * q.x + q.y * q.y + q.z * q.z), k = v < 1e-6 ? 2 * s : 2 * s * acos(min(1, q.w * s)) / v; o[0] = q.x * k; o[1] = q.y * k; o[2] = q.z * k; return o; };
const exq = (v, q) => { const a = hypot(v[0], v[1], v[2]), k = a < 1e-6 ? .5 : sin(a / 2) / a; return q.set(v[0] * k, v[1] * k, v[2] * k, a < 1e-6 ? 1 : Math.cos(a / 2)).normalize(); };
// list: [กระดูก, ความเร็วเชิงมุมเปลี่ยนได้ไม่เกินกี่เรเดียนต่อเฟรม (ที่ 60 เฟรม)]
// ท่ากระโดดไปเกินที่คาด = เก็บส่วนเกินไว้เป็นระยะห่าง แล้วปล่อยให้สปริงหน่วงพอดีดึงกลับ จึงไม่สั่นและไม่ช้ากว่าท่าจริง
export function createFlow(list, w = 15) {
  const L = list.map(([b, a]) => ({ b, a, t: b.quaternion.clone(), p: [0, 0, 0], o: [0, 0, 0], od: [0, 0, 0] })), c = [0, 0, 0], x = new THREE.Quaternion(); let first = true;
  return { L, reset() { first = true; }, step(dt) {
    const e = exp(-w * dt), f = dt * 60;
    for (const s of L) { const t = s.b.quaternion; if (first) { s.t.copy(t); for (let i = 0; i < 3; i++) s.p[i] = s.o[i] = s.od[i] = 0; continue; }
      log(Q.copy(s.t).invert().premultiply(t), c); const n = hypot(c[0] / f - s.p[0], c[1] / f - s.p[1], c[2] / f - s.p[2]), m = s.a * f, k = n > m ? m / n : 1; for (let i = 0; i < 3; i++) s.p[i] += (c[i] / f - s.p[i]) * k;
      if (k < 1) { for (let i = 0; i < 3; i++) c[i] = s.p[i] * f; x.copy(exq(s.o, P)).multiply(exq(c, Q)).multiply(s.t); log(x.multiply(Q.copy(t).invert()), s.o); const h = hypot(...s.o); if (h > 2.4) for (let i = 0; i < 3; i++) s.o[i] *= 2.4 / h; }
      s.t.copy(t); let r = 0; for (let i = 0; i < 3; i++) { const q = s.od[i] + w * s.o[i], o = (s.o[i] + q * dt) * e; s.od[i] = (s.od[i] - w * q * dt) * e; s.o[i] = o; r += abs(o) + abs(s.od[i]); }
      if (r < 1e-4) s.o[0] = s.o[1] = s.o[2] = s.od[0] = s.od[1] = s.od[2] = 0; else t.premultiply(exq(s.o, P)).normalize(); }
    first = false; } };
}
// จุดที่ตามเป้าแบบมีน้ำหนัก ไม่แกว่งเลย
export function createGlide() { const p = new THREE.Vector3(), v = new THREE.Vector3(); let on = false;
  return { p, v, reset() { on = false; }, to(t, w, dt) { if (!on) { p.copy(t); v.set(0, 0, 0); on = true; return p; } const e = exp(-w * dt); for (const k of ['x', 'y', 'z']) { const o = p[k] - t[k], q = v[k] + w * o; p[k] = t[k] + (o + q * dt) * e; v[k] = (v[k] - w * q * dt) * e; } return p; } }; }
