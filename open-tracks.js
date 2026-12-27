// รอยเท้าและรอยยานบนทรายกับพื้นดิน: เป็นหลุมนูนต่ำจริงที่รับแสงตามทิศแดด/แสงจันทร์ คูณลงบนสีพื้นเดิม แล้วค่อย ๆ เลือนหาย
import * as THREE from 'three';
import { groundY, slope, inCave } from './open-world.js?v=1798399834';
const { sin, cos, min, max, abs, hypot, atan2, PI } = Math, V3 = THREE.Vector3, C = 128, K = 8;
// ปลายนิ้วชี้ขึ้น [x, y, กว้าง, ยาว, เอียง] / 3 รอยเท้า ล้อรถลุย รางรถไฟ ท้องเรือ ลมเป่า
const FEET = {
  r: [[0, .18, .2, .17, 0], [0, -.2, .1, .27, 0], [-.23, -.07, .09, .23, -.55], [.23, -.07, .09, .23, .55], [0, -.45, .035, .07, 0], [-.4, -.26, .035, .07, -.6], [.4, -.26, .035, .07, .6]],
  t: [[0, .08, .33, .32, 0], [-.23, -.27, .1, .11, -.35], [0, -.34, .11, .12, 0], [.23, -.27, .1, .11, .35]],
  f: [[0, .22, .1, .12, 0], [.03, -.12, .055, .32, 0], [-.17, -.02, .05, .24, -.45], [.2, .02, .045, .18, .5], [.03, -.45, .025, .06, 0], [-.3, -.24, .022, .05, -.5]] };
const SIZE = { r: .92, t: .62, f: .46 }, CELL = { r: 0, t: 1, f: 2, tyre: 3, rail: 4, hull: 5, wash: 6 };
function atlas() {
  const H = new Float32Array(C * K * C).fill(0), c = document.createElement('canvas'); c.width = c.height = C; const g = c.getContext('2d', { willReadFrequently: true });
  const soft = (L, k, b) => { g.filter = 'none'; g.fillStyle = '#000'; g.fillRect(0, 0, C, C); g.filter = `blur(${b}px)`; g.fillStyle = '#fff'; for (const [x, y, a, w, r] of L) { g.beginPath(); g.ellipse((x * .80 + .5) * C, (y * .80 + .5) * C, a * .80 * C * k, w * .80 * C * k, r, 0, 7); g.fill(); } const d = g.getImageData(0, 0, C, C).data, o = new Float32Array(C * C); for (let i = 0; i < o.length; i++) o[i] = d[i * 4] / 255; return o; };
  ['r', 't', 'f'].forEach((k, n) => { const a = soft(FEET[k], 1, 2.6), b = soft(FEET[k], 1.16, 5); for (let y = 0; y < C; y++) for (let x = 0; x < C; x++) { const i = y * C + x; H[y * C * K + n * C + x] = -a[i] + .55 * max(0, b[i] - a[i]); } });
  const sm = (a, b, v) => { const t = min(1, max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); }, tri = v => abs(v - Math.floor(v) - .5) * 2;
  for (let y = 0; y < C; y++) for (let x = 0; x < C; x++) { const u = (x + .5) / C * 2 - 1, v = y / C, e = abs(u), q = (n, h) => { H[y * C * K + n * C + x] = h; }, rim = (a, b) => .5 * sm(a, (a + b) / 2, e) * (1 - sm((a + b) / 2, b, e));
    { const inn = 1 - sm(.60, .70, e), lug = sm(.35, .6, tri(v * 4 + e * .9 + (u > 0 ? .5 : 0))), mid = 1 - sm(.05, .12, e); q(3, -inn * (.40 + .6 * max(lug, mid * .7)) + rim(.68, .96)); }
    q(4, -(1 - sm(.36, .56, e)) + rim(.54, .94)); q(5, -.45 * (1 - sm(.70, .86, e)) * (.8 + .2 * sin(u * 23)) + .8 * rim(.80, .99));
    q(6, (.34 * sin((v * 3 + .22 * sin(u * 5)) * 2 * PI) - .22) * (1 - sm(.35, .97, e)) + .35 * rim(.7, .98)); }
  const D = new Uint8Array(C * K * C); for (let i = 0; i < D.length; i++) D[i] = min(255, max(0, (H[i] * .5 + .6) * 255)); const t = new THREE.DataTexture(D, C * K, C, THREE.RedFormat, THREE.UnsignedByteType); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}
