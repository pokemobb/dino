import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createRex } from './rex.js?v=1798008703';
import { createGarden } from './garden.js?v=1798008703';
import { CAVE, FEED, toCave, fromCave } from './home.js?v=1798008703';
import { createLens } from './post.js?v=1798008703';
import { createSoft } from './soft.js?v=1798008703';
import { LK, AX, shoreQ, along, lakePt, footY, nearLake } from './lake.js?v=1798008703';
import { caustic, wet, TOP } from './under.js?v=1798008703';
import { createJoints } from './fishjoint.js?v=1798008703';
import { createButterfly } from './butterfly.js?v=1798008703';
import { createSound } from './sound.js?v=1798008703';

const $ = s => document.querySelector(s), { sin, cos, min, max, PI, abs, exp } = Math;
const clamp = (v, a, b) => min(max(v, a), b), pick = a => a[Math.floor(Math.random() * a.length)];
await new Promise(r => setTimeout(r, 60));   // ให้หน้าโหลดขึ้นก่อนปั้นโมเดล

/* ---------- บันทึก + ค่าสถานะ (ลดตามเวลาจริงแม้ปิดแอป) ---------- */
const KEY = 'dino-garden-v1', HOURS = { food: 8, clean: 16, joy: 10, energy: 14 };
const S = { name: 'ส้มซ่า', born: Date.now(), t: Date.now(), food: 55, clean: 60, joy: 65, energy: 80, sleep: false };
try { Object.assign(S, JSON.parse(localStorage.getItem(KEY)) || {}); } catch { }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { } };
function decay() {
  const now = Date.now(), h = max(0, now - S.t) / 36e5; S.t = now;
  for (const k in HOURS) S[k] = clamp(S[k] - h / HOURS[k] * 100, 5, 100);   // ไม่ตาย ต่ำสุดแค่งอน
  if (S.sleep) S.energy = min(100, S.energy + h * 3600 * 2);
}
decay();

/* ---------- ฉาก ---------- */
// เงานุ่มแบบแดดลอดใบไม้: ใกล้จุดสัมผัสคม ยิ่งห่างยิ่งฟุ้ง
{ const C = THREE.ShaderChunk, k = 'shadowmap_pars_fragment', a = C[k].indexOf('#elif defined( SHADOWMAP_TYPE_PCF_SOFT )'), b = C[k].indexOf('#elif defined( SHADOWMAP_TYPE_VSM )'); if (a > 0 && b > a) C[k] = C[k].slice(0, a) + `#elif defined( SHADOWMAP_TYPE_PCF_SOFT )
  { float an = 6.2832 * fract( 52.9829 * fract( dot( gl_FragCoord.xy, vec2( .06711, .00584 ) ) ) ), zb = 0., nb = 0.;
    for ( int i = 0; i < 6; i ++ ) { float t = an + float( i ) * 2.4, q = sqrt( ( float( i ) + .5 ) / 6. ) * .024, z = unpackRGBAToDepth( texture2D( shadowMap, shadowCoord.xy + q * vec2( cos( t ), sin( t ) ) ) ); if ( z < shadowCoord.z ) { zb += z; nb += 1.; } }
    if ( nb > 0. ) { float w = clamp( ( shadowCoord.z - zb / nb ) * .5, .0028, .030 ), sm = 0.;
      for ( int i = 0; i < 14; i ++ ) { float t = an + float( i ) * 2.4, q = sqrt( ( float( i ) + .5 ) / 14. ) * w; sm += texture2DCompare( shadowMap, shadowCoord.xy + q * vec2( cos( t ), sin( t ) ), shadowCoord.z - w * .04 ); } shadow = sm / 14.; } }
` + C[k].slice(b); }
const canvas = $('#c'), R = new THREE.WebGLRenderer({ canvas, antialias: true });
R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.0; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(36, 1, .1, 120);
scene.environment = new THREE.PMREMGenerator(R).fromScene(new RoomEnvironment()).texture;
const envMats = () => scene.traverse(o => { if (o.material?.isMeshStandardMaterial) o.material.envMapIntensity = env; });
let env = 1;
const sun = new THREE.DirectionalLight('#fff0d6', 3.1); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.normalBias = .03; sun.shadow.radius = 4;
Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 30 });
const hemi = new THREE.HemisphereLight('#b9c8c2', '#3d3425', .6); const rim = new THREE.DirectionalLight('#cfe6ff', 1.6), fill = new THREE.DirectionalLight('#ffe8cc', .55), lens = createLens(R); scene.add(sun, sun.target, hemi, rim, rim.target, fill, fill.target);
const soft3 = createSoft(R), garden = await createGarden(scene, soft3), rex = createRex({ detail: .026 }); scene.add(rex.group);
const G = rex.group, B = rex.bones; rex.group.traverse(o => { if (o.isSkinnedMesh) for (const m of [].concat(o.material)) if (!m.userData.wet) { m.userData.wet = 1; wet(m); } });

const std = (c, o) => new THREE.MeshStandardMaterial({ color: c, roughness: .5, ...o });
const add = (geo, m, par, x = 0, y = 0, z = 0) => { const q = new THREE.Mesh(geo, m); q.position.set(x, y, z); q.castShadow = true; par.add(q); return q; };
// เนื้อติดกระดูก
const meat = new THREE.Group(), flesh = new THREE.Group(); {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128; const x = cv.getContext('2d'); x.fillStyle = '#8f3a22'; x.fillRect(0, 0, 256, 128);
  for (let i = 0; i < 120; i++) { x.fillStyle = ['#a8492c', '#7a2c1a', '#b85a3a'][i % 3] + 'aa'; x.beginPath(); x.ellipse(Math.random() * 256, Math.random() * 128, 5 + Math.random() * 16, 4 + Math.random() * 9, Math.random() * 3, 0, 7); x.fill(); }
  x.lineCap = 'round'; for (let i = 0; i < 16; i++) { x.strokeStyle = '#efc9a8cc'; x.lineWidth = 1.5 + Math.random() * 4; let a = Math.random() * 256, b = Math.random() * 128; x.beginPath(); x.moveTo(a, b); for (let k = 0; k < 3; k++) x.lineTo(a += Math.random() * 30 - 12, b += Math.random() * 22 - 11); x.stroke(); }
  const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; const g = new THREE.SphereGeometry(.36, 36, 26), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i), k = 1 + .05 * sin(X * 17 + 1) * sin(Y * 15) + .04 * sin(Z * 19); p.setXYZ(i, X * k * 1.22, Y * k, Z * k); } g.computeVertexNormals();
  add(g, new THREE.MeshStandardMaterial({ map, roughness: .32 }), flesh); meat.add(flesh);
  const bm = std('#fbe9c8'); add(new THREE.CylinderGeometry(.062, .062, 1.3, 14), bm, meat).rotation.z = PI / 2; for (const s of [1, -1]) for (const k of [1, -1]) add(new THREE.SphereGeometry(.1, 16, 12), bm, meat, s * .66, k * .075, 0);
}
const BITES = [1.05, 2.05, 3.05, 4.05], crumbs = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.035, 1), std('#8f3a22'), 10);
// ลูกบอล
const ball = new THREE.Group(); { const m = std('#fff'); const cv = document.createElement('canvas'); cv.width = 256; cv.height = 8; const x = cv.getContext('2d');['#ff5a4f', '#fff6e4', '#ffc93c', '#fff6e4', '#37a7c9', '#fff6e4'].forEach((c, i) => { x.fillStyle = c; x.fillRect(i * 42.67, 0, 43, 8); }); m.map = new THREE.CanvasTexture(cv); m.map.colorSpace = THREE.SRGBColorSpace; add(new THREE.SphereGeometry(.3, 28, 20), m, ball); }
// เมฆฝน + ฟอง
const shower = new THREE.Group(); { const m = std('#fff', { roughness: 1 }); for (const [x, y, r] of [[0, 0, .5], [.5, -.08, .36], [-.5, -.06, .38], [.2, .28, .36]]) add(new THREE.SphereGeometry(r, 18, 14), m, shower, x, y, 0); }
const drops = new THREE.InstancedMesh(new THREE.CapsuleGeometry(.018, .13, 3, 6), new THREE.MeshBasicMaterial({ color: '#8fe0f5' }), 60);
const suds = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 10), std('#ffffff', { transparent: true, opacity: .82, roughness: .1 }), 60);
const seedArr = Array.from({ length: 60 }, () => [Math.random(), Math.random(), Math.random(), Math.random()]);
for (const o of [meat, ball, shower, drops, suds]) { o.visible = false; if (o.isInstancedMesh) o.frustumCulled = false; scene.add(o); }
// วงดาวเวียนหัว, รอยฟาดหาง, แอ่งน้ำ, น้ำตา, ฝุ่น
const gold = new THREE.MeshBasicMaterial({ color: '#ffd34a' }), halo = new THREE.Group(); { add(new THREE.TorusGeometry(.62, .016, 8, 48), gold, halo).rotation.x = PI / 2; const q = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i * PI / 5, d = i % 2 ? .055 : .125; q[i ? 'lineTo' : 'moveTo'](sin(a) * d, cos(a) * d); } const sg = new THREE.ExtrudeGeometry(q, { depth: .03, bevelEnabled: false }); for (let i = 0; i < 5; i++) { const a = i * 2 * PI / 5; add(sg, gold, halo, cos(a) * .62, 0, sin(a) * .62).rotation.y = -a; } }
const trail = new THREE.Mesh(new THREE.TorusGeometry(1.5, .16, 10, 60, PI * 1.25), new THREE.MeshBasicMaterial({ color: '#ffe9c4', transparent: true, opacity: 0, depthWrite: false })); trail.rotation.x = PI / 2; trail.scale.z = .5;
const puddle = new THREE.Group(); { const m = std('#2f352c', { roughness: .04, metalness: .15 }); for (const [x, z, r] of [[0, 0, .5], [.38, .08, .28], [-.38, -.04, .3], [.1, .28, .3], [-.12, -.26, .27]]) { const d = add(new THREE.CylinderGeometry(r, r * 1.05, .008, 40), m, puddle, x, 0, z); d.castShadow = false; d.receiveShadow = true; } }
const tears = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 10), std('#7fd6f0', { roughness: .08 }), 16), puffs = new THREE.Group(); for (let i = 0; i < 14; i++) puffs.add(new THREE.Sprite(new THREE.SpriteMaterial({ map: garden.smoke, color: '#8d7a5e', transparent: true, depthWrite: false, rotation: i })));
for (const o of [halo, trail, puddle, tears, puffs, crumbs]) { o.visible = false; o.frustumCulled = false; scene.add(o); }
const leaf = new THREE.PlaneGeometry(.3, .5, 2, 5); { leaf.translate(0, .25, 0); const p = leaf.attributes.position; for (let i = 0; i < p.count; i++) { const v = p.getY(i) / .5, x = p.getX(i) * Math.sqrt(max(0, sin(PI * min(1, v * .92 + .06)))); p.setXYZ(i, x, p.getY(i), abs(x) * .5 - v * v * .14); } leaf.computeVertexNormals(); }
const leafMat = new THREE.MeshStandardMaterial({ color: '#fff', side: THREE.DoubleSide, roughness: .6 }), greens = ['#4c6b28', '#5d7c30', '#3d5a22', '#6f8a3a', '#7d8f45'].map(c => new THREE.Color(c));
const foliage = (n, place, w = .62, h = .62, k = 'plane') => { const p = new THREE.PlaneGeometry(w, h, 1, 5); p.translate(0, h / 2, 0); const q = p.attributes.position; for (let i = 0; i < q.count; i++) { const v = q.getY(i) / h; q.setZ(i, -v * v * h * .22); } for (let i = 0; i < q.count; i++) p.attributes.normal.setXYZ(i, 0, .72, -.7); p.setAttribute('color', new THREE.Float32BufferAttribute(new Array(q.count * 3).fill(1), 3));
  const m = new THREE.InstancedMesh(p, garden.leaves[k], n), o = new THREE.Object3D(), c = new THREE.Color(); for (let i = 0; i < n; i++) { place(o, i / n); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, c.setScalar(.7 + Math.random() * .6)); } m.castShadow = m.receiveShadow = true; m.frustumCulled = false; return m; };
const N3 = new THREE.Vector3(), Z3 = new THREE.Vector3(0, 0, 1), U3 = new THREE.Vector3(0, 1, 0), qa = new THREE.Quaternion(), GOLD = PI * (3 - Math.sqrt(5));
const bush = new THREE.Group(); {
  add(new THREE.SphereGeometry(1, 28, 16, 0, PI * 2, 0, PI / 2), std('#141c0e', { roughness: 1 }), bush).scale.set(1.5, 1.3, 1.5);
  bush.add(foliage(900, (o, k) => { const y = 1 - k, r = Math.sqrt(1 - y * y), a = k * 900 * GOLD; N3.set(cos(a) * r, y, sin(a) * r); o.position.set(N3.x * 1.6, N3.y * 1.38, N3.z * 1.6); N3.y += .75; N3.normalize(); o.quaternion.setFromUnitVectors(U3, N3).multiply(qa.setFromAxisAngle(U3, Math.random() * 6.3)).multiply(qa.setFromAxisAngle(new THREE.Vector3(1, 0, 0), .5 + Math.random() * .7)); o.scale.setScalar(.75 + Math.random() * .5); }, .5, .46));
}
const nest = foliage(230, (o, k) => { const a = k * 230 * GOLD, r = .3 + 1.5 * Math.sqrt(k); o.position.set(cos(a) * r, .03 + Math.random() * .05, sin(a) * r); o.rotation.set(1.36 + Math.random() * .2 - .35 * k * k, 0, 0); o.quaternion.premultiply(qa.setFromAxisAngle(U3, PI / 2 - a + (Math.random() - .5) * .9)); o.scale.setScalar(.8 + Math.random() * .5); }, .42, .95, 'fern');
const breath = new THREE.Group(); { const m = new THREE.SpriteMaterial({ map: garden.smoke, color: '#d5dcd6', transparent: true, depthWrite: false, opacity: .8, fog: false }); for (const [x, y, q] of [[0, 0, .62], [.16, .06, .46], [-.14, .04, .5], [.03, .16, .42]]) { const p = new THREE.Sprite(m); p.position.set(x, y, 0); p.scale.setScalar(q); breath.add(p); } }
// ป่วย: ผ้าห่มคลุมหัว แผ่นเจลลดไข้ ปรอท กล่องทิชชู
const sick = new THREE.Group(), pad = new THREE.Group(), thermo = new THREE.Group(); {
  const cloth = new THREE.MeshStandardMaterial({ color: '#2f4c39', side: THREE.DoubleSide, roughness: 1, bumpMap: garden.weave, bumpScale: .5 });
  const prof = [[0, 1.6, .16, .07], [.12, 1.54, .16, .07], [.5, 1.34, .12, .1], [.95, 1, .04, .24], [1.3, .74, .0, .72], [1.6, .7, .06, 1.2], [1.95, .7, .1, 1.36], [2.2, .62, .1, 1.42], [2.4, .42, .1, 1.45], [2.5, .2, .1, 1.45], [2.53, .02, .1, 1.45]];
  const at = (v, u) => { const f = v * (prof.length - 1), i = min(prof.length - 2, Math.floor(f)), t = f - i, m = k => prof[i][k] + (prof[i + 1][k] - prof[i][k]) * t, a0 = m(3), th = a0 + (2 * PI - 2 * a0) * u, low = 1 - min(1, m(0) / 1.5), R = m(1) * (1 + .07 * low * sin(th * 9 + v * 5) + .03 * sin(th * 5 + v * 11)); return new THREE.Vector3(sin(th) * R, m(0), m(2) + cos(th) * R * (cos(th) < 0 ? 1 + .12 * low : 1)); };
  const nu = 90, nv = 46, P2 = [], ix = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) P2.push(...at(j / nv, i / nu).toArray()); for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const o = j * (nu + 1) + i; ix.push(o, o + 1, o + nu + 1, o + 1, o + nu + 2, o + nu + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P2, 3)); g.setIndex(ix); g.setAttribute('uv', new THREE.Float32BufferAttribute(Array.from({ length: P2.length / 3 }, (_, o) => [(o % (nu + 1)) / nu * 190, Math.floor(o / (nu + 1)) / nv * 100]).flat(), 2)); g.computeVertexNormals(); const bl = new THREE.Group(); add(g, cloth, bl);
  const edge = []; for (let i = 0; i <= 24; i++) edge.push(at(i / 24 * .97, 0)); for (let i = 24; i >= 0; i--) edge.push(at(i / 24 * .97, 1)); add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(edge), 120, .06, 10), cloth, bl);
  sick.add(bl); sick.userData.bl = bl; const bx = new THREE.Group(), mint = std('#7cc4ac', { roughness: .8 }), paper = std('#fffaf0', { roughness: 1, side: THREE.DoubleSide });
  add(new THREE.BoxGeometry(.5, .32, .36), mint, bx, 0, .16, 0); add(new THREE.CylinderGeometry(.13, .13, .01, 24), std('#4b8f7a'), bx, 0, .323, 0).scale.z = .55; const tp = new THREE.ConeGeometry(.15, .3, 14, 4, true), q = tp.attributes.position; for (let i = 0; i < q.count; i++) { const a = Math.atan2(q.getZ(i), q.getX(i)), k = 1 + .3 * sin(a * 4); q.setX(i, q.getX(i) * k); q.setZ(i, q.getZ(i) * k * .6); } tp.computeVertexNormals(); add(tp, paper, bx, 0, .42, 0).rotation.x = PI;
  bx.position.set(-.85, 0, 1.95); bx.rotation.y = .45; sick.add(bx); for (let i = 0; i < 6; i++) add(new THREE.IcosahedronGeometry(.075, 0), paper, sick, -.25 + cos(i * 1.7) * .07, .07 + (i % 2) * .05, 2.15 + sin(i * 1.7) * .07);
  const pg = new THREE.BoxGeometry(.62, .06, .34, 14, 2, 8), pp = pg.attributes.position; for (let i = 0; i < pp.count; i++) { const X = pp.getX(i), Z = pp.getZ(i); pp.setY(i, pp.getY(i) - X * X * .75 - Z * Z * .5); } pg.computeVertexNormals(); add(pg, std('#fffaf2', { roughness: .7 }), pad); B.head.add(pad); pad.position.set(0, .99, .72); pad.rotation.x = .16;
  { const gl = std('#f3f4ee', { roughness: .18 }); add(new THREE.CapsuleGeometry(.034, .5, 6, 14), gl, thermo, 0, 0, .06).rotation.x = PI / 2; add(new THREE.BoxGeometry(.022, .012, .3), std('#c23127'), thermo, 0, .033, .06); for (let i = 0; i < 9; i++) add(new THREE.BoxGeometry(i % 4 ? .018 : .03, .004, .006), std('#2b2f2c'), thermo, .022, .032, -.06 + i * .035); }
  B.head.add(thermo); thermo.position.set(.24, .36, 1.42); thermo.rotation.set(.18, .5, 0);
}
// โกรธ: ควันออกหู / ดีใจ: ดอกไม้ผุด
const fumes = [0, 1, 2].map(() => { const q = breath.clone(); scene.add(q); return q; }), posies = new THREE.Group(); { // แมกโนเลีย: ไม้ดอกที่พบในยุคเดียวกับทีเร็กซ์
  const pm = std('#e9dfcf', { side: THREE.DoubleSide, roughness: .6 }), cone = std('#9a8a45', { roughness: .8 }), stem = std('#4c4a2c', { roughness: .9 }); for (const [x, z, h, k] of [[1.2, .5, .5, 1], [-1.2, .6, .46, 1], [.85, 1.2, .2, .7], [-.8, 1.3, .18, .7], [1.45, .85, .28, .75]]) { const q = new THREE.Group(); add(new THREE.CylinderGeometry(.014, .02, h, 8), stem, q, 0, h / 2, 0); for (let i = 0; i < 9; i++) { const p = add(leaf, pm, q, 0, h, 0), a = i * 2.4; p.rotation.set(i < 3 ? .35 : i < 6 ? .75 : 1.15, a, 0, 'YXZ'); p.scale.setScalar(k * (.42 + i * .02)); } add(new THREE.CapsuleGeometry(.022 * k, .06 * k, 4, 10), cone, q, 0, h + .05 * k, 0); q.position.set(x, 0, z); posies.add(q); }
  const f = foliage(26, (o, k) => { const a = k * 26 * GOLD, i = k * 26 % 5 | 0, c = [[1.2, .5], [-1.2, .6], [.85, 1.2], [-.8, 1.3], [1.45, .85]][i]; o.position.set(c[0], 0, c[1]); o.rotation.set(.75, a, 0, 'YXZ'); o.scale.setScalar(.45 + Math.random() * .2); }, .3, .95, 'fern'); posies.add(f); }
for (const o of [sick, posies, pad, thermo, ...fumes]) o.visible = false; scene.add(sick, posies);
let puffT = 9, pal = null;
for (const o of [bush, nest, breath]) { o.visible = false; scene.add(o); }
// ฝุ่นเบา ๆ ตอนเท้ากดลงดิน
const wisps = Array.from({ length: 8 }, () => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: garden.smoke, color: '#a08262', transparent: true, depthWrite: false })); m.visible = false; m.userData.t = 9; scene.add(m); return m; }); let wn = 0; const trod = { L: 1, R: 1 };
let dustT = 9, dustS = 1; const dustAt = new THREE.Vector3(), dust = s => { dustT = 0; dustS = s; dustAt.copy(G.position); };
envMats();

