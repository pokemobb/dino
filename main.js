import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createRex } from './rex.js';
import { createGarden } from './garden.js';
import { createSound } from './sound.js';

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
const canvas = $('#c'), R = new THREE.WebGLRenderer({ canvas, antialias: true });
R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.12; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(36, 1, .1, 120);
scene.environment = new THREE.PMREMGenerator(R).fromScene(new RoomEnvironment()).texture;
const envMats = () => scene.traverse(o => { if (o.material?.isMeshStandardMaterial) o.material.envMapIntensity = env; });
let env = 1;
const sun = new THREE.DirectionalLight('#fff0d6', 3.1); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.normalBias = .03; sun.shadow.radius = 4;
Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 30 });
const hemi = new THREE.HemisphereLight('#b9c8c2', '#3d3425', .6); scene.add(sun, sun.target, hemi);
const garden = createGarden(scene), rex = createRex({ detail: .026 }); scene.add(rex.group);
const G = rex.group, B = rex.bones;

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
const puddle = new THREE.Group(); { const m = std('#5cc4dc', { roughness: .08 }); for (const [x, z, r] of [[0, 0, .5], [.38, .08, .28], [-.38, -.04, .3], [.1, .28, .3], [-.12, -.26, .27]]) { const d = add(new THREE.CylinderGeometry(r, r, .03, 32), m, puddle, x, 0, z); d.castShadow = false; } }
const tears = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 10), std('#7fd6f0', { roughness: .08 }), 16), puffs = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 10), std('#e8cf9e', { transparent: true, opacity: .75, roughness: 1 }), 14);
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
let dustT = 9, dustS = 1; const dustAt = new THREE.Vector3(), dust = s => { dustT = 0; dustS = s; dustAt.copy(G.position); };
envMats();

/* ---------- ปุ่ม: วงแหวนรอบปุ่ม = ค่าสถานะ ---------- */
const I = {
  food: '<path d="M20 8c5 0 8 4 7 9s-7 9-12 7-6-7-4-11 5-5 9-5Z" fill="#c9582f"/><path d="M11 21 6 26" stroke="#4a2412" stroke-width="3.4"/><circle cx="4.600" cy="24.600" r="2.400" fill="#4a2412"/><circle cx="7.400" cy="27.400" r="2.400" fill="#4a2412"/>',
  clean: '<path d="M16 3c5 7 9 11 9 16a9 9 0 0 1-18 0c0-5 4-9 9-16Z" fill="#38a9cc"/><path d="M11.500 19c0 3 1.600 4.700 4 5" stroke="#fff" stroke-width="2.400" fill="none"/>',
  joy: '<circle cx="16" cy="16" r="12" fill="#ffc93c"/><path d="M16 4c-5 7-5 17 0 24M16 4c5 7 5 17 0 24M4 16h24" stroke="#c93a14" stroke-width="2.400" fill="none"/>',
  energy: '<path d="M22 21A11.500 11.500 0 0 1 13 4a12 12 0 1 0 14 15 10 10 0 0 1-5 2Z" fill="#6b63b8"/>',
};
const ACT = [['food', 'ให้อาหาร', 'ความอิ่ม'], ['clean', 'อาบน้ำ', 'ความสะอาด'], ['joy', 'เล่น', 'ความสุข'], ['energy', 'นอน', 'พลังงาน']], btn = {};
for (const [k, l, w] of ACT) { const b = btn[k] = document.createElement('button'); b.innerHTML = `<div class="ring"><svg viewBox="0 0 32 32" stroke-linecap="round" aria-hidden="true">${I[k]}</svg></div><em>${l}</em>`; b.dataset.w = w; b.onclick = () => act(k); $('nav').append(b); }
function ui() {
  for (const b of $('#poses').children) b.classList.toggle('on', b.id === 'tour' ? tour : b.dataset.k === st);
  $('#name b').textContent = S.name; $('#name span').textContent = `ทีเร็กซ์ · อายุ ${Math.floor((Date.now() - S.born) / 864e5) + 1} วัน`;
  for (const [k, l] of ACT) { const b = btn[k], t = k === 'energy' && S.sleep ? 'ปลุก' : l; b.querySelector('.ring').style.setProperty('--v', S[k]); b.classList.toggle('low', S[k] < 30 && !busy()); b.setAttribute('aria-disabled', busy() && k !== 'energy' || (S.sleep && k !== 'energy')); b.querySelector('em').textContent = t; b.setAttribute('aria-label', `${t} ${b.dataset.w} ${Math.round(S[k])}%`); }
}
$('#name').onclick = () => { $('#rename').hidden = false; $('#nm').value = S.name; $('#nm').focus(); };
$('#rename').onsubmit = e => { e.preventDefault(); S.name = $('#nm').value.trim() || S.name; $('#rename').hidden = true; save(); ui(); };
let sayT = 0; const say = (t, s = 2.4) => { $('#bubble').textContent = t; $('#bubble').hidden = false; sayT = s; };
const fx = (cls, txt, at) => { const e = document.createElement('span'); e.className = cls; e.textContent = txt; e.style.left = at.x + (Math.random() - .5) * 60 + 'px'; e.style.top = at.y + 'px'; e.style.setProperty('--dx', (Math.random() - .3) * 70 + 'px'); $('#fx').append(e); setTimeout(() => e.remove(), 1700); };

