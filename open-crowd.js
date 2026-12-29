import * as THREE from 'three';
import { slim } from './open-lite.js?v=1798450704';
const len = g => g.index ? g.index.count : g.attributes.position?.count || 0;
// ของที่วางซ้ำทีละหลายสิบต้น (ปะการัง หิน เสา): ส่งไปวาดเฉพาะต้นที่อยู่ในจอ ต้นไกลใช้รูปทรงเบา ส่วนเงาวาดเฉพาะต้นที่ทอดเงาถึงตัวเรา
// จัดใหม่เมื่อกล้องหันหรือเดินเกินระยะเผื่อเท่านั้น ยืนนิ่งไม่เสียแรงเลย
const FAR = 38, LEAP = 1.6, TURN = Math.cos(.06);
export function crowds(scene) {
  const L = [], seen = new WeakSet(), fr = new THREE.Frustum(), fs = new THREE.Frustum(), pm = new THREE.Matrix4(), sp = new THREE.Sphere(), dir = new THREE.Vector3(), m4 = new THREE.Matrix4(), v = new THREE.Vector3(); let stat = [0, 0];
  const tri = g => len(g) / 3, own = I => { seen.add(I); const n = I.count, g = I.geometry; if (n < 3 || n * tri(g) < 3000 || n !== I.instanceMatrix.count || I.instanceMatrix.version || Object.values(g.attributes).some(a => a.isInstancedBufferAttribute)) return; if (!g.boundingSphere) g.computeBoundingSphere(); if (!I.boundingSphere) I.computeBoundingSphere();
    const c = I.instanceColor, e = { I, n, M: I.instanceMatrix.array.slice(), C: c?.array.slice(), S: new Float32Array(n * 4), p: new THREE.Vector3(1e9, 0, 0), d: new THREE.Vector3(), nS: n, ver: -1, F: null, sun: new THREE.Vector3(1e9, 0, 0) }; I.updateWorldMatrix(true, false); for (let i = 0; i < n; i++) { m4.fromArray(e.M, i * 16).premultiply(I.matrixWorld); sp.copy(g.boundingSphere).applyMatrix4(m4); e.S.set([sp.center.x, sp.center.y, sp.center.z, sp.radius], i * 4); }
    /* ชุดไกล: รูปทรงเบาลง ใช้กับชิ้นทึบเท่านั้น ใบที่ใช้ภาพตัดขอบคงเดิม */ if (tri(g) > 900 && !Array.isArray(I.material) && !(I.material.alphaTest > 0) && !I.material.transparent) { const lo = slim(g, 44); if (lo.index && lo.index.count < len(g) * .6) { lo.boundingSphere = g.boundingSphere; lo.boundingBox = g.boundingBox; const F = new THREE.InstancedMesh(lo, I.material, n); if (c) F.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); F.count = 0; F.visible = false; F.receiveShadow = I.receiveShadow; F.renderOrder = I.renderOrder; F.boundingSphere = I.boundingSphere; F.frustumCulled = I.frustumCulled; F.layers.mask = I.layers.mask; F.position.copy(I.position); F.quaternion.copy(I.quaternion); F.scale.copy(I.scale); F.matrixAutoUpdate = I.matrixAutoUpdate; F.matrix.copy(I.matrix); I.parent.add(F); seen.add(F); e.F = F; } }
    /* รอบวาดเงา: ใช้เฉพาะต้นแรก ๆ ซึ่งจัดไว้เป็นต้นที่เงาถึงเรา */ const P = THREE.Object3D.prototype, b0 = P.onBeforeShadow, a0 = P.onAfterShadow; let keep = 0; I.onBeforeShadow = function (...q) { keep = I.count; I.count = e.nS; b0.apply(this, q); }; I.onAfterShadow = function (...q) { a0.apply(this, q); I.count = keep; };
    L.push(e); };
  const shown = o => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
  const put = (e, I, k, i) => { const A = I.instanceMatrix.array, M = e.M; for (let j = 0, a = k * 16, b = i * 16; j < 16; j++) A[a + j] = M[b + j]; if (e.C) { const B = I.instanceColor.array; B[k * 3] = e.C[i * 3]; B[k * 3 + 1] = e.C[i * 3 + 1]; B[k * 3 + 2] = e.C[i * 3 + 2]; } };
  const near = [], far = [], shd = [];
  const me = cam => { cam.updateMatrixWorld(); cam.getWorldDirection(dir); let ready = false; const lamp = me.sun; stat = [0, 0];
    for (const e of L) { const { I, F, n, S } = e; if (!shown(I.parent)) continue; if (e.p.distanceToSquared(cam.position) < LEAP * LEAP && e.d.dot(dir) > TURN && (!I.castShadow || !lamp || e.sun.distanceToSquared(lamp.position) < LEAP * LEAP * 4)) { stat[0] += I.count + (F?.count || 0); stat[1] += n; continue; }
      if (!ready) { ready = true; fr.setFromProjectionMatrix(pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); if (lamp) { const c = lamp.shadow.camera; lamp.updateMatrixWorld(); lamp.target.updateMatrixWorld(); lamp.shadow.updateMatrices(lamp); fs.setFromProjectionMatrix(pm.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse)); } }
      near.length = far.length = shd.length = 0; const P = fr.planes, Q = fs.planes;
      for (let i = 0, j = 0; i < n; i++, j += 4) { v.set(S[j], S[j + 1], S[j + 2]); const r = S[j + 3], d = v.distanceTo(cam.position), pad = r + LEAP + .5 + d * .075; let s = I.castShadow && !!lamp; for (let k = 0; s && k < 4; k++) if (Q[k].distanceToPoint(v) < -r - LEAP * 2 - 1) s = false; if (s) { shd.push(i); continue; } if (P[0].distanceToPoint(v) < -pad || P[1].distanceToPoint(v) < -pad || P[5].distanceToPoint(v) < -pad) continue; (F && d - r > FAR ? far : near).push(i); }
      let k = 0; for (const i of shd) put(e, I, k++, i); e.nS = shd.length; for (const i of near) put(e, I, k++, i); I.count = k; I.instanceMatrix.needsUpdate = true; if (e.C) I.instanceColor.needsUpdate = true;
      if (F) { let q = 0; for (const i of far) put(e, F, q++, i); F.count = q; F.visible = q > 0 && I.visible; if (q) { F.instanceMatrix.needsUpdate = true; if (e.C) F.instanceColor.needsUpdate = true; } }
      e.p.copy(cam.position); e.d.copy(dir); if (lamp) e.sun.copy(lamp.position); stat[0] += I.count + (F?.count || 0); stat[1] += n; } };
  me.scan = (root = scene) => { const T = []; root.traverse(o => { if (o.isInstancedMesh && o.userData.crowd && !seen.has(o)) T.push(o); }); T.forEach(own); return T.length; }; me.sun = null; me.L = L; Object.defineProperty(me, 'stat', { get: () => stat }); me.scan(); return me;
}