/* ---------- ปุ่ม: วงแหวนรอบปุ่ม = ค่าสถานะ ---------- */
const I = {
  food: '<path d="M20 8c5 0 8 4 7 9s-7 9-12 7-6-7-4-11 5-5 9-5Z" fill="#c9582f"/><path d="M11 21 6 26" stroke="#4a2412" stroke-width="3.4"/><circle cx="4.600" cy="24.600" r="2.400" fill="#4a2412"/><circle cx="7.400" cy="27.400" r="2.400" fill="#4a2412"/>',
  clean: '<path d="M16 3c5 7 9 11 9 16a9 9 0 0 1-18 0c0-5 4-9 9-16Z" fill="#38a9cc"/><path d="M11.500 19c0 3 1.600 4.700 4 5" stroke="#fff" stroke-width="2.400" fill="none"/>',
  joy: '<circle cx="16" cy="16" r="12" fill="#ffc93c"/><path d="M16 4c-5 7-5 17 0 24M16 4c5 7 5 17 0 24M4 16h24" stroke="#c93a14" stroke-width="2.400" fill="none"/>',
  energy: '<path d="M22 21A11.500 11.500 0 0 1 13 4a12 12 0 1 0 14 15 10 10 0 0 1-5 2Z" fill="#6b63b8"/>',
};
const ACT = [['food', 'อาหาร', 'ความอิ่ม'], ['clean', 'อาบน้ำ', 'ความสะอาด'], ['joy', 'เล่น', 'ความสุข'], ['energy', 'นอน', 'พลังงาน']], btn = {};
for (const [k, l, w] of ACT) { const b = btn[k] = document.createElement('button'); b.innerHTML = `<div class="ring"><svg viewBox="0 0 32 32" stroke-linecap="round" aria-hidden="true">${I[k]}</svg></div><em>${l}</em>`; b.dataset.w = w; b.onclick = () => act(k); $('#swim').before(b); }
function ui() {
  { const w = wet2(), b = $('#swim'); if (b.dataset.w !== '' + w) { b.dataset.w = w; b.querySelector('em').textContent = w ? 'ขึ้นบก' : 'ลงน้ำ'; b.classList.toggle('up', w); } }
  for (const b of $('#poses').children) b.classList.toggle('on', b.dataset.k === (chase.on ? 'chase' : st)); $('#stop').hidden = !tour;
  $('#name b').textContent = S.name; $('#name span').textContent = `ทีเร็กซ์ · อายุ ${Math.floor((Date.now() - S.born) / 864e5) + 1} วัน`;
  for (const [k, l] of ACT) { const b = btn[k], t = k === 'energy' && S.sleep ? 'ปลุก' : l; b.querySelector('.ring').style.setProperty('--v', S[k]); b.classList.toggle('low', S[k] < 30 && !busy()); b.setAttribute('aria-disabled', busy() && k !== 'energy' || (S.sleep && k !== 'energy')); b.querySelector('em').textContent = t; b.setAttribute('aria-label', `${t} ${b.dataset.w} ${Math.round(S[k])}%`); }
}
const wet2 = () => dv.on || ['soak', 'float', 'leaf', 'dive', 'emerge'].includes(st) || inWater() || !!dv.go;
$('#swim').onclick = () => {
  tour = false; queue = []; snd.play('tap'); if (chase.on) endChase();
  if (!wet2()) { dv.exit = false; if (S.sleep) S.sleep = false; dv.go = true; dv.plan = []; say('ไปเล่นน้ำกัน!'); snd.play('t_woohoo'); perform('dive'); return ui(); }
  dv.exit = true; dv.plan = []; dv.go = false; say('ขึ้นบกแล้วน้า');
  if (st === 'swim') dv.rise = true; else if (st === 'dive') dv.quick = true; else if (st === 'soak' || st === 'float') T = max(T, DUR[st] - .12); else if (st === 'leaf') T = max(T, DUR.leaf - 1.9); else if (st !== 'emerge') { route = []; goal = null; const w = inWater(); walkTo([w ? LAND.clone() : new THREE.Vector3(.9, 0, -1)], w ? () => start('shake') : null, 1.1); }
  ui();
};
// สีของน้อง: ชุดสำเร็จ 12 สี หรือผสมเองทีละส่วน จำไว้ในเครื่อง
const DYES = [['ส้ม', '#b8642a', '#542113', '#cfae7c'], ['แดง', '#9c3526', '#31100f', '#cf9f74', '#d8a02c'], ['ชมพู', '#c07482', '#6a2b3c', '#e2c6b0', '#5f8f9a'], ['ม่วง', '#76568f', '#33203f', '#cdb6b4', '#8fae3a'], ['ฟ้า', '#3f7391', '#16303f', '#c9c3ae', '#d9a63a'], ['มิ้นต์', '#5f9f86', '#1f4a45', '#d6cfae', '#c98a2a'], ['เขียว', '#5f7f35', '#26381a', '#cbb983', '#c98a2a'], ['ทราย', '#c0963f', '#5a3a17', '#ddc893', '#6f8f3a'], ['น้ำตาล', '#6a412a', '#27140c', '#b9936a', '#c98a2a'], ['เทา', '#77756e', '#2e2d2c', '#c2b9a5', '#c98a2a'], ['ดำ', '#3a3b42', '#111217', '#8a8478', '#d03a22'], ['ขาว', '#c9bfae', '#8a7a68', '#e0d6c4', '#b8564c']];
const EYE0 = '#c07a1c', dye = () => { const [b, d, c, e] = S.skin || DYES[0].slice(1); rex.dye({ base: b, dark: d, cream: c, eye: e }); for (const [k, v] of [['mb', b], ['md', d], ['mc', c], ['me', e || EYE0]]) $('#' + k).value = v; [...$('#sw').children].forEach((o, i) => o.setAttribute('aria-pressed', DYES[i].slice(1).join() === [b, d, c, e].filter(Boolean).join())); };
for (const [n, b, d, c, e] of DYES) { const o = document.createElement('button'), i = document.createElement('i'); i.style.cssText = `--b:${b};--d:${d};--c:${c}`; o.append(i, n); o.onclick = () => { S.skin = e ? [b, d, c, e] : [b, d, c]; dye(); save(); snd.play('t_wink', { gain: .7 }); }; $('#sw').append(o); }
['mb', 'md', 'mc', 'me'].forEach((k, i) => { const o = $('#' + k); o.oninput = () => { const q = [...(S.skin || DYES[0].slice(1))]; q[i] = o.value; S.skin = q; dye(); }; o.onchange = save; });
const openDye = v => { $('#dye').hidden = !v; $('#dyeb').setAttribute('aria-expanded', v); $('nav').classList.toggle('away', v); }; $('#dyeshut').onclick = () => openDye(false); $('#dyeb').onclick = () => { openSheet(false); $('#rename').hidden = true; openDye($('#dye').hidden); snd.play('tap'); if (!$('#dye').hidden && S.sleep) { start('wake'); ui(); } }; dye();
$('#name').onclick = () => { openDye(false); $('#rename').hidden = false; $('#nm').value = S.name; };
$('#rename').onsubmit = e => { e.preventDefault(); S.name = $('#nm').value.trim() || S.name; $('#rename').hidden = true; save(); ui(); };
let sayT = 0; const say = (t, s = 2.4) => { $('#bubble').textContent = t; $('#bubble').hidden = false; sayT = s; };
const fx = (cls, txt, at) => { const e = document.createElement('span'); e.className = cls; e.textContent = txt; e.style.left = at.x + (Math.random() - .5) * 60 + 'px'; e.style.top = at.y + 'px'; e.style.setProperty('--dx', (Math.random() - .3) * 70 + 'px'); $('#fx').append(e); setTimeout(() => e.remove(), 1700); };

/* ---------- พฤติกรรม ---------- */
let face = false, aim = .5, sheet = false, st = 'idle', T = 0, wait = 2.5, goal = null, phase = 0, next = null;
const DUR = { stern: 5.5, roar: 1.8, eat: 7.2, bath: 5, play: 5.2, drink: 4.6, look: 3.6, run: 6, jump: 1.7, land: 2.6, fall: 4.2, bite: 1.9, tail: 1.7, hurt: 2, dizzy: 4, wake: 4.2, beg: 5.2, sit: 5, laugh: 4, love: 4, cry: 4.5, sad: 4, wink: 1.6, hide: 7.4, curious: 3.6, surprise: 2.6, friend: 9, angry: 4, happy: 4, lonely: 5.5, sick: 7, yawn: 2.8, doze: 4.6, belly: 9, turn: 3, soak: 14, float: 16, leaf: 21, emerge: 1.5, shake: 1.9, fright: 1.15, cower: 12 };
const CARE = ['eat', 'bath', 'play'], busy = () => CARE.includes(st);
const POSES = [['look', 'มองรอบ ๆ'], ['walk', 'เดิน'], ['run', 'วิ่ง'], ['chase', 'ไล่ผีเสื้อ'], ['jump', 'กระโดด'], ['land', 'ลงพื้น'], ['fall', 'ล้ม'], ['turn', 'หมุนตัว'], ['roar', 'คำราม'], ['bite', 'งับ'], ['tail', 'ฟาดหาง'], ['hurt', 'เจ็บ'], ['dizzy', 'เวียนหัว'], ['sit', 'นั่ง'], ['laugh', 'หัวเราะ'], ['wink', 'ขยิบตา'], ['love', 'รักเลย'], ['happy', 'ดีใจ'], ['stern', 'เคร่งขรึม'], ['angry', 'โกรธ'], ['lonely', 'เหงา'], ['sick', 'ป่วย'], ['beg', 'หิว'], ['sad', 'งอน'], ['cry', 'ร้องไห้'], ['belly', 'เกาพุง'], ['hide', 'ซ่อนแอบ'], ['surprise', 'จ๊ะเอ๋'], ['soak', 'แช่น้ำ'], ['float', 'ลอยตัว'], ['leaf', 'นอนบนใบไม้'], ['dive', 'ดำน้ำ'], ['curious', 'สงสัย'], ['friend', 'เล่นกับเพื่อน'], ['drink', 'กินน้ำ'], ['eat', 'กินเนื้อ'], ['bath', 'อาบน้ำ'], ['play', 'เล่นบอล'], ['yawn', 'หาว'], ['doze', 'สัปหงก'], ['sleep', 'หลับ'], ['wake', 'ตื่นนอน']];
const LINES = { beg: 'หิวแล้วอะ…', roar: 'โฮกกก!', bite: 'งั่ม!', hurt: 'โอ๊ย!', dizzy: 'โลกหมุน…', laugh: 'ฮ่า ๆ ๆ', love: 'รักที่สุดเลย', cry: 'ฮือ…', sad: 'งอนแล้ว', fall: 'หวา!', wake: 'หาว… ตื่นแล้ว', belly: 'เกาพุงหน่อย', drink: 'สดชื่น!', wink: 'วิ้ง!', hide: 'หาเราไม่เจอหรอก', curious: 'อันนี้อะไรน้า', surprise: 'จ๊ะเอ๋!', friend: 'เพื่อนมาแล้ว!', yawn: 'ฮ้าาาว', angry: 'ฮึ่ม! โมโหแล้วนะ', happy: 'เย้! ดีใจจัง', lonely: 'ไม่มีใครเล่นด้วยเลย…', sick: 'ไม่สบายอะ… ฮัดชิ่ว' };
// อิริยาบถของแต่ละท่า: ยืน นั่ง คว่ำ หงาย (ไม่ระบุ = ยืน, any = ทำได้ทั้งยืนและนั่ง)
const POST = { fright: 'any', cower: 'sit', lonely: 'sit', sick: 'sit', yawn: 'sit', doze: 'sit', sit: 'sit', dizzy: 'sit', laugh: 'sit', love: 'sit', cry: 'sit', wake: 'sit', belly: 'supine', soak: 'prone', float: 'supine', sleep: 'prone', idle: 'any', look: 'any', wink: 'any', sad: 'any', hurt: 'any' };
const MUST = ['jump', 'land', 'fall', 'tail', 'turn', 'bite', 'eat', 'bath', 'play', 'hide', 'surprise', 'friend', 'dive', 'swim', 'emerge', 'shake', 'leaf'];   // ท่าที่ต้องเล่นให้จบก่อนต่อท่าใหม่
let queue = [], tour = false;
// ผีเสื้อ
const bf = createButterfly(scene), chase = { on: false, ph: '', t: 0, n: 0, dir: 1, land: 0, leap: 0, gone: 0, bit: false, w: 0, cool: 25 + Math.random() * 20 }, PERCH = new THREE.Vector3(), t0 = () => clock;
// จุดบนสันจมูก หาจากผิวจริงของตัว
const SNOUT = (() => { let g = null; rex.group.traverse(o => { if (o.isSkinnedMesh && (!g || o.geometry.attributes.position.count > g.attributes.position.count)) g = o.geometry; }); const p = g.attributes.position, c = rex.rest.head; let zm = -9, y = -9; for (let i = 0; i < p.count; i++) if (abs(p.getX(i)) < .08 && p.getY(i) > c[1]) zm = max(zm, p.getZ(i)); const z = zm - .16; for (let i = 0; i < p.count; i++) if (abs(p.getX(i)) < .05 && abs(p.getZ(i) - z) < .04) y = max(y, p.getY(i)); return [0, y - c[1], z - c[2]]; })();
function perform(k) {
  tour = false; if (MUST.includes(st)) { queue = [k]; return ui(); }
  queue = []; start(k); ui();
}
// ที่ประจำ: ปากถ้ำ ก้นถ้ำ ที่นอน และจุดยืนกิน
const spot3 = (lz, lx = 0) => fromCave(lx, lz), MOUTH = spot3(3.1), DEEP = spot3(-1.05), BED = spot3(-.4), NEST = spot3(.08), feedAt = new THREE.Vector3(FEED.x, 0, FEED.z);
let route = [], after = null, pace = .95, dish = false, dishT = 9, loopN = 0, toBed = false;
const far = (x, z) => Math.hypot(G.position.x - x, G.position.z - z), inCave = () => { const [a, b] = toCave(G.position.x, G.position.z); return abs(a) < 2.2 && b < 2.7; };
const atBed = () => far(BED.x, BED.z) < .5 && abs(angTo(G.rotation.y, CAVE.yaw)) < .7, hungry = () => S.food < 35;
// บึง
const LAND = lakePt(1.24), GATE = [new THREE.Vector3(AX.x * 2.4, 0, AX.z * 2.4), new THREE.Vector3(AX.x * 3.4, 0, AX.z * 3.4)], dv = { on: false, f: 0, sw: 0, up: false, len: 24, p: new THREE.Vector3(), v: new THREE.Vector3(), to: new THREE.Vector3(), t: 0, bub: 0, pit: 0, w: 0, thirst: 14 + Math.random() * 10, rip: 0, see: 0, z: 0, y0: 0, dir: 1, m: 'happy', mt: 0, mi: 0, roll: 0, rv: 0, fl: 0, fy: 0, bob: 0, bv: 0, ph: 0, from: new THREE.Vector3() }, RAFT = lakePt(.5, .5), HOP = lakePt(.74, .4), raftA = 2.6;
const atLake = () => nearLake(G.position.x, G.position.z), inWater = () => footY(G.position.x, G.position.z) < LK.wl - .04;
function walkTo(pts, then = null, v = .95) { const e = pts[pts.length - 1], far2 = nearLake(e.x, e.z); route = [...(inCave() && !toBed ? [MOUTH.clone()] : []), ...(far2 && !atLake() ? GATE.map(q => q.clone()) : !far2 && atLake() ? [...(inWater() ? [LAND.clone()] : []), GATE[1].clone(), GATE[0].clone()] : []), ...pts]; goal = route.shift(); after = then; pace = v; go('walk'); }
// วางอาหารบนกองหญ้า แล้วน้องเดินมากิน (หลับอยู่ก็ตื่นก่อน)
function feed() {
  if (st === 'eat' || dish) return; if (S.food > 97) return say('อิ่มแล้วว'); dish = true; dishT = 0; snd.play('rustle'); setTimeout(() => snd.play('thud', { gain: .35 }), 380);
  if (S.sleep) { tour = false; start('wake'); queue = ['eat']; } else if (hay < .6 && st === 'idle' && far(FEED.x, FEED.z) > 1.1 && far(FEED.x, FEED.z) < 1.5) wait = 2.3; else perform('eat'); ui();
}
// กองหญ้าโผล่เฉพาะตอนหิวหรือมีอาหาร กินอิ่มแล้วยุบหาย (ไม่โผล่ทับตัวน้อง)
let hay = hungry() ? 1 : 0, hayHold = 0; const pile = garden.home.pile;
function hayStack(dt) {
  const eatish = dish || st === 'eat' || st === 'beg', want = hungry() || eatish; hayHold = want ? 2.2 : hayHold - dt; const up = want || hayHold > 0, q = far(FEED.x, FEED.z);
  if (up && hay < 1 && (hay > 0 || (['idle', 'walk', 'eat', 'beg', 'sleep'].includes(st) && q > (eatish ? 1.02 : 1.2)))) { if (!hay) { snd.play('rustle', { gain: .7 }); if (!eatish && !S.sleep && $('#start').hidden) say(LINES.beg); } hay = min(1, hay + dt * 1.9); } else if (!up && hay > 0) hay = max(0, hay - dt * 1.1);
  pile.visible = hay > 0; const e = hay * hay * (3 - 2 * hay), k = e + .09 * sin(PI * hay) * hay; pile.scale.set(.55 + .45 * e, max(.001, k), .55 + .45 * e); if (dish && hay < .6) dishT = 0;
}
function circle() { const a = Math.atan2(G.position.x - FEED.x, G.position.z - FEED.z), d = loopN % 4 < 2 ? 1 : -1; walkTo(Array.from({ length: 10 }, (_, i) => new THREE.Vector3(FEED.x + sin(a + d * (i + .6) * .7) * 1.62, 0, FEED.z + cos(a + d * (i + .6) * .7) * 1.62)), null, .72); }
function start(k) {
  route = []; after = null; pace = .95; toBed = false; if (chase.on && k !== 'chase') endChase();
  if ((k === 'sleep' || k === 'doze') && !atBed()) { toBed = true; S.sleep = false; return walkTo([...(inCave() ? [] : [MOUTH.clone()]), DEEP.clone(), BED.clone()], () => start(k)); }
  if (k === 'drink' && !(atLake() && abs(shoreQ(G.position.x, G.position.z) - 1.07) < .06)) { S.sleep = false; return walkTo([LAND.clone(), lakePt(1.07)], () => { start(k); face = true; }, 1.5); }
  if (k === 'soak') { S.sleep = false; return walkTo([...(atLake() ? [] : [LAND.clone()]), lakePt(.76, .1)], () => { go('soak'); face = true; ui(); }, atLake() ? .8 : 1.5); }
  if (k === 'float') { S.sleep = false; return walkTo([...(atLake() ? [] : [LAND.clone()]), lakePt(.5, -.12)], () => { go('float'); ui(); }, atLake() ? .85 : 1.5); }
  if (k === 'leaf') { S.sleep = false; return walkTo([...(atLake() ? [] : [LAND.clone()]), HOP.clone()], () => { dv.from.copy(G.position).setY(0); go('leaf'); ui(); }, atLake() ? .85 : 1.5); }
  if (k === 'dive') { S.sleep = false; return walkTo([...(atLake() ? [] : [LAND.clone()]), lakePt(.42)], () => { go('dive'); dv.f = 0; ui(); }, atLake() ? .85 : 1.5); }
  if (k !== 'walk' && k !== 'shake' && inWater()) { S.sleep = false; return walkTo([LAND.clone()], () => start(k), 1); }
  if (k === 'chase' && atLake()) return walkTo([new THREE.Vector3(.9, 0, -1)], () => start(k), 1.4);
  if ((k === 'eat' || k === 'beg') && (far(FEED.x, FEED.z) > 1.5 || far(FEED.x, FEED.z) < 1.02)) { S.sleep = false; if (k === 'eat' && !dish) { dish = true; dishT = 0; } const a = view.yaw - .45; return walkTo([new THREE.Vector3(FEED.x - sin(a) * 1.24, 0, FEED.z - cos(a) * 1.24)], () => start(k), k === 'eat' ? 1.5 : .8); }
  if (k === 'belly' && hay && !inCave()) { const a = view.yaw - .2, near = q => Math.hypot(G.position.x + sin(a) * q - FEED.x, G.position.z + cos(a) * q - FEED.z); if (near(-1.3) < 1.45 || near(.75) < 1.15) { S.sleep = false; return walkTo([new THREE.Vector3(1, 0, -1)], () => start(k), 1.15); } }
  if (['drink', 'curious', 'hide', 'surprise', 'friend', 'fall', 'tail', 'turn', 'sick', 'lonely', 'bath'].includes(k) && hay && !inCave() && far(FEED.x, FEED.z) < 2.3) { S.sleep = false; return walkTo([new THREE.Vector3(1, 0, -1)], () => start(k), 1.15); }
  if (inCave() && !['sleep', 'doze', 'wake', 'yawn'].includes(k)) { S.sleep = false; return walkTo([new THREE.Vector3(.9, 0, -1)], k === 'walk' ? null : () => start(k)); }
  if (k === 'chase') return startChase();
  const need = { eat: 'food', bath: 'clean', play: 'joy' }[k];
  if (k === 'sleep') { S.sleep = true; } else S.sleep = false;
  goal = null; face = !['walk', 'run', 'turn'].includes(k); aim = { stern: .3, tail: 0, sit: .35, laugh: .35, wake: .35, eat: .45, love: .3, cry: .3, angry: .2, happy: .25, lonely: .35, sick: .3, belly: .2, sleep: .55, hide: .15, curious: -.6, friend: -.2, yawn: .45, doze: .45 }[k] ?? .6;
  if (k === 'walk') { goal = G.position.clone().setY(0); goal.multiplyScalar(goal.length() > .8 ? -2.2 / goal.length() : 0); if (goal.length() < 1) goal.set(2.2, 0, .5); }
  go(k); const line = LINES[k] || { food: 'หม่ำ ๆ', clean: 'ซู่ ๆ เย็นจัง', joy: 'เย้! เล่นบอล' }[need]; if (line) say(line);
}
// แผ่นเลือกท่า: แยกหมวด แตะแล้วปิดเองให้เห็นน้องเต็มตา
const GROUPS = [['เล่น', ['chase', 'play', 'belly', 'hide', 'surprise', 'friend', 'jump', 'run', 'walk', 'turn', 'tail', 'land']], ['อารมณ์', ['happy', 'laugh', 'love', 'wink', 'curious', 'look', 'stern', 'angry', 'sad', 'lonely', 'cry', 'beg']], ['ในน้ำ', ['dive', 'soak', 'float', 'leaf', 'drink']], ['ดุ ๆ', ['roar', 'bite', 'hurt', 'fall', 'dizzy', 'sick']], ['พักผ่อน', ['sit', 'eat', 'bath', 'yawn', 'doze', 'sleep', 'wake']]];
const openSheet = v => { sheet = v; $('#sheet').hidden = !v; $('#more').setAttribute('aria-expanded', v); $('nav').classList.toggle('away', v); };
const pickPose = k => { openSheet(false); const wait2 = MUST.includes(st); perform(k); if (wait2) say('แป๊บนะ…', 1.6); };
const tab = i => { [...$('#tabs').children].forEach((b, n) => b.setAttribute('aria-selected', n === i)); const box = $('#poses'); box.replaceChildren(...GROUPS[i][1].map(k => { const b = document.createElement('button'); b.textContent = POSES.find(p => p[0] === k)[1]; b.dataset.k = k; b.onclick = () => pickPose(k); return b; })); if (!i) { const b = document.createElement('button'); b.textContent = 'โชว์ทุกท่า'; b.id = 'tour'; b.onclick = () => { openSheet(false); tour = true; queue = ['look', 'walk', 'run', 'jump', 'land', 'roar', 'bite', 'tail', 'turn', 'drink', 'soak', 'float', 'leaf', 'dive', 'play', 'bath', 'hurt', 'fall', 'dizzy', 'cry', 'sad', 'curious', 'hide', 'surprise', 'friend', 'chase', 'sit', 'beg', 'eat', 'laugh', 'wink', 'love', 'happy', 'stern', 'angry', 'lonely', 'sick', 'belly', 'yawn', 'doze', 'sleep', 'wake']; if (!MUST.includes(st)) start(queue.shift()); ui(); }; box.prepend(b); } box.scrollTop = 0; ui(); };
GROUPS.forEach(([l], i) => { const b = document.createElement('button'); b.textContent = l; b.setAttribute('role', 'tab'); b.onclick = () => tab(i); $('#tabs').append(b); });
$('#more').onclick = () => { tab(0); openSheet(true); }; $('#shut').onclick = () => openSheet(false); $('#stop').onclick = () => { tour = false; queue = []; ui(); };
// แตะนอกกล่องเพื่อปิด โดยไม่ให้การแตะครั้งนั้นไปสั่งน้อง
canvas.addEventListener('pointerdown', e => { if (sheet || !$('#rename').hidden) { openSheet(false); $('#rename').hidden = true; e.stopImmediatePropagation(); } }, true);
function angTo(a, b) { return Math.atan2(sin(b - a), cos(b - a)); }
let spin0 = 0, hand = false; const go = s => { st = s; T = 0; spin0 = G.rotation.y; flags.clear(); hand = true; };
const flags = new Set(), once = (k, f) => { if (!flags.has(k)) { flags.add(k); f(); } };
if (S.sleep) { st = 'sleep'; G.position.copy(BED); G.rotation.y = CAVE.yaw; }
const flat = new THREE.Vector3(), fwd = () => new THREE.Vector3(sin(G.rotation.y), 0, cos(G.rotation.y));
/* ---------- เสียง: จังหวะของแต่ละท่า [วินาที, เสียง, ตัวเลือก] ---------- */
const snd = createSound(), every = (a, b, d, k, o) => { const L = []; for (let t = a; t <= b; t += d) L.push([t, k, o]); return L; }, soft = { gain: .5 };
const CUES = {
  spot: [[.4, 'sniff'], [.75, 'chirp1', { gain: .6 }]],
  beg: [[.5, 'sniff'], [1.35, 'growl', { gain: .22, rate: 1.5 }], [2.65, 'whine', { gain: .7 }]],
  roar: [[.12, 'roar', { gain: 1.1, far: .5 }]], bite: [[.08, 'growl', soft], [.58, 'snap'], [1.18, 'snap']], stern: [[.7, 'growl', { gain: .4 }], [3.72, 'snort']], tail: [[.1, 'grunt'], [.38, 'whoosh', { gain: 1.2 }]],
  jump: [[.3, 'chirp1'], [.36, 'whoosh', soft], [1.12, 'thud', { gain: .7 }]], land: [[.4, 'whoosh', { gain: .7 }], [1.52, 'thud', { gain: 1.2, far: .4 }], [1.95, 'grunt']],
  fall: [[.08, 'yelp'], [1, 'thud', { gain: 1.1, far: .35 }], [1.35, 'grunt'], [2.9, 'grunt', soft]], hurt: [[.03, 'yelp'], [.75, 'whine', soft]], dizzy: [[.4, 'mrrp', { rate: .75 }], [1.7, 'whine', { gain: .5, rate: .8 }], [3, 'mrrp', { rate: .7, gain: .7 }]],
  eat: [[.2, 'sniff'], ...BITES.flatMap(q => [[q + .04, 'chomp'], [q + .22, 'chew']]), [5.05, 'gulp'], [5.32, 'burp', { gain: .55 }], [5.85, 'joy']], drink: [...every(.85, 3.7, .34, 'lap'), [2.05, 'gulp', soft], [3.95, 'gulp'], [4.2, 'sigh', soft]],
  bath: [[.15, 'shower'], [1.1, 'chirp1', soft], [2.7, 'chirp', { gain: .7 }]], play: [...every(.02, 5, .65, 'ball'), [.35, 'chirp'], [2.3, 'joy'], [4.1, 'chirp']], look: [[.7, 'sniff'], [2.2, 'mrrp', soft]], sit: [[.35, 'thud', { gain: .25 }], [1.6, 'purr', soft]],
  laugh: [[.35, 'laugh'], [1.6, 'laugh', { rate: 1.06 }], [2.8, 'laugh', { gain: .7, rate: .95 }]], love: [[.3, 'purr'], [2.1, 'purr'], [1.5, 'chirp1', soft]], cry: [[.35, 'sob'], [1.55, 'sob', { rate: .94 }], [2.8, 'sob', { gain: .8, rate: .9 }]], sad: [[.35, 'snort', soft], [1.5, 'whine', { gain: .7, rate: .9 }]],
  wink: [[.25, 'chirp1']], belly: [[.05, 'grunt', soft], [7.8, 'sigh', soft]], curious: [[.25, 'sniff'], [.7, 'mrrp'], [2.05, 'mrrp', { rate: 1.12 }]], surprise: [[.02, 'rustle'], [.08, 'yelp']],
  hide: [[.35, 'rustle'], [1.4, 'rustle', soft], [3.6, 'rustle', soft], [5.35, 'rustle', { gain: 1.2 }], [5.5, 'bark'], [6.3, 'laugh', { gain: .7 }]], friend: [[.7, 'chirp'], [1.5, 'pal'], [2.5, 'joy'], [3.5, 'pal'], [4.7, 'laugh'], [5.8, 'pal', { rate: 1.1 }], [6.7, 'joy'], ...every(2.4, 6.9, .9666, 'step', soft)],
  angry: [[.1, 'growl'], [.95, 'bark'], [1.75, 'snort'], [2.3, 'growl', { rate: 1.1 }], [3.2, 'snort'], ...every(.37, 3.4, .3696, 'thud', { gain: .33 })], happy: [[.25, 'joy'], [1.45, 'laugh', { gain: .8 }], [2.7, 'joy', { rate: 1.08 }], ...every(.604, 3.5, .604, 'step', soft)],
  lonely: [[.8, 'whine', { rate: .92 }], [2.95, 'sigh', { gain: 1.3 }], [3.9, 'whine', { gain: .6, rate: .85 }]], sick: [[1, 'sniff'], [2, 'whine', { gain: .5, rate: .8 }], [3.2, 'sniff'], [4.15, 'inhale'], [4.66, 'sneeze', { far: .35 }], [5.6, 'sniff']],
  cower: [[.9, 'whine', { gain: .3 }], [4.6, 'whine', { gain: .22, rate: .92 }], [8.2, 'sniff'], [10.4, 'mrrp', soft]], yawn: [[.3, 'yawn']], doze: [[.3, 'snore', soft], [2.6, 'snore', { gain: .7 }]], wake: [[.4, 'yawn'], [3, 'chirp']],
};
// เสียงร้องแบบการ์ตูน: เก็บเสียงกระทบของจริงไว้ (ตุบ สวบ น้ำ บอล) แล้วแทนเสียงร้องเดิมทั้งหมด
const PHYS = new Set(['thud', 'whoosh', 'rustle', 'shower', 'ball', 'step', 'sniff', 'inhale', 'stomp']);
const TC = { spot: [[.4, 'curious']], walk: [[1.1, 'walk', { gain: .5 }]], look: [[.7, 'look']], sit: [[.6, 'hm', soft]], curious: [[.45, 'curious'], [2.1, 'hm', { gain: .6 }]], laugh: [[.35, 'laugh'], [1.55, 'laugh', { rate: 1.05 }], [2.75, 'lol', { gain: .7 }]], belly: [[.5, 'belly', { gain: .8 }]], happy: [[.25, 'happy'], [1.45, 'yeah'], [2.5, 'happy', { rate: 1.05 }]], love: [[.3, 'love'], [2, 'nice', { gain: .7 }]], wink: [[.2, 'wink']],
  play: [[.35, 'play'], [2.3, 'yeah'], [4.1, 'woohoo']], jump: [[.32, 'jump']], land: [[.35, 'down', { gain: .7 }], [1.75, 'uhh', { gain: .7 }]], hide: [[1.4, 'hide'], [3.6, 'hide', { gain: .7 }], [5.45, 'surprise']], surprise: [[.08, 'surprise']], friend: [[.7, 'friend'], [3, 'yeah'], [4.7, 'laugh'], [6.7, 'woohoo']], beg: [[.5, 'beg'], [2.7, 'beg', { rate: 1.05 }]],
  eat: [...BITES.flatMap(q => [[q + .04, 'munch'], [q + .24, 'munch', { gain: .7, rate: 1.12 }], [q + .44, 'munch', { gain: .5 }]]), [5.05, 'gulp'], [5.6, 'nice']], drink: [...every(.9, 3.6, .55, 'gulp', { gain: .7 }), [3.95, 'ah']], bath: [[.9, 'bath'], [2.9, 'lol', { gain: .8 }]], roar: [[.1, 'roar', { far: .35 }]], bite: [[.55, 'bite'], [1.15, 'bite']], angry: [[.2, 'angry'], [2.1, 'angry', { rate: 1.05 }]], stern: [[.7, 'stern'], [3.7, 'stern', { gain: .6 }]],
  hurt: [[.03, 'hurt']], fall: [[.2, 'fall']], dizzy: [[.4, 'dizzy'], [2.3, 'dizzy', { gain: .7 }]], cry: [[.35, 'cry'], [1.6, 'cry', { rate: .95 }], [2.9, 'cry', { gain: .8, rate: .9 }]], sad: [[.35, 'sad'], [2.2, 'uhh', { gain: .5, rate: .9 }]], lonely: [[.8, 'lonely'], [3.2, 'lonely', { gain: .8 }]], sick: [[2, 'uhh', { gain: .6, rate: .9 }], [4.6, 'sick']], cower: [[.9, 'shiver', { gain: .6 }], [4.6, 'shiver', { gain: .4 }], [9.6, 'hm', { gain: .5 }]],
  yawn: [[.3, 'yawn']], doze: [[.3, 'snore', soft], [1.4, 'whist', soft], [2.6, 'snore', { gain: .7 }], [3.6, 'whist', soft]], wake: [[.4, 'yawn', { gain: .7 }], [2.8, 'wake']], dive: [[.3, 'swim', { gain: .8 }]] };