/* ---------- พฤติกรรม ---------- */
let face = false, aim = .5, sheet = false, st = 'idle', T = 0, wait = 2.5, goal = null, phase = 0, next = null;
const DUR = { roar: 1.8, eat: 7.2, bath: 5, play: 5.2, drink: 4.6, look: 3.6, run: 6, jump: 1.7, land: 2.6, fall: 4.2, bite: 1.9, tail: 1.7, hurt: 2, dizzy: 4, wake: 4.2, sit: 5, laugh: 4, love: 4, cry: 4.5, sad: 4, wink: 1.6, hide: 7.4, curious: 3.6, surprise: 2.6, friend: 9, angry: 4, happy: 4, lonely: 5.5, sick: 7, yawn: 2.8, doze: 4.6, belly: 5, turn: 3 };
const CARE = ['eat', 'bath', 'play'], busy = () => CARE.includes(st);
const POSES = [['look', 'มองรอบ ๆ'], ['walk', 'เดิน'], ['run', 'วิ่ง'], ['jump', 'กระโดด'], ['land', 'ลงพื้น'], ['fall', 'ล้ม'], ['turn', 'หมุนตัว'], ['roar', 'คำราม'], ['bite', 'งับ'], ['tail', 'ฟาดหาง'], ['hurt', 'เจ็บ'], ['dizzy', 'เวียนหัว'], ['sit', 'นั่ง'], ['laugh', 'หัวเราะ'], ['wink', 'ขยิบตา'], ['love', 'รักเลย'], ['happy', 'ดีใจ'], ['angry', 'โกรธ'], ['lonely', 'เหงา'], ['sick', 'ป่วย'], ['sad', 'งอน'], ['cry', 'ร้องไห้'], ['belly', 'นอนหงาย'], ['hide', 'ซ่อนแอบ'], ['surprise', 'จ๊ะเอ๋'], ['curious', 'สงสัย'], ['friend', 'เล่นกับเพื่อน'], ['drink', 'กินน้ำ'], ['eat', 'กินเนื้อ'], ['bath', 'อาบน้ำ'], ['play', 'เล่นบอล'], ['yawn', 'หาว'], ['doze', 'สัปหงก'], ['sleep', 'หลับ'], ['wake', 'ตื่นนอน']];
const LINES = { roar: 'โฮกกก!', bite: 'งั่ม!', hurt: 'โอ๊ย!', dizzy: 'โลกหมุน…', laugh: 'ฮ่า ๆ ๆ', love: 'รักที่สุดเลย', cry: 'ฮือ…', sad: 'งอนแล้ว', fall: 'หวา!', wake: 'หาว… ตื่นแล้ว', belly: 'เกาพุงหน่อย', drink: 'สดชื่น!', wink: 'วิ้ง!', hide: 'หาเราไม่เจอหรอก', curious: 'อันนี้อะไรน้า', surprise: 'จ๊ะเอ๋!', friend: 'เพื่อนมาแล้ว!', yawn: 'ฮ้าาาว', angry: 'ฮึ่ม! โมโหแล้วนะ', happy: 'เย้! ดีใจจัง', lonely: 'ไม่มีใครเล่นด้วยเลย…', sick: 'ไม่สบายอะ… ฮัดชิ่ว' };
// อิริยาบถของแต่ละท่า: ยืน นั่ง คว่ำ หงาย (ไม่ระบุ = ยืน, any = ทำได้ทั้งยืนและนั่ง)
const POST = { lonely: 'sit', sick: 'sit', yawn: 'sit', doze: 'sit', sit: 'sit', dizzy: 'sit', laugh: 'sit', love: 'sit', cry: 'sit', wake: 'sit', belly: 'supine', sleep: 'prone', idle: 'any', look: 'any', wink: 'any', sad: 'any', hurt: 'any' };
const MUST = ['jump', 'land', 'fall', 'tail', 'turn', 'bite', 'eat', 'bath', 'play', 'hide', 'surprise', 'friend'];   // ท่าที่ต้องเล่นให้จบก่อนต่อท่าใหม่
let queue = [], tour = false;
function perform(k) {
  tour = false; if (MUST.includes(st)) { queue = [k]; return ui(); }
  queue = []; start(k); ui();
}
function start(k) {
  const need = { eat: 'food', bath: 'clean', play: 'joy' }[k];
  if (k === 'sleep') { S.sleep = true; } else S.sleep = false;
  goal = null; face = !['walk', 'run', 'turn'].includes(k); aim = { tail: 0, sit: .35, laugh: .35, wake: .35, eat: .45, love: .3, cry: .3, angry: .2, happy: .25, lonely: .35, sick: .3, belly: 1.1, sleep: .55, hide: .15, curious: -.6, friend: -.2, yawn: .45, doze: .45 }[k] ?? .6;
  if (k === 'walk') { goal = G.position.clone().setY(0); goal.multiplyScalar(goal.length() > .8 ? -2.2 / goal.length() : 0); if (goal.length() < 1) goal.set(2.2, 0, .5); }
  go(k); const line = LINES[k] || { food: 'หม่ำ ๆ', clean: 'ซู่ ๆ เย็นจัง', joy: 'เย้! เล่นบอล' }[need]; if (line) say(line);
}
for (const [k, l] of POSES) { const b = document.createElement('button'); b.textContent = l; b.onclick = () => perform(k); b.dataset.k = k; $('#poses').append(b); }
$('#more').onclick = () => { sheet = !sheet; $('#poses').hidden = !sheet; $('#more').setAttribute('aria-expanded', sheet); $('#more').textContent = sheet ? 'ปิด' : 'ท่าทาง'; };
{ const b = document.createElement('button'); b.textContent = '▶ เล่นทุกท่า'; b.id = 'tour'; $('#poses').prepend(b);
  b.onclick = () => { const L = ['look', 'walk', 'run', 'jump', 'land', 'roar', 'bite', 'tail', 'turn', 'drink', 'play', 'bath', 'hurt', 'fall', 'dizzy', 'cry', 'sad', 'curious', 'hide', 'surprise', 'friend', 'sit', 'eat', 'laugh', 'wink', 'love', 'happy', 'angry', 'lonely', 'sick', 'belly', 'yawn', 'doze', 'sleep', 'wake']; tour = true; queue = L; if (!MUST.includes(st)) start(queue.shift()); ui(); }; }