export function createTracks({ scene, DN, P, F, gear, play, sun }) {
  const N = 1100, geo = new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2).rotateY(PI), A = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4), U = { tH: { value: atlas() }, uN: { value: 0 }, uL: { value: new V3(.4, .8, .4) } }; geo.setAttribute('aI', A);
  const mat = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.DstColorFactor, blendDst: THREE.SrcColorFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, toneMapped: false,
    vertexShader: 'attribute vec4 aI; uniform float uN; varying vec3 vU; varying vec3 vX,vZ; varying float vA; void main(){ float a=uN-aI.x; vU=vec3(uv,aI.y); vX=normalize(instanceMatrix[0].xyz); vZ=normalize(instanceMatrix[2].xyz); vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.); vA=aI.z*step(.5,aI.w)*(1.-smoothstep(aI.w*.55,aI.w,a))*(1.-smoothstep(26.,44.,-p.z)); gl_Position=vA>.004?projectionMatrix*p:vec4(2.,2.,2.,1.); }',
    fragmentShader: `uniform sampler2D tH; uniform vec3 uL; varying vec3 vU,vX,vZ; varying float vA; float H(vec2 q){ q=clamp(q,vec2(.01),vec2(.99)); return (texture2D(tH,vec2((q.x+vU.z)/${K}.,q.y)).r-.6)*2.; }
      void main(){ vec2 q=vU.xy; float e=1.6/${C}., h=H(q); vec2 d=vec2(H(q+vec2(e,0.))-H(q-vec2(e,0.)),H(q+vec2(0.,e))-H(q-vec2(0.,e))); vec3 up=normalize(cross(vZ,vX)), n=normalize(up+(vX*d.x+vZ*d.y)*1.5);
        float r=clamp(max(dot(n,uL),0.)/max(dot(up,uL),.25),.35,1.7), s=mix(1.,r,.75)*(1.-.42*clamp(-h,0.,1.))*(1.+.10*clamp(h,0.,1.)); gl_FragColor=vec4(vec3(clamp(mix(1.,s,vA)*.5,0.,1.)),1.); }` });
  const M = new THREE.InstancedMesh(geo, mat, N), O = new THREE.Object3D(), Y = new V3(0, 1, 0), n3 = new V3(), Q = new THREE.Quaternion(), v = new V3(), feet = {}, lanes = {}; M.frustumCulled = false; M.renderOrder = 1; scene.add(M); let i = 0, now = 1, live = 0, dust = 0;
  { O.scale.setScalar(0); O.updateMatrix(); for (let k = 0; k < N; k++) M.setMatrixAt(k, O.matrix); }
  // พื้นที่กดเป็นรอยได้: ไม่ใช่ใต้น้ำ บนสะพาน หรือหน้าผาหิน
  const soft = (x, z, y) => { const h = groundY(x, z); if (h < .05 || F(x, z, y + .5) > h + .12) return 0; const [a, b] = slope(x, z), s = hypot(a, b); return s > .75 ? 0 : (1 - .7 * max(0, s - .35) / .4) * (inCave(x, z) > .5 ? .5 : 1); };
  const stamp = (cell, x, z, yaw, w, l, k, life, flip) => { const [a, b] = slope(x, z, .4); O.position.set(x, groundY(x, z) + .022, z); O.quaternion.setFromUnitVectors(Y, n3.set(-a, 1, -b).normalize()).multiply(Q.setFromAxisAngle(Y, yaw)); O.scale.set(w * (flip ? -1 : 1), 1, l); O.updateMatrix(); M.setMatrixAt(i, O.matrix); A.setXYZW(i, now, CELL[cell], k, life); A.needsUpdate = M.instanceMatrix.needsUpdate = true; i = (i + 1) % N; live = now + life; me.count[cell] = (me.count[cell] || 0) + 1; };
  const lane = (id, x, y, z, cell, w, k, life) => { const s = lanes[id]; if (!s || hypot(x - s[0], z - s[1]) > 2.5) { lanes[id] = [x, z]; return; } const dx = x - s[0], dz = z - s[1], d = hypot(dx, dz), L = cell === 'wash' ? 1.1 : cell === 'tyre' ? .62 : .5; if (d < L) return; const mx = (x + s[0]) / 2, mz = (z + s[1]) / 2, q = soft(mx, mz, y); if (q) stamp(cell, mx, mz, atan2(dx, dz), w, d * 1.03, k * q, life); lanes[id] = [x, z]; };
  const bones = d => (d.k === 't' ? ['footL', 'footR', 'handL', 'handR'] : ['toeL', 'toeR']).map(b => d.x.bones[b]);
  const me = { count: {}, mesh: M,
    // เท้าของทีเร็กซ์ยักษ์
    giant(p, yaw, s = 3.2) { const q = soft(p.x, p.z, groundY(p.x, p.z)); if (q) stamp('r', p.x, p.z, yaw, s, s, q, 70, Math.random() < .5); },
    tick(dt) { now += dt; U.uN.value = now; U.uL.value.copy(sun()).normalize(); M.visible = live > now;
      for (const d of DN) { const s = feet[d.k] ||= bones(d).map(b => ({ b, x: 0, z: 0, v: 9, up: 0, px: 99, pz: 99, new: 1 })); if (d.seat || d.drive || d.air || d.sw > .3 || !d.g.visible) { for (const f of s) f.new = 1; continue; } const sc = d.s0 || 1;
        s.forEach((f, j) => { v.setFromMatrixPosition(f.b.matrixWorld); if (f.new) { f.new = 0; f.x = v.x; f.z = v.z; f.v = 9; f.up = 1; return; } const sp = hypot(v.x - f.x, v.z - f.z) / max(dt, .004); f.x = v.x; f.z = v.z; f.v += (min(sp, 9) - f.v) * .6; const go = max(.7, d.v * .8), st = max(.38, d.v * .42); if (f.v > go) f.up = 1; if (!f.up || f.v > st) return; const h = groundY(v.x, v.z); if (abs(v.y - h) > .5) return; f.up = 0; if (hypot(v.x - f.px, v.z - f.pz) < .16) return; f.px = v.x; f.pz = v.z; const q = soft(v.x, v.z, v.y), k = d.k === 'r' ? .1 : .04; if (q) stamp(d.k, v.x + sin(d.yaw) * k, v.z + cos(d.yaw) * k, d.yaw, SIZE[d.k], SIZE[d.k], q, 48, j % 2); }); }
      const t = gear.on && gear.set?.t, V = gear.cars; if (!t || t === 'suit' || !V) { for (const k in lanes) delete lanes[k]; return; }
      V.forEach((c, j) => { const g = c.g; if (!g.visible) return; const at = (id, x, z, cell, w, k, life) => { v.set(x, 0, z); g.localToWorld(v); const h = groundY(v.x, v.z); if (v.y - h > (cell === 'wash' ? 2.2 : .7)) { delete lanes[id]; return; } lane(id, v.x, v.y, v.z, cell, w, k, life); };
        for (const s of [-1, 1]) if (t === 'buggy') { at('f' + s, s * 1.72, 1.75, 'tyre', .66, .8, 55); at('b' + s, s * 1.86, -2.05, 'tyre', .70, 1, 60); } else if (t === 'train') at(j + 'r' + s, s * .84, -1, 'rail', .30, j === 2 ? 1 : .55, 55); if (t === 'boat') at('h', 0, -1.6, 'hull', 2.9, .8, 40); if (t === 'ship') at('w', 0, -.6, 'wash', 3.4, .65, 14); if (t === 'board') at('w' + j, 0, 0, 'wash', 1.3, .6, 12); });
      // ทรายปลิวใต้ยานที่ลอย
      if ((t === 'ship' || t === 'board') && (dust -= dt) < 0) { dust = .09; for (const c of V) { v.set(0, 0, -.6); c.g.localToWorld(v); const h = groundY(v.x, v.z), d = DN.find(q => !q.seat); if (h > .05 && v.y - h < 1.8 && (d?.v || 0) > 2) play.puff({ x: v.x, y: h + .1, z: v.z }, 2, { c: '#b9a98c', up: .8, sp: 1.8, s: .55, L: .8, o: .3 }); } } } };
  return me;
}
