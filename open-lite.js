// ทำให้เบา: ลดจำนวนสามเหลี่ยมและคำสั่งวาดที่ตามองไม่เห็น ภาพหน้าตาเหมือนเดิม
import * as THREE from 'three';
const { max, min, floor, hypot } = Math;

// รวมจุดที่อยู่ช่องเดียวกันให้เหลือจุดเดียว ใช้จุดเดิมในข้อมูลเดิม แค่ทำรายการสามเหลี่ยมชุดใหม่ที่สั้นลง
// uvk = แยกตามตำแหน่งบนภาพผิวด้วย (ใบไม้ที่ใช้ภาพตัดขอบ)
export function thin(geo, div = 70, uvk = 0) {
  const p = geo.attributes.position, I = geo.index; if (!p) return null; if (!geo.boundingBox) geo.computeBoundingBox(); const b = geo.boundingBox, cell = max(b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z) / div; if (!(cell > 0)) return null;
  const n = p.count, rep = new Int32Array(n).fill(-1), M = new Map(), uv = uvk && geo.attributes.uv, D = div + 2, of = i => { if (rep[i] >= 0) return rep[i]; let k = (floor((p.getX(i) - b.min.x) / cell) * D + floor((p.getY(i) - b.min.y) / cell)) * D + floor((p.getZ(i) - b.min.z) / cell); if (uv) k = (k * 32 + (floor(uv.getX(i) * uvk) & 31)) * 32 + (floor(uv.getY(i) * uvk) & 31); let r = M.get(k); if (r === undefined) M.set(k, r = i); return rep[i] = r; };
  const out = [], A = I ? I.array : Uint32Array.from({ length: n }, (_, i) => i), seen = new Set(); for (let i = 0; i < A.length; i += 3) { const x = of(A[i]), y = of(A[i + 1]), z = of(A[i + 2]); if (x === y || y === z || z === x) continue; const lo = min(x, y, z), hi = max(x, y, z), k = (lo * n + hi) * 2 + (x + y + z - lo - hi) / n; if (seen.has(k)) continue; seen.add(k); out.push(x, y, z); }
  return new THREE.BufferAttribute(n > 65535 ? new Uint32Array(out) : new Uint16Array(out), 1);
}
// ก้อนเดิมแต่ใช้รายการสามเหลี่ยมชุดสั้น ข้อมูลจุดใช้ร่วมกันไม่กินหน่วยความจำเพิ่ม
export function slim(geo, div, uvk) { const x = thin(geo, div, uvk), g = new THREE.BufferGeometry(); for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); g.setIndex(x || geo.index); return g; }

// เงา: แผนที่เงาหยาบกว่าโมเดลมาก วาดเงาด้วยชุดสั้นก็ได้เงารูปเดิม
const todo = []; let busy = false;
const later = f => self.requestIdleCallback ? requestIdleCallback(f, { timeout: 900 }) : setTimeout(f, 60);
const drain = () => { const g = todo.shift(); if (!g) { busy = false; return; } if (g.userData.sI === 0) g.userData.sI = low(g); later(drain); };
// ชิ้นเล็ก (หิน ท่อน) ใช้ช่องหยาบกว่าได้ ถ้าลดได้ไม่ถึงหนึ่งในสี่ก็ใช้ของเดิม
const len = g => g.index ? g.index.count : g.attributes.position?.count || 0, low = g => { const n = len(g), x = thin(g, n > 9000 ? 70 : 18); return x && x.count < n * .75 ? x : null; };
export const shade = g => { if (g && len(g) > 1500 && !g.userData.sI) g.userData.sI = low(g); return g; };
// ขอบเขตของตัวที่มีกระดูก: ของเดิมไล่คำนวณทุกจุด (เกราะชุดละแสนกว่าจุด) ทุกครั้งที่สร้างตัวใหม่ ภาพจึงสะดุด สุ่มราวหกร้อยจุดแล้วเผื่อไว้นิดเดียวก็พอ
const sv = new THREE.Vector3(), sb = new THREE.Box3();
THREE.SkinnedMesh.prototype.computeBoundingSphere = function () { const p = this.geometry.attributes.position, st = max(1, floor(p.count / 600)), S = this.boundingSphere ||= new THREE.Sphere(); sb.makeEmpty(); let r = 0; for (let i = 0; i < p.count; i += st) sb.expandByPoint(this.getVertexPosition(i, sv)); sb.getCenter(S.center); for (let i = 0; i < p.count; i += st) r = max(r, S.center.distanceToSquared(this.getVertexPosition(i, sv))); S.radius = Math.sqrt(r) * 1.1 + .02; };
export function shadows() {
  const P = THREE.Object3D.prototype;
  P.onBeforeShadow = function (r, o, c, sc, g, m) { if (!g || len(g) <= 1500 || m.alphaTest > 0 || Array.isArray(o.material) || o.isPoints || o.isLine) return; const s = g.userData.sI; if (s === undefined) { g.userData.sI = 0; todo.push(g); if (!busy) { busy = true; later(drain); } return; } if (s) { g.userData.fI = g.index || 0; g.index = s; } };
  P.onAfterShadow = function (r, o, c, sc, g) { const f = g?.userData.fI; if (f != null) { g.index = f || null; g.userData.fI = null; } };
}