let spin0 = 0, hand = false; const go = s => { st = s; T = 0; spin0 = G.rotation.y; flags.clear(); hand = true; };
const flags = new Set(), once = (k, f) => { if (!flags.has(k)) { flags.add(k); f(); } };
if (S.sleep) st = 'sleep';
const flat = new THREE.Vector3(), fwd = () => new THREE.Vector3(sin(G.rotation.y), 0, cos(G.rotation.y));
/* ---------- เสียง: จังหวะของแต่ละท่า [วินาที, เสียง, ตัวเลือก] ---------- */
const snd = createSound(), every = (a, b, d, k, o) => { const L = []; for (let t = a; t <= b; t += d) L.push([t, k, o]); return L; }, soft = { gain: .5 };
const CUES = {
  roar: [[.12, 'roar', { gain: 1.1, far: .5 }]], bite: [[.08, 'growl', soft], [.58, 'snap'], [1.18, 'snap']], tail: [[.1, 'grunt'], [.38, 'whoosh', { gain: 1.2 }]],
  jump: [[.3, 'chirp1'], [.36, 'whoosh', soft], [1.12, 'thud', { gain: .7 }]], land: [[.4, 'whoosh', { gain: .7 }], [1.52, 'thud', { gain: 1.2, far: .4 }], [1.95, 'grunt']],
  fall: [[.08, 'yelp'], [1, 'thud', { gain: 1.1, far: .35 }], [1.35, 'grunt'], [2.9, 'grunt', soft]], hurt: [[.03, 'yelp'], [.75, 'whine', soft]], dizzy: [[.4, 'mrrp', { rate: .75 }], [1.7, 'whine', { gain: .5, rate: .8 }], [3, 'mrrp', { rate: .7, gain: .7 }]],
  eat: [[.2, 'sniff'], ...BITES.flatMap(q => [[q + .04, 'chomp'], [q + .22, 'chew']]), [5.05, 'gulp'], [5.6, 'joy']], drink: [...every(.85, 3.7, .34, 'lap'), [2.05, 'gulp', soft], [3.95, 'gulp'], [4.2, 'sigh', soft]],
  bath: [[.15, 'shower'], [1.1, 'chirp1', soft], [2.7, 'chirp', { gain: .7 }]], play: [...every(.02, 5, .65, 'ball'), [.35, 'chirp'], [2.3, 'joy'], [4.1, 'chirp']], look: [[.7, 'sniff'], [2.2, 'mrrp', soft]], sit: [[.35, 'thud', { gain: .25 }], [1.6, 'purr', soft]],
  laugh: [[.35, 'laugh'], [1.6, 'laugh', { rate: 1.06 }], [2.8, 'laugh', { gain: .7, rate: .95 }]], love: [[.3, 'purr'], [2.1, 'purr'], [1.5, 'chirp1', soft]], cry: [[.35, 'sob'], [1.55, 'sob', { rate: .94 }], [2.8, 'sob', { gain: .8, rate: .9 }]], sad: [[.35, 'snort', soft], [1.5, 'whine', { gain: .7, rate: .9 }]],
  wink: [[.25, 'chirp1']], belly: [[.4, 'purr'], [1.6, 'laugh', { gain: .8 }], [3.1, 'purr']], curious: [[.25, 'sniff'], [.7, 'mrrp'], [2.05, 'mrrp', { rate: 1.12 }]], surprise: [[.02, 'rustle'], [.08, 'yelp']],
  hide: [[.35, 'rustle'], [1.4, 'rustle', soft], [3.6, 'rustle', soft], [5.35, 'rustle', { gain: 1.2 }], [5.5, 'bark'], [6.3, 'laugh', { gain: .7 }]], friend: [[.7, 'chirp'], [1.5, 'pal'], [2.5, 'joy'], [3.5, 'pal'], [4.7, 'laugh'], [5.8, 'pal', { rate: 1.1 }], [6.7, 'joy'], ...every(2.4, 6.9, .9666, 'step', soft)],
  angry: [[.1, 'growl'], [.95, 'bark'], [1.75, 'snort'], [2.3, 'growl', { rate: 1.1 }], [3.2, 'snort'], ...every(.37, 3.4, .3696, 'thud', { gain: .33 })], happy: [[.25, 'joy'], [1.45, 'laugh', { gain: .8 }], [2.7, 'joy', { rate: 1.08 }], ...every(.604, 3.5, .604, 'step', soft)],
  lonely: [[.8, 'whine', { rate: .92 }], [2.95, 'sigh', { gain: 1.3 }], [3.9, 'whine', { gain: .6, rate: .85 }]], sick: [[1, 'sniff'], [2, 'whine', { gain: .5, rate: .8 }], [3.2, 'sniff'], [4.15, 'inhale'], [4.66, 'sneeze', { far: .35 }], [5.6, 'sniff']],
  yawn: [[.3, 'yawn']], doze: [[.3, 'snore', soft], [2.6, 'snore', { gain: .7 }]], wake: [[.4, 'yawn'], [3, 'chirp']],
};
let sSt = '', sT = 0, sPh = 0, sBr = 0, sIdle = 7;
function sounds(dt, t) {
  if (st !== sSt || T < sT) { sSt = st; sT = -1; } for (const [q, k, o] of CUES[st] || []) if (q > sT && q <= T) snd.play(k, o); sT = T;
  const p = Math.floor(phase / PI); if (p !== sPh) { sPh = p; if (st === 'walk') snd.play('step', { gain: .55 }); else if (st === 'run') snd.play('step', { gain: 1, rate: .9 }); else if (st === 'turn') snd.play('step', { gain: .4 }); }
  if (st === 'sleep' && T > .5) { const b = sin(t * 1.4 + PI / 2) > 0 ? 1 : 0; if (b !== sBr) { sBr = b; snd.play(b ? 'snore' : 'exhale', { gain: b ? .75 : 1 }); } }
  if (st === 'idle') { sIdle -= dt; if (sIdle < 0) { sIdle = 7 + Math.random() * 9; snd.play(mood() < 30 ? pick(['whine', 'sigh']) : pick(['sniff', 'grunt', 'mrrp', 'purr']), { gain: .4 }); } }
  snd.ambient(dt, night);
}
{ const b = $('#snd'), show = () => { b.classList.toggle('off', !!S.mute); b.setAttribute('aria-pressed', !S.mute); b.setAttribute('aria-label', S.mute ? 'เปิดเสียง' : 'ปิดเสียง'); snd.mute(!!S.mute); }; b.onclick = () => { S.mute = !S.mute; show(); save(); snd.play('tap'); }; show(); }
$('nav').addEventListener('click', () => snd.play('tap')); $('#dockup').addEventListener('click', () => snd.play('tap'));

function act(k) {
  decay();
  if (S.sleep && k !== 'energy') return say('คร่อก… ฟี้…');
  if (k !== 'energy' && S[k] > 97) return say({ food: 'อิ่มแล้วว', clean: 'ตัวหอมฟุ้งแล้ว', joy: 'ขอพักก่อนน้า' }[k]);
  if (k === 'energy' && !S.sleep) { perform('yawn'); queue.push('doze', 'sleep'); }   // ง่วง → หาว → สัปหงก → หลับ
  else perform({ food: 'eat', clean: 'bath', joy: pick(['play', 'play', 'hide', 'friend']), energy: 'wake' }[k]); save(); ui();
}