for (const k of new Set([...Object.keys(CUES), ...Object.keys(TC)])) CUES[k] = [...(CUES[k] || []).filter(c => PHYS.has(c[1])), ...(TC[k] || []).map(c => [c[0], 't_' + c[1], c[2]])];
snd.heard = () => { scare.wait = .6; }; snd.stir = () => { if (!S.sleep && !dv.on) scare.t = 3.2; };   // ได้ยินคำรามก็หนี ได้ยินเสียงบุกป่าก็ทำหน้าหวั่น ๆ
let sSt = '', sT = 0, sPh = 0, sBr = 0, sIdle = 7;
function sounds(dt, t) {
  if (st !== sSt || T < sT) { sSt = st; sT = -1; } for (const [q, k, o] of CUES[st] || []) if (q > sT && q <= T) snd.play(k, o); sT = T;
  // เสียงฝีเท้าตอนเดินและวิ่งดังตอนเท้าแตะพื้นจริง ดู tread() ใน imprint
  const p = Math.floor(phase / PI); if (p !== sPh) { sPh = p; if (gw < .4) ; else if (lvl < -.06 && !dv.on && dv.fl < .02 && vel > .2) { const L = p & 1 ? 'R' : 'L'; B['foot' + L].getWorldPosition(IP); tread(L); } else if (st === 'turn' && vel < .2) snd.play('step', { gain: .4 }); }
  if (st === 'sleep' && T > .5) { const b = sin(t * 1.4 + PI / 2) > 0 ? 1 : 0; if (b !== sBr) { sBr = b; snd.play(b ? 't_snore' : 't_whist', { gain: b ? .6 : .4 }); } }
  if (st === 'idle') { sIdle -= dt; if (sIdle < 0) { sIdle = 7 + Math.random() * 9; snd.play(mood() < 30 ? 't_lonely' : pick(['sniff', 't_hm', 't_aha', 't_look']), { gain: .45 }); } }
  snd.ambient(dt, night); snd.under(dv.on);
}
{ const b = $('#eye'), ph = $('#phone'); b.onclick = () => { const v = ph.classList.toggle('bare'); if (v) { if (sheet) openSheet(false); openDye(false); } b.setAttribute('aria-pressed', v); b.setAttribute('aria-label', v ? 'แสดงเมนู' : 'ซ่อนเมนู'); snd.play('tap'); }; }
{ const b = $('#snd'), show = () => { b.classList.toggle('off', !!S.mute); b.setAttribute('aria-pressed', !S.mute); b.setAttribute('aria-label', S.mute ? 'เปิดเสียง' : 'ปิดเสียง'); snd.mute(!!S.mute); }; b.onclick = () => { S.mute = !S.mute; show(); save(); snd.play('tap'); }; show(); }
$('nav').addEventListener('click', () => snd.play('tap')); $('#sheet').addEventListener('click', () => snd.play('tap'));
// เต็มจอ: Android ใช้คำสั่งเต็มจอได้เลย / iPhone ต้องเพิ่มไปหน้าจอโฮม / เปิดใน LINE ให้ออกไปเบราว์เซอร์จริง
const root = document.documentElement, solo = matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || navigator.standalone === true, canFull = !!(root.requestFullscreen || root.webkitRequestFullscreen) && !solo && !/iPhone|iPod/.test(navigator.userAgent), isFull = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
const setFull = v => { try { const p = v ? (root.requestFullscreen ? root.requestFullscreen({ navigationUI: 'hide' }) : root.webkitRequestFullscreen()) : (document.exitFullscreen || document.webkitExitFullscreen).call(document); p?.catch?.(() => {}); } catch { } };
$('#full').hidden = !canFull; $('#full').onclick = () => setFull(!isFull()); for (const e of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(e, () => { $('#full').setAttribute('aria-pressed', isFull()); $('#full').setAttribute('aria-label', isFull() ? 'ออกจากเต็มจอ' : 'เต็มจอ'); });
{ const ua = navigator.userAgent, t = $('#fulltip'); if (!solo) { if (/ Line\//i.test(ua)) { t.hidden = false; const a = document.createElement('a'); a.href = location.pathname + '?openExternalBrowser=1'; a.textContent = 'เปิดในเบราว์เซอร์เพื่อเล่นเต็มจอ'; t.append(a); } else if (/iPhone|iPod/.test(ua)) { t.hidden = false; t.innerHTML = 'อยากได้เต็มจอไม่มีแถบ: กดปุ่ม <b>แชร์</b> แล้วเลือก <b>เพิ่มไปยังหน้าจอโฮม</b> จากนั้นเปิดจากไอคอนน้อง'; } } }
const intro = first => { $('#start').hidden = false; $('nav').classList.add('away'); $('#tips').hidden = !first; $('#go').textContent = first ? 'เริ่มเล่น' : 'เล่นต่อ'; };
$('#go').onclick = () => { $('#start').hidden = true; $('nav').classList.remove('away'); if (canFull && !isFull() && matchMedia('(pointer: coarse)').matches) setFull(true); if (!S.seen) { S.seen = 1; save(); } snd.play('tap'); setTimeout(() => snd.play('t_greet'), 250); say(`หวัดดี! เราชื่อ${S.name}`, 3); };
$('#how').onclick = () => { $('#rename').hidden = true; intro(true); };

// ไม่มีใครแตะจอนาน: หาว เดินเข้าถ้ำ แล้วหลับยาวจนกว่าจะมีคนแตะ
const REST = 120, nap = { t: 0, on: false };
function dozeOff(dt) {
  if (!$('#start').hidden) return void (nap.t = 0); nap.t += dt; if (nap.on || S.sleep || nap.t < REST || st !== 'idle' || queue.length || route.length || tour || chase.on || dv.on || busy()) return;
  nap.on = true; perform('yawn'); queue.push('doze', 'sleep'); ui();
}
addEventListener('pointerdown', e => {
  nap.t = 0; if (!nap.on) return; nap.on = false; if (btn.energy.contains(e.target)) return;
  if (S.sleep) { start('wake'); say('มาแล้วเหรอ!'); if (e.target === canvas) e.stopImmediatePropagation(); } else { queue = []; if (toBed) start('look'); } ui();
}, true); addEventListener('keydown', () => { nap.t = 0; });
function act(k) {
  decay(); if (k === 'food') return feed();
  if (S.sleep && k !== 'energy') return say('คร่อก… ฟี้…');
  if (k !== 'energy' && S[k] > 97) return say({ food: 'อิ่มแล้วว', clean: 'ตัวหอมฟุ้งแล้ว', joy: 'ขอพักก่อนน้า' }[k]);
  if (k === 'energy' && !S.sleep) { perform('yawn'); queue.push('doze', 'sleep'); }   // ง่วง → หาว → สัปหงก → หลับ
  else perform({ food: 'eat', clean: 'bath', joy: pick(['play', 'play', 'hide', 'friend']), energy: 'wake' }[k]); save(); ui();
}

// ได้ยินเสียงคำรามจากในป่า: สะดุ้ง วิ่งเข้าถ้ำ หมอบตัวสั่น แล้วค่อย ๆ โผล่ออกมา
const scare = { k: 0, to: 0, t: 0, wait: 0, pend: 0 };
const hideIn = () => { toBed = true; walkTo([DEEP.clone(), NEST.clone()], () => { go('cower'); face = true; say('กลัวจัง…'); ui(); }, 1.6); };
function flee() { say('ไปหลบก่อน!', 2); if (inCave()) return hideIn(); walkTo([MOUTH.clone()], hideIn); go('run'); ui(); }
function scared(dt) {
  if (scare.wait > 0 && (scare.wait -= dt) <= 0) { scare.t = 2.4; if (!S.sleep && !dv.on) { snd.play('t_fright', { gain: .9 }); if (tour || wet2()) say('เสียงอะไรน่ะ…'); else scare.pend = 10; } }
  if (scare.pend > 0) { scare.pend -= dt; if (S.sleep || tour || wet2()) scare.pend = 0; else if (!MUST.includes(st)) { scare.pend = 0; if (chase.on) endChase(); route = []; goal = after = null; queue = []; toBed = false; face = false; go('fright'); say('เสียงอะไรน่ะ!', 1.6); ui(); } }
  if (st === 'fright' && T > DUR.fright - .05) flee();
  scare.t -= dt; const on = scare.t > 0 || st === 'fright' || st === 'cower' || after === hideIn || toBed && pace === 1.6; scare.k += ((on && !S.sleep ? 1 : 0) - scare.k) * (1 - exp(-dt * (on ? 9 : 1.6)));
}
function finish() {
  if (st === 'eat') { S.food = min(100, S.food + 35); S.clean = max(5, S.clean - 4); }
  if (st === 'bath') S.clean = 100;
  if (['play', 'hide', 'friend'].includes(st)) { S.joy = min(100, S.joy + 35); S.energy = max(5, S.energy - 8); S.food = max(5, S.food - 5); }
  if (busy()) { if (!queue.length) say(pick(['ชอบที่สุดเลย', 'ขอบคุณน้า', 'แฮ่! มีความสุข'])); for (let i = 0; i < 5; i++) setTimeout(() => fx('h', '♥', headPt()), i * 130); go('idle'); wait = 3; if (!queue.length && !tour) queue.push('happy'); } else { if (st === 'drink') S.food = min(100, S.food + 3); if (st === 'tail' || st === 'turn') G.rotation.y = spin0; go('idle'); wait = 2 + Math.random() * 3; }
  if (T === 0 && inCave() && !queue.length && !S.sleep) queue.push('walk');
  if (queue.length) start(queue.shift()); else tour = false;
  if (hungry()) wait = min(wait, 1.2); save(); ui();
}
// ค่าไหนต่ำสุด แสดงอารมณ์นั้น: หิว→โกรธ, สกปรก→ป่วย, เหงา, เพลีย→หาว
const feeling = () => ({ food: pick(['angry', 'cry']), clean: 'sick', joy: pick(['lonely', 'sad']), energy: 'yawn' })[Object.keys(NEED).reduce((a, b) => S[b] < S[a] ? b : a)];
const mood = () => min(S.food, S.clean, S.joy, S.energy);
const NEED = { food: 'หิวแล้วอะ', clean: 'ตัวเหนียวจัง', joy: 'เหงา… เล่นด้วยกันไหม', energy: 'ง่วงนอนแล้ว' };

/* ---------- กล้อง + สัมผัส ---------- */
const view = { yaw: .55, pitch: .25, dist: 9.6, tx: 0, tz: 0, ty: 1.25, fw: 0, pair: 0, lean: 0, top: 0 }; let W = 1, H = 1;
const fit = () => { W = canvas.clientWidth; H = canvas.clientHeight; R.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); };
R.setPixelRatio(min(devicePixelRatio, 2)); new ResizeObserver(fit).observe(canvas); fit();
const P = new Map(); let moved = 0, pinch = 0;
canvas.onpointerdown = e => { canvas.setPointerCapture(e.pointerId); P.set(e.pointerId, [e.clientX, e.clientY]); tk.on = P.size === 1 && onBelly(e); if (tk.on && st === 'belly') { tk.rub = 0; tk.amt = min(1.2, tk.amt + .35); } if (P.size === 1) moved = 0; pinch = 0; };
canvas.onpointermove = e => {
  const p = P.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; P.set(e.pointerId, [e.clientX, e.clientY]); moved += abs(dx) + abs(dy);
  if (P.size === 1 && tk.on) { if (onBelly(e)) { tk.rub = 0; tk.amt = min(1.2, tk.amt + (abs(dx) + abs(dy)) * .012); } if (st !== 'belly' && moved > 14 && !MUST.includes(st) && !after) perform('belly'); return; }
  if (P.size === 1) { view.yaw -= dx * .008; view.pitch = clamp(view.pitch + dy * .005, .03, 1.1); }
  else { const [a, b] = [...P.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) view.dist = clamp(view.dist * pinch / d, 5, 13); pinch = d; moved = 99; }
};
canvas.onpointerup = canvas.onpointercancel = e => { const bel = tk.on; tk.on = false; if (bel && moved < 8 && e.type === 'pointerup') { P.delete(e.pointerId); if (st !== 'belly' && !MUST.includes(st)) perform('belly'); return ui(); } if (P.delete(e.pointerId) && !P.size && moved < 8 && e.type === 'pointerup') tap(e); };
canvas.onwheel = e => { e.preventDefault(); view.dist = clamp(view.dist * (1 + e.deltaY * .001), 5, 13); };
const ray = new THREE.Raycaster(), hits = [['head', 0, .45, .45, .75], ['hips', 0, .1, .1, .75], ['tail2', 0, 0, 0, .4]], V = new THREE.Vector3();
function tap(e) {
  const r = canvas.getBoundingClientRect(); ray.setFromCamera({ x: (e.clientX - r.left) / W * 2 - 1, y: 1 - (e.clientY - r.top) / H * 2 }, cam);
  if (dv.on) { if (st !== 'swim' || dv.up) return; const n = cam.getWorldDirection(new THREE.Vector3()), q = ray.ray.intersectPlane(new THREE.Plane().setFromNormalAndCoplanarPoint(n, V.copy(dv.p).setY(dv.p.y + .8)), new THREE.Vector3()); if (q) { const c = new THREE.Vector3(LK.x, 0, LK.z); q.y = clamp(q.y - .8, .7, 4.7); const y = q.y; q.setY(0).sub(c).clampLength(0, 5).add(c).setY(y); dv.to.copy(q); dv.t = 0; dv.len = max(dv.len, T + 9); garden.under.bubble(headW(), 4); snd.play('blub', { gain: .5 }); } return; }
  if (hay > .3 && ray.ray.distanceToPoint(V.set(FEED.x, .3, FEED.z)) < .62) return feed();
  if (st === 'belly') return;
  if (hits.some(([b, x, y, z, q]) => ray.ray.distanceToPoint(B[b].localToWorld(V.set(x, y, z))) < q)) {
    if (S.sleep) return say('คร่อก… ฟี้…');
    if (MUST.includes(st)) return; perform(pick(['roar', 'laugh', 'wink', 'love', 'jump', 'belly'])); S.joy = min(100, S.joy + 1); fx('h', '♥', headPt()); return ui();
  }
  if (S.sleep || MUST.includes(st)) return;
  if (ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -LK.wl), V)) { const q = shoreQ(V.x, V.z); if (Math.hypot(V.x - garden.lake.raft.position.x, V.z - garden.lake.raft.position.z) < 1.3) { tour = false; queue = []; start('leaf'); return ui(); } if (q < 1) { tour = false; queue = []; garden.lake.ripple(V.x, V.z, 1); snd.play('slosh', { gain: .5 }); start(q < .62 ? 'dive' : 'soak'); return ui(); }
    if (atLake() && nearLake(V.x, V.z)) { V.y = 0; if (q > 1.45) { const k = 1.45 / q; V.set(LK.x + (V.x - LK.x) * k, 0, LK.z + (V.z - LK.z) * k); } if (shoreQ(V.x, V.z) < 1.15) return; tour = false; queue = []; return walkTo([V.clone()]); } }
  { const q = ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), V), c = garden.home.cave; if ((!q || Math.hypot(V.x, V.z) > 3.8) && c.visible && ray.ray.distanceToPoint(V.set(CAVE.x, 1.5, CAVE.z)) < 1.9) return act('energy'); }
  if (ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), V)) { V.y = 0; if (V.length() > 3) V.setLength(3); tour = false; queue = []; toBed = false; if (V.distanceTo(feedAt) < 1.25) V.sub(feedAt).setLength(1.25).add(feedAt); const run = V.distanceTo(G.position) > 2.6 && !inCave(); walkTo([V.clone()]); if (run) go('run'); }
}
const proj = v => { v.project(cam); return { x: (v.x + 1) / 2 * W, y: (1 - v.y) / 2 * H }; };
const headW = () => B.head.localToWorld(new THREE.Vector3(0, .2, 1.15));
const headPt = () => proj(B.head.localToWorld(new THREE.Vector3(0, 1.15, .35)));