// ชิ้นจิ๋วไม่ต้องทอดเงา เล็กกว่าหนึ่งช่องของแผนที่เงาอยู่แล้ว
const S0 = new THREE.Vector3();
export function noTiny(root, r = .2) { root.updateWorldMatrix(true, true); let n = 0; root.traverse(o => { if (!o.isMesh || !o.castShadow || o.isInstancedMesh || o.isSkinnedMesh) return; const g = o.geometry; if (!g.attributes.position) return; if (!g.boundingSphere) g.computeBoundingSphere(); if (g.boundingSphere.radius * o.matrixWorld.getMaxScaleOnAxis() < r) { o.castShadow = false; n++; } }); return n; }

// ฟัน เล็บ ขน ที่ติดกระดูกท่อนเดียวกันและใช้วัสดุเดียวกัน รวมเป็นชิ้นเดียว
export function fuse(root) {
  const G = new Map(); root.traverse(o => { if (!o.isMesh || o.isSkinnedMesh || o.isInstancedMesh || o.children.length || Array.isArray(o.material) || !o.visible || o.geometry.morphAttributes.position || len(o.geometry) > 7000) return; const k = o.parent.uuid + o.material.uuid + !!o.castShadow + Object.keys(o.geometry.attributes).sort() + o.renderOrder + o.receiveShadow; (G.get(k) || G.set(k, []).get(k)).push(o); });
  let n = 0; for (const L of G.values()) { if (L.length < 3) continue; const A = {}, I = []; let base = 0; for (const o of L) { o.updateMatrix(); const g = o.geometry.clone().applyMatrix4(o.matrix); const flip = o.matrix.determinant() < 0; for (const k in g.attributes) { const a = g.attributes[k]; (A[k] ||= { s: a.itemSize, v: [] }); for (let i = 0; i < a.count; i++) for (let q = 0; q < a.itemSize; q++) A[k].v.push(a.getComponent(i, q)); } const x = g.index ? g.index.array : Array.from({ length: g.attributes.position.count }, (_, i) => i); for (let i = 0; i < x.length; i += 3) I.push(base + x[i], base + x[i + (flip ? 2 : 1)], base + x[i + (flip ? 1 : 2)]); base += g.attributes.position.count; }
    const g = new THREE.BufferGeometry(); for (const k in A) g.setAttribute(k, new THREE.Float32BufferAttribute(A[k].v, A[k].s)); g.setIndex(I); const a = L[0], m = new THREE.Mesh(g, a.material); m.name = a.name; m.renderOrder = a.renderOrder; m.receiveShadow = a.receiveShadow; m.castShadow = a.castShadow; m.frustumCulled = a.frustumCulled; a.parent.add(m); for (const o of L) o.removeFromParent(); n += L.length - 1; }
  return n;
}

