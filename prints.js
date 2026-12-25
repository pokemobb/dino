// รอยเท้าบนทรายและพื้นดินของทั้งสามตัว: ประทับตอนเท้าหยุดนิ่งบนพื้นจริง แล้วค่อย ๆ จางหาย
import * as THREE from 'three';
const { sin, cos, min, max, hypot, atan2, PI } = Math;
// รูปรอย: ปลายนิ้วชี้ขึ้นด้านบนของภาพ
const SHAPE = {
  r: [[0, .18, .2, .17, 0], [0, -.2, .1, .27, 0], [-.23, -.07, .09, .23, -.55], [.23, -.07, .09, .23, .55], [0, -.45, .035, .07, 0], [-.4, -.26, .035, .07, -.6], [.4, -.26, .035, .07, .6]],
  t: [[0, .08, .33, .32, 0], [-.23, -.27, .1, .11, -.35], [0, -.34, .11, .12, 0], [.23, -.27, .1, .11, .35]],
  f: [[0, .22, .1, .12, 0], [.03, -.12, .055, .32, 0], [-.17, -.02, .05, .24, -.45], [.2, .02, .045, .18, .5], [.03, -.45, .025, .06, 0], [-.3, -.24, .022, .05, -.5]],
};
const SIZE = { r: .92, t: .62, f: .46 }, MAXN = { r: 90, t: 150, f: 90 }, LIFE = 45;
function tex(L) {
  const c = document.createElement('canvas'), S = c.width = c.height = 160, g = c.getContext('2d'), blob = (dx, dy, k, col) => { g.fillStyle = col; for (const [x, y, a, b, r] of L) { g.beginPath(); g.ellipse((x * .88 + .5) * S + dx, (y * .88 + .5) * S + dy, a * .88 * S * k + (k > 1 ? 4 : 0), b * .88 * S * k + (k > 1 ? 4 : 0), r, 0, 2 * PI); g.fill(); } };
  g.filter = 'blur(4px)'; blob(5, 6, 1.0, 'rgba(200,184,160,.42)');            // ขอบดินปลิ้นรับแสง
  g.globalCompositeOperation = 'destination-out'; g.filter = 'blur(2px)'; blob(0, 0, 1, '#000');
  g.globalCompositeOperation = 'source-over'; g.filter = 'blur(2.5px)'; blob(0, 0, .98, 'rgba(16,12,9,.8)'); g.filter = 'blur(5px)'; blob(-3, -4, .7, 'rgba(4,3,2,.6)');   // หลุมมืด
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
export function createPrints(scene) {
  const O = new THREE.Object3D(), V = new THREE.Vector3(), N = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), Q = new THREE.Quaternion(), S = {}; let par = null, now = 0;
  for (const w in SHAPE) {
    const geo = new THREE.PlaneGeometry(1, 1); geo.rotateX(-PI / 2); geo.rotateY(PI); const n = MAXN[w], aF = new THREE.InstancedBufferAttribute(new Float32Array(n), 1); geo.setAttribute('aF', aF);
    const m = new THREE.MeshStandardMaterial({ map: tex(SHAPE[w]), transparent: true, depthWrite: false, roughness: .95, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
    m.onBeforeCompile = s => { s.vertexShader = 'attribute float aF; varying float vF;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvF = aF;'); s.fragmentShader = 'varying float vF;\n' + s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.a *= vF;'); };
    const q = new THREE.InstancedMesh(geo, m, n); q.frustumCulled = false; q.receiveShadow = true; q.renderOrder = 1; O.scale.setScalar(0); O.updateMatrix(); for (let i = 0; i < n; i++) q.setMatrixAt(i, O.matrix); S[w] = { q, aF, n, i: 0, t: new Float32Array(n).fill(-99), ft: {} };
  }
  const clear = () => { for (const w in S) { S[w].t.fill(-99); S[w].ft = {}; } };
  const api = { count: { r: 0, t: 0, f: 0 },
    // P = ฉากที่รอยติดอยู่, ground(x,z) = ความสูงพื้นในพิกัดของฉากนั้น, wet(world x,z) = มีน้ำ
    step(dt, P, L, ground, wet) {
      now += dt; if (par !== P) { par = P; clear(); for (const w in S) P.add(S[w].q); }
      P.updateWorldMatrix(true, false); const ry = P.rotation.y;
      for (const [w, bones, yaw, off] of L) { const s = S[w]; if (off) { s.ft = {}; continue; }
        bones.forEach((b, j) => { V.setFromMatrixPosition(b.matrixWorld); const wx = V.x, wz = V.z; P.worldToLocal(V); const f = s.ft[j]; if (!f) { s.ft[j] = { x: V.x, z: V.z, v: 0, up: false, px: 99, pz: 99 }; return; }
          const v = hypot(V.x - f.x, V.z - f.z) / max(dt, .004); f.x = V.x; f.z = V.z; f.v += (min(v, 9) - f.v) * .6; if (f.v > .7) f.up = true; if (!f.up || f.v > .38) return; const h = ground(V.x, V.z); if (V.y - h > .34 * (w === 'r' ? 1.2 : 1) || V.y - h < -.25) return; f.up = false; if (hypot(V.x - f.px, V.z - f.pz) < .16 || wet(wx, wz)) return; f.px = V.x; f.pz = V.z;
          const a = yaw - ry, z = SIZE[w], k = w === 'r' ? .1 : .04, x1 = V.x + sin(a) * k, z1 = V.z + cos(a) * k, e = z * .4, hx = ground(x1 + e, z1) - ground(x1 - e, z1), hz = ground(x1, z1 + e) - ground(x1, z1 - e); if (Math.abs(hx) + Math.abs(hz) > 1) return;
          N.set(-hx, 2 * e, -hz).normalize(); O.quaternion.setFromUnitVectors(Y, N).multiply(Q.setFromAxisAngle(Y, a)); O.position.set(x1, ground(x1, z1) + .018, z1); O.scale.set(j % 2 ? -z : z, 1, z); O.updateMatrix(); const i = s.i; s.i = (i + 1) % s.n; s.q.setMatrixAt(i, O.matrix); s.q.instanceMatrix.needsUpdate = true; s.t[i] = now; api.count[w]++; }); }
      for (const w in S) { const s = S[w]; let on = false; for (let i = 0; i < s.n; i++) { const a = now - s.t[i], k = a < LIFE ? min(1, a * 8) * min(1, (LIFE - a) / 15) : 0; if (k > 0) on = true; s.aF.array[i] = k; } s.aF.needsUpdate = true; s.q.visible = on; }
    } };
  return api;
}