function finish() {
  if (st === 'eat') { S.food = min(100, S.food + 35); S.clean = max(5, S.clean - 4); }
  if (st === 'bath') S.clean = 100;
  if (['play', 'hide', 'friend'].includes(st)) { S.joy = min(100, S.joy + 35); S.energy = max(5, S.energy - 8); S.food = max(5, S.food - 5); }
  if (busy()) { if (!queue.length) say(pick(['ชอบที่สุดเลย', 'ขอบคุณน้า', 'แฮ่! มีความสุข'])); for (let i = 0; i < 5; i++) setTimeout(() => fx('h', '♥', headPt()), i * 130); go('idle'); wait = 3; if (!queue.length && !tour) queue.push('happy'); } else { if (st === 'drink') S.food = min(100, S.food + 3); if (st === 'tail' || st === 'turn') G.rotation.y = spin0; go('idle'); wait = 2 + Math.random() * 3; }
  if (queue.length) start(queue.shift()); else tour = false;
  save(); ui();
}
// ค่าไหนต่ำสุด แสดงอารมณ์นั้น: หิว→โกรธ, สกปรก→ป่วย, เหงา, เพลีย→หาว
const feeling = () => ({ food: pick(['angry', 'cry']), clean: 'sick', joy: pick(['lonely', 'sad']), energy: 'yawn' })[Object.keys(NEED).reduce((a, b) => S[b] < S[a] ? b : a)];
const mood = () => min(S.food, S.clean, S.joy, S.energy);
const NEED = { food: 'หิวแล้วอะ', clean: 'ตัวเหนียวจัง', joy: 'เหงา… เล่นด้วยกันไหม', energy: 'ง่วงนอนแล้ว' };

/* ---------- กล้อง + สัมผัส ---------- */
const view = { yaw: .55, pitch: .16, dist: 9.6, tx: 0, tz: 0, ty: 1.25, fw: 0, pair: 0 }; let W = 1, H = 1;
const fit = () => { W = canvas.clientWidth; H = canvas.clientHeight; R.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); };
R.setPixelRatio(min(devicePixelRatio, 2)); new ResizeObserver(fit).observe(canvas); fit();
const P = new Map(); let moved = 0, pinch = 0;
canvas.onpointerdown = e => { canvas.setPointerCapture(e.pointerId); P.set(e.pointerId, [e.clientX, e.clientY]); if (P.size === 1) moved = 0; pinch = 0; };
canvas.onpointermove = e => {
  const p = P.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; P.set(e.pointerId, [e.clientX, e.clientY]); moved += abs(dx) + abs(dy);
  if (P.size === 1) { view.yaw -= dx * .008; view.pitch = clamp(view.pitch + dy * .005, .03, 1.1); }
  else { const [a, b] = [...P.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) view.dist = clamp(view.dist * pinch / d, 5, 13); pinch = d; moved = 99; }
};
canvas.onpointerup = canvas.onpointercancel = e => { if (P.delete(e.pointerId) && !P.size && moved < 8 && e.type === 'pointerup') tap(e); };
canvas.onwheel = e => { e.preventDefault(); view.dist = clamp(view.dist * (1 + e.deltaY * .001), 5, 13); };
const ray = new THREE.Raycaster(), hits = [['head', 0, .45, .45, .75], ['hips', 0, .1, .1, .75], ['tail2', 0, 0, 0, .4]], V = new THREE.Vector3();
function tap(e) {
  const r = canvas.getBoundingClientRect(); ray.setFromCamera({ x: (e.clientX - r.left) / W * 2 - 1, y: 1 - (e.clientY - r.top) / H * 2 }, cam);
  if (hits.some(([b, x, y, z, q]) => ray.ray.distanceToPoint(B[b].localToWorld(V.set(x, y, z))) < q)) {
    if (S.sleep) return say('คร่อก… ฟี้…');
    if (MUST.includes(st)) return; perform(pick(['roar', 'laugh', 'wink', 'love', 'jump', 'belly'])); S.joy = min(100, S.joy + 1); fx('h', '♥', headPt()); return ui();
  }
  if (S.sleep || MUST.includes(st)) return;
  if (ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), V)) { V.y = 0; if (V.length() > 3) V.setLength(3); tour = false; queue = []; goal = V.clone(); go(V.distanceTo(G.position) > 2.6 ? 'run' : 'walk'); }
}
const proj = v => { v.project(cam); return { x: (v.x + 1) / 2 * W, y: (1 - v.y) / 2 * H }; };
const headPt = () => proj(B.head.localToWorld(new THREE.Vector3(0, 1.15, .35)));