/* ---------- ท่าทาง: ตั้งเป้าหมายแล้วไหลเข้าหา ---------- */
const cur = {}, tgt = {}; let jaw = .3, lid = 1, py = 0, night = S.sleep ? 1 : 0, gx = 0, gy = 0, stretch = 1;
const ease = (a, b, v) => { const k = clamp((v - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
const hump = (a, b, c, d, v) => ease(a, b, v) * (1 - ease(c, d, v));
let wink = 0, reach = 1, crumbT = 9;
const W3 = { sit: [0, 0], prone: [0, 0], supine: [0, 0] }; let target = 'stand', holdT = 0;
const stand = () => clamp(1 - W3.sit[0] - W3.prone[0] - W3.supine[0], 0, 1), wt = k => k === 'stand' ? stand() : W3[k][0];
const ready = () => { const p = POST[st] || 'stand'; return p === 'any' ? stand() + W3.sit[0] > .85 : wt(p) > .85; };
function posture(dt) {
  let p = POST[st] || 'stand', w = 6;
  if (st === 'fall' && T > .7) { p = T < 2.9 ? 'supine' : T < 3.5 ? 'sit' : 'stand'; if (T < 2) w = 9; }
  if (st === 'leaf') p = T < .95 || T > DUR.leaf - 1.7 ? 'stand' : 'prone';
  if (p === 'any') p = target === 'stand' ? 'stand' : 'sit';
  // จากยืนไปนอน (หรือกลับกัน) ต้องผ่านท่านั่งก่อน ยกเว้นตอนล้ม
  const low = q => q === 'prone' || q === 'supine', from = W3.prone[0] > .12 ? 'prone' : W3.supine[0] > .12 ? 'supine' : stand() > .35 ? 'stand' : 'sit';
  let go2 = p; if (!(st === 'fall' && T < 2) && from !== p && from !== 'sit' && (low(from) || low(p))) go2 = 'sit';
  target = p;
  for (const k in W3) { const v = W3[k], g = go2 === k ? 1 : 0, ac = w * w * (g - v[0]) - 2 * w * v[1]; v[1] += ac * dt; v[0] += v[1] * dt; }
}
const gj = createJoints(), UT = i => .34 + .066 * (i + 1);   // ข้อต่อแบบปลาหางนกยูง
const ch = {};   // ทุกข้อต่อ: ค่าจริง + ส่วนต่างที่ค่อย ๆ จางหาย
function flow(k, want, dt) {
  const c = ch[k] ||= { v: want, p: want, w: want, o: 0, d: 0 };
  if (hand) { c.o = c.v - want; c.d = (c.v - c.p) / (c.dt || dt) ; c.d = clamp(c.d, -9, 9); }
  const w = 8.5, q = c.d + w * c.o, e = exp(-w * dt), o = (c.o + q * dt) * e; c.d = (c.d - w * q * dt) * e; c.o = o;
  c.p = c.v; c.dt = dt; c.v = want + c.o; return c.v;
}
function pose(t, dt) {
  for (const k in B) tgt[k] = [0, 0, 0];
  const a = (k, x = 0, y = 0, z = 0) => { tgt[k][0] += x; tgt[k][1] += y; tgt[k][2] += z; };
  const both = (k, x = 0, y = 0, z = 0) => { a(k + 'L', x, y, z); a(k + 'R', x, -y, -z); };
  // หายใจ: วิ่งแล้วหอบ พักแล้วค่อยช้าลง / ตามองเป็นจังหวะ แล้วหัวหันตาม
  puff += ((st === 'run' ? 1 : ['jump', 'land', 'happy', 'friend', 'play', 'angry'].includes(st) ? .6 : 0) - puff) * (1 - exp(-dt * (st === 'run' ? .5 : .22))); bph += dt * (1.7 + 5 * puff); const br = st === 'sleep' ? sin(t * 1.4) : sin(bph) * (1 + .5 * puff);
  if ((sac.t -= dt) < 0) { sac.t = .5 + Math.random() * 2.4; if (Math.random() < .3) bk.wait = min(bk.wait, .02); sac.x = (Math.random() - .5) * .62; sac.y = (Math.random() - .42) * .24; }
  // หัวหันตามสายตาแบบมีน้ำหนัก: ตาไปก่อน หัวค่อยเร่งแล้วค่อยหยุด
  for (const q of ['x', 'y']) { const v = 'v' + q, h = 'h' + q, w = 7.5; sac[v] = (sac[v] || 0) + (w * w * (sac[q] - (sac[h] || 0)) - 2 * w * (sac[v] || 0)) * dt; sac[h] = (sac[h] || 0) + sac[v] * dt; }
  if ((sway.t -= dt) < 0) { sway.t = 2.6 + Math.random() * 4; sway.to = (sway.to > 0 ? -1 : 1) * (.35 + Math.random() * .65); } sway.x += (sway.to - sway.x) * (1 - exp(-dt * 1.7));
  if ((fl.t -= dt) < 0) { fl.t = 1.6 + Math.random() * 4; fl.k = 0; fl.s = Math.random() < .5 ? -1 : 1; } fl.k += dt; const flick = fl.s * sin(fl.k * 9) * exp(-fl.k * 2.6) * 1.6; wag += ((['happy', 'love', 'friend', 'play', 'laugh', 'eat', 'wink', 'belly'].includes(st) ? 1 : 0) - wag) * (1 - exp(-dt * 3));
  let bx = 0, by = .006 * br - .02 * stand(); gwT = 0;
  const nz = (f, o) => (sin(t * f + o) + .6 * sin(t * f * 1.73 + o * 2.1) + .35 * sin(t * f * 2.91 + o * 3.7)) / 1.95;
  let j = .3 + .035 * br + .2 * puff, l = 1, y = 0, sq = 1 + .006 * br, wk = 0, calm = 1, tilt = 0, smile = 0, shut = 0, grin = ['sad', 'cry', 'lonely', 'sick', 'beg', 'hurt'].includes(st) ? -1.1 : ['angry', 'stern', 'roar', 'bite', 'tail'].includes(st) ? 0 : ['happy', 'love', 'laugh', 'wink', 'eat', 'belly', 'play', 'friend'].includes(st) ? 1 : .6, blush = 0; reach = 1; gy = sac.y; gx = sac.x;
  const D = DUR[st] || 1, on = hump(0, .4, D - .4, D, T);
  // ท่าพื้นฐานที่ใช้ร่วมกัน
  const sit = k => { y -= .33 * k; a('hips', -.3 * k); a('chest', .1 * k); a('neck', .08 * k); both('thigh', -.92 * k, 0, .42 * k); both('shin', -.1 * k); both('foot', .05 * k); a('tail1', .32 * k); a('tail2', .12 * k); both('arm', .1 * k); };
  const prone = k => { y -= .43 * k; a('hips', 1.05 * k); a('chest', .22 * k); a('neck', .45 * k, -.12 * k); a('head', -1.42 * k, -.25 * k, .1 * k); both('thigh', -2.3 * k, 0, .38 * k); both('shin', .25 * k); both('foot', 1 * k); both('arm', -.75 * k, 0, .4 * k); a('tail1', -1.9 * k, -.72 * k, -.52 * k); a('tail2', -.72 * k, -.45 * k, -.42 * k); a('tail3', -.36 * k, -.48 * k, -.16 * k); };
  const supine = k => { y -= .3 * k; a('hips', -1.3 * k); a('neck', .22 * k); a('head', .1 * k); both('thigh', -.5 * k, 0, .5 * k); both('arm', -.5 * k, 0, .5 * k); };
  // ก้าวเดิน: สะโพกถ่ายน้ำหนักไปขาที่ยืน อกหมุนสวน หัวนิ่ง (เท้าเดินตามวิถีใน legs)
  const step = (amp, lean) => { const m = phase - 1.95, run = clamp((vel - 1.1) / 1, 0, 1), q = cos(m) * amp, w = cos(phase) * amp; gwT = 1; bx += .055 * q * (1 - .4 * run); by += amp * ((-.05 + .02 * cos(2 * m)) * (1 - run) + run * (-.035 - .055 * cos(2 * m)));
    a('hips', .03 + lean + .025 * sin(2 * phase) * amp, -.15 * w, .075 * q); a('chest', -.02 * sin(2 * phase) * amp, .2 * w, -.06 * q); a('neck', .035 * sin(2 * phase - .6) * amp - lean * .3, -.03 * w, -.02 * q); a('head', -lean * .7 - .04 * sin(2 * phase - 1) * amp, -.03 * w, -.02 * q);
    a('tail1', -lean * .5); for (const [e, L] of [[1, 'L'], [-1, 'R']]) { a('arm' + L, -.28 * e * w - lean * .5); a('fore' + L, -.15 * e * cos(phase - .7) * amp); a('hand' + L, .2 * run); } };

  sit(W3.sit[0]); prone(W3.prone[0]); supine(W3.supine[0]); calm = 1 - .5 * W3.sit[0] - .88 * W3.prone[0]; const up = stand() ** 2;
  if (st === 'walk') { step(.55 * up, 0); if (!goal) go('idle'); }
  else if (st === 'run') { step(up, .24 * up); j = .75; }
  else if (st === 'look') { const k = sin(T / D * 2 * PI); a('neck', 0, .4 * k); a('head', -.05, .5 * k, .12 * sin(T * 3)); a('chest', 0, .15 * k); gx = .35 * k; j = .15; }
  else if (st === 'stern') { const k = on, q = ease(.8, 1.6, T) - ease(2.6, 3.6, T) * 2 + ease(4.4, 5, T), sn = hump(3.7, 3.85, 3.95, 4.3, T); a('hips', .07 * k); a('chest', .05 * k); a('neck', .1 * k, .25 * q * k); a('head', .1 * k + .07 * sn, .34 * q * k); both('arm', -.2 * k); shut = k * (1 - .5 * sn); j = .3 * (1 - k) + .08 * sn; tilt = .85 * k; l = 1 - .4 * k - .1 * sn; gx = .3 * q; gy = .02; calm = .45; if (T > 3.75) once('p', () => { puffT = 0; }); }
  else if (st === 'turn') { phase = T * 9; step(.4, 0); a('tail1', 0, -.35 * on); a('tail2', 0, -.3 * on); a('head', 0, .3 * on); G.rotation.y = spin0 + 2 * PI * ease(.1, D - .2, T); }
  else if (st === 'jump') {
    const c = hump(0, .28, .3, .42, T), u = clamp((T - .38) / .75, 0, 1), air = sin(PI * u), c2 = hump(1.1, 1.2, 1.25, 1.55, T); 
    y = 1.35 * 4 * u * (1 - u) - .16 * (c + c2); sq = 1 - .1 * (c + c2) + .06 * air; both('thigh', -.6 * (c + c2) - .25 * air, 0, .12 * air); both('shin', .8 * (c + c2) + .55 * air); both('foot', -.2 * (c + c2) + .35 * air); a('hips', .22 * (c + c2) - .08 * air); a('neck', -.12 * air); both('arm', .4 * c - 1.1 * air, 0, .7 * air); a('tail1', -.35 * air + .2 * c); j = .3 + .7 * air; if (T > 1.13) once('dust', () => dust(.7));
  } else if (st === 'land') {
const c = hump(0, .3, .32, .48, T), u = clamp((T - .42) / 1.1, 0, 1), air = hump(.45, .8, 1.35, 1.53, T), im = hump(1.48, 1.56, 1.75, 2.4, T); y = 2.6 * 4 * u * (1 - u) - .2 * c - .3 * im; sq = 1 - .1 * c - .16 * im + .05 * air;
    both('thigh', -.95 * im - .6 * c, 0, .3 * im + .2 * air); both('shin', .9 * im + .3 * air + .8 * c); both('foot', .05 * im + .3 * air); a('hips', .28 * im); a('head', -.2 * im - .15 * air); both('arm', -1.2 * air - .4 * im, 0, .9 * air + .6 * im); a('tail1', .5 * air - .3 * im); j = .3 + .7 * air; if (T > 1.52) once('dust', () => dust(1.2));
  } else if (st === 'fall') {
    const w = hump(0, .2, .55, .8, T), d = hump(.6, 1.05, 3, 3.8, T); a('hips', -.12 * w, 0, .22 * sin(T * 17) * w); both('arm', -.9 * w + .5 * sin(T * 15) * w, 0, 1 * w); both('thigh', .28 * sin(T * 11) * d); a('head', 0, .25 * sin(T * 7) * d); j = .3 + .6 * w + .35 * d; if (T > 1) once('dust', () => dust(1)); gy = .1; if (T > 1.2 && T < 3) l = .75;
  } else if (st === 'roar') { const k = hump(0, .3, 1.3, D, T); j = .3 + .95 * k; a('hips', .1 * k); a('thighL', -.1 * k); a('thighR', -.1 * k); a('neck', -.25 * k); a('head', -.22 * k, .07 * sin(T * 26) * k); both('arm', -.7 * k, 0, .4 * k); a('tail1', -.25 * k); }
  else if (st === 'bite') { const p = hump(0, .35, .4, .55, T) + hump(.85, 1, 1.02, 1.12, T), n = hump(.42, .56, .68, .9, T) + hump(1.08, 1.2, 1.35, 1.7, T); a('hips', -.12 * p + .34 * n); both('thigh', .12 * p - .34 * n); a('neck', -.3 * p + .5 * n); a('head', -.2 * p - .55 * n); both('arm', -.4 * p); a('tail1', -.3 * n); j = .15 + 1.1 * p; }
  else if (st === 'tail') { const p = hump(0, .3, .35, .5, T), q = ease(.35, 1.05, T), w = hump(.35, .5, .95, 1.4, T); G.rotation.y = spin0 - .5 * p + 2 * PI * q; a('hips', .12 * w); both('thigh', -.12 * w - .1 * p); a('chest', 0, .25 * w - .2 * p); a('head', -.1, .35 * w); for (let i = 1; i < 4; i++) a('tail' + i, 0, .35 * p - .3 * w); both('arm', -.4 * w, 0, .5 * w); j = .3 + .5 * w; }
  else if (st === 'hurt') { const k = hump(0, .08, .9, D, T); a('hips', -.16 * k, 0, .06 * sin(T * 40) * k * (T < .5)); a('head', -.05 * k, .14 * sin(T * 24) * k * (T < 1), .16 * k); both('arm', -.5 * k, 0, -.25 * k); both('thigh', .1 * k); l = 1 - .97 * k; y = .16 * sin(PI * clamp(T / .25, 0, 1)); j = .3 * (1 - k) + .16 * k; }
  else if (st === 'dizzy') { const c = cos(T * 4.2), s = sin(T * 4.2); a('chest', .07 * s * on, 0, .09 * c * on); a('neck', .1 * s * on, 0, .1 * c * on); a('head', .1 * s * on, 0, .13 * c * on); gx = .3 * cos(T * 7); gy = .3 * sin(T * 7); l = .75; j = .2; }
  else if (st === 'eat') {
    const hold = hump(.1, .6, 4.9, 5.4, T), show = hump(5, 5.6, 6.7, D, T); let b = 0, chew = 0; for (const q of BITES) { b += hump(q - .32, q, q + .1, q + .3, T); chew += hump(q + .1, q + .25, q + .6, q + .75, T); }
    both('arm', -.98 * hold, 0, .16 * hold); both('fore', .15 * hold); reach = 1 + .5 * hold; a('neck', -.2 * hold + .12 * b); a('head', .06 * hold + .1 * b, 0, .05 * sin(T * 3) * hold); a('chest', -.06 * hold);
    j = .3 + .5 * hold - .32 * b + .3 * sin(T * 16) * chew * .6; l = 1 - .97 * ease(0, .5, b + chew);
    if (show > 0) { a('armL', -2 * show, 0, .75 * show + .12 * sin(T * 9) * show); a('foreL', -.5 * show); a('head', -.08 * show, .12 * show, -.08 * show); reach = max(reach, 1 + .35 * show); j = .3 + .45 * show; l = 1; y = .1 * abs(sin(T * 7)) * show; }
    BITES.forEach((q, i) => { if (T > q + .08) once(i, () => { crumbT = 0; }); });
  }
  else if (st === 'drink') { const k = hump(.2, .8, D - .8, D - .1, T); a('hips', .62 * k); a('chest', .22 * k); a('neck', .4 * k); a('head', -.17 * k + .05 * sin(T * 9) * k); both('thigh', -.62 * k); a('hips', .1 * k); y = -.05 * k; a('tail1', -.45 * k, .15 * sin(T * 4)); both('arm', -.6 * k); j = .3 - .06 * k; gy = -.15 * k; }
  else if (st === 'bath') { const k = sin(PI * T / D); a('hips', 0, .1 * sin(T * 15) * k); a('chest', 0, .12 * sin(T * 15 + 1) * k); a('head', -.25 * k, .2 * sin(T * 15 + 2) * k, .12 * sin(T * 4)); l = .02; j = .5; }
  else if (st === 'play') { const h = abs(sin(T * PI / .65)); y = .42 * h; sq = 1 - .09 * (1 - h) ** 4; a('head', -.28 + .2 * h); both('arm', -1 * h, 0, .5 * h); both('thigh', -.3 * h); both('shin', .5 * h); j = .85; gy = .3; }
  else if (st === 'sit') { a('head', 0, .2 * sin(T * 1.6)); both('foot', .16 * sin(T * 4)); }
  else if (st === 'laugh') { const q = sin(T * 17); a('chest', .05 * q * on); a('neck', -.22 * on); a('head', -.2 * on + .06 * q * on, .1 * sin(T * 3)); both('arm', -.4 * on + .08 * q, 0, -.2 * on); both('foot', .2 * sin(T * 9) * on); j = .75 + .25 * q; l = 1 - .95 * hump(.6, .8, 2.6, 2.9, T); }
  else if (st === 'love') { a('head', 0, 0, .17 * sin(T * 3) * on); a('chest', 0, 0, .08 * sin(T * 3) * on); both('arm', -.75 * on, 0, -.25 * on); l = 1 - .95 * hump(1.4, 1.6, 2.6, 2.8, T); for (let i = 1; i < 8; i++) if (T > i * .42) once(i, () => fx('h', '♥', headPt())); }
  else if (st === 'cry') { a('neck', .12 * on); a('head', .14 * on + .04 * sin(T * 19) * on, .08 * sin(T * 2)); both('arm', -.95 * on, 0, -.15 * on); l = 1 - .2 * on; tilt = -.8 * on; j = .3 + .22 * abs(sin(T * 6)); gy = .12; }
  else if (st === 'sad') { a('neck', .25 * on); a('head', .25 * on, .5 * on); a('chest', .1 * on); both('arm', .25 * on); a('tail1', .25 * on); a('tail2', .15 * on); l = 1 - .25 * on; j = .3 * (1 - on); shut = .9 * on; tilt = .55 * on; gx = -.3; gy = -.2; }
  else if (st === 'wink') { wk = hump(.2, .35, 1, 1.2, T); a('head', -.05, 0, .2 * on); a('hips', 0, 0, .05 * on); a('armL', -1 * on, 0, .4 * on); j = .55; }
  else if (st === 'belly') {
    // หัวเราะเป็นชุด: ฮ่า ๆ ๆ แล้วสูดหายใจ ท้องกระเพื่อมตามเสียง ดิ้นหนีนิ้ว
    const k = tk.k, u = tk.u, b = hump(0, .08, .86, 1.02, u) * k, inh = hump(.98, 1.16, 1.24, 1.45, u) * k, ha = b * (.5 - .5 * cos(u * 2 * PI / .152)) * (1 - .35 * u), sq2 = k * (nz(1.5, 3) * .7 + .5 * sin(t * 2.3)), kick = b * sin(t * 7.6), kick2 = b * sin(t * 6.3 + 1.4);
    a('hips', .05 * b, 0, .17 * sq2 - .16 * tk.x * k); a('chest', .16 * b + .07 * ha - .1 * inh, .12 * sq2, .05 * sq2); a('neck', -.1 * b + .06 * ha - .14 * inh, .12 * nz(1.1, 8) * k); a('head', -.16 * b + .08 * ha - .12 * inh, .3 * nz(.9, 12) * k + .12 * tk.x * k, .2 * nz(1.2, 17) * k);
    a('thighL', -.26 * k + .3 * kick, 0, -.1 * k); a('thighR', -.2 * k - .28 * kick2, 0, .1 * k); a('shinL', .25 * k + .3 * max(0, kick)); a('shinR', .22 * k + .3 * max(0, kick2)); a('footL', .26 * sin(t * 8.2) * b); a('footR', -.24 * sin(t * 7.1) * b);
    a('armL', -.35 * k + .16 * sin(t * 9.3) * b, 0, -.42 * k); a('armR', -.3 * k + .16 * sin(t * 8.4 + 1) * b, 0, .42 * k); a('foreL', -.3 * k + .14 * sin(t * 10.1) * b); a('foreR', -.32 * k + .14 * sin(t * 9.1 + 2) * b);
    j = .26 + .34 * b + .3 * ha + .28 * inh; grin = .8 + .45 * k; { const c = hump(-.1, .1, 1.0, 1.24, u) * min(1, k * 1.7); l = 1 - .97 * c; smile = .9 * c; tilt = -.18 * k; } blush = .35 * k; calm = 1 - .8 * k; gx = -.25 * tk.x * k; gy = -.12; }
  else if (st === 'angry') { const k = hump(0, .35, D - .5, D, T), q = sin(T * 8.5), stomp = max(0, q); a('hips', .1 * k, 0, .035 * q * k); both('thigh', -.1 * k); a('thighL', -.45 * stomp * k); a('shinL', .6 * stomp * k); a('thighR', -.45 * max(0, -q) * k); a('shinR', .6 * max(0, -q) * k); a('neck', .12 * k); a('head', .1 * k + .03 * sin(T * 30) * k); both('arm', -.55 * k + .12 * q * k, 0, .32 * k); both('fore', -.75 * k, .35 * k); a('tail1', -.3 * k, .3 * sin(T * 8)); tilt = 1 * k; l = 1 - .22 * k; j = .3 + .6 * k + .12 * sin(T * 13) * k; calm = .4; if (T > .5) once('d', () => dust(.6)); }
  else if (st === 'happy') { const k = hump(0, .35, D - .5, D, T), h = abs(sin(T * 5.2)); y = .22 * h * k; sq = 1 - .06 * (1 - h) ** 3 * k; a('neck', -.06 * k); a('head', -.02 * k, 0, .16 * sin(T * 5.2) * k); a('chest', 0, 0, .06 * sin(T * 5.2) * k); both('arm', -.75 * k, .75 * k, (.95 + .2 * sin(T * 12)) * k); both('fore', -.25 * k, .5 * k); both('thigh', -.14 * h * k); both('shin', .25 * h * k); a('tail1', -.1 * k, .4 * sin(T * 10) * k); reach = 1 + .15 * k; smile = ease(0, .6, k); l = 1 - ease(.1, .7, k); j = .3 + .6 * k; for (let i = 0; i < 7; i++) if (T > .4 + i * .42) once(i, () => fx('h', '♥', headPt())); }
  else if (st === 'lonely') { const k = on, sigh = hump(2.4, 2.9, 3.1, 3.7, T); a('chest', .12 * k - .07 * sigh); a('neck', .16 * k - .1 * sigh); a('head', .16 * k, -.1 * k + .12 * sin(T * 1.1) * k, .09 * k); both('arm', -.12 * k, 0, -.18 * k); both('foot', .1 * sin(T * 2.4) * k); tilt = -.85 * k; shut = k; j = .3 * (1 - k); l = 1 - .3 * k; gx = -.12; gy = -.2 * k; calm = .3; }
  else if (st === 'sick') { const k = on, z = hump(4.1, 4.6, 4.62, 4.72, T), z2 = hump(4.68, 4.76, 4.9, 5.3, T); a('chest', .06 * k + .006 * sin(T * 46) * k); a('neck', .1 * k - .2 * z + .22 * z2); a('head', .06 * k - .1 * z + .14 * z2, .06 * sin(T * 1.3) * k, .07 * k + .012 * sin(T * 44) * k); both('thigh', 0, 0, -.3 * k); both('arm', -.45 * k, 0, -.3 * k); a('tail1', 0, -.7 * k); a('tail2', 0, -.6 * k); tilt = -.7 * k; blush = k; shut = k * (1 - z - z2); j = .3 * (1 - k) + .45 * z + .3 * z2; l = 1 - (.5 + .5 * max(z, z2)) * k; gy = -.12; calm = .15; if (T > 1.2) once('w', () => fx('m w', '〰', headPt())); if (T > 2.8) once('w2', () => fx('m w', '〰', headPt())); if (T > 4.7) once('p', () => { puffT = 0; }); }
  else if (st === 'yawn') { const k = hump(.2, .9, 1.7, 2.5, T); a('chest', -.08 * k); a('neck', -.22 * k); a('head', -.3 * k, .1 * k); both('arm', -.7 * k, 0, .35 * k); j = .2 + 1.05 * k; l = 1 - ease(0, .6, k); if (T > 1.4) once('p', () => { puffT = 0; }); }
  else if (st === 'doze') { const q = T % 2.3, k = ease(0, 1.8, q) * (1 - ease(1.95, 2.2, q)); a('neck', .32 * k * on); a('head', .38 * k * on + .06 * on, .1 * on, .12 * k * on); l = T > D - .3 ? 0 : max(0, .14 * sin(q * 9) * (q > 2)); j = .22; if (q > .8) once('z' + (T > 2.3), () => fx('z', 'z', headPt())); }
  else if (st === 'hide') {
    const down = hump(.45, 1.05, 5.35, 5.6, T), pk = hump(1.4, 1.75, 2.9, 3.15, T), pk2 = hump(3.6, 3.95, 4.9, 5.15, T), pop = hump(5.35, 5.6, 6.6, 7.2, T);
    y = -1.75 * down + 1.02 * pk + .92 * pk2 + .55 * sin(PI * clamp((T - 5.4) / .6, 0, 1)); a('head', .05 * down, .55 * sin((T - 1.4) * 3.6) * pk - .5 * pk2 + .45 * hump(4.3, 4.6, 4.9, 5.1, T), .08 * pk2); gx = .3 * sin((T - 1.2) * 3.6) * (pk + pk2); j = .1 + .9 * pop; both('arm', -1.5 * pop, 0, .7 * pop); if (T > 5.5) once('b', () => { fx('m', '!', headPt()); say('จ๊ะเอ๋!'); });
  } else if (st === 'surprise') { const k = hump(0, .22, 1.7, D, T); y = .5 * sin(PI * clamp(T / .5, 0, 1)); a('hips', -.1 * k); both('thigh', .1 * k); a('head', -.1 * k, 0, .08 * k); a('armR', -1 * k, 0, -.55 * k); a('armL', -1.55 * k, 0, -.1 * k); a('foreL', -.5 * k); a('tail1', -.2 * k); reach = 1 + .2 * k; j = .3 + .75 * k; if (T > .12) once('m', () => fx('m', '!', headPt())); }
  else if (st === 'soak') { const k = W3.prone[0], b1 = hump(5, 5.4, 6.6, 7, T), pad = hump(8.2, 8.6, 10.2, 10.6, T); a('neck', -.3 * k + .1 * b1); a('head', .34 * k + .05 * sin(T * .9) * k, .12 * sin(T * .55) * k, .05 * sin(T * .7) * k); a('armL', -.5 * max(0, sin(T * 9)) * pad); a('armR', -.5 * max(0, -sin(T * 9)) * pad); a('tail2', 0, .3 * sin(T * 1.3) * k); a('tail3', 0, .4 * sin(T * 1.3 - .7) * k); y = .03 * sin(T * 1.5) * k; l = 1 - k * (.5 + .4 * hump(1.4, 2.2, 4.4, 5, T)); smile = .55 * k; grin = 1.1; tilt = -.25 * k; shut = .5 * k; j = .12; calm = .4; }
  else if (st === 'shake') { const k = hump(0, .18, 1.25, 1.8, T), w = sin(T * 26); a('hips', .12 * k, 0, .13 * w * k); a('chest', .06 * k, .16 * sin(T * 26 - .5) * k, .1 * w * k); a('neck', .1 * k, 0, .14 * sin(T * 26 - .9) * k); a('head', .05 * k, .2 * sin(T * 26 - 1.2) * k, .24 * sin(T * 26 - 1.2) * k); both('arm', -.2 * k, 0, .2 * k); a('tail1', 0, .3 * sin(T * 26 - 1) * k); a('tail2', 0, .35 * sin(T * 26 - 1.6) * k); l = 1 - .95 * k; j = .22; calm = .2; grin = 1; }
  else if (st === 'dive') { const inh = hump(.1, .7, .9, 1.15, T), d = ease(1, 1.9, T); a('chest', -.1 * inh); a('neck', -.14 * inh + .1 * d); a('head', -.12 * inh); both('arm', -.8 * inh - .4 * d, 0, .3 * inh); y = .08 * inh - 1.75 * d; a('hips', .5 * d); j = .2 + .5 * inh - .1 * d; shut = d; l = 1 - .8 * hump(1, 1.3, 1.6, 1.9, T); grin = 1; calm = .3; }
  else if (st === 'emerge') { const q = ease(0, .75, T); y = -1.6 * (1 - q) + .1 * sin(PI * clamp(T / .9, 0, 1)); a('hips', .2 * (1 - q)); a('head', -.25 * hump(.2, .5, .9, 1.3, T)); both('arm', -.5 * (1 - ease(.5, 1.3, T)), 0, .3); j = .3 + .5 * hump(.4, .6, 1, 1.4, T); l = 1 - .9 * (1 - ease(.5, .8, T)); grin = 1; calm = .3; }
  else if (st === 'float') { const k = W3.supine[0], w = sin(T * 1.1); a('neck', .12 * k); a('head', .16 * k + .03 * w, .1 * sin(T * .6) * k, .16 * k + .05 * w * k); a('chest', .06 * k); both('arm', -.15 * k + .1 * w * k, 0, .85 * k); both('fore', -.25 * k); both('thigh', -.12 * k, 0, .1 * k); a('thighL', .16 * sin(T * 1.7) * k); a('thighR', .16 * sin(T * 1.7 + 2.2) * k); both('shin', .35 * k); a('tail1', .25 * k, .2 * w * k); a('tail2', 0, .25 * sin(T * 1.1 - .8) * k); l = 1 - k * (1 - .5 * hump(9, 9.4, 10.6, 11, T)); smile = .8 * k; grin = 1.2; shut = .7 * k; j = .3 - .2 * k; tilt = -.2 * k; calm = .3; blush = .2 * k; }
  else if (st === 'leaf') { const k = W3.prone[0], E = DUR.leaf, h = T < 1 ? T / 1 : T > E - 1 ? (T - E + 1) : -1; if (h >= 0) { y = .75 * sin(PI * h); both('thigh', -.5 * sin(PI * h)); both('shin', .5 * sin(PI * h)); both('arm', -.7 * sin(PI * h), 0, .4 * sin(PI * h)); }
    a('neck', -.24 * k); a('head', .26 * k + .03 * sin(T * 1.2) * k, .12 * sin(T * .5) * k + .1 * k, .08 * sin(T * .8) * k); both('arm', -.25 * k, 0, .1 * k); a('tail1', .95 * k, .55 * k + .12 * sin(T * 1.6) * k); a('tail2', .3 * k, .3 * k + .2 * sin(T * 1.6 - .7) * k); a('tail3', .2 * k, .25 * sin(T * 1.6 - 1.4) * k); { const q = hump(9, 9.6, 12.4, 13, T) * k; both('thigh', 0); a('shinL', -.35 * max(0, sin(T * 5)) * q); a('shinR', -.35 * max(0, -sin(T * 5)) * q); } grin = 1.25; j = .3 + .22 * hump(5, 5.4, 7, 7.6, T); l = 1 - .8 * hump(14, 14.8, 17, 17.6, T); tilt = -.15 * k; calm = .5; }
  else if (st === 'swim') { const M = dv.m, q0 = clamp(dv.mt / .5, 0, 1), fast = M === 'dash' ? 1 : 0, rl = dv.roll, m = gj.ph, s1 = sin(m), pt = dv.pit * (1 - rl), amp = { happy: 1, down: 1.1, glide: .25, hello: .55, roll: .5, dash: 1.15, straight: 1, turn: .6, play: .7 }[M], play = M === 'play', hello = M === 'hello' || play, tv = clamp(yawV, -3, 3); reach = 1.3;
    a('hips', (play ? .2 : hello ? .72 : 1.2) - pt + .5 * rl, PI * rl + .1 * sin(m * .5), .06 * s1); a('chest', .04, -.08 * sin(m * .5)); const hx = { happy: -.62, down: -.12, glide: -.42, hello: -.36, roll: .42, dash: -.5, straight: -.56, turn: -.5, play: -.04 }[M], nx = { happy: -.42, down: -.2, glide: -.3, hello: -.24, roll: .34, dash: -.34, straight: -.4, turn: -.36, play: -.02 }[M]; if (M === 'turn') { a('chest', 0, 0, -.16 * tv); a('neck', 0, .12 * tv, -.05 * tv); a('head', 0, .1 * tv); }
    if (play) { const q = clamp(angTo(G.rotation.y, view.yaw), -1.05, 1.05); a('neck', 0, .4 * q); a('head', 0, .45 * q, .1 * sin(T * 2.6)); a('hips', 0, .1 * sin(T * 5.2 + 2.6), .07 * sin(T * 5.2 + 2.6)); } a('neck', nx + .3 * pt, clamp(yawV * .16, -.3, .3)); a('head', hx + .4 * pt, clamp(yawV * .2, -.35, .35), -.05 * s1 + (M === 'roll' ? .18 * sin(T * 2.2) : hello ? .12 * sin(T * 2.4) : 0));
    for (const [e, L] of [[1, 'L'], [-1, 'R']]) { const f = m + (e > 0 ? 0 : PI), q = sin(f) * amp, u = m * .5 + (e > 0 ? 0 : .5);
      if (M === 'roll') { a('thigh' + L, -.75 + .3 * q, 0, .22 * e); a('shin' + L, .45 - .5 * sin(f - .7) * amp); a('foot' + L, -.1); a('arm' + L, -1.0 + .45 * sin(T * 7 + e), 0, e * .35); a('fore' + L, -.4 + .3 * sin(T * 7 + e - .8)); }
      else { a('thigh' + L, .42 + .42 * q, 0, .15 * e); a('shin' + L, .42 - .34 * sin(f - .7) * amp); a('foot' + L, .6 + .28 * sin(f - 1.3) * amp);
        if (M === 'glide') a('arm' + L, .25, 0, e * (1.0 + .06 * sin(T * 1.5))); else if (hello) { a('arm' + L, -.5, 0, e * (1.45 + .28 * sin(T * 6 + (e > 0 ? 0 : 1)))); a('hand' + L, 0, 0, .25 * sin(T * 6 - .8)); } else if (fast) { a('arm' + L, -1.55 + .08 * sin(f), 0, e * .3); a('fore' + L, .35); } else { a('arm' + L, -.55 + .6 * sin(u * 2) * (M === 'down' ? .7 : 1), 0, e * (.4 + .3 * cos(u * 2))); a('hand' + L, .35 * sin(u * 2 - .8)); } } }
    a('tail1', -.72 + .35 * pt + - .55 * rl + (play ? 1.05 : 0)); a('tail2', .1); a('tail3', .12); { const w = gj.work, k = 1 - rl; a('chest', 0, 0, -1.5 * gj.bend(0, .3, gj.ph, w)); a('neck', 0, 0, -.6 * gj.ang(0, gj.ph, w)); a('hips', 0, -clamp(.2 * yawV, -.42, .42) * k, .5 * gj.ang(.3, gj.ph, w)); if (!hello && M !== 'roll' && !fast) both('arm', .5 * gj.swp); both('foot', .2 * gj.swp); } y = .05 * s1; calm = .3; blush = M === 'hello' || M === 'roll' ? .2 : 0;
    j = { straight: .5, turn: .4, play: .72 + .12 * sin(T * 2.1), happy: .72, down: .34, glide: .24, hello: .82, roll: .7, dash: .3 }[M] + (M === 'roll' || hello ? .12 * sin(T * 9) : 0); l = M === 'glide' ? 0 : fast ? .74 : 1; tilt = fast ? .85 : -.1; shut = 0; grin = 1.2; smile = M === 'glide' ? .8 : 0;
    gx = hello || M === 'roll' ? 0 : clamp(angTo(G.rotation.y, Math.atan2(dv.to.x - dv.p.x, dv.to.z - dv.p.z)) * .3, -.28, .28); gy = M === 'down' ? -.16 : .04; }
  else if (st === 'curious') { const k = on; a('hips', .14 * k); both('thigh', -.14 * k); a('neck', .16 * k); a('head', -.16 * k, .16 * sin(T * 2) * k, .3 * sin(T * 1.75) * k); a('armL', -.7 * k); a('armR', -.35 * k); gy = -.12 * k; gx = .15; j = .22; if (T > .6) once('q', () => fx('m', '?', headPt())); if (T > 2) once('q2', () => fx('m', '?', headPt())); }
  else if (st === 'friend') { const m = hump(1.6, 2, 7, 7.6, T), h = max(0, sin(T * 6.5)) * m; y = .24 * h; a('head', -.1 * m, .28 * on, .1 * sin(T * 3.2) * m); both('arm', -.8 * h - .2 * m, 0, .45 * h); a('armL', -.5 * hump(2, 2.4, 3.6, 4, T)); both('thigh', -.2 * h); both('shin', .3 * h); j = .4 + .5 * m; wk = hump(4.6, 4.8, 5.4, 5.6, T); if (T > 4) once('f', () => fx('h', '♥', headPt())); }
  else if (st === 'sleep') { a('head', .025 * sin(t * 1.4), .12, .05); l = 0; j = .16; sq = 1 + .025 * sin(t * 1.4); }
  else if (st === 'wake') { const yw = hump(.3, .9, 1.7, 2.3, T); a('neck', -.2 * yw); a('head', -.25 * yw); both('arm', -1.1 * yw, 0, .9 * yw); j = .2 + yw; l = W3.prone[0] > .5 ? 0 : 1 - .9 * yw; if (T > 2.9) once('h', () => { for (let i = 0; i < 3; i++) setTimeout(() => fx('h', '♥', headPt()), i * 140); }); }
  else if (st === 'fright') { const k = hump(0, .12, .8, 1.15, T), h = sin(PI * clamp(T / .34, 0, 1)); y += .2 * h; a('hips', -.12 * k); a('neck', -.16 * k); a('head', -.1 * k, .45 * ease(.25, .5, T) * (1 - 2 * ease(.6, .9, T)) * k); both('arm', -.9 * k, 0, .35 * k); a('tail1', -.3 * k); both('thigh', -.25 * h); both('shin', .3 * h); j = .3 + .5 * k; if (T > .04) once('m', () => fx('m', '!', headPt())); }
  else if (st === 'cower') { const k = on, pk = hump(7.4, 8.4, 10.6, 11.6, T), c = k * (1 - .75 * pk), tr = sin(T * 37) * (.6 + .4 * sin(T * 2.3)) * c; a('chest', .16 * c + .008 * tr, 0, .01 * tr); a('neck', .3 * c - .12 * pk, .22 * sin(T * .9) * pk); a('head', .1 * c - .04 * pk, .3 * sin(T * .9 + .4) * pk + .1 * sin(T * .7) * c, .07 * c + .006 * tr); both('arm', -.8 * k + .03 * tr, 0, -.2 * k); both('fore', -.5 * k); both('hand', .03 * tr); a('tail1', 0, .6 * c); a('tail2', 0, .5 * c); a('tail3', .03 * tr, .4 * c); y -= .04 * c; j = .1 + .05 * abs(tr) + .1 * pk; gx = .3 * sin(T * 1.9) * (.4 + pk); gy = .12 * c; calm = .3; }
  if (st === 'idle' && mood() < 30) { a('neck', .22); a('head', .2); both('arm', .2); gy = -.25; }
  if (st === 'eat') { const k = hump(.02, .35, .5, .95, T); a('chest', .2 * k); a('neck', .32 * k); a('head', .12 * k); both('arm', -.25 * k); }
  if (st === 'beg') { const k = hump(0, .5, 4.6, 5.2, T), dn = hump(.2, .9, 1.9, 2.5, T), up2 = hump(2.2, 2.9, 4.5, 5.1, T), yw = clamp(angTo(G.rotation.y, view.yaw), -1, 1) * up2, sn2 = dn * sin(T * 13); a('chest', .18 * dn, .15 * yw); a('neck', .1 * k + .38 * dn - .06 * up2, .4 * yw); a('head', .1 * k + .14 * dn + .02 * sn2, .42 * yw, .13 * up2 * sin(T * 1.6)); both('arm', .16 * k, 0, -.1 * k); a('tail1', .16 * k); a('tail2', .1 * k); l = 1 - .4 * k + .22 * up2; tilt = -.85 * k; shut = k * (1 - .35 * hump(2.6, 2.8, 3.4, 3.8, T)); j = .3 * (1 - k) + .08 * hump(2.6, 2.8, 3.4, 3.8, T); gx = .2 * yw; gy = -.22 * dn + .1 * up2; }
  if (st === 'walk' && hungry() && !toBed) { a('neck', .14, .16 * sin(t * .9)); a('head', .12); both('arm', .14); a('tail1', .1); }
  // สีหน้าพื้นฐาน: นิ่งขรึมเป็นหลัก เปลี่ยนตามสถานการณ์ ยิ้มเฉพาะตอนเพิ่งได้ของถูกใจ
  if (['eat', 'play', 'bath', 'love', 'happy', 'friend', 'laugh', 'belly'].includes(st)) glad = 9; else glad = max(0, glad - dt);
  if (hungry() && fc.k !== 'low' && glad <= 0) fc.t = 0;
  if ((fc.t -= dt) < 0) { fc.t = 4 + Math.random() * 7; const q = Math.random(); fc.k = glad > 0 ? 'soft' : hungry() || mood() < 30 ? 'low' : S.energy < 35 ? 'drowsy' : min(S.food, S.joy, S.clean) < 45 && q < .6 ? (q < .3 ? 'cross' : 'glare') : q < .44 ? 'gentle' : q < .64 ? 'calm' : q < .78 ? 'puzzled' : q < .88 ? 'wary' : q < .95 ? 'stern' : 'glare'; }
  { const E = FACES[fc.k], w = 1 - exp(-dt * 3.2); for (let i = 0; i < 6; i++) fc.v[i] += (E[i] - fc.v[i]) * w; const [fj, fl2, ft, fs, hd, fg] = fc.v, snarl = fc.k === 'cross' ? max(0, nz(2.3, 40)) : 0;
    if (['idle', 'walk', 'turn', 'look', 'sit', 'tail', 'curious'].includes(st)) { j = fj + .12 * snarl + .012 * br; grin = fg; shut = fs * (1 - .7 * snarl); l = fl2; tilt = ft; a('head', hd, 0, fc.k === 'puzzled' ? .16 : 0); a('neck', -hd * .5); if (fc.k === 'glare') { gx *= .25; gy = -.02; } if (fc.k === 'wary') gx *= 1.35; }
    else if (st === 'run') { l = .85; tilt = .4; } else if (st === 'roar' || st === 'bite') { tilt = .8; l = .72; } }
  if (chase.on) { const o = { j, l, y, gx, gy, calm, grin, shut, tilt }; chasePose(a, both, o); ({ j, l, y, gx, gy, calm, grin, shut, tilt } = o); }
  // ชีวิตชีวา: หายใจ หางแกว่ง
  const still = calm * up * (1 - gw);
  a('chest', (-.018 * br + .012 * nz(.7, 1)) * calm, .03 * nz(.45, 2) * calm); a('neck', (.012 * br + .03 * nz(.6, 3)) * calm, .22 * sac.hx * calm, .03 * nz(.5, 4) * calm); a('head', (.03 * nz(.8, 5) - .3 * sac.hy) * calm, .42 * sac.hx * calm, .05 * nz(.55, 6) * calm);
  bx += .06 * sway.x * still; by -= .022 * still; a('hips', 0, .05 * sway.x * still, .05 * sway.x * still); a('chest', 0, -.05 * sway.x * still, -.06 * sway.x * still); a('head', 0, 0, .03 * sway.x * still);
  // ออกตัวโน้มหน้า หยุดแล้วเอนกลับ เลี้ยวแล้วหัวนำ
  a('hips', clamp(acc * .045, -.14, .14)); a('head', clamp(-acc * .03, -.1, .1)); const tr = clamp(yawV, -2.5, 2.5) * up; a('neck', 0, .13 * tr); a('head', 0, .13 * tr); a('chest', 0, .05 * tr, -.03 * tr);
  if (abs(yawV) > .5 && up > .8) gwT = 1;
  for (let i = 1; i < 4; i++) a('tail' + i, .03 * nz(.6, i) * calm, (.05 + i * .03) * nz(.5, i + 7) * calm);
  for (const [s, L] of [[1, 'L'], [-1, 'R']]) { a('arm' + L, (.03 * br + .06 * nz(.9, 8 + s)) * calm); a('fore' + L, -.1 + .1 * nz(1.1, 10 + s) * calm); a('hand' + L, .12 + .28 * max(0, nz(1.6, 12 + s * 2)) * calm); }
  // กะพริบ: ปิดไว เปิดช้ากว่า บางทีสองทีติด บางทีหลับตาพริ้มช้า ๆ และมักกะพริบตอนเปลี่ยนจุดมอง
  bk.t += dt; bk.wait -= dt; if (bk.wait < 0 && l > .2) { const q = Math.random(); bk.t = 0; bk.slow = q < .16 && calm > .4 ? 2.6 : .9 + Math.random() * .3; bk.wait = q > .8 ? .34 : 1.6 + Math.random() * 4.2; }
  const shutK = at => { const x = at / bk.slow; return x < 0 ? 0 : x < .085 ? ease(0, .085, x) : x < .125 ? 1 : (1 - ease(.125, .36, x)) ** 1.25; };
  l = clamp(l * (1 + .32 * ey) - .05 * puff, 0, 1.05);
  // หางแต่ละช่วงแบ่งงอสองข้อให้โค้งเนียน
  const big = ['tail1', 'tail2', 'tail3'].map(n => tgt[n]); rex.tail.forEach((q, i) => {
    const e = i / 9, m = up * gw, lazy = (1 - m) * calm, duk = wag * (1 - m);   // เดิน: คลื่นไล่โคนไปปลาย / อยู่เฉย: แกว่งช้า ปลายกระดิก / ดีใจ: ส่ายถี่
    tgt[q.n] = big[q.part].map(v => v / q.of); const c = tgt[q.n];
    c[1] += clamp(.85 * gj.lag(.035 * i, .035 * (i + 1)), -.13, .13) + (st === 'swim' ? gj.bend(UT(i - 1), UT(i), gj.ph, gj.work) + (dv.m === 'turn' ? clamp(1.1 * gj.lag(.05 * i, .05 * (i + 1)), -.17, .17) : 0) + (dv.m === 'play' ? 1.7 * gj.bend(UT(i - 1), UT(i), T * 5.2, 1) + .13 * sin(T * 5.2 + .4 - i * .12) : 0) : 0) + m * (1.25 * gj.bend(UT(i - 1), UT(i), phase - .3, 1) + .05 * e * sin(phase * 2 - i * .8)) + lazy * ((.02 + .05 * e) * sin(t * 1.25 - i * .5) + .16 * e * e * flick) + duk * (.05 + .1 * e) * sin(t * 11 - i * .6);
    c[0] += m * (.02 + .035 * e) * sin(phase * 2 - .6 - i * .55) + lazy * .025 * sin(t * .9 - i * .45); c[2] += m * .03 * cos(phase - i * .5);
  });
  if (scare.k > .004) { const k = scare.k; l += (1.05 - l) * k; shut *= 1 - k; tilt += (-.9 - tilt) * k; grin += (-1 - grin) * k; if (st === 'run' || st === 'walk') { both('arm', -.45 * k); a('neck', .1 * k); a('head', 0, .22 * sin(t * 3.1) * k); } }
  // สันหลังกับคอแบ่งกันงอ
  for (const [p, q] of [['chest', 'spine'], ['neck', 'neck2']]) tgt[p] = tgt[q] = tgt[p].map(v => v * .5);
  // นิ้วเท้ากางตอนรับน้ำหนัก หุบตอนยก / นิ้วมือขยับทีละนิ้ว
  for (const [s, L] of [[1, 'L'], [-1, 'R']]) { const load = toeLoad[L]; for (let i = 0; i < 3; i++) { tgt['toe' + L + i][1] += (i - 1) * (.16 * load - .1); tgt['toe' + L + i][0] += .3 * (1 - load) + .07 * load * nz(.8, i + s * 3) * calm; } for (let i = 0; i < 2; i++) tgt['fin' + L + i][0] += (.12 + .3 * max(0, nz(1.9, i * 2 + s * 5 + 20))) * calm + .25 * gw * sin(phase + i * .8 + s); }
  for (const k in B) if (k !== 'jaw') B[k].rotation.set(flow(k + 0, tgt[k][0], dt), flow(k + 1, tgt[k][1], dt), flow(k + 2, tgt[k][2], dt));
  const ar = flow('reach', reach, dt); B.armL.scale.setScalar(ar); B.armR.scale.setScalar(ar); y = flow('y', y, dt); sq = flow('sq', sq, dt); j = flow('j', j, dt); tilt = flow('tilt', tilt, dt); smile = flow('smile', smile, dt); shut = clamp(flow('shut', shut, dt), 0, 1); blush = clamp(flow('blush', blush, dt), 0, 1); hand = false; rex.mood(tilt, smile); rex.blush(blush); rex.grin(flow('grin', grin, dt));
  jaw += (j - jaw) * (1 - exp(-dt * 18)); lid += (l - lid) * (1 - exp(-dt * 13)); py = max(y, st === 'hide' ? -2 : -.5); wink += (wk - wink) * (1 - exp(-dt * 22)); stretch = sq;
  rex.jaw(max(jaw, 0), shut); rex.lid(lid, wink, shutK(bk.t), shutK(bk.t - .014)); pupil += ((['love', 'surprise', 'happy', 'eat', 'play'].includes(st) ? .53 : st === 'angry' || st === 'roar' ? .3 : .42) + .1 * night + .012 * sin(t * 1.7) - pupil) * (1 - exp(-dt * 4)); rex.pupil(pupil); ex += (gx - ex) * (1 - exp(-dt * 24)); ey += (gy - ey) * (1 - exp(-dt * 24)); rex.look(ex + .012 * nz(3.1, 30), ey + .009 * nz(3.7, 31)); G.position.y = py + lvl; G.scale.set(1 / Math.sqrt(stretch), stretch, 1 / Math.sqrt(stretch));
  const rp = rex.restPos, rs = rex.rest; B.hips.position.set(rp.hips.x + flow('bx', bx, dt), rp.hips.y + flow('by', by, dt), rp.hips.z);
  for (const [e, L] of [[1, 'L'], [-1, 'R']]) { const q = rp['arm' + L]; B['arm' + L].position.set(q.x, q.y + .014 * br * calm + .02 * e * cos(phase - 1.95) * gw, q.z - .035 * e * cos(phase) * gw); }
  const bs = (st === 'sleep' ? .05 : .028) * br; { const q = st === 'belly' ? tk.k * .07 * sin(tk.u * 2 * PI / .152) * hump(0, .08, .86, 1.02, tk.u) - .06 * tk.press : 0; B.belly.scale.set(1 + bs - q * .5, 1 + bs * .6, 1 + bs * 1.3 + q); } B.throat.scale.setScalar(1 + .03 * br * (1 + puff));
}

/* ---------- ขา: เท้าติดพื้นจริง ตัวขยับอยู่เหนือเท้า ---------- */
let gwV = 0, plV = 0, gw = 0, gwT = 0, plant = 1, vel = 0, acc = 0, yawV = 0, yaw0 = 0, prV = 0, puff = 0, bph = 0, ex = 0, ey = 0; const FACES = { gentle: [.07, .93, .03, .32, 0, .62], calm: [.05, .84, .08, .45, 0, .45], puzzled: [.11, 1, -.22, .28, 0, .45], wary: [.09, .95, .22, .36, .03, .25], stern: [.03, .72, .5, .72, .05, -.35], glare: [.05, .62, .75, .6, .09, -.35], cross: [.09, .64, .65, .4, .05, -.2], drowsy: [.07, .46, -.08, .45, .1, .35], soft: [.2, .95, 0, .18, -.02, 1.1], low: [.03, .52, -.6, .72, .06, -1.1] }, fc = { k: 'gentle', t: 6, v: [.07, .93, .03, .32, 0, .62] }; let glad = 0;
// เกาพุง: k ความจั๊กจี้ x ข้างที่นิ้วอยู่ u จังหวะหัวเราะ
const tk = { k: 0, x: 0, xt: 0, u: 9, rub: 9, press: 0, on: false, amt: 0, h: 0 };
function tickle(dt) {
  tk.rub += dt; tk.amt *= exp(-dt * 1.1); const lying = st === 'belly' && W3.supine[0] > .6, own = tk.rub < 1.6; if (st === 'belly' && own && T > DUR.belly - 2.4) T = DUR.belly - 2.4;
  const want = lying ? max(own ? .55 + .45 * min(1, tk.amt) : 0, .72 * hump(.3, .8, 5.8, 7, T)) : 0; tk.k += (want - tk.k) * (1 - exp(-dt * (want > tk.k ? 5 : 2))); tk.x += ((own ? tk.xt : .5 * sin(clock * .9)) - tk.x) * (1 - exp(-dt * 6)); tk.press += ((tk.on && lying ? 1 : 0) - tk.press) * (1 - exp(-dt * 10));
  tk.u += dt; if (tk.u > 1.5 && tk.k > .3) { tk.u = 0; tk.h++; snd.play('t_lol', { gain: .55 + .4 * tk.k, rate: 1 + (tk.h % 3 - 1) * .05 }); if (own) { S.joy = min(100, S.joy + 2); fx('h', '♥', headPt()); } }
}
// นิ้วอยู่บนพุงไหม
function onBelly(e) {
  const r = canvas.getBoundingClientRect(); ray.setFromCamera({ x: (e.clientX - r.left) / W * 2 - 1, y: 1 - (e.clientY - r.top) / H * 2 }, cam); if (S.sleep || inCave() && st !== 'belly') return false;
  const p = B.belly.getWorldPosition(V); if (st !== 'belly') { const f = fwd(), dx = cam.position.x - p.x, dz = cam.position.z - p.z; if ((dx * f.x + dz * f.z) / Math.hypot(dx, dz) < .35) return false; }
  if (ray.ray.distanceToPoint(p) > (st === 'belly' ? .7 : .42)) return false; ray.ray.closestPointToPoint(p, S0); tk.xt = clamp(B.hips.worldToLocal(S0).x * 2.4, -1, 1); return true;
}
let wag = 0, pupil = .42; const bk = { t: 9, wait: 2, slow: 1 }; const fl = { t: 2, k: 9, s: 1 }, toeLoad = { L: 1, R: 1 }; const sac = { x: 0, y: 0, t: 1 }, sway = { x: 0, to: .5, t: 3 };
const LOOSE = ['jump', 'land', 'fall', 'happy', 'friend', 'angry', 'surprise', 'hide', 'belly', 'swim', 'dive', 'emerge', 'float', 'leaf'];
const H0 = new THREE.Vector3(), J0 = new THREE.Vector3(), D0 = new THREE.Vector3(), K0 = new THREE.Vector3(), PL = new THREE.Vector3(), R1 = new THREE.Vector3(), QA = new THREE.Quaternion(), QB = new THREE.Quaternion(), QC = new THREE.Quaternion(), XA = new THREE.Vector3(1, 0, 0);
const wtS = () => stand();
function legs(dt) {
  { const w = 13, a1 = w * w * ((LOOSE.includes(st) ? 0 : gwT) - gw) - 2 * w * gwV, a2 = 400 * ((LOOSE.includes(st) ? 0 : 1) - plant) - 40 * plV; gwV += a1 * dt; gw = clamp(gw + gwV * dt, 0, 1); plV += a2 * dt; plant = clamp(plant + plV * dt, 0, 1); } const wgt = plant * clamp(stand() * 1.6 - .6, 0, 1); if (wgt < .002) return;
  const run = clamp((vel - 1.1) / 1, 0, 1), d = .62 - .17 * run, A = clamp(vel * (2 * PI / max(prV, 4)) * d / 2, 0, .34), rest = rex.rest, RP = rex.restPos;
  for (const [s, L] of [[1, 'L'], [-1, 'R']]) {
    const u = ((phase / (2 * PI) + (s > 0 ? 0 : .5)) % 1 + 1) % 1; let z, lift = 0, p;
    if (u < d) { const q = u / d; z = A * (1 - 2 * q); p = -.14 * (1 - ease(0, .14, q)) * clamp(A * 12, 0, 1) + (.12 + 2 * A) * ease(.55, 1, q); lift = .05 * (1 - ease(0, .36, q)); } else { const q = (u - d) / (1 - d); z = -A + 2 * A * ease(0, 1, q); lift = (.07 + .13 * run) * sin(PI * q) ** 1.3 + .05 * ease(.55, 1, q); p = (.12 + 2 * A) * (1 - ease(0, .45, q)) - .14 * ease(.4, 1, q) * clamp(A * 12, 0, 1) + .35 * run * sin(PI * q); }
    p *= gw; z *= gw; lift *= gw; toeLoad[L] = 1 - clamp(lift / .08, 0, 1); const roll = max(p, 0), T0 = rest['toe' + L], F0 = rest['foot' + L], c = cos(p), n = sin(p), oy = F0[1] - T0[1], oz = F0[2] - T0[2];
    J0.set(F0[0] + s * .015 * (1 - gw), T0[1] + oy * c - oz * n + lift + (p < 0 ? -.33 * n * .3 : 0) - (G.position.y - lvl), T0[2] + oy * n + oz * c + z); if (lvl < -.004 && !dv.on && dv.fl < .02) { const sy = sin(G.rotation.y), cy = cos(G.rotation.y); J0.y += clamp(footY(G.position.x + J0.x * cy + J0.z * sy, G.position.z - J0.x * sy + J0.z * cy) - lvl, -.14, .14); }
    const hip = B.hips, th = B['thigh' + L], sh = B['shin' + L], ft = B['foot' + L]; H0.copy(RP['thigh' + L]).applyQuaternion(hip.quaternion).add(hip.position);
    const a = RP['shin' + L].length(), b = RP['foot' + L].length(); D0.copy(J0).sub(H0); const dl = D0.length(), sf = a + b - .06, L0 = dl < sf ? max(dl, .3) : sf + .058 * (1 - exp(-(dl - sf) / .058)); D0.normalize(); const ca = clamp((a * a + L0 * L0 - b * b) / (2 * a * L0), -1, 1);
    PL.set(s * .12, 0, 1).addScaledVector(D0, -D0.z - s * .12 * D0.x).normalize(); K0.copy(D0).multiplyScalar(a * ca).addScaledVector(PL, a * Math.sqrt(1 - ca * ca));   // เข่าเทียบสะโพก
    QA.setFromUnitVectors(R1.copy(RP['shin' + L]).normalize(), PL.copy(K0).normalize()); QC.copy(hip.quaternion).invert().multiply(QA); th.quaternion.slerp(QC, wgt);
    QB.setFromUnitVectors(R1.copy(RP['foot' + L]).normalize(), PL.copy(D0).multiplyScalar(L0).sub(K0).normalize()); QC.copy(QA).invert().multiply(QB); sh.quaternion.slerp(QC, wgt);
    QA.setFromAxisAngle(XA, p); QC.copy(QB).invert().multiply(QA); ft.quaternion.slerp(QC, wgt); QA.setFromAxisAngle(XA, -roll * wgt * (1 - .6 * clamp(lift / .05, 0, 1))); B['toe' + L].quaternion.multiply(QA);
  }
}

/* ---------- แรงเหวี่ยง: ส่วนปลายตามมาทีหลังแล้วแกว่งจนนิ่ง [กระดูก, ปลาย, ความแข็ง, หน่วง, มุมมากสุด] ---------- */
const FLOP = [['neck', [0, .34, .1], 26, .5, .06], ['head', [0, .5, .7], 21, .42, .09], ['spine', [0, .3, .1], 30, .5, .05], ...rex.tail.map((q, i) => [q.n, [0, (q.e[1] - q.a[1]) * 3, (q.e[2] - q.a[2]) * 3], 24 - 1.4 * i, .5 - .022 * i, .07 + .02 * i]), ...['L', 'R'].flatMap(q => [['arm' + q, [0, -.2, .17], 22, .4, .16], ['fore' + q, [0, 0, .27], 17, .35, .28], ['hand' + q, [0, -.34, .17], 16, .4, .3], ['fin' + q + 0, [0, -.36, .15], 17, .42, .22], ['fin' + q + 1, [0, -.36, .15], 14, .4, .26]])].map(([n, p, w, z, m]) => ({ n, tip: new THREE.Vector3(...p), w, z, m, p: null, v: new THREE.Vector3(), o: new THREE.Vector3() }));
const GUT = { p: null, v: new THREE.Vector3(), o: new THREE.Vector3() }, S0 = new THREE.Vector3(), S1 = new THREE.Vector3(), S2 = new THREE.Vector3(), M0 = new THREE.Matrix4();
function spring(f, to, w, z, dt) {
  if (!f.p || f.p.distanceTo(to) > .9) { f.p = to.clone(); f.v.set(0, 0, 0); f.o.copy(to); return; }
  const n = Math.ceil(dt / .009), h = dt / n; S2.copy(to).sub(f.o).divideScalar(dt); for (let i = 1; i <= n; i++) { S1.copy(f.o).addScaledVector(S2, i * h).sub(f.p).multiplyScalar(w * w); S1.addScaledVector(S2, 1.5 * z * w).addScaledVector(f.v, -2 * z * w); f.v.addScaledVector(S1, h); f.p.addScaledVector(f.v, h); } f.o.copy(to);
}
function follow(dt) {
  G.updateMatrixWorld(true);
  for (const f of FLOP) { const b = B[f.n]; S0.copy(f.tip).applyMatrix4(b.matrixWorld); spring(f, S0, f.w, f.z, dt); b.getWorldPosition(H0); D0.copy(S0).sub(H0).normalize(); K0.copy(f.p).sub(H0).normalize(); const an = D0.angleTo(K0); if (an < 1e-4) continue;
    QA.setFromUnitVectors(D0, K0); const m = f.m * Math.tanh(an / f.m); QB.identity().slerp(QA, m / an); b.getWorldQuaternion(QC).premultiply(QB); b.parent.getWorldQuaternion(QA); b.quaternion.copy(QA.invert().multiply(QC)); b.updateMatrixWorld(true); }
  const b = B.belly; b.position.copy(rex.restPos.belly); B.hips.localToWorld(S0.copy(b.position)); spring(GUT, S0, 19, .2, dt); D0.copy(GUT.p).sub(S0); const q = D0.length(); if (q > 1e-5) D0.multiplyScalar(.075 * Math.tanh(q * 1.4 / .075) / q); b.position.add(D0.transformDirection(M0.copy(B.hips.matrixWorld).invert()).multiplyScalar(q > 1e-5 ? .075 * Math.tanh(q * 1.4 / .075) : 0));
}

/* ---------- วางตัวกับพื้น: ตัวไม่จม หางทอดไปตามพื้น ---------- */
// จุดวัด [กระดูก, ตำแหน่งเทียบจุดหมุน, รัศมี] และปลายท่อนหาง [กระดูก, ปลาย, รัศมี]
const FEEL = [['footL', [.03, -.06, .17], [.185, .11, .22]], ['footR', [-.03, -.06, .17], [.185, .11, .22]], ['footL', [.035, -.075, .34], [.19, .075, .08]], ['footR', [-.035, -.075, .34], [.19, .075, .08]], ['hips', [0, -.07, .07], [.45, .46, .45]], ['hips', [0, .15, -.09], [.42, .4, .41]], ['tail1', [0, -.035, 0], [.3, .3, .3]]];
const TAILS = rex.tail.map(q => [q.n, [0, q.e[1] - q.a[1], q.e[2] - q.a[2]], q.rb]);
const TP = new THREE.Vector3(), TE = new THREE.Vector3(), TD = new THREE.Vector3(), TQ = new THREE.Quaternion(), TW = new THREE.Quaternion(), plus = (x, k) => x > 6 * k ? x : k * Math.log(1 + exp(x / k));
function rest() {
  if (['hide', 'swim', 'dive', 'emerge'].includes(st)) return; G.updateMatrixWorld(true); let low = 0;
  for (const [b, p, q] of FEEL) { const e = B[b].matrixWorld.elements; TP.set(...p).applyMatrix4(B[b].matrixWorld); low = max(low, lvl + .03 - (TP.y - Math.hypot(e[1] * q[0], e[5] * q[1], e[9] * q[2]))); }
  low = max(0, low - .075) * (1 - W3.prone[0]); G.position.y += low; G.updateMatrixWorld(true);
  // ทิศที่หางเลี้ยวไปเมื่อแตะพื้น: นั่งทอดไปข้างหลัง หงายพับมาด้านข้าง
  const f = fwd(), sd = clamp(W3.supine[0], 0, 1), bx = -f.x * (1 - .45 * sd) + f.z * .95 * sd, bz = -f.z * (1 - .45 * sd) - f.x * .95 * sd;
  TAILS.forEach(([n, p, rad], i) => {
    const b = B[n]; b.getWorldPosition(TP); TE.set(...p).applyMatrix4(b.matrixWorld); TD.copy(TE).sub(TP); const L = TD.length(); TD.divideScalar(L);
    const floor = rad + .035 + (lvl < -.01 || dv.fl > .001 ? footY(TE.x, TE.z) + (lvl - footY(TE.x, TE.z)) * dv.fl * dv.fl * (3 - 2 * dv.fl) : 0), up = plus(floor - TE.y, .03), curl = i * .115 * sd; if (up < .002) return;
    const y = clamp((TE.y + up - TP.y) / L, -.96, .96), w = clamp(up / .22, 0, 1), c = cos(curl), s = sin(curl); let hx = TD.x + (bx * c + bz * s) * w * 1.6, hz = TD.z + (bz * c - bx * s) * w * 1.6; const h = Math.hypot(hx, hz) || 1, m = Math.sqrt(1 - y * y);
    TE.set(hx / h * m, y, hz / h * m); TQ.setFromUnitVectors(TD, TE); b.parent.getWorldQuaternion(TW); b.getWorldQuaternion(Q1).premultiply(TQ); b.quaternion.copy(TW.invert().multiply(Q1)); b.updateMatrixWorld(true);
  });
}

// กันผีเสื้อทะลุตัว: ถ้าเข้าใกล้หัวหรือลำตัวเกินไป ดันออกไปตามผิวทรงไข่ที่หุ้มไว้ (เผื่อความกว้างปีก)
const AV = [[() => B.head, new THREE.Vector3(0, .42, .45), new THREE.Vector3(1.14, 1, 1.34)], [() => G, new THREE.Vector3(0, .7, -.05), new THREE.Vector3(.98, .95, 1.05)]], AQ = new THREE.Vector3(), AN = new THREE.Vector3();
bf.avoid = (p, v, soft) => { for (const [o, c, r] of AV) { const b = o(), k = .45 + .55 * soft; b.worldToLocal(AQ.copy(p)).sub(c); const q = Math.hypot(AQ.x / r.x, AQ.y / r.y, AQ.z / r.z) / k; if (q >= 1) continue; if (q < .02) AQ.set(0, r.y * k, 0); else AQ.multiplyScalar(1 / q); b.localToWorld(AQ.add(c)); AN.copy(AQ).sub(p); p.copy(AQ); if (AN.lengthSq() > 1e-9) { AN.normalize(); const i = v.dot(AN); if (i < 0) v.addScaledVector(AN, -i); } } };

/* ---------- ไล่ผีเสื้อ: เห็น → ย่อก้นส่าย → วิ่งไล่ → กระโดดงับ (ไม่เคยได้) → ผีเสื้อมาเกาะจมูก → จาม ---------- */
function startChase() {
  S.sleep = false; goal = null; face = false; chase.on = true; chase.ph = 'spot'; chase.t = 0; chase.n = 0; chase.land = 0; chase.dir = Math.random() < .5 ? 1 : -1; const y = view.yaw, s = chase.dir, p = G.position;
  bf.enter(p.x + sin(y) * 1.5 + cos(y) * 3.4 * s, 3, p.z + cos(y) * 1.5 - sin(y) * 3.4 * s); bf.speed = 2.3; bf.to.set(p.x + sin(y) * 1.35 + cos(y) * .75 * s, 1.75, p.z + cos(y) * 1.35 - sin(y) * .75 * s); go('spot');
}
function endChase() { if (!chase.on) return; chase.on = false; chase.cool = 55 + Math.random() * 65; bf.free(); const a = Math.random() * 6.28; bf.speed = 2.6; bf.to.set(bf.p.x + sin(a) * 5, 6.5, bf.p.z + cos(a) * 5); chase.gone = 3.2; }
function nextSpot() { const a = Math.atan2(bf.p.x, bf.p.z) + chase.dir * (.9 + Math.random() * .8), q = 1.9 + Math.random() * .7; if (Math.random() < .22) chase.dir *= -1; bf.to.set(sin(a) * q, 1.7 + Math.random() * .65, cos(a) * q); V.copy(bf.to).setY(0); if (V.distanceTo(feedAt) < 1.5) { V.sub(feedAt).setLength(1.5).add(feedAt); bf.to.x = V.x; bf.to.z = V.z; } }
function chasing(dt) {
  if (!chase.on) { chase.cool -= dt; if (bf.on && (chase.gone -= dt) < 0) bf.hide(); return; }
  if (!['spot', 'run', 'jump', 'perch'].includes(st)) return endChase();
  chase.t += dt; const p = G.position, dx = bf.p.x - p.x, dz = bf.p.z - p.z, d = Math.hypot(dx, dz), rel = angTo(G.rotation.y, Math.atan2(dx, dz));
  if (chase.ph === 'spot') { if (T > .5 && abs(rel) > .35) G.rotation.y += clamp(rel * 2.4, -1.8, 1.8) * dt; if (T > 2.5) { chase.ph = 'run'; chase.t = 0; chase.leap = 2.6; nextSpot(); go('run'); snd.play('t_chase', { gain: .8 }); } }
  else if (chase.ph === 'run') {
    if (st !== 'run') return endChase(); T = min(T, 3); if (Math.hypot(bf.to.x - bf.p.x, bf.to.z - bf.p.z) < .45) nextSpot(); bf.speed = clamp(3 - (d - 1.25) * 1.5, .7, 3.4);
    goal = new THREE.Vector3(bf.p.x, 0, bf.p.z); if (goal.length() > 2.8) goal.setLength(2.8); if (d < .62) { const f = fwd(); goal.copy(p).addScaledVector(f, .8); }
    if (chase.t > chase.leap && d < 1.55 && abs(rel) < .5) { chase.n++; chase.ph = 'leap'; goal = null; go('jump'); }
    else if (chase.t > 13) settle();
  } else if (chase.ph === 'leap') {
    if (T > .3) { bf.speed = 3.2; bf.to.set(p.x + dx / (d || 1) * 1.9, 2.75, p.z + dz / (d || 1) * 1.9); } if (T > .72 && !chase.bit) { chase.bit = true; snd.play('t_bite', { gain: .8 }); }
    if (T > 1.6) { chase.bit = false; if (queue.length && !tour) { const k = queue.shift(); start(k); return ui(); } if (chase.n >= 2) settle(); else { chase.ph = 'run'; chase.t = 0; chase.leap = 3 + Math.random() * 1.5; nextSpot(); go('run'); } }
  } else if (chase.ph === 'perch') {
    face = T < 2.2; if (T > 1.5 && !chase.land) { bf.speed = 1.5; bf.perch(() => ({ p: B.head.localToWorld(PERCH.set(...SNOUT)), yaw: G.rotation.y + PI + .75 })); }
    if (!chase.land && bf.sat) { chase.land = T; snd.play('t_aha', { gain: .7 }); } if (!chase.land && T > 9) return endChase(), go('idle');
    const u = chase.land ? T - chase.land : 0; if (u > 3 && chase.n < 9) { chase.n = 9; snd.play('inhale'); } if (u > 3.62 && chase.n < 10) { chase.n = 10; snd.play('t_sick', { far: .3 }); bf.free(); bf.speed = 3.4; const f = fwd(); bf.to.set(p.x + f.x * 3, 3.6, p.z + f.z * 3); }
    if (u > 4.9) { endChase(); S.joy = min(100, S.joy + 14); S.energy = max(5, S.energy - 5); glad = 9; save(); start(queue.length ? queue.shift() : 'happy'); ui(); }
  }
}
function settle() { chase.ph = 'perch'; chase.t = 0; chase.land = 0; goal = null; const y = view.yaw, p = G.position; bf.speed = 1.6; bf.to.set(p.x + sin(y) * 1.5 + .4 * cos(y), 2.1, p.z + cos(y) * 1.5 - .4 * sin(y)); go('perch'); }
// ท่าทางตอนไล่: ตาและหัวตามผีเสื้อ
function chasePose(a, both, o) {
  const h = B.head.getWorldPosition(IP), dx = bf.p.x - h.x, dz = bf.p.z - h.z, q = Math.hypot(dx, dz), y0 = clamp(angTo(G.rotation.y, Math.atan2(dx, dz)), -1, 1) * clamp(q / .5, 0, 1), y = chase.sy = (chase.sy || 0) + (y0 - (chase.sy || 0)) * .11, p0 = clamp(Math.atan2(bf.p.y - h.y - .55, max(q, .5)), -.4, .75), p = chase.sp = (chase.sp || 0) + (p0 - (chase.sp || 0)) * .11, sat = chase.land > 0, m = chase.sm = sat ? (chase.sm || 0) + (1 - (chase.sm || 0)) * .07 : 0, k = ease(0, .35, T + (st === 'spot' ? 0 : 1)) * (1 - .75 * m);
  a('neck', -.28 * p * k, .36 * y * k); a('head', -.42 * p * k, .42 * y * k); o.gx = clamp(y * .3, -.3, .3) * k; o.gy = clamp(p * .3, -.12, .2) * k; o.calm *= .35; o.grin = 1.1; o.shut = 0; o.tilt = 0; o.l = 1;
  if (st === 'spot') { const c = hump(1.1, 1.5, 2.3, 2.6, T), w = sin(T * 15) * c; o.y -= .13 * c; a('hips', .16 * c, .1 * w, .05 * w); a('chest', -.05 * c, -.08 * w); a('head', -.12 * c, 0, .16 * hump(.3, .6, .95, 1.2, T)); both('thigh', -.2 * c); both('arm', -.3 * c); a('tail1', -.12 * c, .3 * w); o.j = .22 + .2 * c; if (T > .45) once('m', () => fx('m', '!', headPt())); }
  else if (st === 'run') { both('arm', -.42 + .1 * sin(t0() * 9)); both('fore', -.3); o.j = .62 + .12 * sin(t0() * 6); }
  else if (st === 'jump') { const c = hump(.28, .5, .68, .76, T); o.j = .25 + .85 * c; both('arm', -.8 * hump(.2, .45, .9, 1.2, T)); a('head', -.12 * c); }
  else if (st === 'perch') { const u = sat ? T - chase.land : -9, z = hump(2.95, 3.5, 3.6, 3.68, u), z2 = hump(3.6, 3.7, 3.9, 4.4, u); o.j = sat ? .13 + .55 * z + .35 * z2 : .42 + .05 * sin(t0() * 7); if (sat) { o.gx = .05 * sin(u * 1.7); o.gy = -.02; o.calm *= .25; a('head', -.05 * m, 0, .1 * sin(u * 1.1) * m); } a('neck', -.2 * z + .24 * z2); a('head', -.16 * z + .3 * z2); a('chest', -.05 * z + .1 * z2); both('arm', -.3 * z2 - .15 * (u > 0)); o.l = 1 - .55 * z - z2 * .95; }
}

/* ---------- น้ำ: แช่ ดำ ว่าย ขึ้นฝั่ง ---------- */
function flip(on) { const y0 = G.position.y, y1 = on ? 5.1 : footY(...(q => [q.x, q.z])(lakePt(.42))) - 1.6, p = on ? null : lakePt(.42), dx = p ? p.x - G.position.x : 0, dz = p ? p.z - G.position.z : 0, d = new THREE.Vector3(dx, y1 - y0, dz); for (const f of FLOP) f.p?.add(d); GUT.p?.add(d); G.position.x += dx; G.position.z += dz; view.tx += dx; view.tz += dz; view.ty += on ? 5.1 : -view.ty + .4; view.fw = on ? .75 : 0; dv.on = on; garden.dive(on); dv.up = false; }
function swimTo() { const f = Math.random() < .45 && garden.under.nearFish(dv.p); if (f) { f.y = clamp(f.y - .7, .6, 4.4); dv.to.copy(f); } else { const a = Math.random() * 6.28, q = 1.2 + Math.random() * 3.4; dv.to.set(LK.x + cos(a) * q, .7 + Math.random() * 3.4, LK.z + sin(a) * q); } dv.t = 0; }
function watering(dt) {
  dv.thirst -= dt; if ((dv.uiT = (dv.uiT || 0) - dt) < 0) { dv.uiT = .3; if (dv.go && !['walk', 'dive'].includes(st) && !route.length && !queue.length && !dv.on) dv.go = false; const b = $('#swim'); if (b.dataset.w !== '' + wet2()) ui(); }
  const p = G.position; let want = 0;
  // ใบไม้ลอย: โคลงเคลงตามน้ำ พาน้องลอยเป็นวงแล้วกลับที่เดิม (ต้องคิดก่อนวางตัวน้อง ไม่งั้นตัวช้ากว่าใบหนึ่งเฟรม คอกับหัวจะกระตุก)
  { const rf = garden.lake.raft, on = st === 'leaf', E = DUR.leaf, u = on ? ease(1.6, E - 2, T) * 2 * PI : 0; dv.bv += (-26 * dv.bob - 2.2 * dv.bv) * dt; dv.bob += dv.bv * dt; rf.position.set(RAFT.x + .85 * (1 - cos(u)) * -AX.x * -.6 + .7 * sin(u) * AX.z, LK.wl + .015 + .16 * dv.bob + .012 * sin(clock * 1.3), RAFT.z + .85 * (1 - cos(u)) * AX.z * .6 - .7 * sin(u) * AX.x); if (dv.ra === undefined) dv.ra = raftA; if (on && T > .5 && T < E - 1.7) dv.ra += clamp(angTo(dv.ra, view.yaw - .55) * .7, -.5, .5) * dt; rf.rotation.set(.035 * sin(clock * .9) + .12 * dv.bob, dv.ra, .035 * sin(clock * 1.15 + 1), 'YXZ'); }
  if (st === 'dive') { if (T > 1.05) once('sp', () => { garden.lake.splash(p.x, p.z, 1.1); snd.play('splash', { gain: .9 }); }); want = T > 1.45 ? 1 : 0; if (T > 1.7 && dv.f > .985) { flip(true); dv.p.set(p.x, 5.1, p.z); dv.v.set(0, -.9, 0); dv.len = 42; dv.z = 0; dv.m = 'happy'; dv.mt = 2; dv.go = false; if (dv.quick) { dv.quick = false; dv.rise = true; } dv.mi = 0; dv.roll = dv.rv = 0; swimTo(); dv.to.y = 1.8; go('swim'); snd.play('blub'); garden.under.bubble(headW(), 22, 2.4); ui(); } }
  else if (st === 'swim') {
    dv.t += dt; dv.mt += dt; const D3 = { happy: 4, down: 4.2, glide: 4.2, hello: 3.4, roll: 5.2, dash: 2.6, straight: 4.4, turn: 2.3, play: 6.5 }; if (dv.mt > D3[dv.m] || (dv.up && !['happy', 'dash'].includes(dv.m)) || (dv.m === 'straight' && dv.mt > 1.5 && Math.hypot(dv.to.x - dv.p.x, dv.to.z - dv.p.z) < .8)) { const O2 = ['straight', 'turn', 'straight', 'play', 'down', 'hello', 'roll', 'dash', 'turn', 'glide', 'happy']; dv.m = dv.up ? 'happy' : O2[dv.mi++ % O2.length]; dv.mt = 0; hand = true; const rx = cos(view.yaw), rz = -sin(view.yaw);
      if (dv.m === 'straight') { const o = (dv.p.x - LK.x) * rx + (dv.p.z - LK.z) * rz, q = (dv.mi > 1 && O2[(dv.mi - 2) % O2.length] === 'turn' ? sin(G.rotation.y) * rx + cos(G.rotation.y) * rz : -o) > 0 ? 1 : -1; dv.to.set(LK.x + rx * 4.3 * q, clamp(dv.p.y, 1.6, 3.2), LK.z + rz * 4.3 * q); dv.t = 0; }   // ข้ามจอไปตรง ๆ เห็นด้านข้าง
      if (dv.m === 'turn') { dv.y0 = G.rotation.y; dv.dir = angTo(G.rotation.y, view.yaw) >= 0 ? 1 : -1; snd.play('whoosh', { gain: .3 }); }   // หมุนผ่านด้านที่หันหากล้อง
      if (dv.m === 'play') { dv.to.set(LK.x + sin(view.yaw) * 1.6, 2.6, LK.z + cos(view.yaw) * 1.6); dv.t = 0; snd.play('t_woohoo', { gain: .7 }); }
      if (dv.m === 'dash') { const a = Math.atan2(dv.p.x - LK.x, dv.p.z - LK.z) + PI + (Math.random() - .5); dv.to.set(LK.x + sin(a) * 4.4, clamp(dv.p.y, 1.4, 3.4), LK.z + cos(a) * 4.4); dv.t = 0; snd.play('whoosh', { gain: .5 }); } if (dv.m === 'roll') snd.play('t_lol', { gain: .6 }); if (dv.m === 'hello') snd.play('t_woohoo', { gain: .7 }); }
    const vm = { happy: 1.35, down: 1.45, glide: .8, hello: .12, roll: .4, dash: 3.3, straight: 1.6, turn: .12, play: 1 }[dv.m]; { const g = dv.m === 'roll' ? 1 : 0; dv.rv += (22 * (g - dv.roll) - 9 * dv.rv) * dt; dv.roll += dv.rv * dt; }
    dv.z += ((dv.m === 'play' ? 1 : 0) - dv.z) * (1 - exp(-dt * 1.6));
    if (!dv.up && (dv.rise || T > dv.len || (queue.length && !tour && T > 2) || (tour && T > 41))) { dv.up = true; dv.rise = false; dv.t = 0; dv.to.set(LK.x - AX.x, TOP, LK.z - AX.z); }
    V.copy(dv.to).sub(dv.p); const L = V.length(); if (!dv.up && dv.m !== 'play' && dv.m !== 'turn' && dv.m !== 'straight' && (L < .55 || dv.t > 7)) swimTo(); if (dv.m === 'turn') V.set(sin(G.rotation.y), 0, cos(G.rotation.y)); if (dv.m === 'turn') V.multiplyScalar(.1 + 1.5 * ease(1.35, 2.1, dv.mt)); else V.multiplyScalar(min(vm, L * 1.6 + (dv.m === 'play' ? 0 : .2)) / (L || 1)); dv.v.lerp(V, 1 - exp(-dt * (dv.m === 'dash' ? 3 : 1.5))); const hv = Math.hypot(dv.v.x, dv.v.z), da = angTo(G.rotation.y, Math.atan2(dv.v.x, dv.v.z)); if (dv.m === 'turn') { const q = (dv.dir * PI * ease(.12, 1.75, dv.mt)); G.rotation.y = dv.y0 + q; } else if (dv.m === 'hello' || dv.m === 'play') G.rotation.y += clamp(angTo(G.rotation.y, view.yaw + (dv.m === 'play' ? .95 * Math.tanh(2.2 * sin(dv.mt * 1.05 + .3)) * (dv.dir || 1) : 0)) * 2.4, -2.4, 2.4) * dt; else if (dv.m === 'roll') G.rotation.y += clamp(angTo(G.rotation.y, view.yaw + 1.15) * 1.6, -1.4, 1.4) * dt; else if (hv > .12) G.rotation.y += clamp(da * 2.6, -2.1, 2.1) * dt * (dv.m === 'dash' ? 1.6 : 1);
    dv.p.addScaledVector(dv.v, dt * (.55 + .45 * max(0, cos(da)))); const fy = garden.under.floorY(dv.p.x - LK.x, dv.p.z - LK.z) + .35; if (dv.p.y < fy) dv.p.y = fy; p.x = dv.p.x; p.z = dv.p.z; dv.pit += (clamp(Math.atan2(dv.v.y, max(hv, .35)) * .75, -.75, .7) - dv.pit) * (1 - exp(-dt * 2.4));
    if ((dv.bub -= dt) < 0) { dv.bub = dv.m === 'dash' ? .07 : .5 + Math.random() * 1.3; if (dv.m === 'dash') { const q = B.tail3.getWorldPosition(new THREE.Vector3()); garden.under.bubble(q, 1, .8); } garden.under.bubble(headW(), 1 + Math.random() * 4 | 0); if (dv.m !== 'dash' && Math.random() < .5) snd.play('blub', { gain: .3 }); }
    want = dv.up && dv.p.y > 4.7 ? 1 : 0; if (dv.up && dv.f > .985) { flip(false); go('emerge'); G.rotation.y = Math.atan2(-AX.x, -AX.z); snd.play('splash'); garden.lake.splash(p.x, p.z, 1.2); ui(); }
  } else if (st === 'emerge' && T > DUR.emerge - .05) { S.joy = min(100, S.joy + 20); S.food = max(5, S.food - 4); S.energy = max(5, S.energy - 8); S.clean = min(100, S.clean + 15); glad = 9; save(); go('idle'); walkTo([LAND.clone()], () => start('shake'), 1); ui(); }
  else if (st === 'soak') { if (T > .1 && (dv.rip -= dt) < 0) { dv.rip = 1.3 + Math.random(); garden.lake.ripple(p.x + (Math.random() - .5) * .5, p.z + (Math.random() - .5) * .5, .45); } if (T > 5.2) once('b', () => snd.play('blub', { gain: .6 })); if (T > 8.4) once('s', () => { snd.play('slosh'); snd.play('t_yeah', { gain: .7 }); }); if (T > 8.4 && T < 10.2 && Math.random() < dt * 14) { const h = headW(); garden.lake.drop(h.x, LK.wl, h.z, (Math.random() - .5) * 1.4, 1.2 + Math.random(), (Math.random() - .5) * 1.4, .02); }
    if (T > DUR.soak - .1) { S.clean = min(100, S.clean + 12); S.joy = min(100, S.joy + 10); S.energy = min(100, S.energy + 6); glad = 9; save(); go('idle'); walkTo([LAND.clone()], () => start('shake'), .9); ui(); } }
  else if (st === 'float') { const q = lakePt(.4, -.2 + .1 * sin(T * .3)); if (T > .2) { p.x += (q.x - p.x) * dt * .35; p.z += (q.z - p.z) * dt * .35; G.rotation.y += clamp(angTo(G.rotation.y, view.yaw + 1.05 + .2 * sin(T * .35)) * .8, -.7, .7) * dt; } if ((dv.rip -= dt) < 0) { dv.rip = 1.1 + Math.random(); garden.lake.ripple(p.x + (Math.random() - .5), p.z + (Math.random() - .5), .4); } if (T > .3) once('s', () => { snd.play('slosh'); garden.lake.splash(p.x, p.z, .4); }); if (T > 4) once('g', () => snd.play('t_hm', { gain: .5 }));
    if (T > DUR.float - .1) { S.joy = min(100, S.joy + 12); S.energy = min(100, S.energy + 10); S.clean = min(100, S.clean + 8); glad = 9; save(); go('idle'); walkTo([LAND.clone()], () => start('shake'), .9); ui(); } }
  else if (st === 'leaf') { const E = DUR.leaf; if (queue.length && !tour && T > 3 && T < E - 1.9) T = E - 1.9; const h1 = ease(0, 1, T), h2 = ease(E - 1, E, T), k = h1 * (1 - h2), rp2 = garden.lake.raft.position; p.x = dv.from.x + (rp2.x - dv.from.x) * k; p.z = dv.from.z + (rp2.z - dv.from.z) * k; const hd = T > E - 1.7 ? Math.atan2(dv.from.x - rp2.x, dv.from.z - rp2.z) : T < .4 ? Math.atan2(rp2.x - dv.from.x, rp2.z - dv.from.z) : dv.ra; G.rotation.y += clamp(angTo(G.rotation.y, hd) * 5, -5, 5) * dt;
    if (T > .05) once('u', () => { snd.play('slosh'); garden.lake.splash(p.x, p.z, .5); }); if (T > .97) once('l', () => { dv.bv = -1.1; snd.play('thud', { gain: .4 }); snd.play('slosh', { gain: .7 }); for (let i = 0; i < 3; i++) setTimeout(() => garden.lake.ripple(rp2.x, rp2.z, 1.2 - i * .3), i * 280); }); if (T > 5) once('c', () => snd.play('t_woohoo', { gain: .7 })); if (T > E - 1) once('o', () => { dv.bv = -.6; }); if (T > E - .06) { snd.play('splash', { gain: .6 }); garden.lake.splash(dv.from.x, dv.from.z, .8); S.joy = min(100, S.joy + 16); S.energy = min(100, S.energy + 5); glad = 9; save(); p.x = dv.from.x; p.z = dv.from.z; go('idle'); walkTo([LAND.clone()], queue.length ? null : () => start('shake'), .9); ui(); }
    else if (T > 1 && (dv.rip -= dt) < 0) { dv.rip = 1.5; garden.lake.ripple(rp2.x, rp2.z, .7); } }
  else if (st === 'shake') { if (T > .1) once('r', () => snd.play('rustle', { gain: .8 })); if (T > .15 && T < 1.4) for (let i = 0; i < 2; i++) { const b = B[['hips', 'chest', 'head', 'tail2'][Math.random() * 4 | 0]].getWorldPosition(V), a = Math.random() * 6.28, v = 1.6 + Math.random() * 1.8; garden.lake.drop(b.x + cos(a) * .4, b.y + .15, b.z + sin(a) * .4, cos(a) * v, .8 + Math.random() * 1.6, sin(a) * v, .012 + Math.random() * .018, .05); } }
  dv.f = clamp(dv.f + (want ? dt * 2.6 : -dt * 1.7), 0, 1); lens.U.uF.value = dv.f * dv.f * (3 - 2 * dv.f); lens.U.uW.value = dv.on ? 1 : 0; lens.U.uT.value = clock;
  { const onLeaf = st === 'leaf' && T > .02; dv.fl += clamp((st === 'float' && T > 0 || onLeaf && T < DUR.leaf - 1 ? 1 : 0) - dv.fl, -dt * 1.5, dt * (onLeaf ? 1.5 : .9)); if (st === 'float') dv.fy = LK.wl - .34 + .035 * sin(clock * 1.2); else if (st === 'leaf') dv.fy = garden.lake.raft.position.y + .04; }
  { const k = dv.fl * dv.fl * (3 - 2 * dv.fl), b = footY(p.x, p.z); lvl = dv.on ? dv.p.y : st === 'swim' ? lvl : b + (dv.fy - b) * k; } dv.w += ((!dv.on && atLake() ? 1 : 0) - dv.w) * (1 - exp(-dt * 1.4));
  const im = clamp((LK.wl - G.position.y) / .25, 0, 1), pr = W3.prone[0]; if (st === 'leaf' && T > 1) garden.lake.U.uB.value.set(garden.lake.raft.position.x, garden.lake.raft.position.z, 1.6, .25); else garden.lake.U.uB.value.set(p.x + sin(G.rotation.y) * .25 * (pr - W3.supine[0]), p.z + cos(G.rotation.y) * .25 * (pr - W3.supine[0]), .55 + .35 * max(pr, W3.supine[0]), im * .8);
}

/* ---------- กดดิน: ทุกส่วนที่แตะพื้นฝากรอยยุบไว้ตามน้ำหนัก ---------- */
const BODY = [['hips', [0, .02, .0], [.45, .5, .46], .95], ['chest', [0, .05, .05], [.4, .42, .4], .8], ['head', [0, .3, .35], [.58, .5, .66], 1.05]], IP = new THREE.Vector3(), IF = new THREE.Vector3();
let trT = -9;
// เท้าลงพื้น: บนดินหนักและแกรก ๆ ริมน้ำย่ำจ๋อม ๆ ยิ่งลึกเสียงยิ่งทุ้ม (คืนค่า true เมื่อเหยียบน้ำ)
function tread(L) {
  if (clock - trT < .17) return false; trT = clock;
  const dep = LK.wl - footY(IP.x, IP.z), run = clamp((vel - .9) / 1.2, 0, 1), pan = L === 'L' ? -.14 : .14, g = .55 + .35 * run;
  if (dep < .015) { snd.play('stomp', { gain: g * (dep > -.12 ? .6 : 1), rate: .97 + .1 * run, pan, far: .12 }); return false; }
  const d = clamp(dep / .5, 0, 1); if (d < .75) snd.play('wade', { gain: (.45 + .3 * d) * (1 + .3 * run), rate: 1.12 - .22 * d, pan }); if (d > .4) snd.play('wadeDeep', { gain: .7 * d, rate: 1.1 - .15 * d, pan });
  garden.lake.ripple(IP.x, IP.z, .7 + .5 * d); for (let i = 0; i < 7 + 6 * d; i++) garden.lake.drop(IP.x, LK.wl + .02, IP.z, (Math.random() - .5) * (1.6 + d), 1 + Math.random() * (1.3 + .6 * d), (Math.random() - .5) * (1.6 + d), .012 + Math.random() * .016); return true;
}
function imprint(dt) {
  if (dv.on) return;
  const ut = soft3.uniforms.uT.value, hide = st === 'hide'; let ui2 = 0;
  for (const L of ['L', 'R']) {
    const b = B['foot' + L], e = b.matrixWorld.elements; IP.set(0, 0, .16).applyMatrix4(b.matrixWorld); B['toe' + L].getWorldPosition(IF); const fl = clamp(e[5], 0, 1), k = hide ? 0 : clamp(1 - (IF.y - min(0, footY(IF.x, IF.z)) - rex.rest['toe' + L][1]) / .09, 0, 1) * ease(.5, .85, fl);
    IP.x += e[8] * .02; IP.z += e[10] * .02; soft3.press(IP.x, IP.z, Math.atan2(e[8], e[10]), .78, .975, k, true); ut[ui2++].set(IP.x, IP.z, .34, .5 * k);
    if (k > .75 && trod[L] < .4 && vel > .2 && lvl > -.06 && tread(L)) ; else if (k > .75 && trod[L] < .4 && vel > .3) { const w = wisps[wn++ % 8]; w.position.set(IP.x, .13, IP.z); w.userData.t = 0; w.userData.s = min(1.4, .5 + vel * .4); w.material.rotation = wn * 2.1; } if (k > .75 || k < .4) trod[L] = k;
  }
  for (const [n, p, q, w] of BODY) { const e = B[n].matrixWorld.elements; IP.set(...p).applyMatrix4(B[n].matrixWorld); const low = IP.y - Math.hypot(e[1] * q[0], e[5] * q[1], e[9] * q[2]), k = hide ? 0 : clamp(1 - low / .13, 0, 1); soft3.press(IP.x, IP.z, G.rotation.y, w * 1.15, w * 1.25, k * .85); if (n === 'hips') ut[2].set(IP.x, IP.z, .95, .22 + .33 * k); }
  TAILS.forEach(([n, p, rad]) => { IP.set(...p).applyMatrix4(B[n].matrixWorld); const k = hide ? 0 : clamp(1 - (IP.y - rad - .02) / .07, 0, 1); soft3.press(IP.x, IP.z, 0, rad * 3.1, rad * 3.1, k * .7); });
  soft3.flush(dt);
  for (const w of wisps) { const q = (w.userData.t += dt) / .9; w.visible = q < 1; if (w.visible) { w.position.y = .11 + q * .12; w.scale.setScalar(w.userData.s * (.22 + q * .5)); w.material.opacity = .2 * (1 - q) ** 1.5 * min(1, q * 8); } }
}

/* ---------- ของประกอบฉาก ---------- */
const O = new THREE.Object3D(), tz0 = rex.tongue.position.z;
// เพื่อนไดโน: เดินเข้ามา ชี้ชวนเล่น กระโดดสลับกัน แล้วโบกมือลา
function friend() {
  const on = st === 'friend' && T > 0; if (on && !pal) { pal = createRex({ detail: .026 }); scene.add(pal.group); envMats(); pal.resetPose(); }
  if (!pal) return; pal.group.visible = on; if (!on) return;
  const come = ease(0, 1.7, T), leave = ease(7.3, 9, T), r = N3.set(cos(view.yaw), 0, -sin(view.yaw)), d = 2.15 + 4 * (1 - come) + 4.5 * leave, walk = hump(0, .2, 1.4, 1.8, T) + hump(7.2, 7.5, 8.9, 9.1, T);
  pal.group.position.copy(G.position).setY(0).addScaledVector(r, d); const b = pal.bones, m = hump(1.6, 2, 6.8, 7.2, T), h = max(0, -sin(T * 6.5)) * m, w = sin(T * 10) * walk, pt = hump(2, 2.4, 3.6, 4, T), bye = hump(6.4, 6.8, 7.2, 7.6, T);
  pal.group.rotation.y = view.yaw - (1.45 * (1 - ease(1.4, 1.9, T)) + .3 * ease(1.4, 1.9, T)) * (1 - ease(6.9, 7.5, T)) + 1.45 * ease(6.9, 7.5, T); pal.group.position.y = .24 * h + .05 * abs(cos(T * 10)) * walk;
  b.hips.rotation.set(.04, .1 * w, .06 * w); b.head.rotation.set(-.1 * m, -.2 * m, .1 * sin(T * 3 + 1) * m); b.neck.rotation.x = .03 * sin(T * 1.7);
  b.thighL.rotation.x = -.55 * w - .2 * h; b.thighR.rotation.x = .55 * w - .2 * h; b.shinL.rotation.x = .3 * max(0, -cos(T * 10)) * walk + .3 * h; b.shinR.rotation.x = .3 * max(0, cos(T * 10)) * walk + .3 * h; b.footL.rotation.x = .4 * w; b.footR.rotation.x = -.4 * w;
  b.armR.rotation.set(-.95 * pt - .8 * h - 1.7 * bye, 0, -.25 * pt - .4 * h - (.6 + .3 * sin(T * 14)) * bye); b.armL.rotation.set(-.3 * m - .8 * h, 0, .4 * h); b.tail1.rotation.y = .2 * sin(T * 4); b.tail2.rotation.y = .25 * sin(T * 4 - .7); b.tail3.rotation.y = .3 * sin(T * 4 - 1.4);
  pal.jaw(.35 + .5 * m); pal.lid(1, hump(2.6, 2.75, 3.3, 3.45, T)); pal.look(-.1, 0);
}
const Q1 = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), E1 = new THREE.Euler();
function props(t, dtp) {
  hayStack(dtp);
  const f = fwd();
  dishT += dtp; if (st === 'eat' && T > .05) dish = false; const eating = st === 'eat' && T > .02 && T < DUR.eat - .15; meat.visible = eating || (dish && hay >= .6);
  if (meat.visible && !eating) { const q = min(1, dishT / .42), b = dishT > .42 ? .1 * abs(sin((dishT - .42) * 11)) * exp(-(dishT - .42) * 6) : 0; meat.position.set(FEED.x, FEED.h + .27 + 1.7 * (1 - q * q) + b, FEED.z); meat.rotation.set(.1, .7, .08); meat.scale.setScalar(.82 * min(1, .2 + q)); flesh.scale.setScalar(1); flesh.visible = true; }
  if (eating) {
    // กึ่งกลางสองมือ แล้วยื่นเข้าปากตอนกัด จบด้วยชูกระดูกมือเดียว
    const hl = B.foreL.localToWorld(new THREE.Vector3(-.07, -.03, .27)), hr = B.foreR.localToWorld(new THREE.Vector3(.07, -.03, .27)); let bite = 0, left = 1;
    for (const q of BITES) { bite += hump(q - .32, q, q + .1, q + .3, T); left -= .17 * ease(q, q + .15, T); } left *= 1 - ease(4.6, 5, T);
    const pos = hl.clone().add(hr).multiplyScalar(.5).addScaledVector(f, .36); pos.y += .04; pos.lerp(B.head.localToWorld(new THREE.Vector3(0, .06, 1.2)), .35 + .45 * bite); { const q = 1 - ease(.28, .88, T); pos.lerp(V.set(FEED.x, FEED.h + .27, FEED.z), q); pos.y += .35 * sin(PI * q); }
    const k = ease(4.9, 5.5, T); meat.position.lerpVectors(pos, hl.clone().add(new THREE.Vector3(0, .3, 0)), k);
    Q1.setFromEuler(E1.set(.1 * sin(T * 5), G.rotation.y, .12, 'YXZ')); Q2.setFromEuler(E1.set(0, G.rotation.y, PI / 2 - .2 + .15 * sin(T * 9), 'YXZ')); meat.quaternion.slerpQuaternions(Q1, Q2, k);
    meat.scale.setScalar(max(.001, .82 * (1 - ease(6.75, 7.05, T)))); flesh.scale.setScalar(max(.001, left)); flesh.visible = left > .03; flesh.rotation.x = T * .7;
  }
  // พุ่มไม้: โผล่จากพื้น สั่นตามการขยับ
  let bs = 0; if (st === 'hide') { bs = hump(0, .5, 6.4, 7.2, T); bush.position.copy(G.position).setY(0).addScaledVector(f, .12); bs *= 1 + .025 * sin(T * 22) * hump(.8, 1.2, 5.2, 5.7, T); }
  else if (st === 'surprise') { bs = .95 * hump(0, .3, 1.9, 2.5, T); bush.position.copy(G.position).setY(0).addScaledVector(f, -2.1); }
  else if (st === 'curious') { bs = .42 * hump(0, .4, 3, 3.5, T); bush.position.copy(G.position).setY(0).addScaledVector(f, 1.75); }
  else if (st === 'lonely') { bs = .6 * hump(.1, .8, 4.6, 5.4, T); bush.position.copy(G.position).setY(0).addScaledVector(N3.set(cos(view.yaw), 0, -sin(view.yaw)), 1.15).addScaledVector(f, -.9); }
  bush.visible = bs > .01; if (bush.visible) bush.scale.set(bs, bs * (st === 'hide' ? .7 : 1), bs);
  { const q = spot3(.05); nest.position.copy(q); nest.rotation.y = CAVE.yaw; nest.scale.set(.86, .5, .95); nest.visible = garden.home.cave.scale.x > .5; }
  puffT += dtp; breath.visible = puffT < 1.3; if (breath.visible) { const q = puffT / 1.3; B.head.localToWorld(breath.position.set(0, .1, 1.3)); breath.position.addScaledVector(f, .35 + q * .75); breath.position.y += q * .3; breath.scale.setScalar(sin(PI * min(1, q * .9 + .08)) * (1 + q * .7)); breath.rotation.y = G.rotation.y; }
  friend(f);
  const sk = st === 'sick' ? hump(0, .7, DUR.sick - .7, DUR.sick - .05, T) : 0; sick.visible = pad.visible = thermo.visible = sk > .01;
  if (sick.visible) { sick.position.copy(G.position).setY(0); sick.rotation.y = G.rotation.y; sick.scale.setScalar(max(.01, sk)); const bl = sick.userData.bl; bl.position.x = .006 * sin(T * 46); bl.position.y = (1 - sk) * 1.6; pad.scale.setScalar(max(.01, sk)); thermo.scale.setScalar(max(.01, sk * (1 - hump(4, 4.2, 5.3, 5.6, T)))); }
  fumes.forEach((q, i) => { const c = (T * .85 + i / 3) % 1, k = st === 'angry' ? hump(.2, .5, 3.3, 3.8, T) : 0; q.visible = k > .01; if (!q.visible) return; const s = i === 1 ? -1 : 1; B.head.localToWorld(q.position.set(s * (.72 + c * .6), .55 + c * .45 - (i === 2 ? .35 : 0), .35)); q.scale.setScalar(max(.01, sin(PI * min(1, c + .1)) * 1.25 * k)); q.rotation.y = view.yaw; });
  const pf = st === 'happy' ? hump(.1, .7, 3.3, 3.9, T) : 0; posies.visible = pf > .01; if (posies.visible) { posies.position.copy(G.position).setY(0); posies.rotation.y = view.yaw; posies.scale.setScalar(pf); posies.children.forEach((q, i) => { if (!q.isInstancedMesh) q.rotation.z = .1 * sin(T * 5 + i); }); }
  crumbT += dtp; crumbs.visible = crumbT < .8; if (crumbs.visible) { B.head.localToWorld(V.set(0, .05, 1.25)); for (let i = 0; i < 10; i++) { const q = crumbT, an = G.rotation.y + (i / 9 - .5) * 3; O.position.set(V.x + sin(an) * q * (.7 + i % 3 * .3), max(.09, V.y + (1.2 + i % 4 * .3) * q - 5 * q * q), V.z + cos(an) * q * (.7 + i % 3 * .3)); O.rotation.set(q * 9, i, 0); O.scale.setScalar((.7 + i % 3 * .4) * (1 - q)); O.updateMatrix(); crumbs.setMatrixAt(i, O.matrix); } crumbs.instanceMatrix.needsUpdate = true; }
  halo.visible = st === 'dizzy'; if (halo.visible) { B.head.localToWorld(halo.position.set(0, 1.28, .35)); halo.rotation.set(.12 * sin(T * 4), T * 4, .1 * cos(T * 4)); halo.scale.setScalar(max(.001, hump(.2, .5, 3.4, 3.9, T))); }
  trail.visible = st === 'tail'; if (trail.visible) { trail.position.set(G.position.x, .95, G.position.z); trail.rotation.z = -G.rotation.y + PI * .55; trail.material.opacity = .55 * hump(.4, .55, .9, 1.25, T); }
  if (st === 'drink' && T > .8 && T < 3.8 && (dv.rip -= dtp) < 0) { dv.rip = .34; V.copy(G.position).addScaledVector(f, 1.55); garden.lake.ripple(V.x, V.z, .55); }
  puddle.visible = false; if (puddle.visible) { puddle.position.copy(G.position).addScaledVector(f, 1.62).setY(.09); puddle.scale.setScalar(max(.001, 1.15 * hump(0, .3, 4, 4.5, T) * (1 + .02 * sin(T * 12)))); }
  rex.tongue.position.z = tz0 + (st === 'drink' ? .34 * hump(.7, .9, 3.6, 3.9, T) * (.6 + .4 * sin(T * 13)) : 0);
  tears.visible = st === 'cry'; if (tears.visible) { for (let i = 0; i < 16; i++) { const s = i % 2 ? 1 : -1, q = (T * 1.3 + i / 16) % 1; B.head.localToWorld(O.position.set(s * (.5 + q * .2), .42 - q * .2, .62 + q * .1)); O.position.y = max(.03, O.position.y - q * q * 1.1); O.rotation.set(0, 0, 0); O.scale.set(1, 1.5, 1).multiplyScalar(.055 * hump(.3, .6, 4, 4.4, T) * (1 - q * .3) + .0001); O.updateMatrix(); tears.setMatrixAt(i, O.matrix); } tears.instanceMatrix.needsUpdate = true; }
  puffs.visible = dustT < 1.3; if (puffs.visible) { const q = dustT / 1.3; puffs.children.forEach((p, i) => { const an = i / 14 * 2 * PI + sin(i * 7) * .3, r = .5 + dustS * (1 - (1 - q) ** 3) * (.7 + .4 * sin(i * 5) ** 2); p.position.set(dustAt.x + cos(an) * r, .1 + dustS * q * .3, dustAt.z + sin(an) * r); p.scale.setScalar(dustS * (.35 + q * 1.1)); p.material.opacity = .5 * (1 - q) ** 1.6 * min(1, q * 9); }); }
  ball.visible = st === 'play'; if (ball.visible) { const h = abs(sin(T * PI / .65 + PI / 2)); ball.position.copy(G.position).addScaledVector(f, .62); ball.position.y = 3.15 + .95 * h; ball.rotation.set(T * 4, T * 2, 0); }
  shower.visible = drops.visible = suds.visible = st === 'bath';
  if (st === 'bath') {
    const k = clamp(T / .5, 0, 1) * clamp((DUR.bath - T) / .5, 0, 1); shower.position.set(G.position.x, 3.55, G.position.z).addScaledVector(f, .2); shower.scale.setScalar(max(k, .001));
    seedArr.forEach(([a, b, c, d], i) => {
      const y = 3.3 - ((T * 2.2 + a) % 1) * 3.3; O.position.set(shower.position.x + (b - .5) * 1.5, y, shower.position.z + (c - .5) * 1.5); O.scale.setScalar(k + .001); O.updateMatrix(); drops.setMatrixAt(i, O.matrix);
      const q = (T * .28 + d) % 1, an = a * 6.28 + T * .6, r = .55 + b * .35; O.position.set(G.position.x + cos(an) * r, .2 + c * 1.6 + q * .7, G.position.z + sin(an) * r); O.scale.setScalar((.05 + d * .12) * sin(PI * q) * k + .001); O.updateMatrix(); suds.setMatrixAt(i, O.matrix);
    }); drops.instanceMatrix.needsUpdate = suds.instanceMatrix.needsUpdate = true;
  }
}

/* ---------- วนรอบ ---------- */
let lvl = 0, topV = 0, last = performance.now(), sec = 0, zz = 0, nag = 6, clock = 0;
const day = [new THREE.Color('#ffe6bd'), new THREE.Color('#8fa4ff')];
function step(dt) {
  clock += dt; posture(dt); if (ready() || T > 0) T += dt; dustT += dt; const t = clock;
  chasing(dt); watering(dt); tickle(dt); scared(dt); if (st in DUR && T > DUR[st] && !(st === 'run' && after === hideIn)) finish();
  if (queue.length && ((st === 'sleep' && T > 4) || (st === 'walk' && T > 3.2 && !after && !route.length) || st === 'idle')) { start(queue.shift()); ui(); }
  if (st === 'idle' && !window.dino?.hold) { wait -= dt; if (dv.exit) { dv.exit = false; dv.thirst = 80 + Math.random() * 70; if (atLake()) walkTo([new THREE.Vector3(.9, 0, -1)]); } else if (dish && wait < 1.5) perform('eat'); else if (wait < 0 && dv.plan?.length && !tour && !inCave()) { const k = dv.plan.shift(); dv.exit = !dv.plan.length; perform(k); } else if (wait < 0 && dv.thirst < 0 && !inCave() && !tour && !dish && S.energy > 25) { dv.thirst = 75 + Math.random() * 60; dv.plan = [pick(['soak', 'float', 'leaf']), 'dive']; if (Math.random() < .5) dv.plan.reverse(); perform('drink'); } else if (wait < 0 && hungry() && S.food <= mood() + 8) { if (++loopN % 2) circle(); else perform('beg'); } else if (wait < 0 && atLake() && !tour && !hungry() && Math.random() < .35) perform(pick(['soak', 'dive', 'float', 'leaf', 'leaf', 'dive', 'drink', 'look', 'curious', 'sit', 'happy'])); else if (wait < 0 && chase.cool < 0 && mood() > 35 && !inCave() && !tour) perform('chase'); else if (wait < 0 && Math.random() < .5) { const low = mood() < 30; perform(low ? feeling() : pick(['look', 'sit', 'run', 'turn', 'drink', 'curious', 'yawn', 'stern', 'roar', 'tail', 'look', ...(S.joy > 75 ? ['laugh', 'wink', 'jump', 'belly', 'hide'] : [])])); }
    else if (wait < 0) { const a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * 2.6; const p = new THREE.Vector3(cos(a) * r, 0, sin(a) * r); if (p.distanceTo(feedAt) < 1.3) p.sub(feedAt).setLength(1.3).add(feedAt); toBed = false; walkTo([p]); } }
  if (st === 'run' && !goal) { const a = Math.atan2(G.position.x, G.position.z) + 2 + Math.random(); goal = new THREE.Vector3(sin(a) * 2.7, 0, cos(a) * 2.7); }
  let wantV = 0; if ((st === 'walk' || st === 'run') && goal) { const run = st === 'run';
    flat.copy(goal).sub(G.position).setY(0); const d = flat.length();
    if (d < (run ? .5 : route.length ? .4 : .12)) { goal = route.shift() || null; if (goal) ; else if (after) { const f = after; after = null; f(); } else { if (!run) go('idle'); wait = hungry() ? .9 : 6 + Math.random() * 7; face = !hungry() && Math.random() < .7; } }
    else { let hd = Math.atan2(flat.x, flat.z); { const cx = FEED.x - G.position.x, cz = FEED.z - G.position.z, cd = Math.hypot(cx, cz), al = (cx * flat.x + cz * flat.z) / d, sd = (cx * flat.z - cz * flat.x) / d; if (hay && al > 0 && al < d && abs(sd) < 1.12 && cd < 2.6) hd = Math.atan2(cx, cz) - (sd >= 0 ? 1 : -1) * Math.asin(min(1, 1.2 / cd)); } const da = angTo(G.rotation.y, hd); G.rotation.y += clamp(da, -(run ? 4.5 : 2.6) * dt * stand(), (run ? 4.5 : 2.6) * dt * stand()); const v = stand() ** 2 * (run ? 2.5 : pace) * max(0, cos(da)) ** 2 * (route.length ? 1 : min(1, d * 2 + .3 + run)); wantV = v; }
  } else if (face && st !== 'tail' && st !== 'turn') { const da = angTo(G.rotation.y, inCave() ? CAVE.yaw : st === 'drink' ? Math.atan2(LK.x - G.position.x, LK.z - G.position.z) : st === 'eat' || st === 'beg' ? Math.atan2(FEED.x - G.position.x, FEED.z - G.position.z) : view.yaw - aim); G.rotation.y += clamp(da * 4, -2.4, 2.4) * dt; if (abs(da) < .02) face = false; }
  { const v0 = vel; vel += (wantV - vel) * (1 - exp(-dt * (wantV > vel ? 4.5 : 8))); if (vel < .004) vel = 0; acc += ((vel - v0) / dt - acc) * (1 - exp(-dt * 10)); const f = fwd(); G.position.x += f.x * vel * dt; G.position.z += f.z * vel * dt; { const q = far(FEED.x, FEED.z); if (hay && q < 1.14 && q > .01) { const k = min(1, dt * 9) * (1.14 - q) / q; G.position.x += (G.position.x - FEED.x) * k; G.position.z += (G.position.z - FEED.z) * k; } } prV = 4.4 + 3.6 * min(vel, 1) + 2.6 * max(0, vel - 1); if (st !== 'turn' && (gwT || gw > .05)) phase += dt * prV; }
  const y1 = G.rotation.y; yawV += (angTo(yaw0, y1) / dt - yawV) * (1 - exp(-dt * 9)); gj.step(dt, angTo(yaw0, y1), dv.on ? max(dv.v.length(), { hello: .9, roll: .8 }[dv.m] || 0) : vel, dv.on && dv.m === 'glide' ? .35 : 1); yaw0 = y1; if (st === 'tail') yawV *= .8; pose(t, dt); legs(dt); follow(dt); rest(); G.updateMatrixWorld(true); bf.update(dt, t); imprint(dt); props(t, dt);
  // ครีบหลังบอกอารมณ์: กางตอนดุหรือดีใจ ลู่ตอนเศร้าหรือหลับ แนบตัวตอนนอนหงาย
  { const q = clamp(W3.supine[0] * 1.6, 0, 1), up = ['roar', 'angry', 'stern', 'surprise', 'fright'].includes(st) ? 1.2 + .03 * sin(clock * 23) : ['happy', 'play', 'love', 'wink'].includes(st) ? 1.1 + .04 * sin(clock * 6) : ['sad', 'lonely', 'cry', 'sick', 'cower', 'sleep', 'doze'].includes(st) || hungry() ? .62 : 1 + .025 * sin(clock * 1.7); rex.fold.value += ((up + (.08 - up) * q) - rex.fold.value) * (1 - exp(-dt * (q > .1 ? 9 : 5))); }
  rex.dirt(st === 'bath' ? clamp(1 - S.clean / 100, 0, 1) * clamp(1 - T / 3.5, 0, 1) : S.clean < 60 ? (60 - S.clean) / 60 : 0);
  const e = 1 - exp(-dt * (dv.on ? 6 : atLake() ? 4.5 : 3)); chase.w += ((chase.on && chase.ph !== 'perch' ? 1 : 0) - chase.w) * (1 - exp(-dt * 1.8)); { view.lean += ((inCave() || toBed || S.sleep || chase.on || toBed ? 0 : .34 * hay * (1 - ease(1.2, 3.8, along(G.position.x, G.position.z)))) - view.lean) * (1 - exp(-dt * 1.5)); view.tx += (G.position.x + (FEED.x - G.position.x) * view.lean - view.tx) * e; view.tz += (G.position.z + (FEED.z - G.position.z) * view.lean - view.tz) * e; } view.ty += (1.25 + max(0, py) * .55 + (dv.on ? dv.p.y - .15 : max(lvl, -1) * .75) - view.ty) * (1 - exp(-dt * 7));
  const e2 = 1 - exp(-dt * 2.6), fw = (st === 'soak' ? 1.15 : .75) * W3.prone[0] - (st === 'float' ? .75 : 0) + (st === 'drink' ? .9 : st === 'swim' ? (dv.m === 'hello' ? .2 : dv.m === 'roll' ? .3 : dv.m === 'play' ? .1 : dv.m === 'turn' ? .3 : .8) : 0), pair = st === 'friend' && T < 8 ? 1 : 0; view.fw += (fw - view.fw) * e2; view.pair += (pair - view.pair) * e2;
  { const q = clamp((-sin(view.yaw) * AX.x - cos(view.yaw) * AX.z - .62) / .3, 0, 1) * (dv.on || atLake() || inCave() || toBed || S.sleep || view.top > .1 ? 0 : 1); dv.see += (q - dv.see) * (1 - exp(-dt * 3)); }   // หันกล้องไปทางบึง: ยกมุมขึ้น เลื่อนน้องไปข้าง ๆ ฉากหลังชัดขึ้น
  const f = fwd(), ox = f.x * view.fw + cos(view.yaw) * 1.07 * view.pair, oz = f.z * view.fw - sin(view.yaw) * 1.07 * view.pair, dist = view.dist * (1 + .42 * view.pair + .13 * chase.w + (dv.on ? .16 : 0) - .24 * dv.z);
  if (inCave() || toBed) { const d = angTo(CAVE.yaw, view.yaw); view.yaw -= (d - clamp(d, -.42, .42)) * (1 - exp(-dt * 2.4)); view.pitch += (min(view.pitch, .3) - view.pitch) * (1 - exp(-dt * 2.4)); }
  { const w = st === 'belly' && T > .15 && T < DUR.belly - .7 ? 1 : 0; topV += (4.6 * (w - view.top) - 4.3 * topV) * dt; view.top = clamp(view.top + topV * dt, 0, 1); }
  const tp = view.top * view.top * (3 - 2 * view.top), vy = view.yaw + angTo(view.yaw, G.rotation.y + .1) * tp, vp = view.pitch + .13 * dv.see * clamp(1.5 - view.pitch * 2, 0, 1) + dv.w * (.1 + .22 * dv.fl + (st === 'float' ? .2 * dv.fl : 0)) + (1.2 - view.pitch) * tp, vd = dist + (min(dist, 8.2) - dist) * tp, bfx = (bf.p.x - G.position.x) * .3 * chase.w, bfz = (bf.p.z - G.position.z) * .3 * chase.w, lkx = .42 * cos(view.yaw) * dv.see, lkz = -.42 * sin(view.yaw) * dv.see, tx0 = view.tx + ox + bfx + lkx + (G.position.x - f.x * .42 - view.tx - ox) * tp, tz0 = view.tz + oz + bfz + lkz + (G.position.z - f.z * .42 - view.tz - oz) * tp, ty = view.ty + (.45 - view.ty) * tp, sdx = Math.cos(vy), sdz = -Math.sin(vy), sd = (tx0 - G.position.x) * sdx + (tz0 - G.position.z) * sdz, sl = .055 * vd, sk = sl * Math.tanh(sd / sl) - sd, tx = tx0 + sdx * sk, tz = tz0 + sdz * sk; // น้องอยู่ในจอเสมอ
  const cp = cos(vp); lens.U.uN.value = dv.on ? 0 : max(dv.see, .6 * dv.w); cam.position.set(tx + sin(vy) * cp * vd, ty + sin(vp) * vd, tz + cos(vy) * cp * vd); if (dv.on) cam.position.y = clamp(cam.position.y, .7, TOP - .5); cam.lookAt(tx, ty, tz);
  night += ((st === 'sleep' && T > 0 ? 1 : 0) - night) * (1 - exp(-dt * 1.6)); garden.sky.night.value = night;
  sun.color.lerpColors(day[0], day[1], night); sun.intensity = 3.3 - night * 1.3; hemi.intensity = .62 + night * .1; rim.intensity = 1.7 - night * .9; fill.intensity = .75 - night * .55;
  const ne = .62 - night * .3; if (abs(ne - env) > .01) { env = ne; envMats(); }
  if (dv.on) { sun.color.set('#c4ffe6'); sun.intensity = 2.5; hemi.intensity = 1; hemi.color.set('#8fd6c4'); hemi.groundColor.set('#1c4038'); rim.intensity = 1.3; fill.intensity = .7; } else { hemi.color.set('#b9c8c2'); hemi.groundColor.set('#3d3425'); }
  sun.position.set(view.tx - 4.2 + 8 * night, dv.on ? view.ty + 9 : 9, view.tz + 2.6 + 2 * night); { const a = view.yaw; rim.position.set(view.tx - sin(a) * 6 + cos(a) * 5, 7, view.tz - cos(a) * 6 - sin(a) * 5); rim.target.position.set(view.tx, 1, view.tz); fill.position.set(view.tx + sin(a) * 8 + cos(a) * 2, 3.5, view.tz + cos(a) * 8 - sin(a) * 2); fill.target.position.set(view.tx, 1, view.tz); } sun.target.position.set(view.tx, dv.on ? view.ty - 1.2 : 0, view.tz);
  sounds(dt, t); garden.update(t, dt, cam, { x: view.tx, y: 0, z: view.tz }, dv.p);
  scene.updateMatrixWorld(); cam.updateMatrixWorld();
  if (sayT > 0) { sayT -= dt; const b = $('#bubble'), p = headPt(), w = b.offsetWidth; b.style.transform = `translate(${clamp(p.x - w / 2, 8, W - w - 8)}px,${max(96, p.y - 44)}px)`; if (sayT <= 0) b.hidden = true; }
  if (st === 'sleep' && T > .5 && (zz -= dt) < 0) { zz = 1.1; fx('z', 'z', headPt()); }
  if ((nag -= dt) < 0) { nag = 11; if ((st === 'idle' || st === 'walk') && mood() < 40) say(NEED[Object.keys(NEED).reduce((a, b) => S[b] < S[a] ? b : a)], 3); }
  dozeOff(dt); if ((sec += dt) > 1) { sec = 0; decay(); if (S.sleep && S.energy >= 100 && !nap.on) { if (!queue.length) { start('wake'); say('นอนเต็มอิ่ม!'); }; } save(); ui(); }
}
const draw = () => lens.render(scene, cam, cam.position.distanceTo(V.set(G.position.x, G.position.y + 1.2, G.position.z)), night);
let slow = 0;   // เครื่องช้า: ลดความละเอียดภาพลงให้ยังลื่น
R.setAnimationLoop(now => { const raw = now - last, dt = clamp(raw / 1000, .004, .05); last = now; slow = raw > 21 && raw < 70 ? slow + 1 : max(0, slow - 2); if (slow > 90 && R.getPixelRatio() > 1.05) { slow = 0; R.setPixelRatio(max(1, R.getPixelRatio() * .82)); } step(dt); draw(); });
addEventListener('pagehide', save); ui(); $('#load').classList.add('off'); intro(!S.seen);
if (location.hostname === 'localhost') window.dino = { rex, get hay() { return hay; }, B, nap, scare, startChase, gj, dv, garden, bf, chase, SNOUT, tk, soft3, fc, get route() { return route; }, inCave, feed, tap, get dish() { return dish; }, dbg: () => [gw, plant, vel, phase % 6.283, wtS()],  snd, CUES, POSES, DUR, perform, R, cam, scene, S, act, step, view, G, go, render: draw, lens, get st() { return st; }, get T() { return T; }, get q() { return queue; }, W3 };