// สัตว์ทะเลตัวยาวที่ขยับด้วยโค้ดการ์ดจอ: เช็กเองว่าอยู่ในจอไหม ไม่อยู่ก็ไม่วาด
const FR = new THREE.Frustum(), PM = new THREE.Matrix4(), SP = new THREE.Sphere();
export function spines(scene) { const L = []; scene.traverse(o => { const P = o.isMesh && o.userData.sp?.P; if (P?.length > 8 && !o.frustumCulled) L.push([o, P]); }); return cam => { PM.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); FR.setFromProjectionMatrix(PM); for (const [o, P] of L) { const a = P[0], m = P[P.length >> 1], b = P[P.length - 1]; SP.center.copy(m); SP.radius = max(m.distanceTo(a), m.distanceTo(b)) * 1.25 + 4; o.layers.mask = FR.intersectsSphere(SP) ? 1 : 0; } }; }

// ของที่วางซ้ำทีละหลายสิบต้น (ปะการัง หิน เสา): ส่งไปวาดเฉพาะต้นที่อยู่ในจอ ต้นไกลใช้รูปทรงเบา ส่วนเงาวาดเฉพาะต้นที่ทอดเงาถึงตัวเรา
// จัดใหม่เมื่อกล้องหันหรือเดินเกินระยะเผื่อเท่านั้น ยืนนิ่งไม่เสียแรงเลย
const FAR = 38, LEAP = 1.6, TURN = Math.cos(.06);
export function crowds(scene) {
  const L = [], seen = new WeakSet(), fr = new THREE.Frustum(), fs = new THREE.Frustum(), pm = new THREE.Matrix4(), sp = new THREE.Sphere(), dir = new THREE.Vector3(), m4 = new THREE.Matrix4(), v = new THREE.Vector3(); let stat = [0, 0];
  const tri = g => len(g) / 3, own = I => { seen.add(I); const n = I.count, g = I.geometry; if (n < 3 || n * tri(g) < 3000 || n !== I.instanceMatrix.count || I.instanceMatrix.version || Object.values(g.attributes).some(a => a.isInstancedBufferAttribute)) return; if (!g.boundingSphere) g.computeBoundingSphere(); if (!I.boundingSphere) I.computeBoundingSphere();
    const c = I.instanceColor, e = { I, n, M: I.instanceMatrix.array.slice(), C: c?.array.slice(), S: new Float32Array(n * 4), p: new THREE.Vector3(1e9, 0, 0), d: new THREE.Vector3(), nS: n, ver: -1, F: null, sun: new THREE.Vector3(1e9, 0, 0) }; I.updateWorldMatrix(true, false); for (let i = 0; i < n; i++) { m4.fromArray(e.M, i * 16).premultiply(I.matrixWorld); sp.copy(g.boundingSphere).applyMatrix4(m4); e.S.set([sp.center.x, sp.center.y, sp.center.z, sp.radius], i * 4); }
    /* ชุดไกล: รูปทรงเบาลง ใช้กับชิ้นทึบเท่านั้น ใบที่ใช้ภาพตัดขอบคงเดิม */ if (tri(g) > 900 && !Array.isArray(I.material) && !(I.material.alphaTest > 0) && !I.material.transparent) { const lo = slim(g, 44); if (lo.index && lo.index.count < len(g) * .6) { lo.boundingSphere = g.boundingSphere; lo.boundingBox = g.boundingBox; const F = new THREE.InstancedMesh(lo, I.material, n); if (c) F.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); F.count = 0; F.visible = false; F.receiveShadow = I.receiveShadow; F.renderOrder = I.renderOrder; F.boundingSphere = I.boundingSphere; F.frustumCulled = I.frustumCulled; F.layers.mask = I.layers.mask; F.position.copy(I.position); F.quaternion.copy(I.quaternion); F.scale.copy(I.scale); F.matrixAutoUpdate = I.matrixAutoUpdate; F.matrix.copy(I.matrix); I.parent.add(F); seen.add(F); e.F = F; } }
    /* รอบวาดเงา: ใช้เฉพาะต้นแรก ๆ ซึ่งจัดไว้เป็นต้นที่เงาถึงเรา */ const P = THREE.Object3D.prototype, b0 = P.onBeforeShadow, a0 = P.onAfterShadow; let keep = 0; I.onBeforeShadow = function (...q) { keep = I.count; I.count = e.nS; b0.apply(this, q); }; I.onAfterShadow = function (...q) { a0.apply(this, q); I.count = keep; };
    /* ขยับชิ้นเดียวหลังจัดชุดแล้ว เช่น ต้นไม้ล้ม */ I.userData.setM = (i, m) => { m.toArray(e.M, i * 16); e.big ||= new Set(); if (!e.big.has(i)) { e.big.add(i); e.S[i * 4 + 3] *= 2.2; } e.p.set(1e9, 0, 0); };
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

// เล็บ ขน เขา ที่ติดกระดูกและไม่ขยับเอง รวมเป็นผืนเดียวต่อหนึ่งวัสดุ ขยับตามกระดูกเหมือนเดิม
const small = o => o.isMesh && !o.isSkinnedMesh && !o.isInstancedMesh && !o.children.length && o.visible && !Array.isArray(o.material) && o.geometry.index && o.geometry.index.count <= 7000;
const pour = (L, mat4, extra) => { const ks = Object.keys(L[0].geometry.attributes), A = {}, I = [], v = new THREE.Vector3(); let n = 0; for (const k of ks) A[k] = []; for (const o of L) { const M = mat4(o), N = new THREE.Matrix3().getNormalMatrix(M), g = o.geometry, c = g.attributes.position.count; for (const k of ks) { const a = g.attributes[k]; for (let i = 0; i < c; i++) { if (k === 'position' || k === 'normal') { v.fromBufferAttribute(a, i); k === 'normal' ? v.applyMatrix3(N).normalize() : v.applyMatrix4(M); A[k].push(v.x, v.y, v.z); } else for (let q = 0; q < a.itemSize; q++) A[k].push(a.getComponent(i, q)); } } extra?.(o, c, M); const x = g.index.array, f = M.determinant() < 0; for (let i = 0; i < x.length; i += 3) I.push(n + x[i], n + x[i + (f ? 2 : 1)], n + x[i + (f ? 1 : 2)]); n += c; } const g = new THREE.BufferGeometry(); for (const k of ks) g.setAttribute(k, new THREE.Float32BufferAttribute(A[k], L[0].geometry.attributes[k].itemSize)); g.setIndex(I); return g; };
export function glue(root, body, skip = () => false) {
  const B = body.skeleton.bones, G = new Map(); root.traverse(o => { if (!small(o) || skip(o) || B.indexOf(o.parent) < 0) return; const k = o.material.uuid + Object.keys(o.geometry.attributes) + o.renderOrder; (G.get(k) || G.set(k, []).get(k)).push(o); }); let n = 0;
  for (const L of G.values()) { if (L.length < 2) continue; const S = [], W = [], bi = body.bindMatrix.clone().invert(), g = pour(L, o => { o.updateMatrix(); return bi.clone().multiply(body.skeleton.boneInverses[B.indexOf(o.parent)].clone().invert()).multiply(o.matrix); }, (o, c) => { const j = B.indexOf(o.parent); for (let i = 0; i < c; i++) { S.push(j, 0, 0, 0); W.push(1, 0, 0, 0); } }); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(S, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(W, 4)); const m = new THREE.SkinnedMesh(g, L[0].material); body.parent.add(m); m.position.copy(body.position); m.quaternion.copy(body.quaternion); m.scale.copy(body.scale); m.bind(body.skeleton, body.bindMatrix); m.frustumCulled = false; m.receiveShadow = true; m.renderOrder = L[0].renderOrder; for (const o of L) o.removeFromParent(); n += L.length - 1; }
  return n;
}
// ชิ้นที่งอตามกระดูกชุดเดียวกัน วัสดุเดียวกัน (หนามรอบแผงคอ) รวมเป็นชิ้นเดียว
export function weld(root) { const G = new Map(), I4 = new THREE.Matrix4(); root.traverse(o => { if (!o.isSkinnedMesh || o.children.length || !o.visible || len(o.geometry) > 7000 || !o.geometry.index || Array.isArray(o.material)) return; const k = o.parent.uuid + o.material.uuid + o.skeleton.uuid + Object.keys(o.geometry.attributes); (G.get(k) || G.set(k, []).get(k)).push(o); }); for (const L of G.values()) { if (L.length < 3) continue; const g = pour(L, () => I4), a = L[0]; g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(g.attributes.skinIndex.array, 4)); const m = new THREE.SkinnedMesh(g, a.material); a.parent.add(m); m.bind(a.skeleton, a.bindMatrix); m.castShadow = a.castShadow; m.receiveShadow = a.receiveShadow; m.frustumCulled = false; m.renderOrder = a.renderOrder; for (const o of L) o.removeFromParent(); } }
// ฟันพี่ส้ม: รวมเป็นแผงบนกับแผงล่าง ยังหดเข้าเหงือกตอนหุบปากได้ (อ่านค่าจากฟันซี่แรก)
export function teeth(root, hex) {
  const G = new Map(); root.traverse(o => { if (small(o) && o.material.color?.getHexString() === hex) (G.get(o.parent) || G.set(o.parent, []).get(o.parent)).push(o); }); let n = 0;
  for (const [p, L] of G) { if (L.length < 3) continue; const T = [], u = { value: 1 }, v = new THREE.Vector3(), Y = new THREE.Vector3(), t0 = L[0], g = pour(L, o => { o.scale.y = 1; o.updateMatrix(); return o.matrix; }, (o, c, M) => { Y.setFromMatrixColumn(M, 1); const a = o.geometry.attributes.position; for (let i = 0; i < c; i++) { v.copy(Y).multiplyScalar(a.getY(i)); T.push(v.x, v.y, v.z); } }); g.setAttribute('aT', new THREE.Float32BufferAttribute(T, 3)); const mt = t0.material.clone(); mt.onBeforeCompile = s => { s.uniforms.uTs = u; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aT; uniform float uTs;').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed+=aT*(uTs-1.);'); }; mt.customProgramCacheKey = () => 'teeth'; const m = new THREE.Mesh(g, mt); m.receiveShadow = true; m.frustumCulled = false; m.renderOrder = t0.renderOrder; m.onBeforeRender = () => { u.value = t0.scale.y; }; p.add(m); for (const o of L) o.removeFromParent(); n += L.length - 1; }
  return n;
}