/* ---------- ท่าทาง: ตั้งเป้าหมายแล้วไหลเข้าหา ---------- */
const cur = {}, tgt = {}; let jaw = .3, lid = 1, py = 0, night = S.sleep ? 1 : 0, blink = 3, gx = 0, gy = 0, stretch = 1;
const ease = (a, b, v) => { const k = clamp((v - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
const hump = (a, b, c, d, v) => ease(a, b, v) * (1 - ease(c, d, v));
let wink = 0, reach = 1, crumbT = 9;
const W3 = { sit: [0, 0], prone: [0, 0], supine: [0, 0] }; let target = 'stand', holdT = 0;
const stand = () => clamp(1 - W3.sit[0] - W3.prone[0] - W3.supine[0], 0, 1), wt = k => k === 'stand' ? stand() : W3[k][0];
const ready = () => { const p = POST[st] || 'stand'; return p === 'any' ? stand() + W3.sit[0] > .85 : wt(p) > .85; };
function posture(dt) {
  let p = POST[st] || 'stand', w = 6;
  if (st === 'fall' && T > .7) { p = T < 2.9 ? 'supine' : T < 3.5 ? 'sit' : 'stand'; if (T < 2) w = 9; }
  if (p === 'any') p = target === 'stand' ? 'stand' : 'sit';
  // จากยืนไปนอน (หรือกลับกัน) ต้องผ่านท่านั่งก่อน ยกเว้นตอนล้ม
  const low = q => q === 'prone' || q === 'supine', from = W3.prone[0] > .12 ? 'prone' : W3.supine[0] > .12 ? 'supine' : stand() > .35 ? 'stand' : 'sit';
  let go2 = p; if (!(st === 'fall' && T < 2) && from !== p && from !== 'sit' && (low(from) || low(p))) go2 = 'sit';
  target = p;
  for (const k in W3) { const v = W3[k], g = go2 === k ? 1 : 0, ac = w * w * (g - v[0]) - 2 * w * v[1]; v[1] += ac * dt; v[0] += v[1] * dt; }
}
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
  let j = .3 + .06 * sin(t * 2), l = 1, y = 0, sq = 1 + .012 * sin(t * 2.2), wk = 0, calm = 1, tilt = 0, smile = 0, shut = 0, blush = 0; reach = 1; gy = .05 * sin(t * .5); gx = .18 * sin(t * .6);
  const D = DUR[st] || 1, on = hump(0, .4, D - .4, D, T);
  // ท่าพื้นฐานที่ใช้ร่วมกัน
  const sit = k => { y -= .33 * k; a('hips', -.3 * k); a('chest', .1 * k); a('neck', .08 * k); both('thigh', -.92 * k, 0, .42 * k); both('shin', -.1 * k); both('foot', .05 * k); a('tail1', .32 * k); a('tail2', .12 * k); both('arm', .1 * k); };
  const prone = k => { y -= .43 * k; a('hips', 1.05 * k); a('chest', .22 * k); a('neck', .45 * k, -.12 * k); a('head', -1.42 * k, -.25 * k, .1 * k); both('thigh', -2.3 * k, 0, .38 * k); both('shin', .25 * k); both('foot', 1 * k); both('arm', -.75 * k, 0, .4 * k); a('tail1', -1.9 * k, -.72 * k, -.52 * k); a('tail2', -.72 * k, -.45 * k, -.42 * k); a('tail3', -.36 * k, -.48 * k, -.16 * k); };
  const supine = k => { y -= .3 * k; a('hips', -1.3 * k); a('tail1', -1.35 * k); a('tail2', -.45 * k); a('tail3', .1 * k); a('neck', .22 * k); a('head', .1 * k); both('thigh', -.5 * k, 0, .5 * k); both('arm', -.5 * k, 0, .5 * k); };
  const step = (amp, lean) => { const w = sin(phase); y += .1 * amp * abs(cos(phase)); a('hips', .04 + lean, .14 * w * amp, .1 * w * amp); a('chest', 0, -.12 * w * amp); a('head', -lean + .06 * sin(phase * 2), 0, -.1 * w * amp); a('tail1', -lean * .6, .2 * w * amp); a('tail2', 0, .2 * w * amp);
    for (const [s, L] of [[1, 'L'], [-1, 'R']]) { const q = s * w, lift = max(0, s * cos(phase)); a('thigh' + L, -.95 * q * amp - .35 * lift * amp - lean); a('shin' + L, .9 * lift * amp + .35 * max(0, -q) * amp); a('foot' + L, .7 * q * amp - .25 * lift * amp); a('arm' + L, .6 * q * amp - lean); } };

  sit(W3.sit[0]); prone(W3.prone[0]); supine(W3.supine[0]); calm = 1 - .5 * W3.sit[0] - .88 * W3.prone[0]; const up = stand() ** 2;
  if (st === 'walk') { step(.55 * up, 0); if (!goal) go('idle'); }
  else if (st === 'run') { step(up, .24 * up); j = .75; }
  else if (st === 'look') { const k = sin(T / D * 2 * PI); a('neck', 0, .4 * k); a('head', -.05, .5 * k, .12 * sin(T * 3)); a('chest', 0, .15 * k); gx = .35 * k; j = .15; }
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
  else if (st === 'drink') { const k = hump(.2, .8, D - .8, D - .1, T); a('hips', .62 * k); a('chest', .22 * k); a('neck', .5 * k); a('head', -.14 * k + .05 * sin(T * 9) * k); both('thigh', -.62 * k); y = -.02 * k; a('tail1', -.45 * k, .15 * sin(T * 4)); both('arm', -.6 * k); j = .3 - .06 * k; gy = -.15 * k; }
  else if (st === 'bath') { const k = sin(PI * T / D); a('hips', 0, .1 * sin(T * 15) * k); a('chest', 0, .12 * sin(T * 15 + 1) * k); a('head', -.25 * k, .2 * sin(T * 15 + 2) * k, .12 * sin(T * 4)); l = .02; j = .5; }
  else if (st === 'play') { const h = abs(sin(T * PI / .65)); y = .42 * h; sq = 1 - .09 * (1 - h) ** 4; a('head', -.28 + .2 * h); both('arm', -1 * h, 0, .5 * h); both('thigh', -.3 * h); both('shin', .5 * h); j = .85; gy = .3; }
  else if (st === 'sit') { a('head', 0, .2 * sin(T * 1.6)); both('foot', .16 * sin(T * 4)); }
  else if (st === 'laugh') { const q = sin(T * 17); a('chest', .05 * q * on); a('neck', -.22 * on); a('head', -.2 * on + .06 * q * on, .1 * sin(T * 3)); both('arm', -.4 * on + .08 * q, 0, -.2 * on); both('foot', .2 * sin(T * 9) * on); j = .75 + .25 * q; l = 1 - .95 * hump(.6, .8, 2.6, 2.9, T); }
  else if (st === 'love') { a('head', 0, 0, .17 * sin(T * 3) * on); a('chest', 0, 0, .08 * sin(T * 3) * on); both('arm', -.75 * on, 0, -.25 * on); l = 1 - .95 * hump(1.4, 1.6, 2.6, 2.8, T); for (let i = 1; i < 8; i++) if (T > i * .42) once(i, () => fx('h', '♥', headPt())); }
  else if (st === 'cry') { a('neck', .12 * on); a('head', .14 * on + .04 * sin(T * 19) * on, .08 * sin(T * 2)); both('arm', -.95 * on, 0, -.15 * on); l = 1 - .2 * on; tilt = -.8 * on; j = .3 + .22 * abs(sin(T * 6)); gy = .12; }
  else if (st === 'sad') { a('neck', .25 * on); a('head', .25 * on, .5 * on); a('chest', .1 * on); both('arm', .25 * on); a('tail1', .25 * on); a('tail2', .15 * on); l = 1 - .25 * on; j = .3 * (1 - on); shut = .9 * on; tilt = .55 * on; gx = -.3; gy = -.2; }
  else if (st === 'wink') { wk = hump(.2, .35, 1, 1.2, T); a('head', -.05, 0, .2 * on); a('hips', 0, 0, .05 * on); a('armL', -1 * on, 0, .4 * on); j = .55; }
  else if (st === 'belly') { a('hips', 0, 0, .13 * sin(T * 5) * on); both('thigh', .22 * sin(T * 8) * on); a('head', 0, .22 * sin(T * 3.4) * on); j = .55; l = 1 - .95 * hump(1.4, 1.6, 3.2, 3.5, T); }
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
  else if (st === 'curious') { const k = on; a('hips', .14 * k); both('thigh', -.14 * k); a('neck', .16 * k); a('head', -.16 * k, .16 * sin(T * 2) * k, .3 * sin(T * 1.75) * k); a('armL', -.7 * k); a('armR', -.35 * k); gy = -.12 * k; gx = .15; j = .22; if (T > .6) once('q', () => fx('m', '?', headPt())); if (T > 2) once('q2', () => fx('m', '?', headPt())); }
  else if (st === 'friend') { const m = hump(1.6, 2, 7, 7.6, T), h = max(0, sin(T * 6.5)) * m; y = .24 * h; a('head', -.1 * m, .28 * on, .1 * sin(T * 3.2) * m); both('arm', -.8 * h - .2 * m, 0, .45 * h); a('armL', -.5 * hump(2, 2.4, 3.6, 4, T)); both('thigh', -.2 * h); both('shin', .3 * h); j = .4 + .5 * m; wk = hump(4.6, 4.8, 5.4, 5.6, T); if (T > 4) once('f', () => fx('h', '♥', headPt())); }
  else if (st === 'sleep') { a('head', .025 * sin(t * 1.4), .12, .05); l = 0; j = .16; sq = 1 + .025 * sin(t * 1.4); }
  else if (st === 'wake') { const yw = hump(.3, .9, 1.7, 2.3, T); a('neck', -.2 * yw); a('head', -.25 * yw); both('arm', -1.1 * yw, 0, .9 * yw); j = .2 + yw; l = W3.prone[0] > .5 ? 0 : 1 - .9 * yw; if (T > 2.9) once('h', () => { for (let i = 0; i < 3; i++) setTimeout(() => fx('h', '♥', headPt()), i * 140); }); }
  if (st === 'idle' && mood() < 30) { a('neck', .22); a('head', .2); both('arm', .2); l = .55; j = .1; gy = -.25; }
  // ชีวิตชีวา: หายใจ หางแกว่ง
  a('chest', .02 * sin(t * 2.2) * calm); a('neck', .03 * sin(t * 1.3) * calm); a('head', .03 * sin(t * 1.7) * calm, .08 * sin(t * .7) * calm, .03 * sin(t * .9) * calm);
  for (let i = 1; i < 4; i++) a('tail' + i, 0, (.1 + i * .04) * sin(t * 1.9 - i * .7) * calm);
  for (const [s, L] of [[1, 'L'], [-1, 'R']]) { a('arm' + L, .08 * sin(t * 2.2 + s) * calm); a('fore' + L, -.1 + .08 * sin(t * 2.6) * calm); }
  blink -= dt; if (blink < 0) { l = 0; if (blink < -.12) blink = 1.8 + Math.random() * 3; }
  for (const k in B) B[k].rotation.set(flow(k + 0, tgt[k][0], dt), flow(k + 1, tgt[k][1], dt), flow(k + 2, tgt[k][2], dt));
  const ar = flow('reach', reach, dt); B.armL.scale.setScalar(ar); B.armR.scale.setScalar(ar); y = flow('y', y, dt); sq = flow('sq', sq, dt); j = flow('j', j, dt); tilt = flow('tilt', tilt, dt); smile = flow('smile', smile, dt); shut = clamp(flow('shut', shut, dt), 0, 1); blush = clamp(flow('blush', blush, dt), 0, 1); hand = false; rex.mood(tilt, smile); rex.blush(blush);
  jaw += (j - jaw) * (1 - exp(-dt * 18)); lid += (l - lid) * (1 - exp(-dt * (blink < 0 ? 45 : 16))); py = max(y, st === 'hide' ? -2 : -.5); wink += (wk - wink) * (1 - exp(-dt * 22)); stretch = sq;
  rex.jaw(max(jaw, 0), shut); rex.lid(lid, wink); rex.look(gx, gy); G.position.y = py; G.scale.set(1 / Math.sqrt(stretch), stretch, 1 / Math.sqrt(stretch));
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
  const f = fwd();
  meat.visible = st === 'eat' && T > .02 && T < DUR.eat - .15;
  if (meat.visible) {
    // กึ่งกลางสองมือ แล้วยื่นเข้าปากตอนกัด จบด้วยชูกระดูกมือเดียว
    const hl = B.foreL.localToWorld(new THREE.Vector3(-.07, -.03, .27)), hr = B.foreR.localToWorld(new THREE.Vector3(.07, -.03, .27)); let bite = 0, left = 1;
    for (const q of BITES) { bite += hump(q - .32, q, q + .1, q + .3, T); left -= .17 * ease(q, q + .15, T); } left *= 1 - ease(4.6, 5, T);
    const pos = hl.clone().add(hr).multiplyScalar(.5).addScaledVector(f, .36); pos.y += .04; pos.lerp(B.head.localToWorld(new THREE.Vector3(0, .06, 1.2)), .35 + .45 * bite); pos.y += (1 - ease(0, .6, T)) * 2.4;
    const k = ease(4.9, 5.5, T); meat.position.lerpVectors(pos, hl.clone().add(new THREE.Vector3(0, .3, 0)), k);
    Q1.setFromEuler(E1.set(.1 * sin(T * 5), G.rotation.y, .12, 'YXZ')); Q2.setFromEuler(E1.set(0, G.rotation.y, PI / 2 - .2 + .15 * sin(T * 9), 'YXZ')); meat.quaternion.slerpQuaternions(Q1, Q2, k);
    meat.scale.setScalar(max(.001, .82 * ease(0, .25, T) * (1 - ease(6.75, 7.05, T)))); flesh.scale.setScalar(max(.001, left)); flesh.visible = left > .03; flesh.rotation.x = T * .7;
  }
  // พุ่มไม้: โผล่จากพื้น สั่นตามการขยับ
  let bs = 0; if (st === 'hide') { bs = hump(0, .5, 6.4, 7.2, T); bush.position.copy(G.position).setY(0).addScaledVector(f, .12); bs *= 1 + .025 * sin(T * 22) * hump(.8, 1.2, 5.2, 5.7, T); }
  else if (st === 'surprise') { bs = .95 * hump(0, .3, 1.9, 2.5, T); bush.position.copy(G.position).setY(0).addScaledVector(f, -2.1); }
  else if (st === 'curious') { bs = .42 * hump(0, .4, 3, 3.5, T); bush.position.copy(G.position).setY(0).addScaledVector(f, 1.75); }
  else if (st === 'lonely') { bs = .6 * hump(.1, .8, 4.6, 5.4, T); bush.position.copy(G.position).setY(0).addScaledVector(N3.set(cos(view.yaw), 0, -sin(view.yaw)), 1.15).addScaledVector(f, -.9); }
  bush.visible = bs > .01; if (bush.visible) bush.scale.set(bs, bs * (st === 'hide' ? .7 : 1), bs);
  const ns = ease(.1, .9, W3.prone[0]); nest.visible = ns > .02; if (nest.visible) { nest.position.copy(G.position).setY(0).addScaledVector(f, .45); nest.scale.setScalar(ns); }
  puffT += dtp; breath.visible = puffT < 1.3; if (breath.visible) { const q = puffT / 1.3; B.head.localToWorld(breath.position.set(0, .1, 1.3)); breath.position.addScaledVector(f, .35 + q * .75); breath.position.y += q * .3; breath.scale.setScalar(sin(PI * min(1, q * .9 + .08)) * (1 + q * .7)); breath.rotation.y = G.rotation.y; }
  friend(f);
  const sk = st === 'sick' ? hump(0, .7, DUR.sick - .7, DUR.sick - .05, T) : 0; sick.visible = pad.visible = thermo.visible = sk > .01;
  if (sick.visible) { sick.position.copy(G.position).setY(0); sick.rotation.y = G.rotation.y; sick.scale.setScalar(max(.01, sk)); const bl = sick.userData.bl; bl.position.x = .006 * sin(T * 46); bl.position.y = (1 - sk) * 1.6; pad.scale.setScalar(max(.01, sk)); thermo.scale.setScalar(max(.01, sk * (1 - hump(4, 4.2, 5.3, 5.6, T)))); }
  fumes.forEach((q, i) => { const c = (T * .85 + i / 3) % 1, k = st === 'angry' ? hump(.2, .5, 3.3, 3.8, T) : 0; q.visible = k > .01; if (!q.visible) return; const s = i === 1 ? -1 : 1; B.head.localToWorld(q.position.set(s * (.72 + c * .6), .55 + c * .45 - (i === 2 ? .35 : 0), .35)); q.scale.setScalar(max(.01, sin(PI * min(1, c + .1)) * 1.25 * k)); q.rotation.y = view.yaw; });
  const pf = st === 'happy' ? hump(.1, .7, 3.3, 3.9, T) : 0; posies.visible = pf > .01; if (posies.visible) { posies.position.copy(G.position).setY(0); posies.rotation.y = view.yaw; posies.scale.setScalar(pf); posies.children.forEach((q, i) => { if (!q.isInstancedMesh) q.rotation.z = .1 * sin(T * 5 + i); }); }
  crumbT += dtp; crumbs.visible = crumbT < .8; if (crumbs.visible) { B.head.localToWorld(V.set(0, .05, 1.25)); for (let i = 0; i < 10; i++) { const q = crumbT, an = G.rotation.y + (i / 9 - .5) * 3; O.position.set(V.x + sin(an) * q * (.7 + i % 3 * .3), max(.03, V.y + (1.2 + i % 4 * .3) * q - 5 * q * q), V.z + cos(an) * q * (.7 + i % 3 * .3)); O.rotation.set(q * 9, i, 0); O.scale.setScalar((.7 + i % 3 * .4) * (1 - q)); O.updateMatrix(); crumbs.setMatrixAt(i, O.matrix); } crumbs.instanceMatrix.needsUpdate = true; }
  halo.visible = st === 'dizzy'; if (halo.visible) { B.head.localToWorld(halo.position.set(0, 1.28, .35)); halo.rotation.set(.12 * sin(T * 4), T * 4, .1 * cos(T * 4)); halo.scale.setScalar(max(.001, hump(.2, .5, 3.4, 3.9, T))); }
  trail.visible = st === 'tail'; if (trail.visible) { trail.position.set(G.position.x, .95, G.position.z); trail.rotation.z = -G.rotation.y + PI * .55; trail.material.opacity = .55 * hump(.4, .55, .9, 1.25, T); }
  puddle.visible = st === 'drink'; if (puddle.visible) { puddle.position.copy(G.position).addScaledVector(f, 1.62).setY(.02); puddle.scale.setScalar(max(.001, 1.15 * hump(0, .3, 4, 4.5, T) * (1 + .02 * sin(T * 12)))); }
  rex.tongue.position.z = tz0 + (st === 'drink' ? .34 * hump(.7, .9, 3.6, 3.9, T) * (.6 + .4 * sin(T * 13)) : 0);
  tears.visible = st === 'cry'; if (tears.visible) { for (let i = 0; i < 16; i++) { const s = i % 2 ? 1 : -1, q = (T * 1.3 + i / 16) % 1; B.head.localToWorld(O.position.set(s * (.5 + q * .2), .42 - q * .2, .62 + q * .1)); O.position.y = max(.03, O.position.y - q * q * 1.1); O.rotation.set(0, 0, 0); O.scale.set(1, 1.5, 1).multiplyScalar(.055 * hump(.3, .6, 4, 4.4, T) * (1 - q * .3) + .0001); O.updateMatrix(); tears.setMatrixAt(i, O.matrix); } tears.instanceMatrix.needsUpdate = true; }
  puffs.visible = dustT < .8; if (puffs.visible) { const q = dustT / .8; for (let i = 0; i < 14; i++) { const an = i / 14 * 2 * PI, r = .6 + dustS * (1 - (1 - q) ** 3) * .9; O.position.set(dustAt.x + cos(an) * r, .1 + q * .2, dustAt.z + sin(an) * r); O.scale.setScalar(.17 * dustS * sin(PI * min(1, q + .15)) * (.7 + .3 * sin(i * 5)) + .001); O.updateMatrix(); puffs.setMatrixAt(i, O.matrix); } puffs.instanceMatrix.needsUpdate = true; }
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
const angTo = (a, b) => Math.atan2(sin(b - a), cos(b - a));
let last = performance.now(), sec = 0, zz = 0, nag = 6, clock = 0;
const day = [new THREE.Color('#f3ead2'), new THREE.Color('#8fa4ff')];
function step(dt) {
  clock += dt; posture(dt); if (ready() || T > 0) T += dt; dustT += dt; const t = clock;
  if (st in DUR && T > DUR[st]) finish();
  if (queue.length && ((st === 'sleep' && T > 4) || (st === 'walk' && T > 3.2) || st === 'idle')) { start(queue.shift()); ui(); }
  if (st === 'idle') { wait -= dt; if (wait < 0 && Math.random() < .5) { const low = mood() < 30; perform(low ? feeling() : pick(['look', 'sit', 'laugh', 'wink', 'jump', 'run', 'turn', 'belly', 'drink', 'curious', 'hide', 'yawn'])); }
    else if (wait < 0) { const a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * 2.6; goal = new THREE.Vector3(cos(a) * r, 0, sin(a) * r); go('walk'); } }
  if (st === 'run' && !goal) { const a = Math.atan2(G.position.x, G.position.z) + 2 + Math.random(); goal = new THREE.Vector3(sin(a) * 2.7, 0, cos(a) * 2.7); }
  if ((st === 'walk' || st === 'run') && goal) { const run = st === 'run';
    flat.copy(goal).sub(G.position).setY(0); const d = flat.length();
    if (d < (run ? .5 : .12)) { goal = null; if (!run) go('idle'); wait = 2.5 + Math.random() * 4; face = Math.random() < .7; }
    else { const da = angTo(G.rotation.y, Math.atan2(flat.x, flat.z)); G.rotation.y += clamp(da, -(run ? 4.5 : 2.6) * dt * stand(), (run ? 4.5 : 2.6) * dt * stand()); const v = stand() ** 2 * (run ? 2.5 : .95) * max(0, cos(da)) ** 2 * min(1, d * 2 + .3 + run); const f = fwd(); G.position.x += f.x * v * dt; G.position.z += f.z * v * dt; phase += dt * stand() * (4 + v * (run ? 3.4 : 4.2)); }
  } else if (face && st !== 'tail' && st !== 'turn') { const da = angTo(G.rotation.y, view.yaw - aim); G.rotation.y += clamp(da * 4, -2.4, 2.4) * dt; if (abs(da) < .02) face = false; }
  pose(t, dt); G.updateMatrixWorld(true); props(t, dt);
  rex.dirt(st === 'bath' ? clamp(1 - S.clean / 100, 0, 1) * clamp(1 - T / 3.5, 0, 1) : S.clean < 60 ? (60 - S.clean) / 60 : 0);
  const e = 1 - exp(-dt * 3); view.tx += (G.position.x - view.tx) * e; view.tz += (G.position.z - view.tz) * e; view.ty += (1.25 + max(0, py) * .55 - view.ty) * (1 - exp(-dt * 7));
  const e2 = 1 - exp(-dt * 2.6), fw = .75 * W3.prone[0] + (st === 'drink' ? .55 : 0), pair = st === 'friend' && T < 8 ? 1 : 0; view.fw += (fw - view.fw) * e2; view.pair += (pair - view.pair) * e2;
  const f = fwd(), ox = f.x * view.fw + cos(view.yaw) * 1.07 * view.pair, oz = f.z * view.fw - sin(view.yaw) * 1.07 * view.pair, dist = view.dist * (1 + .42 * view.pair);
  const cp = cos(view.pitch); cam.position.set(view.tx + ox + sin(view.yaw) * cp * dist, view.ty + sin(view.pitch) * dist, view.tz + oz + cos(view.yaw) * cp * dist); cam.lookAt(view.tx + ox, view.ty, view.tz + oz);
  night += ((st === 'sleep' && T > 0 ? 1 : 0) - night) * (1 - exp(-dt * 1.6)); garden.sky.night.value = night;
  sun.color.lerpColors(day[0], day[1], night); sun.intensity = 2.7 - night * .6; hemi.intensity = .6 + night * .15;
  const ne = .62 - night * .3; if (abs(ne - env) > .01) { env = ne; envMats(); }
  sun.position.set(view.tx + 4, 9, view.tz + 5); sun.target.position.set(view.tx, 0, view.tz);
  sounds(dt, t); garden.update(t, dt, cam, { x: view.tx, y: 0, z: view.tz });
  scene.updateMatrixWorld(); cam.updateMatrixWorld();
  if (sayT > 0) { sayT -= dt; const b = $('#bubble'), p = headPt(), w = b.offsetWidth; b.style.transform = `translate(${clamp(p.x - w / 2, 8, W - w - 8)}px,${max(96, p.y - 44)}px)`; if (sayT <= 0) b.hidden = true; }
  if (st === 'sleep' && T > .5 && (zz -= dt) < 0) { zz = 1.1; fx('z', 'z', headPt()); }
  if ((nag -= dt) < 0) { nag = 11; if ((st === 'idle' || st === 'walk') && mood() < 40) say(NEED[Object.keys(NEED).reduce((a, b) => S[b] < S[a] ? b : a)], 3); }
  if ((sec += dt) > 1) { sec = 0; decay(); if (S.sleep && S.energy >= 100) { if (!queue.length) { start('wake'); say('นอนเต็มอิ่ม!'); }; } save(); ui(); }
}
let slow = 0;   // เครื่องช้า: ลดความละเอียดภาพลงให้ยังลื่น
R.setAnimationLoop(now => { const raw = now - last, dt = min(.05, raw / 1000); last = now; slow = raw > 21 && raw < 70 ? slow + 1 : max(0, slow - 2); if (slow > 90 && R.getPixelRatio() > 1.3) { slow = 0; R.setPixelRatio(R.getPixelRatio() * .82); } step(dt); R.render(scene, cam); });
addEventListener('pagehide', save); ui(); $('#load').classList.add('off'); setTimeout(() => say(`หวัดดี! เราชื่อ${S.name}`, 3), 500);
if (location.hostname === 'localhost') window.dino = { snd, CUES, POSES, DUR, perform, R, cam, scene, S, act, step, view, G, go, render: () => R.render(scene, cam), get st() { return st; }, get T() { return T; }, get q() { return queue; }, W3 };