/* ความเร็วเครื่อง: จำค่าที่พอดีไว้ในเครื่อง ครั้งหน้าเริ่มที่ค่านั้นเลย ไม่ต้องไล่ปรับกลางเกม
   ลำดับ: ลดความคมนิดเดียวก่อน (ยังไม่ต่ำกว่า 1.6) ถ้ายังไม่ถึง 60 ล็อก 30 นิ่ง ๆ แทนการทำภาพหยาบ เกินนั้นจริง ๆ จึงค่อยลดอย่างอื่น */
const KEY = 'dino-speed-1';
export const speed = { load() { try { const s = JSON.parse(localStorage.getItem(KEY)); return s && Date.now() - s.t < 6048e5 && s.w === innerWidth * devicePixelRatio | 0 ? s : null; } catch { return null; } }, save(o) { try { localStorage.setItem(KEY, JSON.stringify({ ...o, w: innerWidth * devicePixelRatio | 0, t: Date.now() })); } catch { } } };
// เวลาวาดหนึ่งภาพจริงบนการ์ดจอ (มิลลิวินาที) เอาค่าที่เร็วที่สุด กันงานอื่นแทรก
export async function bench(R, draw, n = 5) { const gl = R.getContext(), px = new Uint8Array(4); let b = 1e9; for (let i = 0; i <= n; i++) { await new Promise(r => setTimeout(r)); const t = performance.now(); draw(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); if (i) b = min(b, performance.now() - t); } return b; }
