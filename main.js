import { createLurker } from './lurker.js?v=1798137955';
import { createGiant } from './giant.js?v=1798137955';
import * as THREE from 'three';
import { FORM } from './tri-move.js?v=1798137955';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createRex } from './rex.js?v=1798137955';
import { createGarden } from './garden.js?v=1798137955';
import { CAVE, FEED, toCave, fromCave, inside, around, loopAt, loopNear } from './home.js?v=1798137955';
import { createLens } from './post.js?v=1798137955';
import { createFlow, createGlide } from './flow.js?v=1798137955';
import { createSoft } from './soft.js?v=1798137955';
import { createTrip, tripAt, tripS, place, LEN, HEAD, poolSpec, FALL, POND } from './trip.js?v=1798137955';
import { PH } from './photo.js?v=1798137955';
import { LK, AX, shoreQ, along, lakePt, footY, nearLake, moveLake, GATES, RISE } from './lake.js?v=1798137955';
import { RIDE, rise, riv, slideZ, slideY, SLE, DOCK, LANDS } from './links.js?v=1798137955';
import { caustic, wet, TOP } from './under.js?v=1798137955';
import { createJoints } from './fishjoint.js?v=1798137955';
import { createButterfly } from './butterfly.js?v=1798137955';
import { createSound } from './sound.js?v=1798137955';
import { createBuddy, createRoller } from './buddy.js?v=1798137955';
import { createPal } from './fah-pal.js?v=1798137955';
import { TRIO, AFTER, FCALL } from './fah-talk.js?v=1798137955';
import { createEvents } from './events.js?v=1798137955';
import { TOPICS, RECALL, NOANS, GREET, RPS, RIDDLE, RIDL, HAND, DANCE, STORY, ACT as LACT } from './asks.js?v=1798137955';
import { ASKS, PLAY, POKE, DAY, DAILY, DEED, CHATS, REPLY, SOLO } from './talk.js?v=1798137955';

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
const AWAY = Date.now() - S.t; decay();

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
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(42, 1, .1, 1000);
scene.environment = new THREE.PMREMGenerator(R).fromScene(new RoomEnvironment()).texture;
const envMats = () => scene.traverse(o => { if (o.material?.isMeshStandardMaterial) o.material.envMapIntensity = env; });
let env = 1;
const sun = new THREE.DirectionalLight('#fff0d6', 3.1); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.normalBias = .03; sun.shadow.radius = 4;
Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 36 });
const SDV = new THREE.Vector3(), DAYC = new THREE.Color('#fffaf2'); const hemi = new THREE.HemisphereLight('#b9c8c2', '#3d3425', .6); const rim = new THREE.DirectionalLight('#ffcf8c', 1.6), fill = new THREE.DirectionalLight('#eef2f6', .55), lens = createLens(R); scene.add(sun, sun.target, hemi, rim, rim.target, fill, fill.target);
const soft3 = createSoft(R), garden = await createGarden(scene, soft3), rex = createRex({ detail: .026 }); scene.add(rex.group);
const G = rex.group, B = rex.bones, rollR = createRoller(G, -1, .55, [['spine', .16], ['chest', .18], ['neck', .1], ['neck2', .1], ['head', .1]].filter(q => rex.bones[q[0]]).map(([n, w]) => [rex.bones[n], w]), rex.tail.slice(0, 5).map(q => [rex.bones[q.n], .2])); rex.group.traverse(o => { if (o.isSkinnedMesh) for (const m of [].concat(o.material)) if (!m.userData.wet) { m.userData.wet = 1; wet(m); } });

const buddy = createBuddy(scene, rex); buddy.g.traverse(o => { if (o.isMesh) for (const m of [].concat(o.material)) if (m.isMeshStandardMaterial && !m.userData.wet) { m.userData.wet = 1; const k = m.customProgramCacheKey(); wet(m); m.customProgramCacheKey = () => 'wet' + k; } });   // เพื่อนไทรเซราทอปส์
const fah = createPal(scene, buddy); fah.g.traverse(o => { if (o.isMesh) for (const m of [].concat(o.material)) if (m.isMeshStandardMaterial && !m.userData.wet) { m.userData.wet = 1; const k = m.customProgramCacheKey(); wet(m); m.customProgramCacheKey = () => 'wetf' + k; } });   // น้องฟ้า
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
// ผลไม้มื้อกลางวัน กองเล็ก ๆ กินไปหมดทีละลูก
const fruits = new THREE.Group(); { const G0 = new THREE.SphereGeometry(1, 30, 22), leaf = std('#4f7a2c'), stem = std('#5b4128');
  const skin = (a, b, c) => { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const x = cv.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, a); g.addColorStop(.45, b); g.addColorStop(1, c); x.fillStyle = g; x.fillRect(0, 0, 128, 128); for (let i = 0; i < 260; i++) { x.fillStyle = i % 3 ? '#fff3c81c' : '#3a120020'; x.beginPath(); x.ellipse(Math.random() * 128, Math.random() * 128, .6 + Math.random() * 1.6, .6 + Math.random() * 7, 0, 0, 7); x.fill(); } const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshStandardMaterial({ map: t, roughness: .36 }); };
  const apple = skin('#a8b04a', '#b3271c', '#8c1712'), mango = skin('#d9772a', '#e6a52c', '#b9a83a'), plum = skin('#5a2f5e', '#4a1f45', '#6b2c4c'), guava = skin('#8fae4a', '#a5bd58', '#7f9c40');
  for (const [m, x, y, z, k, sy, sz] of [[apple, -.3, -.17, .1, .2, .92, 1], [mango, .05, -.18, .24, .19, .95, 1.3], [guava, .36, -.18, .05, .19, 1.04, 1], [plum, -.06, -.23, -.2, .14, .95, 1], [apple, .1, .1, .02, .19, .92, 1], [plum, .3, -.23, -.27, .14, .95, 1], [mango, -.38, -.19, -.26, .18, .95, 1.3]]) { const f = new THREE.Group(); f.position.set(x, y, z); f.rotation.set(.15 * x, x * 9, .5 * z); const o = add(G0, m, f); o.scale.set(k, k * sy, k * sz); add(new THREE.CylinderGeometry(.008, .012, .1, 6), stem, f, 0, k * sy + .02, 0).rotation.z = .3; if (m !== plum) { const l = add(G0, leaf, f, .06, k * sy + .05, 0); l.scale.set(.075, .008, .035); l.rotation.z = .35; } fruits.add(f); }
  meat.add(fruits); fruits.visible = false; }
let fruity = false; const dress = () => { for (const o of meat.children) if (o !== flesh) o.visible = o === fruits ? fruity : !fruity; };
const BITES = [1.45, 3.05, 4.65, 6.2], TUP = [.95, .55, .4], EB = [.62, .14, .12, -.06], crumbs = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.035, 1), std('#8f3a22'), 10);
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
const ACT = [['food', 'อาหาร', 'ความอิ่ม'], ['energy', 'นอน', 'พลังงาน']], btn = {};
for (const [k, l, w] of ACT) { const b = btn[k] = document.createElement('button'); b.innerHTML = `<div class="ring"><svg viewBox="0 0 32 32" stroke-linecap="round" aria-hidden="true">${I[k]}</svg></div><em>${l}</em>`; b.dataset.w = w; b.onclick = () => act(k); $('#swim').before(b); }
function ui() {
  { const w = wet2(), b = $('#swim'); if (b.dataset.w !== '' + w) { b.dataset.w = w; b.querySelector('em').textContent = w ? 'ขึ้นบก' : 'ลงน้ำ'; b.classList.toggle('up', w); } }
  $('#name b').textContent = S.name; $('#name span').textContent = `ทีเร็กซ์ · อายุ ${Math.floor((Date.now() - S.born) / 864e5) + 1} วัน`;
  for (const [k, l] of ACT) { const b = btn[k], t = k === 'energy' && S.sleep ? 'ปลุก' : l; b.querySelector('.ring').style.setProperty('--v', S[k]); b.classList.toggle('low', S[k] < 30 && !busy()); b.setAttribute('aria-disabled', busy() && k !== 'energy' || (S.sleep && k !== 'energy')); b.querySelector('em').textContent = t; b.setAttribute('aria-label', `${t} ${b.dataset.w} ${Math.round(S[k])}%`); }
}
const wet2 = () => dv.on || ['soak', 'float', 'dive', 'emerge'].includes(st) || inWater() || !!dv.go;
// ลงน้ำด้วยกัน: แช่ก่อน แล้วลอยเล่น ใกล้จบค่อยชวนกันดำ
function wade(first = 'soak') { dv.deep = true; dv.plan = first === 'float' ? [] : ['float']; dv.face = 4; perform(first); if (first === 'float') dv.exit = true; }
$('#swim').onclick = () => { if (TR.ph) return;
  day.stop(); tour = false; queue = []; snd.play('tap'); if (chase.on) endChase();
  if (!wet2()) { dv.exit = false; if (S.sleep) S.sleep = false; dv.go = true; say('ไปแช่น้ำกัน!'); snd.play('t_woohoo'); wade(); return ui(); }
  dv.exit = true; dv.plan = []; dv.go = dv.deep = false; if (talk.on && !talk.free) { talk.on = false; talk.q = []; } if (st !== 'swim') together([['r', 'ขึ้นบกกันเถอะเขียว!', 'play', 'smile'], ['t', 'ไปสิ! รอผมด้วยนะ', 'yeah', 'excited']]);
  if (st === 'swim') dv.rise = true; else if (st === 'dive') dv.quick = true; else if (st === 'soak' || st === 'float') T = max(T, DUR[st] - .12); else if (st !== 'emerge') { route = []; goal = null; const w = inWater(); walkTo([w ? LAND.clone() : new THREE.Vector3(.9, 0, -1)], w ? () => start('shake') : null, 1.1); }
  ui();
};
// สีของน้อง: ชุดสำเร็จ 12 สี หรือผสมเองทีละส่วน จำไว้ในเครื่อง
const DYES = [['ส้ม', '#b8642a', '#542113', '#cfae7c'], ['แดง', '#9c3526', '#31100f', '#cf9f74', '#d8a02c'], ['ชมพู', '#c07482', '#6a2b3c', '#e2c6b0', '#5f8f9a'], ['ม่วง', '#76568f', '#33203f', '#cdb6b4', '#8fae3a'], ['ฟ้า', '#3f7391', '#16303f', '#c9c3ae', '#d9a63a'], ['มิ้นต์', '#5f9f86', '#1f4a45', '#d6cfae', '#c98a2a'], ['เขียว', '#5f7f35', '#26381a', '#cbb983', '#c98a2a'], ['ทราย', '#c0963f', '#5a3a17', '#ddc893', '#6f8f3a'], ['น้ำตาล', '#6a412a', '#27140c', '#b9936a', '#c98a2a'], ['เทา', '#77756e', '#2e2d2c', '#c2b9a5', '#c98a2a'], ['ดำ', '#3a3b42', '#111217', '#8a8478', '#d03a22'], ['ขาว', '#c9bfae', '#8a7a68', '#e0d6c4', '#b8564c']];
const TDYES = [['เขียว', '#706639', '#97793e', '#b9a06c', '#7d4a1a'], ['มะนาว', '#7d8a32', '#c2b04a', '#d0c48a', '#8a5a1a'], ['มิ้นต์', '#5f9f86', '#c6c07e', '#d6cfae', '#c98a2a'], ['ฟ้า', '#4a7d98', '#b9b98c', '#cfc8b2', '#c98a2a'], ['คราม', '#46527f', '#9a8fb8', '#c2bccb', '#d9a63a'], ['ม่วง', '#76568f', '#c29ab0', '#d2bcba', '#8fae3a'], ['ชมพู', '#bd7683', '#e3b39c', '#e6cdb8', '#5f8f9a'], ['แดง', '#94402f', '#d19150', '#cfa57a', '#d8a02c'], ['ทราย', '#b8924a', '#7a5527', '#dcc893', '#6f8f3a'], ['น้ำตาล', '#6a4a30', '#b28a55', '#bd9a70', '#c98a2a'], ['เทา', '#77756e', '#b5aa90', '#c6bda8', '#c98a2a'], ['ขาว', '#c9bfae', '#8f7c66', '#e0d6c4', '#b8564c']];
const FDYES = [['ฟ้า', '#647f8a', '#22343f', '#dccfae', '#d98a1e'], ['คราม', '#4d5f94', '#1b2242', '#cfcbd2', '#d9a63a'], ['มิ้นต์', '#6fa28a', '#234a42', '#e2d8b6', '#c9771c'], ['เขียว', '#6c8a45', '#28391a', '#d8cf9c', '#c98a2a'], ['ม่วง', '#8a7698', '#3b2a4b', '#e0cfbd', '#d79a2a'], ['ชมพู', '#c58793', '#6d3142', '#ecd6c4', '#5f8f9a'], ['แดง', '#9a4638', '#35130f', '#dcb48e', '#d8a02c'], ['ส้ม', '#bd7440', '#552612', '#e0c493', '#8a5a1a'], ['ทราย', '#bd9d5c', '#5e421d', '#e6d8ae', '#6f8f3a'], ['น้ำตาล', '#76503a', '#2c1910', '#cda981', '#c98a2a'], ['เทา', '#7f8080', '#2f3133', '#cfc9ba', '#c98a2a'], ['ขาว', '#cdc8bd', '#7c7a7a', '#e9e2d3', '#b8564c']];
// สีของทั้งสามตัว: เลือกตัวจากแท็บ ชุดสีและช่องผสมใช้ร่วมกัน
const EYE0 = '#c07a1c'; let dyeT = 0; const curDye = () => dyeT === 2 ? S.fah || FDYES[0].slice(1) : dyeT ? S.tri || TDYES[0].slice(1) : S.skin || DYES[0].slice(1), setDye = q => { if (dyeT === 2) S.fah = q; else if (dyeT) S.tri = q; else S.skin = q; };
const BIGB = { o: null }, dye = () => { { const [b, d, c, e] = S.skin || DYES[0].slice(1); for (const o of [rex, BIGB.o]) o?.dye({ base: b, dark: d, cream: c, eye: e }); } { const [base, spot, cream, eye] = S.tri || TDYES[0].slice(1); buddy.tri.dye({ base, spot, cream, eye, pat: S.pat || 0 }); } { const [base, dark, cream, eye] = S.fah || FDYES[0].slice(1); fah.x.dye({ base, dark, cream, eye }); }
  const q = curDye(), [b, d, c, e] = q, L = [DYES, TDYES, FDYES][dyeT]; for (const [k, v] of [['mb', b], ['md', d], ['mc', c], ['me', e || EYE0]]) $('#' + k).value = v; [...$('#sw').children].forEach((o, i) => o.setAttribute('aria-pressed', L[i].slice(1).join() === q.filter(Boolean).join())); [...$('#pat').children].forEach((o, i) => o.setAttribute('aria-pressed', i === (S.pat || 0))); };
const dyeTab = v => { dyeT = v; $('#wr').textContent = S.name; $('#wr').setAttribute('aria-selected', !v); $('#wt').setAttribute('aria-selected', v === 1); $('#wf').setAttribute('aria-selected', v === 2); $('#pat').hidden = v !== 1; $('#sw').replaceChildren(...[DYES, TDYES, FDYES][v].map(([n, b, d, c, e]) => { const o = document.createElement('button'), i = document.createElement('i'); i.style.cssText = `--b:${b};--d:${d};--c:${c}`; o.append(i, n); o.onclick = () => { setDye(e ? [b, d, c, e] : [b, d, c]); dye(); save(); snd.play('t_wink', { gain: .7, rate: [1, .78, 1.24][v] }); if (v === 2) fah.act('happy'); else if (v) buddy.play('prance', 'laugh', 2.4); }; return o; })); dye(); };
$('#wr').onclick = () => dyeTab(0); $('#wt').onclick = () => dyeTab(1); $('#wf').onclick = () => dyeTab(2); [...$('#pat').children].forEach((o, i) => o.onclick = () => { S.pat = i; dye(); save(); snd.play('t_wink', { gain: .7, rate: .78 }); });
['mb', 'md', 'mc', 'me'].forEach((k, i) => { const o = $('#' + k); o.oninput = () => { const q = [...curDye()]; q[i] = o.value; setDye(q); dye(); }; o.onchange = save; });
const openDye = v => { $('#dye').hidden = !v; $('#dyeb').setAttribute('aria-expanded', v); $('nav').classList.toggle('away', v); }; $('#dyeshut').onclick = () => openDye(false); $('#dyeb').onclick = () => { $('#rename').hidden = true; openDye($('#dye').hidden); snd.play('tap'); if (!$('#dye').hidden) $('#wr').textContent = S.name; if (!$('#dye').hidden && S.sleep) { start('wake'); ui(); } }; dyeTab(0);
$('#name').onclick = () => { openDye(false); $('#rename').hidden = false; $('#nm').value = S.name; };
$('#rename').onsubmit = e => { e.preventDefault(); S.name = $('#nm').value.trim() || S.name; $('#rename').hidden = true; save(); ui(); };
let sayT = 0; const say = (t, s = 2.4) => { $('#bubble').textContent = t; $('#bubble').hidden = false; sayT = s; };
const fx = (cls, txt, at) => { const e = document.createElement('span'); e.className = cls; e.textContent = txt; e.style.left = at.x + (Math.random() - .5) * 60 + 'px'; e.style.top = at.y + 'px'; e.style.setProperty('--dx', (Math.random() - .3) * 70 + 'px'); $('#fx').append(e); setTimeout(() => e.remove(), 1700); };

/* ---------- พฤติกรรม ---------- */
let face = false, aim = .5, st = 'idle', T = 0, wait = 2.5, goal = null, phase = 0, next = null;
const DUR = { stern: 5.5, roar: 1.8, eat: 9.8, bath: 5, play: 5.2, drink: 4.6, look: 3.6, run: 6, jump: 1.7, land: 2.6, fall: 4.2, bite: 1.9, tail: 1.7, hurt: 2, dizzy: 4, wake: 4.2, beg: 5.2, sit: 5, laugh: 4, love: 4, cry: 4.5, sad: 4, wink: 1.6, hide: 7.4, curious: 3.6, surprise: 2.6, friend: 9, angry: 4, happy: 4, lonely: 5.5, sick: 7, yawn: 2.8, doze: 4.6, belly: 9, turn: 3, soak: 17, float: 68, emerge: 1.5, shake: 1.9, fright: 3.5, cower: 25 };
const CARE = ['eat', 'bath', 'play'], busy = () => CARE.includes(st);
const POSES = [['look', 'มองรอบ ๆ'], ['walk', 'เดิน'], ['run', 'วิ่ง'], ['chase', 'ไล่ผีเสื้อ'], ['tag', 'ไล่จับกับน้อง'], ['jump', 'กระโดด'], ['land', 'ลงพื้น'], ['fall', 'ล้ม'], ['turn', 'หมุนตัว'], ['roar', 'คำราม'], ['bite', 'งับ'], ['tail', 'ฟาดหาง'], ['hurt', 'เจ็บ'], ['dizzy', 'เวียนหัว'], ['sit', 'นั่ง'], ['laugh', 'หัวเราะ'], ['wink', 'ขยิบตา'], ['love', 'รักเลย'], ['happy', 'ดีใจ'], ['stern', 'เคร่งขรึม'], ['angry', 'โกรธ'], ['lonely', 'เหงา'], ['sick', 'ป่วย'], ['beg', 'หิว'], ['sad', 'งอน'], ['cry', 'ร้องไห้'], ['belly', 'เกาพุง'], ['hide', 'ซ่อนแอบ'], ['surprise', 'จ๊ะเอ๋'], ['soak', 'แช่น้ำ'], ['float', 'ลอยตัว'], ['dive', 'ดำน้ำ'], ['curious', 'สงสัย'], ['friend', 'เล่นกับน้อง'], ['drink', 'กินน้ำ'], ['eat', 'กินเนื้อ'], ['bath', 'อาบน้ำ'], ['play', 'เล่นบอล'], ['yawn', 'หาว'], ['doze', 'สัปหงก'], ['sleep', 'หลับ'], ['wake', 'ตื่นนอน']];
const LINES = { beg: 'หิวแล้วอะ…', roar: 'โฮกกก!', bite: 'งั่ม!', hurt: 'โอ๊ย!', dizzy: 'โลกหมุน…', laugh: 'ฮ่า ๆ ๆ', love: 'รักที่สุดเลย', cry: 'ฮือ…', sad: 'งอนแล้ว', fall: 'หวา!', wake: 'หาว… ตื่นแล้ว', belly: 'เกาพุงหน่อย', drink: 'สดชื่น!', wink: 'วิ้ง!', hide: 'หาพี่ไม่เจอหรอก!', curious: 'อันนี้อะไรน้า', surprise: 'จ๊ะเอ๋!', friend: 'น้องมาแล้ว!', yawn: 'ฮ้าาาว', angry: 'ฮึ่ม! โมโหแล้วนะ', happy: 'เย้! ดีใจจัง', lonely: 'ไม่มีใครเล่นด้วยเลย…', sick: 'ไม่สบายอะ… ฮัดชิ่ว' };
// อิริยาบถของแต่ละท่า: ยืน นั่ง คว่ำ หงาย (ไม่ระบุ = ยืน, any = ทำได้ทั้งยืนและนั่ง)
const POST = { fright: 'any', lonely: 'sit', sick: 'sit', yawn: 'sit', doze: 'sit', sit: 'sit', dizzy: 'sit', laugh: 'sit', love: 'sit', cry: 'sit', wake: 'sit', belly: 'supine', float: 'supine', sleep: 'prone', idle: 'any', look: 'any', wink: 'any', sad: 'any', hurt: 'any' };
const MUST = ['jump', 'land', 'fall', 'tail', 'turn', 'bite', 'eat', 'bath', 'play', 'hide', 'surprise', 'friend', 'dive', 'swim', 'emerge', 'shake'];   // ท่าที่ต้องเล่นให้จบก่อนต่อท่าใหม่
let queue = [], tour = false;
// ผีเสื้อ
const ev = createEvents({ scene }), bf = createButterfly(scene), chase = { on: false, ph: '', t: 0, n: 0, dir: 1, land: 0, leap: 0, gone: 0, bit: false, w: 0, cool: 25 + Math.random() * 20 }, PERCH = new THREE.Vector3(), t0 = () => clock;
// จุดบนสันจมูก หาจากผิวจริงของตัว
const SNOUT = (() => { let g = null; rex.group.traverse(o => { if (o.isSkinnedMesh && (!g || o.geometry.attributes.position.count > g.attributes.position.count)) g = o.geometry; }); const p = g.attributes.position, c = rex.rest.head; let zm = -9, y = -9; for (let i = 0; i < p.count; i++) if (abs(p.getX(i)) < .08 && p.getY(i) > c[1]) zm = max(zm, p.getZ(i)); const z = zm - .16; for (let i = 0; i < p.count; i++) if (abs(p.getX(i)) < .05 && abs(p.getZ(i) - z) < .04) y = max(y, p.getY(i)); return [0, y - c[1], z - c[2]]; })();
function perform(k) { if (boss.on) return;
  tour = false; if (MUST.includes(st)) { queue = [k]; return ui(); }
  queue = []; start(k); ui();
}
// ที่ประจำ: ปากถ้ำ ก้นถ้ำ ที่นอน และจุดยืนกิน
const spot3 = (lz, lx = 0) => fromCave(lx, lz), MOUTH = spot3(3.1), DEEP = spot3(-1.15, -.5), BED = spot3(-.4, -.86), NEST = spot3(.08, -.68), feedAt = new THREE.Vector3(FEED.x, 0, FEED.z);
let route = [], after = null, pace = .95, dish = false, dishT = 9, loopN = 0, toBed = false;
const far = (x, z) => Math.hypot(G.position.x - x, G.position.z - z), inCave = () => { const [a, b] = toCave(G.position.x, G.position.z); return abs(a) < 2.2 && b < 2.7 && b > -2.9; };
const atBed = () => far(BED.x, BED.z) < .5 && abs(angTo(G.rotation.y, CAVE.yaw)) < .7, hungry = () => S.food < 35;
// บึง
const LAND = lakePt(1.24), GATE = [new THREE.Vector3(AX.x * 3.2, 0, AX.z * 3.2), new THREE.Vector3(AX.x * 4.6, 0, AX.z * 4.6)], dv = { on: false, f: 0, sw: 0, up: false, len: 24, p: new THREE.Vector3(), v: new THREE.Vector3(), to: new THREE.Vector3(), t: 0, bub: 0, pit: 0, w: 0, thirst: 14 + Math.random() * 10, rip: 0, see: 0, z: 0, y0: 0, dir: 1, m: 'happy', mt: 0, mi: 0, roll: 0, rv: 0, fl: 0, fy: 0, ph: 0 };
const atLake = () => nearLake(G.position.x, G.position.z), inWater = () => footY(G.position.x, G.position.z) < LK.wl - .04;
// จุดในน้ำที่น้องส้มแช่อยู่หรือกำลังเดินลงไป (ให้เขียวตามลงน้ำ)
const wadeTo = () => { if (st === 'soak' || st === 'dive') return G.position; if (st !== 'walk') return null; const e = route.length ? route[route.length - 1] : goal; return e && shoreQ(e.x, e.z) < .95 ? e : null; };
function walkTo(pts, then = null, v = .95) { const e = pts[pts.length - 1], far2 = nearLake(e.x, e.z); route = [...(inCave() && !toBed ? [MOUTH.clone()] : []), ...(atLake() ? [] : around(G.position.x, G.position.z)), ...(far2 && !atLake() ? GATE.map(q => q.clone()) : !far2 && atLake() ? [...(inWater() ? [LAND.clone()] : []), GATE[1].clone(), GATE[0].clone()] : []), ...pts]; goal = route.shift(); after = then; pace = v; go('walk'); }
// วางอาหารบนกองหญ้า แล้วน้องเดินมากิน (หลับอยู่ก็ตื่นก่อน)
function feed() { if (boss.on) return;
  if (st === 'eat' || dish) return; if (S.food > 97) return say('อิ่มแล้วว'); setMeal(); dish = true; dishT = 0; snd.play('rustle'); setTimeout(() => snd.play('thud', { gain: .35 }), 380);
  if (S.sleep) { tour = false; start('wake'); queue = ['eat']; } else if (hay < .6 && st === 'idle' && far(FEED.x, FEED.z) > 1.1 && far(meal.r.x, meal.r.z) < .35) wait = 2.3; else perform('eat'); ui();
}
// กองหญ้าโผล่เฉพาะตอนหิวหรือมีอาหาร กินอิ่มแล้วยุบหาย (ไม่โผล่ทับตัวน้อง)
// มื้ออาหาร: เนื้อวางพื้นข้างกองหญ้า น้องส้มอยู่ฝั่งเนื้อ เขียวอี๋อยู่ฝั่งหญ้า
const meal = { sg: 1, r: new THREE.Vector3(), m: new THREE.Vector3(), t: new THREE.Vector3(), ate: 0, on: false, idle: 0, done: false }, HAYBITES = 3, REACH = 1.42, TREACH = 1.95;
function setMeal() {
  meal.on = true; meal.done = false; meal.idle = 0; buddy.grazed = 0;   // กองใหม่ เขียวเริ่มนับคำใหม่
  const y = view.yaw, q = buddy.g.position, sg = meal.sg = (q.x - G.position.x) * cos(y) - (q.z - G.position.z) * sin(y) >= 0 ? 1 : -1, at = (v, r, b) => v.set(FEED.x + cos(y) * r * sg + sin(y) * b, 0, FEED.z - sin(y) * r * sg + cos(y) * b);
  at(meal.m, -1.12, .12); const a = y + .62 * sg; meal.r.set(meal.m.x - sin(a) * REACH, 0, meal.m.z - cos(a) * REACH); at(meal.t, TREACH * .86, -TREACH * .5);
}
let hay = hungry() ? 1 : 0, hayHold = 0; const pile = garden.home.pile;
function hayStack(dt) {
  if (meal.on) { if (!buddy.dining && !inCave() && !toBed && scare.t <= 0) meal.idle += dt; if (buddy.grazed >= HAYBITES && buddy.chewed || meal.idle > 60 || S.sleep && meal.idle > 12) { meal.on = false; hayHold = 0; if (buddy.grazed >= HAYBITES) { meal.done = true; if (!S.sleep && !talk.on) voice('t', pick(['อิ่มแล้ว!', 'หมดแล้ว อร่อยจัง', 'กินเกลี้ยงเลย!']), 'nice', 1.8); buddy.mv.setFace('smile'); } } }
  if (hay <= 0) meal.done = false;
  const eatish = dish || st === 'eat' || st === 'beg' || meal.on, want = hungry() && !day.on || eatish; hayHold = want ? 2.2 : day.on ? 0 : hayHold - dt; const up = !meal.done && (want || hay > 0 && hayHold > 0), q = far(FEED.x, FEED.z);
  if (up && hay < 1 && (hay > 0 || (['idle', 'walk', 'eat', 'beg', 'sleep'].includes(st) && q > (eatish ? 1.02 : 1.2)))) { if (!hay) { snd.play('rustle', { gain: .7 }); if (!eatish && hungry() && !S.sleep && $('#start').hidden) say(LINES.beg); } hay = min(1, hay + dt * 1.9); } else if (!up && hay > 0) hay = max(0, hay - dt * 1.1);
  meal.ate += ((meal.on ? .94 * min(1, buddy.grazed / HAYBITES) : hay > .02 ? meal.ate : 0) - meal.ate) * (1 - exp(-dt * 5)); pile.visible = hay > 0; const e = hay * hay * (3 - 2 * hay), k = e + .09 * sin(PI * hay) * hay; { const w = (.55 + .45 * e) * (1 - .3 * meal.ate); pile.scale.set(w, max(.001, k * (1 - meal.ate)), w); } if (dish && hay < .6) dishT = 0;
}
function circle() { const a = Math.atan2(G.position.x - FEED.x, G.position.z - FEED.z), d = loopN % 4 < 2 ? 1 : -1; walkTo(Array.from({ length: 10 }, (_, i) => new THREE.Vector3(FEED.x + sin(a + d * (i + .6) * .7) * 1.62, 0, FEED.z + cos(a + d * (i + .6) * .7) * 1.62)), null, .72); }
function start(k) {
  route = []; after = null; pace = .95; toBed = false; if (chase.on && k !== 'chase') endChase(); if (tag.on) endTag();
  if ((k === 'sleep' || k === 'doze') && !atBed()) { toBed = true; S.sleep = false; return walkTo([...(inCave() ? [] : [MOUTH.clone()]), DEEP.clone(), BED.clone()], () => start(k)); }
  if (k === 'drink' && !(atLake() && abs(shoreQ(G.position.x, G.position.z) - 1.07) < .06)) { S.sleep = false; return walkTo([LAND.clone(), lakePt(1.07)], () => { start(k); face = true; }, 1.5); }
  if (k === 'soak') { S.sleep = false; return walkTo([...(atLake() ? [] : [LAND.clone()]), lakePt(.52, .1)], () => { go('soak'); face = true; ui(); }, atLake() ? .8 : 1.5); }
  if (k === 'float') { S.sleep = false; return walkTo([...(atLake() ? [] : [LAND.clone()]), lakePt(.5, -.6)], () => { go('float'); ui(); }, atLake() ? .85 : 1.5); }
  if (k === 'dive' && !buddy.afloat && !hid.ph && !dv.wf) { dv.wf = 1; return start('soak'); }   // เขียวยังอยู่บนบก: ลงไปแช่รอก่อน แล้วค่อยดำพร้อมกัน
  if (k === 'dive') { S.sleep = false; return walkTo([...(atLake() ? [] : [LAND.clone()]), lakePt(.42)], () => { go('dive'); dv.f = 0; ui(); }, atLake() ? .85 : 1.5); }
  if (k !== 'walk' && k !== 'shake' && inWater()) { S.sleep = false; return walkTo([LAND.clone()], () => start(k), 1); }
  if (k === 'tag' && meal.on && !dish && st !== 'eat') return say('รอเขียวกินก่อนนะ!');
  if (k === 'tag' && hay) { say('ขอกินก่อนน้า!'); return start(dish ? 'eat' : 'beg'); }
  if ((k === 'chase' || k === 'tag') && atLake()) return walkTo([new THREE.Vector3(.9, 0, -1)], () => start(k), 1.4);
  if (k === 'eat') { if (!dish) { setMeal(); dish = true; dishT = 0; } if (far(meal.r.x, meal.r.z) > .22) { S.sleep = false; return walkTo([meal.r.clone()], () => start('eat'), 1.5); } }
  if (k === 'beg' && (far(FEED.x, FEED.z) > 1.5 || far(FEED.x, FEED.z) < 1.02)) { S.sleep = false; const a = view.yaw - .45; return walkTo([new THREE.Vector3(FEED.x - sin(a) * 1.24, 0, FEED.z - cos(a) * 1.24)], () => start(k), .8); }
  if (k === 'belly' && hay && !inCave()) { const a = view.yaw - .2, near = q => Math.hypot(G.position.x + sin(a) * q - FEED.x, G.position.z + cos(a) * q - FEED.z); if (near(-1.3) < 1.45 || near(.75) < 1.15) { S.sleep = false; return walkTo([new THREE.Vector3(1, 0, -1)], () => start(k), 1.15); } }
  if (['drink', 'curious', 'hide', 'surprise', 'friend', 'fall', 'tail', 'turn', 'sick', 'lonely', 'bath'].includes(k) && hay && !inCave() && far(FEED.x, FEED.z) < 2.3) { S.sleep = false; return walkTo([new THREE.Vector3(1, 0, -1)], () => start(k), 1.15); }
  if (inCave() && !['sleep', 'doze', 'wake', 'yawn'].includes(k)) { S.sleep = false; return walkTo([new THREE.Vector3(.9, 0, -1)], k === 'walk' ? null : () => start(k)); }
  if (k === 'chase') return startChase(); if (k === 'tag') return startTag();
  const need = { eat: 'food', bath: 'clean', play: 'joy' }[k];
  if (k === 'sleep') { S.sleep = true; } else S.sleep = false;
  goal = null; face = !['walk', 'run', 'turn'].includes(k); aim = { stern: .3, tail: 0, sit: .35, laugh: .35, wake: .35, eat: .45, love: .3, cry: .3, angry: .2, happy: .25, lonely: .35, sick: .3, belly: .2, sleep: .55, hide: .15, curious: -.6, friend: -.2, yawn: .45, doze: .45 }[k] ?? .6;
  if (k === 'walk') { goal = G.position.clone().setY(0); goal.multiplyScalar(goal.length() > .8 ? -3.2 / goal.length() : 0); if (goal.length() < 1) goal.set(3.2, 0, .5); }
  go(k); const line = LINES[k] || { food: 'หม่ำ ๆ', clean: 'ซู่ ๆ เย็นจัง', joy: 'เย้! เล่นบอล' }[need]; if (line && !day.on && !TR.on) say(line); if (!day.on && !TR.on) reply(k);
}
// แตะนอกกล่องเพื่อปิด โดยไม่ให้การแตะครั้งนั้นไปสั่งน้อง
canvas.addEventListener('pointerdown', e => { if (!$('#rename').hidden) { $('#rename').hidden = true; e.stopImmediatePropagation(); } }, true);
function angTo(a, b) { return Math.atan2(sin(b - a), cos(b - a)); }
let spin0 = 0, hand = false; const go = s => { st = s; T = 0; spin0 = G.rotation.y; flags.clear(); hand = true; };
const flags = new Set(), once = (k, f) => { if (!flags.has(k)) { flags.add(k); f(); } };
S.sleep = true;   // ทุกครั้งที่เปิดเกม วันใหม่เริ่มตอนเช้าในถ้ำ
if (S.sleep) { st = 'sleep'; G.position.copy(BED); G.rotation.y = CAVE.yaw; const q = spot3(-.38, .72); buddy.place(q.x, q.z, CAVE.yaw); const f = spot3(1.15, .1); fah.place(f.x, f.z, CAVE.yaw); }
const flat = new THREE.Vector3(), fwd = () => new THREE.Vector3(sin(G.rotation.y), 0, cos(G.rotation.y));
/* ---------- เสียง: จังหวะของแต่ละท่า [วินาที, เสียง, ตัวเลือก] ---------- */
const snd = createSound(), every = (a, b, d, k, o) => { const L = []; for (let t = a; t <= b; t += d) L.push([t, k, o]); return L; }, soft = { gain: .5 };
const CUES = {
  spot: [[.4, 'sniff'], [.75, 'chirp1', { gain: .6 }]],
  beg: [[.5, 'sniff'], [1.35, 'growl', { gain: .22, rate: 1.5 }], [2.65, 'whine', { gain: .7 }]],
  roar: [[.12, 'roar', { gain: 1.1, far: .5 }]], bite: [[.08, 'growl', soft], [.58, 'snap'], [1.18, 'snap']], stern: [[.7, 'growl', { gain: .4 }], [3.72, 'snort']], tail: [[.1, 'grunt'], [.38, 'whoosh', { gain: 1.2 }]],
  jump: [[.3, 'chirp1'], [.36, 'whoosh', soft], [1.12, 'thud', { gain: .7 }]], land: [[.4, 'whoosh', { gain: .7 }], [1.52, 'thud', { gain: 1.2, far: .4 }], [1.95, 'grunt']],
  fall: [[.08, 'yelp'], [1, 'thud', { gain: 1.1, far: .35 }], [1.35, 'grunt'], [2.9, 'grunt', soft]], hurt: [[.03, 'yelp'], [.75, 'whine', soft]], dizzy: [[.4, 'mrrp', { rate: .75 }], [1.7, 'whine', { gain: .5, rate: .8 }], [3, 'mrrp', { rate: .7, gain: .7 }]],
  eat: [[.2, 'sniff'], ...BITES.flatMap(q => [[q + .04, 'chomp'], [q + .22, 'chew']]), [7.75, 'gulp'], [8.2, 'burp', { gain: .55 }], [8.6, 'joy']], drink: [...every(.85, 3.7, .34, 'lap'), [2.05, 'gulp', soft], [3.95, 'gulp'], [4.2, 'sigh', soft]],
  bath: [[.15, 'shower'], [1.1, 'chirp1', soft], [2.7, 'chirp', { gain: .7 }]], play: [...every(.02, 5, .65, 'ball'), [.35, 'chirp'], [2.3, 'joy'], [4.1, 'chirp']], look: [[.7, 'sniff'], [2.2, 'mrrp', soft]], sit: [[.35, 'thud', { gain: .25 }], [1.6, 'purr', soft]],
  laugh: [[.35, 'laugh'], [1.6, 'laugh', { rate: 1.06 }], [2.8, 'laugh', { gain: .7, rate: .95 }]], love: [[.3, 'purr'], [2.1, 'purr'], [1.5, 'chirp1', soft]], cry: [[.35, 'sob'], [1.55, 'sob', { rate: .94 }], [2.8, 'sob', { gain: .8, rate: .9 }]], sad: [[.35, 'snort', soft], [1.5, 'whine', { gain: .7, rate: .9 }]],
  wink: [[.25, 'chirp1']], belly: [[.05, 'grunt', soft], [7.8, 'sigh', soft]], curious: [[.25, 'sniff'], [.7, 'mrrp'], [2.05, 'mrrp', { rate: 1.12 }]], surprise: [[.02, 'rustle'], [.08, 'yelp']],
  hide: [[.35, 'rustle'], [1.4, 'rustle', soft], [3.6, 'rustle', soft], [5.35, 'rustle', { gain: 1.2 }], [5.5, 'bark'], [6.3, 'laugh', { gain: .7 }]], friend: [[.7, 'chirp'], [1.5, 'pal'], [2.5, 'joy'], [3.5, 'pal'], [4.7, 'laugh'], [5.8, 'pal', { rate: 1.1 }], [6.7, 'joy'], ...every(2.4, 6.9, .9666, 'step', soft)],
  angry: [[.1, 'growl'], [.95, 'bark'], [1.75, 'snort'], [2.3, 'growl', { rate: 1.1 }], [3.2, 'snort'], ...every(.37, 3.4, .3696, 'thud', { gain: .33 })], happy: [[.25, 'joy'], [1.45, 'laugh', { gain: .8 }], [2.7, 'joy', { rate: 1.08 }], ...every(.604, 3.5, .604, 'step', soft)],
  lonely: [[.8, 'whine', { rate: .92 }], [2.95, 'sigh', { gain: 1.3 }], [3.9, 'whine', { gain: .6, rate: .85 }]], sick: [[1, 'sniff'], [2, 'whine', { gain: .5, rate: .8 }], [3.2, 'sniff'], [4.15, 'inhale'], [4.66, 'sneeze', { far: .35 }], [5.6, 'sniff']],
  cower: [[1.2, 'sniff'], [8.2, 'sniff']], yawn: [[.3, 'yawn']], doze: [[.3, 'snore', soft], [2.6, 'snore', { gain: .7 }]], wake: [[.4, 'yawn'], [3, 'chirp']],
};
// เสียงร้องแบบการ์ตูน: เก็บเสียงกระทบของจริงไว้ (ตุบ สวบ น้ำ บอล) แล้วแทนเสียงร้องเดิมทั้งหมด
const PHYS = new Set(['thud', 'whoosh', 'rustle', 'shower', 'ball', 'step', 'sniff', 'inhale', 'stomp']);
const TC = { spot: [[.4, 'curious']], walk: [[1.1, 'walk', { gain: .5 }]], look: [[.7, 'look']], sit: [[.6, 'hm', soft]], curious: [[.45, 'curious'], [2.1, 'hm', { gain: .6 }]], laugh: [[.35, 'laugh'], [1.55, 'laugh', { rate: 1.05 }], [2.75, 'lol', { gain: .7 }]], belly: [[.5, 'belly', { gain: .8 }]], happy: [[.25, 'happy'], [1.45, 'yeah'], [2.5, 'happy', { rate: 1.05 }]], love: [[.3, 'love'], [2, 'nice', { gain: .7 }]], wink: [[.2, 'wink']],
  play: [[.35, 'play'], [2.3, 'yeah'], [4.1, 'woohoo']], jump: [[.32, 'jump']], land: [[.35, 'down', { gain: .7 }], [1.75, 'uhh', { gain: .7 }]], hide: [[1.4, 'hide'], [3.6, 'hide', { gain: .7 }], [5.45, 'surprise']], surprise: [[.08, 'surprise']], friend: [[.7, 'friend'], [3, 'yeah'], [4.7, 'laugh'], [6.7, 'woohoo']], beg: [[.5, 'beg'], [2.7, 'beg', { rate: 1.05 }]],
  eat: [...BITES.flatMap(q => [[q + .04, 'munch'], [q + .24, 'munch', { gain: .7, rate: 1.12 }], [q + .44, 'munch', { gain: .5 }]]), [7.75, 'gulp'], [8.5, 'nice']], drink: [...every(.9, 3.6, .55, 'gulp', { gain: .7 }), [3.95, 'ah']], bath: [[.9, 'bath'], [2.9, 'lol', { gain: .8 }]], roar: [[.1, 'roar', { far: .35 }]], bite: [[.55, 'bite'], [1.15, 'bite']], angry: [[.2, 'angry'], [2.1, 'angry', { rate: 1.05 }]], stern: [[.7, 'stern'], [3.7, 'stern', { gain: .6 }]],
  hurt: [[.03, 'hurt']], fall: [[.2, 'fall']], dizzy: [[.4, 'dizzy'], [2.3, 'dizzy', { gain: .7 }]], cry: [[.35, 'cry'], [1.6, 'cry', { rate: .95 }], [2.9, 'cry', { gain: .8, rate: .9 }]], sad: [[.35, 'sad'], [2.2, 'uhh', { gain: .5, rate: .9 }]], lonely: [[.8, 'lonely'], [3.2, 'lonely', { gain: .8 }]], sick: [[2, 'uhh', { gain: .6, rate: .9 }], [4.6, 'sick']], cower: [[9.6, 'hm', { gain: .5 }]],
  yawn: [[.3, 'yawn']], doze: [[.3, 'snore', soft], [1.4, 'whist', soft], [2.6, 'snore', { gain: .7 }], [3.6, 'whist', soft]], wake: [[.4, 'yawn', { gain: .7 }], [2.8, 'wake']], dive: [[.3, 'swim', { gain: .8 }]] };
for (const k of new Set([...Object.keys(CUES), ...Object.keys(TC)])) CUES[k] = [...(CUES[k] || []).filter(c => PHYS.has(c[1])), ...(TC[k] || []).map(c => [c[0], 't_' + c[1], c[2]])];
snd.heard = () => { if (!TR.on) scare.wait = .6; }; snd.stir = () => { if (!TR.on && !S.sleep && !dv.on) scare.t = 3.2; };   // ได้ยินคำรามก็หนี ได้ยินเสียงบุกป่าก็ทำหน้าหวั่น ๆ
let rawr = 0, sSt = '', sT = 0, sPh = 0, sBr = 0, sIdle = 7;
function sounds(dt, t) {
  if (st !== sSt || T < sT) { sSt = st; sT = -1; } for (const [q, k, o] of CUES[st] || []) if (q > sT && q <= T) snd.play(k, o); sT = T;
  // เสียงฝีเท้าตอนเดินและวิ่งดังตอนเท้าแตะพื้นจริง ดู tread() ใน imprint
  const p = Math.floor(phase / PI); if (p !== sPh) { sPh = p; if (gw < .4) ; else if (lvl < -.06 && !dv.on && dv.fl < .02 && vel > .2) { const L = p & 1 ? 'R' : 'L'; B['foot' + L].getWorldPosition(IP); tread(L); } else if (st === 'turn' && vel < .2) snd.play('step', { gain: .4 }); }
  if (st === 'sleep' && T > .5) { const b = sin(t * 1.4 + PI / 2) > 0 ? 1 : 0; if (b !== sBr) { sBr = b; snd.play(b ? 't_snore' : 't_whist', { gain: b ? .6 : .4 }); } }
  if (st === 'idle') { sIdle -= dt; if (sIdle < 0) { sIdle = 7 + Math.random() * 9; snd.play(mood() < 30 ? 't_lonely' : pick(['sniff', 't_hm', 't_aha', 't_look']), { gain: .45 }); } }
  // เขียวคำราม: เสียงดังตอนปากอ้าจริง
  { const j = buddy.mv.out.jaw, w = buddy.mv.now === 'roar' || buddy.mv.now === 'bellow'; if (w && !rawr && j > 1.35 && !dv.on && $('#start').hidden) { rawr = 1; const q = buddy.g.position; snd.play('bellow', { gain: .85, pan: clamp(((q.x - view.ax) * cos(view.yaw) - (q.z - view.az) * sin(view.yaw)) / 5, -.6, .6), far: .35 }); } else if (!w || j < .95) rawr = 0; }
  snd.ambient(dt, night); snd.under(dv.on); snd.scene(TR.on ? TR.s : null, dt);
}
{ const b = $('#eye'), ph = $('#phone'); b.onclick = () => { const v = ph.classList.toggle('bare'); if (v) { openDye(false); $('#rename').hidden = true; } b.setAttribute('aria-expanded', !v); b.setAttribute('aria-label', v ? 'เปิดเมนู' : 'ปิดเมนู'); snd.play('tap'); }; }
// แว่นขยาย: ใกล้ กลาง ไกล วนไปทีละระยะ
const ZOOM = [7.9, 9.6, 13.6], zoomAt = () => view.dist < 8.7 ? 0 : view.dist < 11.6 ? 1 : 2, showZoom = () => { const i = zoomAt(), b = $('#zoom'); if (b.dataset.z === '' + i) return; b.dataset.z = i; b.setAttribute('aria-label', 'ระยะกล้อง: ' + ['ใกล้', 'กลาง', 'ไกล'][i]); };
$('#zoom').onclick = () => { const i = (zoomAt() + 1) % 3; view.dist = ZOOM[i]; showZoom(); snd.play('tap'); };
{ const b = $('#snd'), show = () => { b.classList.toggle('off', !!S.mute); b.setAttribute('aria-pressed', !S.mute); b.setAttribute('aria-label', S.mute ? 'เปิดเสียง' : 'ปิดเสียง'); snd.mute(!!S.mute); }; b.onclick = () => { S.mute = !S.mute; show(); save(); snd.play('tap'); }; show(); }
$('nav').addEventListener('click', () => snd.play('tap'));
// เต็มจอ: Android ใช้คำสั่งเต็มจอได้เลย / iPhone ต้องเพิ่มไปหน้าจอโฮม / เปิดใน LINE ให้ออกไปเบราว์เซอร์จริง
const root = document.documentElement, solo = matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || navigator.standalone === true, canFull = !!(root.requestFullscreen || root.webkitRequestFullscreen) && !solo && !/iPhone|iPod/.test(navigator.userAgent), isFull = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
const setFull = v => { try { const p = v ? (root.requestFullscreen ? root.requestFullscreen({ navigationUI: 'hide' }) : root.webkitRequestFullscreen()) : (document.exitFullscreen || document.webkitExitFullscreen).call(document); p?.catch?.(() => {}); } catch { } };
$('#full').hidden = !canFull; $('#full').onclick = () => setFull(!isFull()); for (const e of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(e, () => { $('#full').setAttribute('aria-pressed', isFull()); $('#full').setAttribute('aria-label', isFull() ? 'ออกจากเต็มจอ' : 'เต็มจอ'); });
{ const ua = navigator.userAgent, t = $('#fulltip'); if (!solo) { if (/ Line\//i.test(ua)) { t.hidden = false; const a = document.createElement('a'); a.href = location.pathname + '?openExternalBrowser=1'; a.textContent = 'เปิดในเบราว์เซอร์เพื่อเล่นเต็มจอ'; t.append(a); } else if (/iPhone|iPod/.test(ua)) { t.hidden = false; t.innerHTML = 'อยากได้เต็มจอไม่มีแถบ: กดปุ่ม <b>แชร์</b> แล้วเลือก <b>เพิ่มไปยังหน้าจอโฮม</b> จากนั้นเปิดจากไอคอนน้อง'; } } }
const intro = first => { $('#start').hidden = false; $('nav').classList.add('away'); $('#tips').hidden = !first; $('#go').textContent = first ? 'เริ่มเล่น' : 'เล่นต่อ'; };
$('#go').onclick = () => { $('#start').hidden = true; $('nav').classList.remove('away'); if (canFull && !isFull() && matchMedia('(pointer: coarse)').matches) setFull(true); if (!S.seen) { S.seen = 1; save(); } snd.play('tap'); if (!S.sleep) setTimeout(() => snd.play('t_greet'), 250); const met = S.met, h = hour(), hi = AWAY > 6 * 36e5 ? GREET.back : GREET[h >= 5 && h < 10 ? 'dawn' : h >= 10 && h < 17 ? 'day' : h >= 17 && h < 22 ? 'eve' : 'late']; S.met = 1; save(); if (!S.sleep && met) { nag = max(nag, 14); talk.on = false; day.q = []; Object.assign(talk, { on: true, q: hi.map(l => [...l]), t: .4, st: 'idle', pose: null, free: false }); return; } if (!S.sleep) say(`หวัดดีครับ! ผมชื่อ${S.name} พี่คนโตครับ`, 2.8); nag = max(nag, 14); if (!S.sleep) Object.assign(vo, { left: 2.3, next: .75, n: 0, gain: .6, rate: 1, ask: false }); if (!S.sleep) Object.assign(talk, { on: true, q: [['t', 'ผมชื่อ เขียวอี๋ เป็นคนรองครับ', 'happy', 'laugh', 'prance'], ['r', 'น้องชายผมเองครับ!', 'love', 'love']], t: 2.9, st: 'idle', pose: null, free: false }); };
$('#how').onclick = () => { $('#rename').hidden = true; intro(true); };

// ไม่มีใครแตะจอนาน: หาว เดินเข้าถ้ำ แล้วหลับยาวจนกว่าจะมีคนแตะ
const REST = 120, nap = { t: 0, on: false };
function dozeOff(dt) {
  if (!$('#start').hidden) return void (nap.t = 0); nap.t += dt; if (nap.on || S.sleep || nap.t < REST || day.live || st !== 'idle' || queue.length || route.length || tour || chase.on || dv.on || busy()) return;
  nap.on = true; perform('yawn'); queue.push('doze', 'sleep'); ui();
}
addEventListener('pointerdown', e => {
  nap.t = 0; if (!nap.on) return; nap.on = false; if (btn.energy.contains(e.target)) return;
  if (S.sleep) { day.act = 0; day.gap = 0; if (e.target === canvas) e.stopImmediatePropagation(); } else { queue = []; if (toBed) start('look'); } ui();
}, true); addEventListener('keydown', () => { nap.t = 0; });
function act(k) { if (TR.ph) return;
  day.stop(); decay(); if (k === 'food') return feed();
  if (S.sleep && k !== 'energy') return say('คร่อก… ฟี้…');
  if (k !== 'energy' && S[k] > 97) return say({ food: 'อิ่มแล้วว', clean: 'ตัวหอมฟุ้งแล้ว', joy: 'ขอพักก่อนน้า' }[k]);
  if (k === 'energy' && !S.sleep) { perform('yawn'); queue.push('doze', 'sleep'); }   // ง่วง → หาว → สัปหงก → หลับ
  else perform({ food: 'eat', clean: 'bath', joy: pick(['tag', 'tag', 'play', 'hide', 'friend']), energy: 'wake' }[k]); save(); ui();
}

// ได้ยินเสียงคำรามจากในป่า: สะดุ้ง วิ่งเข้าถ้ำ หมอบตัวสั่น แล้วค่อย ๆ โผล่ออกมา
const scare = { call: 0, k: 0, to: 0, t: 0, wait: 0, pend: 0 };
const hideIn = () => { toBed = true; walkTo([DEEP.clone(), spot3(.72, -.72)], () => { go('cower'); face = true; ui(); }, 1.6); };
function flee() { voice('r', day.on ? DAY.roar[2][1] : 'เข้าถ้ำกันก่อน! เดี๋ยวพี่คุ้มกันให้', 'surprise', 2); if (inCave()) return hideIn(); walkTo([MOUTH.clone()], hideIn); go('run'); ui(); }
// อยู่ในน้ำตอนได้ยินคำราม ขึ้นฝั่งไม่ทัน: ชวนกันดำลงไปแอบ รอจนเงาพี่ตัวใหญ่กินน้ำเสร็จ
const hid = { ph: 0, t: 0, n: 0, y: 0 }, lurker = createLurker(garden.under, TOP, R, scene.environment);
// ตัวใหญ่เดินผ่านหลังถ้ำ: กล้องถอยออกให้เห็นทั้งตัว แล้วกลับมาหาน้อง ๆ
const boss = { k: 0, on: false, done: false, q: 0, sh: 0, st: 9, hop: 0 }, giant = createGiant(scene, garden.gy, p => { const d = clamp((p.x - G.position.x) * cos(view.yaw) - (p.z - G.position.z) * sin(view.yaw), -14, 14) / 14, n = 1 - .5 * abs(d); boss.sh = .35 + .65 * n; boss.st = 0; if (st === 'cower') { buddy.mv.jolt(.35 + .45 * n); fah.mv?.jolt?.(.5 * n); } snd.play('stomp', { gain: .5 + .5 * n, rate: .5, pan: d * .7, far: .5 }); return n; }, () => snd.play('farGrowl', { gain: 1, far: .5 }));
BIGB.o = lurker; dye(); envMats();
const HUSH = [
  [[2.6, 'f', 'พี่ส้ม... พื้นมันสั่น', 'uhh', 'sad'], [6, 'r', 'หลบหลังพี่ไว้นะน้องฟ้า', 'hm', 'sad'], [9.4, 't', 'ชู่ว... มันหันมาแล้ว ชิดผนังไว้', 'uhh', 'scared'], [14.6, 'f', 'หน้าเหมือนพี่ส้มเลย', 'hm', 'wow'], [17.4, 'r', 'เหมือนตรงไหน... พี่หล่อกว่าเยอะ', 'hm', 'silly']],
  [[2.6, 't', 'ตัวใหญ่มาก... อย่าส่งเสียงนะ', 'uhh', 'scared'], [6, 'f', 'ใหญ่กว่าถ้ำอีก', 'uhh', 'wow'], [9.4, 'r', 'อยู่ข้างหลังพี่ พี่กันไว้เอง', 'hm', 'sad'], [14.6, 't', 'พี่ส้มโตไปจะตัวเท่านั้นเลยนะ', 'hm', 'wow'], [17.4, 'r', 'งั้นพี่ต้องกินเยอะกว่านี้', 'hm', 'silly']]];
let hushN = Math.random() * 2 | 0;
function giantWalk(dt) {
  const f = !fahNear() || fah.g.position && inside(fah.g.position.x, fah.g.position.z);
  if (st !== 'cower') { if (!giant.on) boss.done = false; } else if (!boss.done && !S.sleep && !dv.on && !hid.ph && (T > .9 && buddy.inCave() && f || T > 6)) { boss.done = true; boss.q = 0; hushN = 1 - hushN; giant.start(); }
  const on = giant.on && (st === 'cower' || inDeep()) && giant.t < 21.5; boss.on = on;
  if (giant.on) { T = st === 'cower' ? min(T, 7) : T; talk.asked = true; talk.eek = true; hug.on = false; if (st === 'cower') { talk.on = false; talk.q = []; } const l = HUSH[hushN][boss.q]; if (l && giant.t >= l[0]) { boss.q++; if (st === 'cower' && !(l[1] === 'f' && !fahNear())) { voice(l[1], l[2], l[3], 1.4 + l[2].length * .05); buddy.mv.setFace(l[4]); } } scare.t = max(scare.t, .3); if (giant.t > 22 && st === 'cower') talk.asked = talk.eek = false; }
  boss.k += clamp((on ? 1 : 0) - boss.k, -dt / 2.6, dt / 2.4); boss.st += dt; giant.update(dt); { const e = boss.sh * Math.exp(-boss.st * 5.5); boss.hop = boss.sh * (boss.st < .34 ? sin(PI * boss.st / .34) : 0); garden.quake = e; boss.qx = e * sin(boss.st * 47) * .6; boss.qy = -e * cos(boss.st * 39); }
  garden.part = boss.on || giant.on || boss.k > .02 ? PART : null;
}
const PART = p => { const [a, b] = toCave(p.x, p.z); return b < -2.2 && b > -17 && abs(a) < 7.5 + max(0, -b - 9) * .5 || b >= -2.2 && b < 24 && abs(a) < (b < 4 ? 6 : 3.4); };
const inDeep = () => st !== 'emerge' && (dv.on ? !dv.up : ['soak', 'float', 'dive'].includes(st) || inWater());
// พี่ตัวใหญ่ไปแล้ว: เลิกหลบ ว่ายน้ำเล่นกันต่ออีกพักใหญ่ แล้วค่อยขึ้น
function playOn() { dv.m = 'happy'; dv.mt = 0; dv.t = 0; dv.len = T + 48; swimTo(); garden.under.bubble(headW(), 18, 2); snd.play('blub'); talk.cool = 5; }
// ว่ายเล่นพอแล้ว: หันมาชวนกันขึ้นก่อน แล้วค่อยว่ายขึ้นไปพร้อมกัน
const UPS = [[['r', 'กลั้นไม่ไหวแล้ว! ขึ้นกันไหม?', 'uhh', 'smile'], ['t', 'ขึ้นสิ! ไปหายใจกันก่อน', 'yeah', 'excited']], [['t', 'พี่ส้ม ขึ้นไปหายใจกันก่อนนะ', 'hm', 'silly'], ['r', 'ได้เลย! ใครถึงก่อนชนะ', 'play', 'smile']], [['r', 'ขึ้นไปตากแดดกันไหมเขียว?', 'curious', 'curious'], ['t', 'ไปสิ! ขึ้นพร้อมกันนะ', 'yeah', 'excited']]];
const together = q => Object.assign(talk, { on: true, q: q.map(l => [...l]), t: .1, st, pose: null, free: true });
// ไดโนเสาร์ตัวใหญ่ยังไม่ปรากฏตัว ได้ยินแต่เสียงเดินกับเสียงคำราม
const LURK = [[2.6, () => snd.play('farWalk', { gain: .55, rate: .8 })], [4, () => voice('r', 'ชู่ว... อย่าเพิ่งขึ้นไปนะ', 'hm', 2.1)], [6.6, () => voice('t', 'เสียงเดินดังจังเลย...', 'uhh', 1.9)],
  [10, () => { garden.under.bubble(buddy.head(), 16, 1.5); snd.play('blub', { gain: .8 }); voice('t', 'บุ๋ง! อุ๊ย...', 'uhh', 1.5); buddy.shock = .9; buddy.mv.jolt(1); }], [11.8, () => { voice('r', 'ชู่ววว! เดี๋ยวมันได้ยิน!', 'hm', 1.8); buddy.mv.setFace('sad'); }], [12.6, () => snd.play('farGrowl', { gain: .5 })], [15.5, () => snd.play('farWalk', { gain: .4, rate: .85 })],
  [18.2, () => voice('r', 'เขียว... มันไปหรือยัง?', 'uhh', 2)], [20.4, () => { voice('t', 'เงียบแล้วล่ะ ปลอดภัยแล้ว', 'nice', 1.9); buddy.mv.setFace('smile'); }], [22.5, () => { voice('r', 'งั้นมาแข่งว่ายน้ำกันต่อ!', 'play', 1.9); buddy.mv.setFace('excited'); }], [24.6, () => voice('t', 'เอาอีกแล้วนะพี่ส้ม ฮ่า ๆ', 'laugh', 1.7)], [25.6, playOn]];
function hiding(dt) {
  lurker.update(view.yaw, clock, dt); if (!hid.ph) return; hid.t += dt; talk.cool = max(talk.cool, 4); due.k = ''; lead.on = false; if (talk.on) { talk.on = false; talk.q = []; }
  if (S.sleep || tour) { hid.ph = 0; lurker.on = false; return; }
  if (hid.ph === 1) { hid.ph = 2; dv.plan = []; dv.deep = false; dv.exit = true; queue = []; if (chase.on) endChase(); snd.play('t_fright', { gain: .8 }); voice('r', 'เอ๊ะ! เสียงอะไรน่ะ!', 'surprise', 1.3); buddy.mv.setFace('wow'); }
  else if (hid.ph === 2 && hid.t > 1.4) { hid.ph = 3; voice('t', dv.on ? 'เสียงไดโนเสาร์ตัวใหญ่แน่ ๆ! แอบเร็ว' : 'ขึ้นไม่ทันแล้ว! ดำลงไปแอบกัน', 'uhh', 2); }
  else if (hid.ph === 3 && hid.t > 2.6) { if (dv.on) { if (st !== 'swim' || dv.up) { hid.ph = 0; return; } hid.ph = 4; dv.m = 'lurk'; dv.mt = 0; dv.len = T + 60; hid.n = 0; hid.y = view.yaw; } else if (st !== 'dive' && !hid.go) { hid.go = true; walkTo([lakePt(.42)], () => { go('dive'); dv.f = 0; ui(); }, 1.5); } else if (!hid.go && st === 'dive') hid.go = true; else if (hid.t > 24) hid.ph = 0; }
  else if (hid.ph === 4) { if (!dv.on || dv.up || dv.rise || dv.m !== 'lurk') { hid.ph = 0; lurker.on = false; if (!dv.on) lurker.k = 0; } else { scare.t = .3; while (hid.n < LURK.length && dv.mt >= LURK[hid.n][0]) LURK[hid.n++][1](); } }
  if (!hid.ph) hid.go = false;
}
function scared(dt) {
  hiding(dt); giantWalk(dt);
  if (scare.wait > 0 && (scare.wait -= dt) <= 0) { scare.t = 2.4; if (!S.sleep && !tour && inDeep()) { if (!hid.ph) { hid.ph = 1; hid.t = 0; } } else if (!S.sleep && !dv.on) { snd.play('t_fright', { gain: .9 }); if (tour || st === 'emerge') say('เสียงอะไรน่ะ…'); else { dv.go = dv.deep = false; dv.plan = []; scare.pend = 10; } } }
  if (scare.pend > 0) { scare.pend -= dt; if (S.sleep || tour || inDeep()) scare.pend = 0; else if (!MUST.includes(st)) { scare.pend = 0; if (chase.on) endChase(); route = []; goal = after = null; queue = []; toBed = false; face = false; go('fright'); voice('r', 'เอ๊ะ! เสียงอะไรน่ะ!', 'surprise', 1.6); ui(); } }
  if (st === 'fright' && T > 1.6) once('who', () => voice('t', 'เสียงไดโนเสาร์ตัวใหญ่แน่เลย!', 'uhh', 2.2));
  if (st === 'fright' && T > DUR.fright - .05) flee();
  // น้องส้มวิ่งหนีนำไปก่อน: เขียวอี๋ร้องตามแล้ววิ่งตามไป
  { const run = after === hideIn || toBed && pace === 1.6 && st === 'walk', q = buddy.g.position; if (!run) { if (st !== 'cower') scare.call = 0; } else if (scare.call >= 0 && (scare.call += dt) > 1.9) { const d = p => Math.hypot(p.x - DEEP.x, p.z - DEEP.z); const first = d(q) < d(G.position); scare.call = -1; first ? voice('t', 'พี่ส้ม! ทางนี้ เร็วเข้า!', 'surprise', 2) : voice('t', 'พี่ส้ม! ระวังสะดุดนะ ผมตามอยู่', 'surprise', 2); if (abs(d(q) - d(G.position)) > .8) scare.ans = 2.2; } }
  if (scare.ans > 0 && (scare.ans -= dt) <= 0 && (after === hideIn || toBed || st === 'cower')) { const d = p => Math.hypot(p.x - DEEP.x, p.z - DEEP.z), q = buddy.g.position; d(q) > d(G.position) + .5 ? voice('r', pick(['พี่อยู่นี่! มาเร็ว', 'น้องฟ้า! เขียว! ทางนี้ เร็วเข้า']), 'surprise', 1.8) : d(G.position) > d(q) + .5 && !inCave() ? voice('r', 'เข้าไปก่อนเลยเขียว พี่ปิดท้ายเอง!', 'surprise', 1.8) : 0; }   /* ดูตอนพูดจริงว่าใครถึงก่อน คนที่ถึงก่อนเป็นฝ่ายเรียก */
  scare.t -= dt; const on = scare.t > 0 || st === 'fright' || st === 'cower' || after === hideIn || toBed && pace === 1.6; scare.k += ((on && !S.sleep ? 1 : 0) - scare.k) * (1 - exp(-dt * (on ? 9 : 1.6)));
}
// ไม่มีปุ่มอาบน้ำกับเล่นแล้ว: น้องดูแลสองเรื่องนี้เอง มอมแมมก็ชวนกันลงน้ำ เบื่อก็ชวนไล่จับ
const SELF = 45, selfCare = () => { S.clean = max(S.clean, SELF); S.joy = max(S.joy, SELF); if (st !== 'idle' || S.sleep) return; if (S.clean < 58) dv.thirst = min(dv.thirst, 4); if (S.joy < 58) tag.cool = min(tag.cool, 6); };
function finish() {
  if (st === 'cower' && !day.on && inCave() && !queue.length && !hungry()) { Object.assign(day, { on: true, side: true, free: false, bst: null, nt: 0, q: [], w: 0, t: 0, g: scouting() }); talk.on = false; talk.q = []; go('idle'); return ui(); }
  if (st === 'eat') { S.food = min(100, max(80, S.food + 35)); meal.at = clock; S.clean = max(5, S.clean - 4); }
  if (st === 'bath') S.clean = 100;
  if (['play', 'hide', 'friend'].includes(st)) { S.joy = min(100, S.joy + 35); S.energy = max(5, S.energy - 8); S.food = max(5, S.food - 5); }
  if (busy()) { if (!queue.length) say(pick(['ชอบที่สุดเลย', 'ขอบคุณน้า', 'แฮ่! มีความสุข'])); for (let i = 0; i < 5; i++) setTimeout(() => fx('h', '♥', headPt()), i * 130); go('idle'); wait = 3; if (!queue.length && !tour) queue.push('happy'); } else { if (st === 'drink') S.food = min(100, S.food + 3); if (st === 'tail' || st === 'turn') G.rotation.y = spin0; go('idle'); wait = 2 + Math.random() * 3; }
  if (T === 0 && inCave() && !queue.length && !S.sleep && !front.hold) queue.push('walk');
  if (queue.length) start(queue.shift()); else tour = false;
  if (hungry()) wait = min(wait, 1.2); save(); ui();
}
// ค่าไหนต่ำสุด แสดงอารมณ์นั้น: หิว→โกรธ, สกปรก→ป่วย, เหงา, เพลีย→หาว
const feeling = () => ({ food: pick(['angry', 'cry']), clean: 'sick', joy: pick(['lonely', 'sad']), energy: 'yawn' })[Object.keys(NEED).reduce((a, b) => S[b] < S[a] ? b : a)];
let anyL = []; const ANY = ['look', 'sit', 'run', 'turn', 'curious', 'yawn', 'stern', 'roar', 'tail', 'laugh', 'wink', 'jump', 'hide', 'happy', 'love', 'surprise', 'land', 'bite', 'play', 'look', 'sit', 'friend', 'dizzy'], any = () => { const k = pick(ANY.filter(q => !anyL.includes(q))); anyL = [k, ...anyL].slice(0, 7); return k; };   // สุ่มท่าเอง ไม่ซ้ำของเพิ่งทำ
const mood = () => min(S.food, S.clean, S.joy, S.energy);
const NEED = { food: 'หิวแล้วอะ', clean: 'ตัวเหนียวจัง', joy: 'เหงา… เล่นด้วยกันไหม', energy: 'ง่วงนอนแล้ว' };

/* ---------- กล้อง + สัมผัส ---------- */
const view = { zs: 1, yaw: -.35, pitch: .15, home: -.35, up: 0, dist: 9.6, tx: 0, tz: 0, ty: 1.25, fw: 0, pair: 0, lean: 0, top: 0, duo: 0, ax: 0, az: 0, D: 16, gx: 0, gz: 0, gD: 16, mv: true, ez: 0, wide: 0, calm: 0 }; view.dist = ZOOM[2]; view.zs = view.dist / 9.6; let W = 1, H = 1;
const fit = () => { W = canvas.clientWidth; H = canvas.clientHeight; R.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); };
R.setPixelRatio(min(devicePixelRatio, 2)); new ResizeObserver(fit).observe(canvas); fit();
const P = new Map(); let moved = 0, pinch = 0;
canvas.onpointerdown = e => { canvas.setPointerCapture(e.pointerId); P.set(e.pointerId, [e.clientX, e.clientY]); tk.on = P.size === 1 && onBelly(e); if (tk.on && st === 'belly') { tk.rub = 0; tk.amt = min(1.2, tk.amt + .35); } if (P.size === 1) moved = 0; pinch = 0; };
canvas.onpointermove = e => {
  const p = P.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; P.set(e.pointerId, [e.clientX, e.clientY]); moved += abs(dx) + abs(dy);
  if (P.size === 1 && tk.on) { if (onBelly(e)) { tk.rub = 0; tk.amt = min(1.2, tk.amt + (abs(dx) + abs(dy)) * .012); } if (st !== 'belly' && moved > 14 && !MUST.includes(st) && !after) perform('belly'); return; }
  if (P.size === 1) { view.yaw -= dx * .008; view.pitch = clamp(view.pitch + dy * .005, .03, 1.1); }
  else { const [a, b] = [...P.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) view.dist = clamp(view.dist * pinch / d, 5, 15); pinch = d; moved = 99; }
};
canvas.onpointerup = canvas.onpointercancel = e => { const bel = tk.on; tk.on = false; if (bel && moved < 8 && e.type === 'pointerup') { P.delete(e.pointerId); if (st !== 'belly' && !MUST.includes(st)) perform('belly'); return ui(); } if (P.delete(e.pointerId) && !P.size && moved < 8 && e.type === 'pointerup') tap(e); };
canvas.onwheel = e => { e.preventDefault(); view.dist = clamp(view.dist * (1 + e.deltaY * .001), 5, 15); };
const ray = new THREE.Raycaster(), hits = [['head', 0, .45, .45, .75], ['hips', 0, .1, .1, .75], ['tail2', 0, 0, 0, .4]], V = new THREE.Vector3();
function tap(e) { if (TR.ph) return tripTap(e);
  if (boss.on) { if (st === 'cower' && sayT <= 0 && say2T <= 0 && say3T <= 0) voice('r', 'ชู่ว... รอมันไปก่อนนะพี่', 'hm', 1.8); return; }   // ตัวใหญ่ยังไม่ไป น้องไม่ลุกออกมา
  const r = canvas.getBoundingClientRect(); ray.setFromCamera({ x: (e.clientX - r.left) / W * 2 - 1, y: 1 - (e.clientY - r.top) / H * 2 }, cam);
  if (dv.on) { if (st !== 'swim' || dv.up) return; const n = cam.getWorldDirection(new THREE.Vector3()), q = ray.ray.intersectPlane(new THREE.Plane().setFromNormalAndCoplanarPoint(n, V.copy(dv.p).setY(dv.p.y + .8)), new THREE.Vector3()); if (q) { const c = new THREE.Vector3(LK.x, 0, LK.z); q.y = clamp(q.y - .8, .7, 4.7); const y = q.y; q.setY(0).sub(c).clampLength(0, 5).add(c).setY(y); dv.to.copy(q); dv.t = 0; dv.len = max(dv.len, T + 9); garden.under.bubble(headW(), 4); snd.play('blub', { gain: .5 }); } return; }
  if (!S.sleep && scare.t <= 0 && fah.hit(ray.ray) && !hitRex() && !hitBuddy()) { fx('h', '♥', proj(fah.headTop())); S.joy = min(100, S.joy + 1); fah.poke(palC()); return ui(); }
  if (day.on && !S.sleep && dayTap()) return;
  if (!S.sleep) day.stop();
  if (hay > .3 && ray.ray.distanceToPoint(V.set(FEED.x, .3, FEED.z)) < .62) return feed();
  if (st === 'belly') return;
  if (hits.some(([b, x, y, z, q]) => ray.ray.distanceToPoint(B[b].localToWorld(V.set(x, y, z))) < q)) {
    if (S.sleep) return say('คร่อก… ฟี้…');
    if (MUST.includes(st)) return; perform(pick(['roar', 'laugh', 'wink', 'love', 'jump', 'belly'])); S.joy = min(100, S.joy + 1); fx('h', '♥', headPt()); return ui();
  }
  if (!tag.on && [['head', .75], ['spine4', .7], ['hips', .6]].some(([b, q]) => ray.ray.distanceToPoint(buddy.tri.bones[b].getWorldPosition(V)) < q)) { buddy.mv.jolt(.7); buddy.play(...pick([['hop', 'excited'], ['celebrate', 'laugh'], ['prance', 'silly'], ['sit', 'love'], ['roar', null], ['stand', 'wink'], ['rear', 'wow']]), 3.4); fx('h', '♥', proj(buddy.headTop())); snd.play(pick(['t_laugh', 't_yeah', 't_happy']), { gain: .6, rate: .82 }); S.joy = min(100, S.joy + 1); return ui(); }
  if (S.sleep || MUST.includes(st)) return;
  if (ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -LK.wl), V)) { const q = shoreQ(V.x, V.z); if (q < 1) { tour = false; queue = []; garden.lake.ripple(V.x, V.z, 1); snd.play('slosh', { gain: .5 }); start(q < .45 ? 'dive' : 'soak'); return ui(); }
    if (atLake() && nearLake(V.x, V.z)) { V.y = 0; if (q > 1.36) { const k = 1.36 / q; V.set(LK.x + (V.x - LK.x) * k, 0, LK.z + (V.z - LK.z) * k); } if (shoreQ(V.x, V.z) < 1.15) return; tour = false; queue = []; return walkTo([V.clone()]); } }
  { const q = ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), V), c = garden.home.cave; if ((!q || Math.hypot(V.x, V.z) > 5) && c.visible && ray.ray.distanceToPoint(V.set(CAVE.x, 2, CAVE.z)) < 2.7) return act('energy'); }
  if (ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), V)) { V.y = 0; if (V.length() > 4.6) V.setLength(4.6); tour = false; queue = []; toBed = false; if (V.distanceTo(feedAt) < 1.25) V.sub(feedAt).setLength(1.25).add(feedAt); const run = V.distanceTo(G.position) > 2.6 && !inCave(); walkTo([V.clone()]); if (run) go('run'); }
}
const proj = v => { v.project(cam); return { x: (v.x + 1) / 2 * W, y: (1 - v.y) / 2 * H }; };
const headW = () => B.head.localToWorld(new THREE.Vector3(0, .2, 1.15));
const headPt = () => proj(B.head.localToWorld(new THREE.Vector3(0, 1.15, .35)));

/* ---------- ท่าทาง: ตั้งเป้าหมายแล้วไหลเข้าหา ---------- */
const cur = {}, tgt = {}; let jaw = .3, lid = 1, py = 0, night = .35, gx = 0, gy = 0, stretch = 1;
const ease = (a, b, v) => { const k = clamp((v - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
const hump = (a, b, c, d, v) => ease(a, b, v) * (1 - ease(c, d, v));
let wink = 0, reach = 1, crumbT = 9;
const W3 = { sit: [0, 0], prone: [0, 0], supine: [0, 0] }; let target = 'stand', holdT = 0;
const stand = () => clamp(1 - W3.sit[0] - W3.prone[0] - W3.supine[0], 0, 1), wt = k => k === 'stand' ? stand() : W3[k][0];
const ready = () => { const p = POST[st] || 'stand'; return p === 'any' ? stand() + W3.sit[0] > .85 : wt(p) > .85; };
function posture(dt) {
  let p = POST[st] || 'stand', w = 6; if (nose.on) p = 'stand'; if (upFloat()) { p = 'stand'; w = 3; } else if (st === 'float' && T > 20) w = 3;
  if (st === 'fall' && T > .7) { p = T < 2.9 ? 'supine' : T < 3.5 ? 'sit' : 'stand'; if (T < 2) w = 9; }
  if (p === 'any') p = target === 'stand' ? 'stand' : 'sit';
  // จากยืนไปนอน (หรือกลับกัน) ต้องผ่านท่านั่งก่อน ยกเว้นตอนล้ม
  const low = q => q === 'prone' || q === 'supine', from = W3.prone[0] > .12 ? 'prone' : W3.supine[0] > .12 ? 'supine' : stand() > .35 ? 'stand' : 'sit';
  let go2 = p; if (!(st === 'fall' && T < 2) && from !== p && from !== 'sit' && (low(from) || low(p))) go2 = 'sit';
  if (rollR.a > .03 && W3.prone[0] > .3) go2 = 'prone';   // พลิกกลับมาคว่ำก่อน แล้วค่อยลุก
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
  const tread = () => { const k = st === 'float' ? stand() * ease(0, 1, T) : on, fl = st === 'float', m = T * 3.1, b1 = fl ? 0 : hump(5, 5.4, 6.6, 7, T), pad = fl ? 0 : hump(8.2, 8.6, 10.2, 10.6, T), rest1 = fl ? 0 : hump(11.2, 12.2, 15, 16, T), sw = splashy.sw > 0 ? sin(PI * (1 - splashy.sw / .7)) : 0;   // ลอยคอพุ้ยน้ำเบา ๆ กลางน้ำ
    a('hips', .5 * k + .04 * sin(m * 2), .07 * sin(m * .5) * k, .05 * sin(m) * k); a('chest', -.06 * k, -.06 * sin(m * .5) * k); a('neck', -.16 * k + .1 * b1, .1 * sin(T * .5) * k); a('head', -.3 * k + .05 * sin(T * .9) * k, .14 * sin(T * .55) * k, .06 * sin(T * .7) * k);
    for (const [e, L] of [[1, 'L'], [-1, 'R']]) { const f = m + (e > 0 ? 0 : PI), q = sin(f) * (1 - .55 * rest1); a('thigh' + L, (-.35 + .42 * q) * k, 0, .16 * e * k); a('shin' + L, (.55 - .35 * sin(f - .7)) * k); a('foot' + L, (.4 + .25 * sin(f - 1.3)) * k); a('arm' + L, (-.45 + .4 * sin(m + (e > 0 ? 0 : PI))) * k, 0, e * (.5 + .16 * cos(m)) * k); a('fore' + L, -.2 * k); }
    a('armL', -.5 * max(0, sin(T * 9)) * pad); a('armR', -.5 * max(0, -sin(T * 9)) * pad); both('arm', -1.1 * sw); both('fore', -.5 * sw); a('chest', .22 * sw); if (fl) { a('hips', -.3 * k); a('head', .12 * k); if (T > 15) j = max(j, .55); } a('tail1', -.3 * k, .16 * sin(m * .5 - .4) * k); a('tail2', 0, .3 * sin(m * .5 - 1.1) * k); a('tail3', 0, .4 * sin(m * .5 - 1.9) * k); l = 1 - k * (.12 + .5 * rest1 + .4 * hump(1.4, 2.2, 4.4, 5, T)); smile = .55 * k; grin = 1.1; tilt = -.2 * k; j = .3 + .1 * sin(T * 1.1); calm = .4; };
  if (rollR.a) { const k = rollR.a * rollR.a * (3 - 2 * rollR.a), d = clamp((sin(t * .47 + 1) - .62) * 5, 0, 1), q = d * sin(t * 9);   // นอนหงาย: เท้าชี้ฟ้า แขนห้อย กระตุกเบา ๆ เหมือนฝัน
    a('neck', .18 * k, .12 * k); a('head', .1 * k, .25 * k, -.1 * k); a('thighL', (.95 + .05 * sin(t * 1.4) + .12 * q) * k); a('thighR', (.8 + .05 * sin(t * 1.4 + .8) - .12 * q) * k); both('shin', .25 * k); both('foot', -.75 * k); a('footL', .2 * q * k); both('arm', .35 * k, 0, .1 * k); { const m = rollR.mid; both('arm', -.35 * m); both('fore', -.4 * m); both('thigh', -.2 * m, 0, -.2 * m); both('shin', .3 * m); } a('armL', .1 * q); a('tail1', 1.2 * k, .5 * k, .4 * k); a('tail2', .6 * k, .3 * k, .3 * k); }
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
  } else if (st === 'roar' && FORM.k) { const i = hump(0, .4, .42, .62, T), k = hump(.45, .72, 1.75, 2.45, T), r = hump(1.8, 2.15, 2.25, D, T), w = sin((T - .6) * 5) * k, tr = sin(T * 34) * k; j = .3 + 1 * k; by += .02 * i - .05 * k; a('hips', -.16 * i + .2 * k); a('chest', -.08 * i + .06 * k, .07 * w); a('neck', -.2 * i + .12 * k + .1 * r, .1 * w); a('head', .2 * i - .5 * k + .08 * r + .012 * tr, .13 * w, .09 * k * sin((T - .6) * 5 - .7)); both('arm', .15 * i - .55 * k, 0, .35 * k); both('hand', .3 * k); a('tail1', .12 * i - .04 * k, .08 * w); a('tail2', -.06 * k, .12 * w); calm = 1 - .7 * k; }
  else if (st === 'roar') { const k = hump(0, .3, 1.3, D, T); j = .3 + .95 * k; a('hips', .1 * k); a('thighL', -.1 * k); a('thighR', -.1 * k); a('neck', -.25 * k); a('head', -.22 * k, .07 * sin(T * 26) * k); both('arm', -.7 * k, 0, .4 * k); a('tail1', -.25 * k); }
  else if (st === 'bite') { const p = hump(0, .35, .4, .55, T) + hump(.85, 1, 1.02, 1.12, T), n = hump(.42, .56, .68, .9, T) + hump(1.08, 1.2, 1.35, 1.7, T); a('hips', -.12 * p + .34 * n); both('thigh', .12 * p - .34 * n); a('neck', -.3 * p + .5 * n); a('head', -.2 * p - .55 * n); both('arm', -.4 * p); a('tail1', -.3 * n); j = .15 + 1.1 * p; }
  else if (st === 'tail') { const p = hump(0, .3, .35, .5, T), q = ease(.35, 1.05, T), w = hump(.35, .5, .95, 1.4, T); G.rotation.y = spin0 - .5 * p + 2 * PI * q; a('hips', .12 * w); both('thigh', -.12 * w - .1 * p); a('chest', 0, .25 * w - .2 * p); a('head', -.1, .35 * w); for (let i = 1; i < 4; i++) a('tail' + i, 0, .35 * p - .3 * w); both('arm', -.4 * w, 0, .5 * w); j = .3 + .5 * w; }
  else if (st === 'hurt') { const k = hump(0, .08, .9, D, T); a('hips', -.16 * k, 0, .06 * sin(T * 40) * k * (T < .5)); a('head', -.05 * k, .14 * sin(T * 24) * k * (T < 1), .16 * k); both('arm', -.5 * k, 0, -.25 * k); both('thigh', .1 * k); l = 1 - .97 * k; y = .16 * sin(PI * clamp(T / .25, 0, 1)); j = .3 * (1 - k) + .16 * k; }
  else if (st === 'dizzy') { const c = cos(T * 4.2), s = sin(T * 4.2); a('chest', .07 * s * on, 0, .09 * c * on); a('neck', .1 * s * on, 0, .1 * c * on); a('head', .1 * s * on, 0, .13 * c * on); gx = .3 * cos(T * 7); gy = .3 * sin(T * 7); l = .75; j = .2; }
  else if (st === 'eat') {
    // ก้มลงกินเนื้อที่พื้น: ก้นโด่ง หางชี้ฟ้า กัด ฉีก เคี้ยว แล้วเงยขึ้นมากลืน
    const k = hump(.25, 1.05, 7.5, 8.3, T), end = hump(8, 8.5, D - .4, D, T); let open = 0, dip = 0, tug = 0, chew = 0;
    for (const q of BITES) { open += hump(q - .5, q - .16, q - .1, q + .04, T); dip += hump(q - .45, q - .02, q + .2, q + .55, T); tug += hump(q + .08, q + .2, q + .42, q + .6, T); chew += hump(q + .5, q + .68, q + 1.2, q + 1.4, T); }
    const sh = tug * sin(T * 21), mu = chew * sin(T * 13);
    a('hips', EB[0] * k + .04 * dip * k - .03 * tug); a('chest', EB[1] * k + .03 * dip, .05 * sh); a('neck', EB[2] * k + .06 * dip - .09 * chew, .05 * sh); a('head', EB[3] * k + .05 * dip - .12 * tug - .1 * chew + .025 * mu, .11 * sh, .07 * sh + .04 * mu);
    both('thigh', -EB[0] * k); both('arm', -.5 * k + .12 * tug, 0, .12 * k); both('fore', -.2 * k); y = -.05 * k - .02 * dip;
    const w = k * (.6 + .4 * max(chew, tug)); a('tail1', TUP[0] * k + .03 * sin(T * 19) * w, .16 * sin(T * 15) * w); a('tail2', TUP[1] * k, .22 * sin(T * 15 - .8) * w); a('tail3', TUP[2] * k + .05 * sin(T * 19 - 1) * w, .3 * sin(T * 15 - 1.6) * w);
    j = .3 - .1 * k + .75 * open * k + .02 * tug + chew * (.1 + .12 * mu) + .4 * end; shut = .5 * tug * k; l = 1 - .3 * k - .35 * chew; gy = -.2 * k; gx = 0;
    if (end > 0) { a('head', -.12 * end, 0, .07 * sin(T * 7) * end); a('neck', -.08 * end); y += .06 * abs(sin(T * 7)) * end; }
    BITES.forEach((q, i) => { if (T > q + .08) once(i, () => { crumbT = 0; }); });
    if (T > .1 && !day.on) once('sayR', () => voice('r', pick(['ใครกินหมดก่อนชนะ!', 'น่ากินจังเลย! ง่ำ ๆ']), 'happy', 2.2)); if (T > 3.3 && buddy.dining && !day.on) once('sayT', () => voice('t', pick(['ค่อย ๆ กินสิพี่ส้ม เดี๋ยวติดคอ', 'หญ้าของผม เนื้อของพี่ส้มนะ']), 'happy', 2.4));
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
  else if (st === 'soak') tread();
  else if (st === 'shake') { const k = hump(0, .18, 1.25, 1.8, T), w = sin(T * 26); a('hips', .12 * k, 0, .13 * w * k); a('chest', .06 * k, .16 * sin(T * 26 - .5) * k, .1 * w * k); a('neck', .1 * k, 0, .14 * sin(T * 26 - .9) * k); a('head', .05 * k, .2 * sin(T * 26 - 1.2) * k, .24 * sin(T * 26 - 1.2) * k); both('arm', -.2 * k, 0, .2 * k); a('tail1', 0, .3 * sin(T * 26 - 1) * k); a('tail2', 0, .35 * sin(T * 26 - 1.6) * k); l = 1 - .95 * k; j = .22; calm = .2; grin = 1; }
  else if (st === 'dive') { const inh = hump(.1, .7, .9, 1.15, T), d = ease(1, 1.9, T); a('chest', -.1 * inh); a('neck', -.14 * inh + .1 * d); a('head', -.12 * inh); both('arm', -.8 * inh - .4 * d, 0, .3 * inh); y = .08 * inh - 1.75 * d; a('hips', .5 * d); j = .2 + .5 * inh - .1 * d; shut = d; l = 1 - .8 * hump(1, 1.3, 1.6, 1.9, T); grin = 1; calm = .3; }
  else if (st === 'emerge') { const q = ease(0, .75, T); y = -1.6 * (1 - q) + .1 * sin(PI * clamp(T / .9, 0, 1)); a('hips', .2 * (1 - q)); a('head', -.25 * hump(.2, .5, .9, 1.3, T)); both('arm', -.5 * (1 - ease(.5, 1.3, T)), 0, .3); j = .3 + .5 * hump(.4, .6, 1, 1.4, T); l = 1 - .9 * (1 - ease(.5, .8, T)); grin = 1; calm = .3; }
  else if (st === 'float') { const k = W3.supine[0], w = sin(T * 1.1); a('neck', .12 * k); a('head', .16 * k + .03 * w, .1 * sin(T * .6) * k, .16 * k + .05 * w * k); a('chest', .06 * k); both('arm', -.15 * k + .1 * w * k, 0, .85 * k); both('fore', -.25 * k); both('thigh', -.12 * k, 0, .1 * k); a('thighL', .16 * sin(T * 1.7) * k); a('thighR', .16 * sin(T * 1.7 + 2.2) * k); both('shin', .35 * k); a('tail1', .25 * k, .2 * w * k); a('tail2', 0, .25 * sin(T * 1.1 - .8) * k); l = 1 - k * (1 - .5 * hump(9, 9.4, 10.6, 11, T)); smile = .8 * k; grin = 1.2; shut = .7 * k; j = .3 - .2 * k; tilt = -.2 * k; calm = .3; blush = .2 * k; }
  else if (st === 'swim') { const M = dv.m === 'race' || dv.m === 'visit' ? 'straight' : dv.m === 'lurk' ? 'glide' : dv.m, q0 = clamp(dv.mt / .5, 0, 1), fast = M === 'dash' ? 1 : 0, rl = dv.roll, m = gj.ph, s1 = sin(m), pt = dv.pit * (1 - rl), amp = { happy: 1, down: 1.1, glide: .25, hello: .55, roll: .5, dash: 1.15, race: 1.1, straight: 1, turn: .6, play: .7 }[M], play = M === 'play', hello = M === 'hello' || play, tv = clamp(yawV, -3, 3); reach = 1.3;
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
  else if (st === 'sleep') { a('head', .025 * sin(t * 1.4), .12, .05); l = 0; j = .16 + .14 * rollR.a; sq = 1 + .025 * sin(t * 1.4); }
  else if (st === 'wake') { const yw = hump(.3, .9, 1.7, 2.3, T); a('neck', -.2 * yw); a('head', -.25 * yw); both('arm', -1.1 * yw, 0, .9 * yw); j = .2 + yw; l = W3.prone[0] > .5 ? 0 : 1 - .9 * yw; if (T > 2.9) once('h', () => { for (let i = 0; i < 3; i++) setTimeout(() => fx('h', '♥', headPt()), i * 140); }); }
  else if (st === 'fright') { const k = hump(0, .12, 3, 3.45, T), h = sin(PI * clamp(T / .34, 0, 1)); y += .2 * h; a('hips', -.12 * k); a('neck', -.16 * k); a('head', -.1 * k, .45 * ease(.25, .5, T) * (1 - 2 * ease(.6, .9, T)) * k); both('arm', -.9 * k, 0, .35 * k); a('tail1', -.3 * k); both('thigh', -.25 * h); both('shin', .3 * h); j = .3 + .5 * k; if (T > .04) once('m', () => fx('m', '!', headPt())); }
  else if (st === 'cower') { const k = on, pk = hump(7.4, 8.4, 10.6, 11.6, T), sc = sin(T * .62) * (.5 + .5 * ease(1.2, 2.4, T)), hp = boss.hop; // ยืนกันน้อง ๆ: อกผาย กางแขน กวาดตามอง ไม่ตัวสั่น
    a('hips', .05 * k + .06 * pk); a('chest', -.07 * k, .05 * sc * k); a('neck', .06 * k + .1 * pk, .16 * sc * k); a('head', .09 * k, .3 * sc * k + .04 * nz(.8, 5)); both('arm', -.42 * k + .04 * sin(T * 1.7) - .3 * hp, 0, .3 * k); both('fore', -.5 * k, .2 * k); a('tail1', -.12 * k, .22 * sin(T * 1.1) * k); a('tail2', 0, .18 * sin(T * 1.1 - .6) * k); y += .14 * hp; j = .12 + .22 * pk; gx = .28 * sc; gy = .02; calm = .4; }
  if (st === 'float' && stand() > .05) tread();
  if (surf.r > .002) { const k = padPose(a, both); l += (1.02 - l) * k; shut *= 1 - k; j += (.42 + .3 * surf.up - .2 * surf.lk * (1 - surf.up) - j) * k; smile = max(smile * (1 - k), .4 * surf.up); tilt *= 1 - k; gx = gx * (1 - k); gy = gy * (1 - k) - .14 * surf.lk * (1 - surf.up) * k; }
  if (nose.k > .01) { const k = nose.k; a('hips', .3 * k); a('chest', .14 * k); a('neck', .5 * k); a('head', -.5 * k); both('thigh', -.3 * k); a('tail1', -.2 * k); l -= .35 * k; smile = max(smile, .5 * k); gx *= 1 - k; j *= 1 - .7 * k; }
  if (st === 'idle' && mood() < 30) { a('neck', .22); a('head', .2); both('arm', .2); gy = -.25; }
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
  if (talk.r > 0) j = max(j, .75 * (1 - .75 * abs(sin(clock * 9.5)))); if (abs(talk.h) > .01 && ['idle', 'sit', 'look', 'cower'].includes(st)) { a('neck', 0, talk.h * .3); a('head', 0, talk.h * .4); gx = clamp(gx + talk.h * .35, -.6, .6); }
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
    c[1] += clamp(.85 * gj.lag(.035 * i, .035 * (i + 1)), -.13, .13) + (st === 'swim' ? 1.3 * gj.bend(UT(i - 1), UT(i), gj.ph, gj.work) + (dv.m === 'turn' ? clamp(1.1 * gj.lag(.05 * i, .05 * (i + 1)), -.17, .17) : 0) + (dv.m === 'play' ? 1.7 * gj.bend(UT(i - 1), UT(i), T * 5.2, 1) + .13 * sin(T * 5.2 + .4 - i * .12) : 0) : 0) + m * (1.25 * gj.bend(UT(i - 1), UT(i), phase - .3, 1) + .05 * e * sin(phase * 2 - i * .8)) + lazy * ((.02 + .05 * e) * sin(t * 1.25 - i * .5) + .16 * e * e * flick) + duk * (.05 + .1 * e) * sin(t * 11 - i * .6);
    c[0] += (st === 'swim' ? (.03 + .05 * e) * gj.work * sin(gj.ph * .5 - .4 - i * .42) : 0) + m * (.02 + .035 * e) * sin(phase * 2 - .6 - i * .55) + lazy * .025 * sin(t * .9 - i * .45); c[2] += m * .03 * cos(phase - i * .5);
  });
  scare.bv = (scare.bv || 0) + ((st === 'fright' && T < 1.3 ? 0 : 1) - (scare.bv || 0)) * .12; if (scare.k > .004) { const k = scare.k, bv = scare.bv; l += (1.05 - .17 * bv - l) * k; shut *= 1 - k; tilt += (-.9 + 1.6 * bv - tilt) * k; grin += (-1 + .8 * bv - grin) * k; if (st === 'run' || st === 'walk') { both('arm', -.45 * k); a('neck', .1 * k); a('head', 0, .22 * sin(t * 3.1) * k); } }
  if (FORM.k) { const k = FORM.k * up, m = gwT, c2 = sin(2 * phase); a('hips', (.17 + .05 * m + .025 * c2 * m) * k); a('chest', .03 * k); a('neck', (.06 - .05 * c2 * m) * k); a('head', (-.25 + .045 * sin(2 * phase - .7) * m) * k, 0, .03 * cos(phase - 1.95) * m * k); a('tail1', -.15 * k); a('tail2', -.05 * k); both('arm', .12 * k); by -= .03 * k; }
  // สันหลังกับคอแบ่งกันงอ
  for (const [p, q] of [['chest', 'spine'], ['neck', 'neck2']]) tgt[p] = tgt[q] = tgt[p].map(v => v * .5);
  // นิ้วเท้ากางตอนรับน้ำหนัก หุบตอนยก / นิ้วมือขยับทีละนิ้ว
  for (const [s, L] of [[1, 'L'], [-1, 'R']]) { const load = toeLoad[L]; for (let i = 0; i < 3; i++) { tgt['toe' + L + i][1] += (i - 1) * (.16 * load - .1); tgt['toe' + L + i][0] += .3 * (1 - load) + .07 * load * nz(.8, i + s * 3) * calm; } for (let i = 0; i < 2; i++) tgt['fin' + L + i][0] += (.12 + .3 * max(0, nz(1.9, i * 2 + s * 5 + 20))) * calm + .25 * gw * sin(phase + i * .8 + s); }
  for (const k in B) if (k !== 'jaw') B[k].rotation.set(flow(k + 0, tgt[k][0], dt), flow(k + 1, tgt[k][1], dt), flow(k + 2, tgt[k][2], dt));
  const ar = flow('reach', reach, dt); B.armL.scale.setScalar(ar); B.armR.scale.setScalar(ar); y = flow('y', y, dt); sq = flow('sq', sq, dt); j = flow('j', j, dt); tilt = flow('tilt', tilt, dt); smile = flow('smile', smile, dt); shut = clamp(flow('shut', shut, dt), 0, 1); blush = clamp(flow('blush', blush, dt), 0, 1); hand = false; rex.mood(tilt, smile); rex.blush(blush); rex.grin(flow('grin', grin, dt));
  jaw += (j - jaw) * (1 - exp(-dt * 18)); lid += (l - lid) * (1 - exp(-dt * 13)); py = max(y, st === 'hide' ? -2 : -.5); wink += (wk - wink) * (1 - exp(-dt * 22)); stretch = 1 + (sq - 1) * clamp(flopK * 1.1 - .05, 0, 1);
  rex.jaw(max(jaw, 0), shut); rex.lid(lid, wink, shutK(bk.t), shutK(bk.t - .014)); pupil += ((['love', 'surprise', 'happy', 'eat', 'play'].includes(st) ? .53 : st === 'angry' || st === 'roar' ? .3 : .42) + .1 * night + .012 * sin(t * 1.7) - pupil) * (1 - exp(-dt * 4)); rex.pupil(pupil); ex += (gx - ex) * (1 - exp(-dt * 24)); ey += (gy - ey) * (1 - exp(-dt * 24)); rex.look(ex + .012 * nz(3.1, 30), ey + .009 * nz(3.7, 31)); G.position.y = py + lvl; G.scale.set(1 / Math.sqrt(stretch), stretch, 1 / Math.sqrt(stretch));
  const rp = rex.restPos, rs = rex.rest; B.hips.position.set(rp.hips.x + flow('bx', bx, dt), rp.hips.y + flow('by', by, dt), rp.hips.z);
  if (FORM.k) { B.head.scale.setScalar(1 - .1 * FORM.k); rex.tail.forEach((q, i) => { if (i) B[q.n].position.copy(rp[q.n]).multiplyScalar(1 + .12 * FORM.k); }); }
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
// ลอยหงายสลับว่ายคว่ำ: r = พลิกไปแค่ไหน (0 หงาย 1 คว่ำ), mode lap ว่ายวนเล่น / look ก้มหน้าดูปลา  ตอนคว่ำหัวชี้ไปทางหลังของ G
const surf = { on: false, r: 0, v: 0, t: 0, len: 7, mode: 'lap', sg: 1, ph: 0, a: 0, sp: 0, lk: 0, to: null, want: 0, up: 0, kick: 0 }, padK = () => surf.r * surf.r * (3 - 2 * surf.r);
function padStep(dt) {
  const ok = st === 'float' && !upFloat() && !(T > 10.4 && T < 12.1) && !(T > 34.1 && T < 35.5) && T < DUR.float - 10.5 && hug.x <= .01 && W3.supine[0] > .85;
  surf.want -= dt; if (!ok) { if (surf.on) { surf.on = false; surf.t = 0; } if (st !== 'float') { surf.t = 2.4; surf.want = 0; } }
  else { surf.t += dt; if (surf.want > 0 && surf.mode !== 'look') { surf.mode = 'look'; if (!surf.on) { surf.on = true; surf.sg = buddy.fs === 1 ? -1 : 1; } surf.t = 0; surf.len = 6.4; }
    else if (!surf.on && surf.t > 4.6 && !ask.on && T > 5) { surf.on = true; surf.mode = 'lap'; surf.t = 0; surf.len = 7 + Math.random() * 2.5; surf.sg = Math.random() < .5 ? -1 : 1; surf.to = null; }
    else if (surf.on && surf.t > surf.len) { surf.on = false; surf.t = 0; surf.mode = 'lap'; surf.want = 0; } }
  const g = surf.on ? 1 : 0; surf.v += (9 * (g - surf.r) - 5.6 * surf.v) * dt; surf.r = clamp(surf.r + surf.v * dt, 0, 1); if (surf.r <= 0 || surf.r >= 1) surf.v = 0;
  surf.lk += ((surf.on && surf.mode === 'look' ? 1 : 0) - surf.lk) * (1 - exp(-dt * 2.6)); surf.ph += dt * (2.6 + 3 * surf.sp); surf.up = hump(3.3, 3.8, 4.7, 5.2, surf.t) * surf.lk;
}
function padMove(q, dt) {   // ว่ายวนรอบจุดที่ลอยอยู่ ไม่ชนพี่น้อง
  const p = G.position, k = padK(), look = surf.mode === 'look'; let hd = view.yaw + .55 * (buddy.fs === 1 ? 1 : -1), v = 0; const hw = Math.tan(cam.fov * PI / 360) * cam.aspect * (view.D || 19.5) * .55, lt = (x, z) => (x - view.gx) * cos(view.yaw) - (z - view.gz) * sin(view.yaw);
  { const l = lt(p.x, p.z), o = l - clamp(l, -hw, hw), e = min(1, dt * .9) * k; p.x -= cos(view.yaw) * o * e; p.z += sin(view.yaw) * o * e; for (const [b, d] of [[buddy.g.position, 2.4], [fah.g.position, 1.8]]) { const dx = p.x - b.x, dz = p.z - b.z, r = Math.hypot(dx, dz) || 1; if (r < d) { const s = (d - r) * 1.4 * dt / r; p.x += dx * s; p.z += dz * s; } } }   // อยู่ในจอ และไม่เบียดน้อง
  if (!look) { const free = (x, z) => Math.hypot(x - buddy.g.position.x, z - buddy.g.position.z) > 1.9 && Math.hypot(x - fah.g.position.x, z - fah.g.position.z) > 1.2 && Math.hypot(x - LK.x, z - LK.z) < 4.3 && abs(lt(x, z)) < hw;
    if (!surf.to || Math.hypot(surf.to[0] - p.x, surf.to[1] - p.z) < .45) { const s = surf.sg, a0 = surf.to ? surf.a : Math.atan2(p.x - q.x, p.z - q.z); surf.a = a0; for (let i = 0; i < 6; i++) { surf.a += s * 1.1; surf.to = [q.x + 1.25 * sin(surf.a), q.z + 1.25 * cos(surf.a)]; if (free(...surf.to)) break; } }
    hd = Math.atan2(surf.to[0] - p.x, surf.to[1] - p.z); v = .82 * max(.15, cos(angTo(G.rotation.y + PI, hd))); }
  surf.sp += (v * k - surf.sp) * (1 - exp(-dt * 2)); const y = G.rotation.y + PI; G.rotation.y += clamp(angTo(y, hd) * 1.6, -1.25, 1.25) * k * dt; p.x += sin(y) * surf.sp * dt; p.z += cos(y) * surf.sp * dt;
  if ((surf.kick -= dt) < 0 && k > .7) { surf.kick = look ? .75 : .42; const x = p.x - sin(y) * .75, z = p.z - cos(y) * .75; garden.lake.ripple(x, z, look ? .3 : .5); if (!look) for (let i = 0; i < 4; i++) garden.lake.drop(x, LK.wl, z, (Math.random() - .5) * 1.1, .8 + Math.random() * .8, (Math.random() - .5) * 1.1, .012 + Math.random() * .012); else if (surf.up < .2) { const h = headW(); garden.lake.ripple(h.x, h.z, .35); if (Math.random() < .5) snd.play('blub', { gain: .3 }); } }
}
function padPose(a, both) {   // ท่าคว่ำทับท่าหงาย ตามสัดส่วนที่พลิก
  const k = padK(), m = surf.ph, L1 = surf.lk, up = surf.up, dn = L1 * (1 - up), go = .45 + .55 * clamp(surf.sp / .6, 0, 1), mid = sin(PI * k); for (const n in tgt) for (let i = 0; i < 3; i++) if (n !== 'hips') tgt[n][i] *= 1 - k;
  tgt.hips[0] += (.06 - .1 * dn) * k; a('hips', 0, PI * k * surf.sg, .05 * sin(m) * k); a('chest', (.04 + .06 * dn) * k, -.07 * sin(m * .5) * k); const sw = sin(surf.t * 1.7) * dn;
  a('neck', (-.42 + .5 * dn - .12 * up) * k, .22 * sw * k); a('head', (-.6 + .85 * dn - .12 * up) * k, .3 * sw * k, (.1 * sin(surf.t * 2.3) * dn + .05 * sin(m * .5)) * k);
  for (const [e, L] of [[1, 'L'], [-1, 'R']]) { const f = m + (e > 0 ? 0 : PI), u = m * .5 + (e > 0 ? 0 : .5); a('thigh' + L, (.36 + .42 * go * sin(f)) * k, 0, .15 * e * k); a('shin' + L, (.42 - .34 * go * sin(f - .7)) * k); a('foot' + L, (.6 + .28 * go * sin(f - 1.3)) * k); a('arm' + L, ((-.55 + .6 * go * sin(u * 2)) * (1 - .6 * dn) - .75 * mid) * k, 0, e * (.45 + .3 * cos(u * 2) + .4 * dn) * k); a('hand' + L, .35 * sin(u * 2 - .8) * k); }
  a('tail1', -1.2 * k, .14 * sin(m * .5 - .4) * k); a('tail2', -.12 * k, .24 * sin(m * .5 - 1.1) * k); a('tail3', .02 * k, .32 * sin(m * .5 - 1.9) * k); return k;
}
// เขียวกับฟ้าก็พลิกหงายพลิกคว่ำสลับกัน คนละจังหวะ พอส้มก้มดูปลาก็คว่ำดูด้วยกัน
const flop = { t: { on: false, t: 1.5, d: 5 }, f: { on: false, t: 3, d: 4.4 } };
function flopStep(dt) {
  const ok = st === 'float' && !hid.ph && !upFloat() && T > 1 && !(T > 10.2 && T < 12.1) && !(T > 34.1 && T < 35.5) && T < DUR.float - 10 && surf.want <= 0 && !(surf.on && surf.mode === 'look');
  for (const w of ['t', 'f']) { const f = flop[w]; if (!ok) { f.on = false; f.t = w === 't' ? 3.4 : 1.6; f.d = 4.4; continue; } if ((f.t += dt) > f.d) { f.on = !f.on; f.t = 0; f.d = (f.on ? 5.5 : 4) + Math.random() * 3; } }
}
const upFloat = () => st === 'float' && !hid.ph && (T > 12 && T < 23.5 || T > 35.4 && T < 43.6) && T < DUR.float - 13;   // ช่วงสาดน้ำ ลุกขึ้นมาลอยคอ
const LOOSE = ['soak', 'jump', 'land', 'fall', 'happy', 'friend', 'angry', 'surprise', 'hide', 'belly', 'swim', 'dive', 'emerge', 'float'];
const H0 = new THREE.Vector3(), J0 = new THREE.Vector3(), D0 = new THREE.Vector3(), K0 = new THREE.Vector3(), PL = new THREE.Vector3(), R1 = new THREE.Vector3(), QA = new THREE.Quaternion(), QB = new THREE.Quaternion(), QC = new THREE.Quaternion(), XA = new THREE.Vector3(1, 0, 0);
const wtS = () => stand();
// ส้มเดินไปเจอเขียวขวางอยู่ชิดตัว: หยุดรอให้ขยับก่อน ไม่ย่ำเท้าดันกัน
const giveWay = { t: 0, on: false }; function yieldTo(dt) {
  const q = buddy.g.position, dx = q.x - G.position.x, dz = q.z - G.position.z, d = Math.hypot(dx, dz) || 1, f = fwd(), ahead = (dx * f.x + dz * f.z) / d; giveWay.on = !tag.on && !dv.on && scare.t <= 0 && after !== hideIn && ahead > .35 && buddy.clear < .28;
  giveWay.t = giveWay.on ? giveWay.t + dt : max(0, giveWay.t - dt * .7); return giveWay.on && giveWay.t < 1.5 ? clamp((buddy.clear - .04) * 4.2, 0, 1) : 1;
}
function legs(dt) {
  { const w = 13, a1 = w * w * ((LOOSE.includes(st) ? 0 : gwT) - gw) - 2 * w * gwV, a2 = 400 * ((LOOSE.includes(st) ? 0 : 1) - plant) - 40 * plV; gwV += a1 * dt; gw = clamp(gw + gwV * dt, 0, 1); plV += a2 * dt; plant = clamp(plant + plV * dt, 0, 1); } const wgt = plant * clamp(stand() * 1.6 - .6, 0, 1); if (wgt < .002) return;
  const run = clamp((vel - 1.1) / 1, 0, 1), d = .62 - .17 * run, A = clamp(vel * (2 * PI / max(prV, 1.4)) * d / 2, 0, .34), go = clamp(vel * 5 + abs(yawV) * 1.6, 0, 1), rest = rex.rest, RP = rex.restPos;
  for (const [s, L] of [[1, 'L'], [-1, 'R']]) {
    const u = ((phase / (2 * PI) + (s > 0 ? 0 : .5)) % 1 + 1) % 1; let z, lift = 0, p;
    if (u < d) { const q = u / d; z = A * (1 - 2 * q); p = -.14 * (1 - ease(0, .14, q)) * clamp(A * 12, 0, 1) + (.12 + 2 * A) * ease(.55, 1, q); lift = .05 * (1 - ease(0, .36, q)); } else { const q = (u - d) / (1 - d); z = -A + 2 * A * ease(0, 1, q); lift = (.07 + .13 * run) * sin(PI * q) ** 1.3 + .05 * ease(.55, 1, q); p = (.12 + 2 * A) * (1 - ease(0, .45, q)) - .14 * ease(.4, 1, q) * clamp(A * 12, 0, 1) + .35 * run * sin(PI * q); }
    p *= gw * go; z *= gw; lift *= gw * go; toeLoad[L] = 1 - clamp(lift / .08, 0, 1); const roll = max(p, 0), T0 = rest['toe' + L], F0 = rest['foot' + L], c = cos(p), n = sin(p), oy = F0[1] - T0[1], oz = F0[2] - T0[2];
    J0.set(F0[0] + s * .015 * (1 - gw), T0[1] + oy * c - oz * n + lift + (p < 0 ? -.33 * n * .3 : 0) - (G.position.y - lvl), T0[2] + oy * n + oz * c + z); if (abs(lvl) > .004 && !dv.on && dv.fl < .02) { const sy = sin(G.rotation.y), cy = cos(G.rotation.y); J0.y += clamp(footY(G.position.x + J0.x * cy + J0.z * sy, G.position.z - J0.x * sy + J0.z * cy) - lvl, lvl > footY(G.position.x, G.position.z) + .02 ? -.02 : -.2, lvl > footY(G.position.x, G.position.z) + .02 ? .02 : .42); }
    const hip = B.hips, th = B['thigh' + L], sh = B['shin' + L], ft = B['foot' + L]; H0.copy(RP['thigh' + L]).applyQuaternion(hip.quaternion).add(hip.position);
    const a = RP['shin' + L].length(), b = RP['foot' + L].length(); D0.copy(J0).sub(H0); const dl = D0.length(), sf = a + b - .06, L0 = dl < sf ? max(dl, .3) : sf + .058 * (1 - exp(-(dl - sf) / .058)); D0.normalize(); const ca = clamp((a * a + L0 * L0 - b * b) / (2 * a * L0), -1, 1);
    PL.set(s * .12, 0, 1).addScaledVector(D0, -D0.z - s * .12 * D0.x).normalize(); K0.copy(D0).multiplyScalar(a * ca).addScaledVector(PL, a * Math.sqrt(1 - ca * ca));   // เข่าเทียบสะโพก
    QA.setFromUnitVectors(R1.copy(RP['shin' + L]).normalize(), PL.copy(K0).normalize()); QC.copy(hip.quaternion).invert().multiply(QA); th.quaternion.slerp(QC, wgt);
    QB.setFromUnitVectors(R1.copy(RP['foot' + L]).normalize(), PL.copy(D0).multiplyScalar(L0).sub(K0).normalize()); QC.copy(QA).invert().multiply(QB); sh.quaternion.slerp(QC, wgt);
    QA.setFromAxisAngle(XA, p); QC.copy(QB).invert().multiply(QA); ft.quaternion.slerp(QC, wgt); QA.setFromAxisAngle(XA, -roll * wgt * (1 - .6 * clamp(lift / .05, 0, 1))); B['toe' + L].quaternion.multiply(QA);
  }
}

/* ---------- แรงเหวี่ยง: ส่วนปลายตามมาทีหลังแล้วแกว่งจนนิ่ง [กระดูก, ปลาย, ความแข็ง, หน่วง, มุมมากสุด] ---------- */
let flopK = 1; const FLOP = [['neck', [0, .34, .1], 26, .5, .06], ['head', [0, .5, .7], 21, .42, .09], ['spine', [0, .3, .1], 30, .5, .05], ...rex.tail.map((q, i) => [q.n, [0, (q.e[1] - q.a[1]) * 3, (q.e[2] - q.a[2]) * 3], 24 - 1.4 * i, .5 - .022 * i, .07 + .02 * i]), ...['L', 'R'].flatMap(q => [['arm' + q, [0, -.2, .17], 22, .4, .16], ['fore' + q, [0, 0, .27], 17, .35, .28], ['hand' + q, [0, -.34, .17], 16, .4, .3], ['fin' + q + 0, [0, -.36, .15], 17, .42, .22], ['fin' + q + 1, [0, -.36, .15], 14, .4, .26]])].map(([n, p, w, z, m]) => ({ n, tip: new THREE.Vector3(...p), w, z, m, p: null, v: new THREE.Vector3(), o: new THREE.Vector3() }));
const GUT = { p: null, v: new THREE.Vector3(), o: new THREE.Vector3() }, S0 = new THREE.Vector3(), S1 = new THREE.Vector3(), S2 = new THREE.Vector3(), M0 = new THREE.Matrix4();
function spring(f, to, w, z, dt) {
  if (f.p) { const q = f.p.distanceTo(to); if (q > .8 && q < 3.2) f.p.sub(to).multiplyScalar((.8 + .3 * (1 - exp(-(q - .8) / .3))) / q).add(to); }
  if (!f.p || f.p.distanceTo(to) > 2) { f.p = to.clone(); f.v.set(0, 0, 0); f.o.copy(to); return; }
  const n = Math.ceil(dt / .009), h = dt / n; S2.copy(to).sub(f.o).divideScalar(dt); for (let i = 1; i <= n; i++) { S1.copy(f.o).addScaledVector(S2, i * h).sub(f.p).multiplyScalar(w * w); S1.addScaledVector(S2, 1.5 * z * w).addScaledVector(f.v, -2 * z * w); f.v.addScaledVector(S1, h); f.p.addScaledVector(f.v, h); } f.o.copy(to);
}
function follow(dt) {
  flopK += ((rollR.live ? .04 : 1) - flopK) * (1 - exp(-dt * 4));   // ตอนพลิกตัว แรงบิดคุมเอง ไม่ให้สปริงตีกับพื้น
  G.updateMatrixWorld(true);
  for (const f of FLOP) { const b = B[f.n]; S0.copy(f.tip).applyMatrix4(b.matrixWorld); spring(f, S0, f.w, f.z, dt); b.getWorldPosition(H0); D0.copy(S0).sub(H0).normalize(); K0.copy(f.p).sub(H0).normalize(); const an = D0.angleTo(K0); if (an < 1e-4) continue;
    QA.setFromUnitVectors(D0, K0); const m = f.m * Math.tanh(an / f.m) * flopK; QB.identity().slerp(QA, m / an); b.getWorldQuaternion(QC).premultiply(QB); b.parent.getWorldQuaternion(QA); b.quaternion.copy(QA.invert().multiply(QC)).normalize(); b.updateMatrixWorld(true); }
  const b = B.belly; b.position.copy(rex.restPos.belly); B.hips.localToWorld(S0.copy(b.position)); spring(GUT, S0, 19, .2, dt); D0.copy(GUT.p).sub(S0); const q = D0.length(); if (q > 1e-5) D0.multiplyScalar(.075 * Math.tanh(q * 1.4 / .075) / q); b.position.add(D0.transformDirection(M0.copy(B.hips.matrixWorld).invert()).multiplyScalar(q > 1e-5 ? .075 * Math.tanh(q * 1.4 / .075) : 0));
}

/* ---------- วางตัวกับพื้น: ตัวไม่จม หางทอดไปตามพื้น ---------- */
// จุดวัด [กระดูก, ตำแหน่งเทียบจุดหมุน, รัศมี] และปลายท่อนหาง [กระดูก, ปลาย, รัศมี]
const FEEL = [['footL', [.03, -.06, .17], [.185, .11, .22]], ['footR', [-.03, -.06, .17], [.185, .11, .22]], ['footL', [.035, -.075, .34], [.19, .075, .08]], ['footR', [-.035, -.075, .34], [.19, .075, .08]], ['hips', [0, -.07, .07], [.45, .46, .45]], ['hips', [0, .15, -.09], [.42, .4, .41]], ['tail1', [0, -.035, 0], [.3, .3, .3]]];
const TAILS = rex.tail.map(q => [q.n, [0, q.e[1] - q.a[1], q.e[2] - q.a[2]], q.rb]);
const TP = new THREE.Vector3(), TE = new THREE.Vector3(), TD = new THREE.Vector3(), TQ = new THREE.Quaternion(), TW = new THREE.Quaternion(), plus = (x, k) => x > 6 * k ? x : k * Math.log(1 + exp(x / k));
// หลับ: สลับกันพลิกตัวนอนหงายเท้าชี้ฟ้า [น้องส้ม, เขียวอี๋]
const TURNS = [[0, 0], [1, 0], [0, 1], [1, 1], [0, 1], [1, 0]], doze2 = { i: 0, t: 6, r: 0, b: 0 };
function snooze(dt) {
  if (st !== 'sleep') { doze2.i = 0; doze2.t = 6; doze2.r = doze2.b = 0; } else if ((doze2.t -= dt) < 0) { doze2.i = (doze2.i + 1) % TURNS.length; doze2.t = 8 + Math.random() * 5; [doze2.r, doze2.b] = TURNS[doze2.i]; if (doze2.r !== rollR.a) snd.play('rustle', { gain: .25 }); }
  rollR.step(st === 'sleep' && W3.prone[0] > .9 ? doze2.r : 0, dt, st === 'sleep' ? 2.6 : 7); if (rollR.live || rollR.n.rotation.z) rollR.place(m => buddy.lowest(buddy.spheres[1], m), -.17, dt);
}
// ข้อต่อน้องส้มทุกข้อ: เปลี่ยนท่าแล้วความเร็วต่อเนื่อง / กล้องมีน้ำหนัก
const silk = createFlow(Object.entries(B).filter(([n, o]) => o.isBone && !/jaw|brow|lid|tail/.test(n)).map(([n, o]) => [o, /thigh|shin|foot|toe/.test(n) ? .15 : /arm|fore|hand|fin/.test(n) ? .055 : .04])), camP = createGlide(), camL = createGlide(), LOOK = new THREE.Vector3(); let camOn = false, lowS = 0, tailW = 1;
const silkU = createFlow(rex.tail.map((q, i) => [B[q.n], .028 + .004 * i]), 13);   // หางทุกข้อเร่งและผ่อนต่อเนื่อง ไม่สะบัดขาดตอน
const silkT = createFlow(rex.tail.map(q => [B[q.n], .02]), 9);
function rest() {
  const off = ['hide', 'swim', 'dive', 'emerge'].includes(st); tailW = dv.on ? 0 : tailW + ((off ? 0 : 1) - tailW) * .1; if (off) { lowS *= dv.on ? 0 : .86; G.position.y += lowS; if (tailW < .01) return; } G.updateMatrixWorld(true); let low = 0;
  if (!off) for (const [b, p, q] of FEEL) { const e = B[b].matrixWorld.elements; TP.set(...p).applyMatrix4(B[b].matrixWorld); low = max(low, lvl + .03 - (TP.y - Math.hypot(e[1] * q[0], e[5] * q[1], e[9] * q[2]))); }
  if (!off) { low = max(0, low - .075) * (1 - W3.prone[0]) * (1 - padK()); lowS += (low - lowS) * .32; G.position.y += lowS; } G.updateMatrixWorld(true);
  // ทิศที่หางเลี้ยวไปเมื่อแตะพื้น: นั่งทอดไปข้างหลัง หงายพับมาด้านข้าง
  const pk = 1 - padK(), f = fwd(), sd = clamp(W3.supine[0], 0, 1) * pk, bx = -f.x * (1 - .45 * sd) + f.z * .95 * sd, bz = -f.z * (1 - .45 * sd) - f.x * .95 * sd;
  TAILS.forEach(([n, p, rad], i) => {
    const b = B[n]; b.getWorldPosition(TP); TE.set(...p).applyMatrix4(b.matrixWorld); TD.copy(TE).sub(TP); const L = TD.length(); TD.divideScalar(L);
    const floor = rad + .035 + (abs(lvl) > .01 || dv.fl > .001 ? footY(TE.x, TE.z) + (lvl - footY(TE.x, TE.z)) * dv.fl * dv.fl * (3 - 2 * dv.fl) : 0), up = plus(floor - TE.y, .03) * tailW * pk, curl = i * .115 * sd; if (up < .002) return;
    const y = clamp((TE.y + up - TP.y) / L, -.96, .96), w = clamp(up / .22, 0, 1), c = cos(curl), s = sin(curl); let hx = TD.x + (bx * c + bz * s) * w * 1.6, hz = TD.z + (bz * c - bx * s) * w * 1.6; const h = Math.hypot(hx, hz) || 1, m = Math.sqrt(1 - y * y);
    TE.set(hx / h * m, y, hz / h * m); TQ.setFromUnitVectors(TD, TE); b.parent.getWorldQuaternion(TW); b.getWorldQuaternion(Q1).premultiply(TQ); b.quaternion.copy(TW.invert().multiply(Q1)).normalize(); b.updateMatrixWorld(true);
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
function nextSpot() { const a = Math.atan2(bf.p.x, bf.p.z) + chase.dir * (.9 + Math.random() * .8), q = 2 + Math.random() * .8; if (Math.random() < .22) chase.dir *= -1; bf.to.set(sin(a) * q, 1.7 + Math.random() * .65, cos(a) * q); V.copy(bf.to).setY(0); if (V.distanceTo(feedAt) < 1.5) { V.sub(feedAt).setLength(1.5).add(feedAt); bf.to.x = V.x; bf.to.z = V.z; } }
/* ---------- ไล่จับกับเพื่อน: ชวน → วิ่งไล่ → แตะตัวได้ → สลับกันไล่ ---------- */
const tag = { on: false, ph: '', t: 0, n: 0, rex: false, dir: 1, turn: 3, cool: 7, w: 0, to: new THREE.Vector3() }; let runK = 1, loopNext = false;
function startTag() { if (chase.on) endChase(); S.sleep = false; goal = null; route = []; face = false; Object.assign(tag, { on: true, ph: 'call', t: 0, n: 0, rex: tag.want ?? Math.random() < .5, dir: Math.random() < .5 ? 1 : -1, turn: 3, loop: false, run: 0, first: loopNext }); loopNext = false; buddy.play('prance', 'laugh', 99); go('spot'); if (!day.on) say(tag.first ? 'วิ่งอ้อมถ้ำกัน ไปเลย!' : tag.want === false ? 'จับพี่ให้ได้สิ!' : 'มาแข่งวิ่งไล่จับกัน!', 2); tag.want = null; ui(); }
function endTag(done) { if (!tag.on) return; tag.on = tag.loop = false; tag.cool = 38 + Math.random() * 40; runK = 1; buddy.chasing = false; buddy.top = 1; buddy.hold = 0; buddy.stop(); if (done) { buddy.play('sit', 'laugh', 4); S.joy = min(100, S.joy + 20); S.energy = max(5, S.energy - 5); go('laugh'); save(); ui(); } }
// ทางหนี: วิ่งวนรอบลาน บางจังหวะตัดผ่านกลางลานแล้วกลับทิศ
function flee2(p, q, yaw, dt) {
  if (tag.loop) return tag.to.copy(loopAt(p.x, p.z, tag.dir, 1.9));
  if ((tag.turn -= dt) < 0) { const a = Math.atan2(-p.x, -p.z), away = abs(angTo(a, Math.atan2(q.x - p.x, q.z - p.z))); if (away > .8 && Math.hypot(p.x, p.z) > 2.2) { tag.dir *= -1; tag.cut = 1.4; } tag.turn = 2 + Math.random() * 2; }
  if (tag.cut > 0) { tag.cut -= dt; const a = Math.atan2(p.x, p.z) + PI + tag.dir * .7; if (tag.cut > .7) tag.to.set(sin(a) * 2.9, 0, cos(a) * 2.9); if (Math.hypot(tag.to.x - p.x, tag.to.z - p.z) > .8) return tag.to; tag.cut = 0; }
  const a = Math.atan2(p.x, p.z) + tag.dir * .95; return tag.to.set(sin(a) * 2.75, 0, cos(a) * 2.75);
}
function tagging(dt) {
  tag.w += ((tag.on ? 1 : 0) - tag.w) * (1 - exp(-dt * 1.6)); if (!tag.on) { tag.cool -= dt; return; }
  if (!['spot', 'run', 'jump', 'happy'].includes(st) || hay > .5) return endTag(); tag.t += dt; const p = G.position, q = buddy.g.position, d = Math.hypot(q.x - p.x, q.z - p.z), toB = Math.atan2(q.x - p.x, q.z - p.z);
  if (tag.ph === 'run') {
    T = min(T, 3); const near = buddy.clear, lead = ease(.5, 1.7, tag.t), late = tag.cheer === 'r' && tag.loop ? 0 : tag.loop ? ease(.8, 1, tag.run) : ease(3.5, 7.5, tag.t), gap = 1.15 - 1.1 * late + .15 * sin(tag.t * 1.9), hot = tag.loop ? 1.24 : 1;
    if (tag.loop) { const w = tag.rex ? q : p, i = loopNear(w.x, w.z), e = ((i - tag.i) * tag.dir % 160 + 240) % 160 - 80; if (abs(e) < 40) tag.run += e / 160; tag.i = i; }
    const onLoop = u => { const t = loopAt(u.x, u.z, tag.dir, 1.5); return new THREE.Vector3(t.x, 0, t.z); };   // เริ่มห่าง แล้วค่อย ๆ ไล่ทัน
     if (tag.rex) { const f = buddy.fwd(); goal = tag.loop && near > .5 ? onLoop(p) : new THREE.Vector3(q.x - f.x * .5, 0, q.z - f.z * .5); const t = flee2(q, p, buddy.yaw, dt); buddy.to = [t.x, t.z]; buddy.run = true; buddy.chasing = false; buddy.top = 1.2 * hot; runK = hot * clamp(.83 + (near - gap) * .8, .22, 1.2) * (.12 + .88 * lead); }
    else { goal = flee2(p, q, G.rotation.y, dt).clone(); runK = .8 * hot; { const t = tag.loop && near > .5 ? onLoop(q) : p; buddy.to = [t.x, t.z]; } buddy.run = true; buddy.chasing = true; buddy.top = hot * clamp(1.16 + (near - gap) * 1.1, .3, 1.6) * (.12 + .88 * lead); }
    if (st !== 'run' && (!tag.rex || tag.t > .45)) go('run'); if (tag.cheer === 'r' && tag.loop ? tag.run > 1.04 || tag.t > 34 : tag.loop ? tag.run > .9 && near < .42 || tag.run > 1.12 || tag.t > 34 : tag.t > 4.5 && near < .42 || tag.t > 12) { tag.ph = 'got'; tag.t = 0; tag.n++; goal = null; route = []; runK = 1; buddy.chasing = false; buddy.play(tag.rex ? pick(['scared', 'prance']) : 'celebrate', tag.rex ? 'wow' : 'laugh', 99); buddy.look = Math.atan2(p.x - q.x, p.z - q.z); go(tag.rex ? 'jump' : 'happy'); face = false; say(tag.cheer === 'r' ? 'ถึงก่อนแล้ว! จับไม่ได้หรอก!' : tag.rex ? 'จับได้แล้ว!' : 'ว้าว! เขียววิ่งเร็วจัง!', 1.5); fx('h', '♥', proj(buddy.headTop())); snd.play(tag.rex ? 't_yeah' : 't_surprise', { gain: .7 }); }
    return;
  }
  { const r = angTo(G.rotation.y, toB); if (T > .3 && abs(r) > .3 && st !== 'jump') G.rotation.y += clamp(r * 2.6, -2.2, 2.2) * dt; buddy.look = Math.atan2(p.x - q.x, p.z - q.z); }
  if (tag.t > (tag.ph === 'call' ? 1.9 : st === 'jump' ? 1.6 : 2)) { if (tag.ph === 'got') { if (tag.n >= 4) return endTag(true); tag.rex = !tag.rex; if (queue.length) { const k = queue.shift(); start(k); return ui(); } } tag.ph = 'run'; tag.t = 0; tag.loop = tag.n === 1 || tag.n === 0 && tag.first; tag.run = 0; if (tag.loop) { if (!day.on) say('อ้อมถ้ำกัน ตามมาเลย!', 1.8); tag.i = loopNear(tag.rex ? q.x : p.x, tag.rex ? q.z : p.z); } tag.turn = 1.6 + Math.random() * 1.5; tag.cut = 0; const who = tag.rex ? q : p, ot = tag.rex ? p : q, a = Math.atan2(who.x, who.z); tag.dir = sin(Math.atan2(ot.x, ot.z) - a) > 0 ? -1 : 1; if (tag.loop) { const y = tag.rex ? buddy.yaw : G.rotation.y, t = [1, -1].map(d => { const u = loopAt(who.x, who.z, d, 3); return abs(angTo(y, Math.atan2(u.x - who.x, u.z - who.z))) + 4 * (((loopNear(ot.x, ot.z) - loopNear(who.x, who.z)) * d + 320) % 160 < 80); }); tag.dir = t[0] <= t[1] ? 1 : -1; } buddy.hold = 0; buddy.look = null; buddy.mv.setFace(tag.rex ? 'wow' : 'laugh'); if (!tag.rex) go('run'); }
}
/* ---------- คุยกัน: ผลัดกันพูด หันหากัน ปากขยับตามคำ ---------- */
const talk = { on: false, q: [], t: 0, cool: 6, r: 0, b: 0, h: 0, st: '', last: {}, pose: null, free: false }; let say2T = 0;
let say3T = 0; const say3 = (x, s) => { $('#bubble3').textContent = x; $('#bubble3').hidden = false; say3T = s; };
const say2 = (x, s = 2.2) => { $('#bubble2').textContent = x; $('#bubble2').hidden = false; say2T = s; };
const ago = { wet: -99, safe: -99, woke: -99, full: -99, played: -99, st: '', tag: false }, fresh = (k, s = 45) => clock - ago[k] < s;   // เพิ่งผ่านอะไรมา
const WHEN = { played: () => fresh('played') && !hay, wet: () => fresh('wet'), safe: () => fresh('safe'), woke: () => fresh('woke', 60), dry: () => !hay, butterfly: () => bf.on, fed: () => fresh('full', 60), bumped: () => clock - bump < 25 }; let bump = -99;   // เงื่อนไขของบท
// ลอยน้ำเล่นกัน: ผลัดกันสาดน้ำ [เวลา, ใครสาด, คำพูด, เสียง, สีหน้าเขียว]
const SPLASH = [[15, 'r', 'นี่แน่ะ! สาดน้ำใส่เลย!', 'play', 'shock'], [17.6, 't', 'หวาย! งั้นเอาคืนบ้างนะ!', 'yeah', 'excited'], [20.2, 'r', 'ฮ่า ๆ ไม่ยอมหรอก ซ่า!', 'laugh', 'laugh'], [22.2, 'f', 'นู๋ก็สาดเป็น! จึ๋ง ๆ', 'play', 'laugh'], [38, 't', 'เผลอแล้วนะพี่ส้ม! ซ่า', 'laugh', 'laugh'], [40.6, 'r', 'หนอยแน่! รับไปเลย!', 'play', 'excited']], splashy = { i: 0, sw: 0 };
function spray(w) { const a = headW().clone(), b = w === 'p' ? cam.position.clone().sub(a).setY(0).setLength(4).add(a) : buddy.head(), [f, t] = w === 'f' ? [fah.x.bones.head.getWorldPosition(new THREE.Vector3()), a] : w === 't' ? [b, a] : [a, b], dx = t.x - f.x, dz = t.z - f.z, y = LK.wl + .1; for (let i = 0; i < 26; i++) { const v = .75 + Math.random() * .5, q = (Math.random() - .5) * .9; garden.lake.drop(f.x + dx * .2, y, f.z + dz * .2, dx * .85 * v - dz * q * .4, 2.6 + Math.random() * 1.8, dz * .85 * v + dx * q * .4, .035 + Math.random() * .045); } garden.lake.splash(f.x + dx * .22, f.z + dz * .22, .6); garden.lake.ripple(t.x, t.z, .8); snd.play('splash', { gain: .5, rate: 1.25 }); if (w === 'r') { buddy.mv.jolt(.8); splashy.sw = .7; } }
// น้องฟ้าร่วมวง: อยู่ใกล้พอก็คุยบทสามตัว และแทรกต่อท้ายบทของพี่ ๆ
const fahNear = () => far(fah.g.position.x, fah.g.position.z) < 7.8 , join3 = (L, p = 1) => { const l = [...L].reverse().find(x => Array.isArray(x)), a = l && AFTER[l[1]]; if (!a || !fahNear() || Math.random() > p) return L; const i = L.lastIndexOf(l); return [...L.slice(0, i + 1), ...a.map(x => [...x]), ...L.slice(i + 1)]; };
const chat = (kind0, d = .1) => { const three = TRIO[kind0] && fahNear() && (talk.duo = (talk.duo || 0) + 1, talk.duo > 2 || Math.random() < .75); if (three) talk.duo = 0; const kind = three ? kind0 + '3' : kind0, L = three ? TRIO[kind0] : CHATS[kind0], fit = l => { const w = l.find(x => x && x.when); return !w || !!WHEN[w.when]?.(); }; const seen = talk.last[kind] ||= []; let i; const hot = L.map((l, n) => n).filter(n => L[n].some(x => x && x.when) && fit(L[n]) && !seen.includes(n)); if (hot.length && Math.random() < .8) i = pick(hot); else do i = Math.random() * L.length | 0; while (seen.includes(i) || !fit(L[i])); seen.push(i); if (seen.length > L.length * .6) seen.shift(); talk.g = ''; talk.gt = null; Object.assign(talk, { on: true, q: join3(L[i].filter(x => !x.when)), t: d, tri: three, st, pose: null, free: false }); };
const reply = k => { const r = REPLY[k]; if (r && !dv.on && !tag.on && far(buddy.g.position.x, buddy.g.position.z) < 6 && Math.random() < .95) { const v = talk.on && talk.q.find(x => typeof x === 'string'); if (v) promise(v.slice(1)); Object.assign(talk, { on: true, q: r.map(l => [...l]), t: 1.9, pose: null, free: true }); } };
const vo = { left: 0, next: 0, n: 0, last: '', gain: 1, rate: 1, ask: false };   // งุ้งงิ้งต่อจากเสียงแรกไปจนจบประโยค
const toP = x => /ครับ|พี่ ๆ|พี่จ๋า|พี่เขา|[เน]อะพี่(?!ส้ม|เขียว)|นะพี่(?!ส้ม|เขียว)|ๆ พี่จะ|พี่เชียร์/.test(x);   // ประโยคที่พูดกับคนดู
const bro = x => { const n = S.name || ''; return n.startsWith('ส้ม') || !n ? x : x.replace(/(สี)?ส้ม/g, (a, c) => c ? a : n.length < 9 ? n : 'ใหญ่'); };   // เรียกเพื่อนตามชื่อที่ตั้ง
const VJ = { surprise: .75, yeah: .5, play: .45, laugh: .35, happy: .35, woohoo: .5 };
/* ---------- หนึ่งวันของส้มกับเขียว: ตื่น วิ่งแข่ง เล่นน้ำ ดำน้ำ นอนกลางวัน ตกใจเสียงคำราม หาของกิน พระอาทิตย์ตก แล้วเข้านอน ---------- */
// แต่ละช่วงเป็นรายการขั้นตอน: yield วินาที หรือ yield [เงื่อนไข, รอนานสุด]  ผู้เล่นแตะสั่งอย่างอื่นเมื่อไรก็หยุดบท แล้วเริ่มช่วงถัดไปเมื่อว่าง
const day = { on: false, live: true, fresh: true, act: 0, gap: 1.2, g: null, w: null, t: 0, q: [], bst: null, nt: 0, free: false, met: false, fast: 1,
  stop() { if (!day.on) return; front.off(); tidyDay(); if (tag.on) endTag(); Object.assign(day, { on: false, g: null, w: null, q: [], bst: null, nt: 0, free: false, act: S.sleep ? 0 : 1, side: false, gap: 9 }); talk.on = false; talk.q = []; talk.cool = 4; } };
const tell = L => { day.q = join3(L).map(l => [...l]); return [() => !day.q.length && !talk.on, 40]; }, still2 = () => st === 'idle' && !talk.on && !queue.length && !route.length && !inWater();
// เดินเข้ามาใกล้จอ ยืนข้างกัน หันหน้ามองพี่ แล้วค่อยพูด (w = ลอยน้ำเข้ามาใกล้จอแทน, pi = กำลังพูดกับพี่อยู่)
const front = { on: false, s: 1, c: new THREE.Vector3(), b: null, pi: 0, w: 0, hold: false, off() { front.on = front.hold = false; front.b = null; front.w = 0; } };
function* meet(...L) {
  if (!front.on) { const y = view.yaw, rx = cos(y), rz = -sin(y), q = buddy.g.position, p = G.position; front.s = (q.x - p.x) * rx + (q.z - p.z) * rz >= 0 ? 1 : -1; front.c.set(sin(y) * 2.5, 0, cos(y) * 2.5); front.b = { x: front.c.x + rx * 1.25 * front.s, z: front.c.z + rz * 1.25 * front.s }; front.on = true;
    walkTo([new THREE.Vector3(front.c.x - rx * 1.25 * front.s, 0, front.c.z - rz * 1.25 * front.s)], null, 1.25); yield .3; yield [() => st === 'idle' && !route.length && Math.hypot(q.x - front.b.x, q.z - front.b.z) < .75, 11]; yield .4; }
  for (const l of L) yield tell(l);
}
const extra = k => { const L = DAILY[k], i = ((S.dl ||= {})[k] || 0) % L.length; S.dl[k] = i + 1; save(); return L[i]; }, odd = (k, n = 2) => { const i = (S.dl ||= {})['_' + k] || 0; S.dl['_' + k] = i + 1; save(); return i % n; };
/* ---------- ให้พี่ตอบ: ปุ่มคำตอบเด้งขึ้นหลังคำถาม แล้วน้องทำตามที่เลือกจริง ---------- */
const ask = { on: false, v: null, t: 0, open(q, L) { const box = $('#ask'); box.replaceChildren(Object.assign(document.createElement('p'), { textContent: bro(q) }), ...L.map((x, i) => Object.assign(document.createElement('button'), { type: 'button', textContent: bro(x), onclick() { if (!ask.on || ask.v !== null) return; ask.v = i; this.classList.add('hit'); snd.play('t_happy', { gain: .4 }); setTimeout(() => ask.off(true), 260); } }))); box.hidden = false; $('main').classList.add('asking'); Object.assign(ask, { on: true, v: null, t: 0 }); }, off(k) { ask.on = false; $('#ask').hidden = true; $('main').classList.remove('asking'); if (!k) ask.v = null; } };
function* pickOne(lines, L, sec = 15) { yield tell(lines); ask.open(lines[lines.length - 1][1], L); yield [() => ask.v !== null && !ask.on || ask.t > sec, sec + 3]; const v = ask.v; ask.off(); return v; }
function* choose(k) { const A = ASKS[k], i = yield* pickOne(A.q, A.o.map(o => o[0])); if (i === null) return null; if (A.o[i][2].length) yield tell(A.o[i][2]); return A.o[i][1]; }
const hop = (a, b, f = 'laugh', s = 2.4) => { if (a) perform(a); if (b) buddy.play(b, f, s); };
// พี่แตะระหว่างบท: น้องตอบสนองทันทีโดยบทไม่หยุด
const poke = { t: 0, n: 0, wet: 0, last: 0 }, drops2 = n => { for (let i = 0; i < n; i++) { const e = document.createElement('span'); e.className = 'd'; const s = 7 + Math.random() * 20; Object.assign(e.style, { left: Math.random() * 96 + '%', top: 8 + Math.random() * 62 + '%', width: s + 'px', height: s * 1.15 + 'px', animationDelay: Math.random() * .25 + 's' }); $('#fx').append(e); setTimeout(() => e.remove(), 2300); } };
const hitRex = () => hits.some(([b, x, y, z, q]) => ray.ray.distanceToPoint(B[b].localToWorld(V.set(x, y, z))) < q), hitBuddy = () => [['head', .75], ['spine4', .7], ['hips', .6]].some(([b, q]) => ray.ray.distanceToPoint(buddy.tri.bones[b].getWorldPosition(V)) < q);
function dayTap() {
  if (day.hit && day.hit()) return true; const w = hitBuddy() ? 't' : hitRex() ? 'r' : '';
  if ((st === 'float' || st === 'soak') && ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -LK.wl), V) && shoreQ(V.x, V.z) < 1.05) { poke.wet++; poke.last = clock; garden.lake.splash(V.x, V.z, 1); garden.lake.ripple(V.x, V.z, 1); snd.play('splash', { gain: .55, rate: 1.1 }); buddy.mv.jolt(.6); splashy.sw = .7; if (!talk.on && !day.q.length && clock - poke.t > 3.2) { poke.t = clock; const l = POKE.water[poke.n++ % POKE.water.length]; voice(l[0], l[1], l[2], 1.8); poke.back = .8; } return true; }
  if (w && scare.t <= 0 && !['fright', 'cower'].includes(st)) { const run = tag.on && tag.ph === 'run'; fx('h', '♥', w === 'r' ? headPt() : proj(buddy.headTop())); S.joy = min(100, S.joy + 1); if (w === 't') buddy.mv.jolt(.6); else if (st === 'idle' && !talk.on && !day.q.length && !ask.on) perform(pick(['laugh', 'wink', 'love', 'happy'])); if (run) { tag.cheer = w; tag.boost = 1.4; } if (!talk.on && !day.q.length && clock - poke.t > 3) { poke.t = clock; const l = pick(POKE[run ? w === 'r' ? 'runR' : 'runT' : w]); voice(w, l[0], l[1], 1.7); } else snd.play('t_laugh', { gain: .4, rate: w === 't' ? .82 : 1 }); return true; }
  return ask.on || front.on;
}
function* morning() {
  yield 1; day.nt = .35; day.bst = 'sleep'; yield .8; day.nt = 0; perform('wake'); yield [() => st === 'wake' && T > 1.3, 8]; yield tell(DAY.morning); day.bst = null;
  yield [() => still2() && !inCave() && !buddy.inCave(), 22]; yield* meet(DAY.hiP.slice(0, 2), ...(day.met ? [] : [DAY.hello])); day.met = true;
  if (odd('mo')) yield tell(extra('morning')); else if ((yield* choose('sleep')) === 'bad') { hop('jump', 'hop'); yield [() => st === 'idle', 5]; hop('jump', 'celebrate'); yield [() => st === 'idle', 5]; }
  yield tell(odd('go') ? DAY.morning2 : DAY.goRun); front.off();
}
// เสียงเงียบแล้ว: ส้มย่องไปชะโงกปากถ้ำ ออกไปมองรอบ ๆ ก่อน ปลอดภัยแล้วค่อยเรียกเขียวตามออกมา
const scoutTo = (z, x, v) => { walkTo([spot3(z, x)], null, v); if (z < 3.1) { route = []; goal = spot3(z, x); } return [() => st === 'idle' && !goal && !route.length, 12]; }, faceTo = q => { aim = view.yaw - Math.atan2(q.x - G.position.x, q.z - G.position.z); face = true; };
function* scouting() {
  front.hold = true; queue = []; go('idle'); toBed = false; yield tell(DAY.scout); yield scoutTo(2.7, .25, .5); start('look'); yield .7; yield tell(DAY.peep); yield [() => st === 'idle', 5];
  yield scoutTo(5, 1.7, .6); start('look'); yield [() => st === 'idle', 6]; faceTo(buddy.g.position); yield .9; yield tell(DAY.safe); front.hold = false; buddy.mv.setFace('smile'); yield [() => still2() && !buddy.inCave(), 14]; yield .6;
}
function* race() {
  for (let n = 0; n < 2; n++) {
    const L = odd('race') ? DAY.race : DAY.raceP; if (!n) yield* meet(L.slice(0, 2)); const c = yield* choose('cheer'); yield tell([['r', 'หนึ่ง... สอง... สาม! ไปเลยยย!', 'woohoo', 'wow']]); front.off(); loopNext = true; tag.want = false; start('tag'); tag.cheer = c; tag.boost = 0; yield [() => tag.on && tag.ph === 'run' && tag.t > 2.2 || !tag.on, 9]; { const [w, x, tone, f] = L[3]; voice(w, x, tone, 2); buddy.mv.setFace(f); }
    yield [() => !tag.on || tag.ph === 'got' && tag.t > 1.8, 50]; const won = tag.cheer; tag.cheer = null; if (tag.on) endTag(true); yield [still2, 10]; yield* meet(won === 'r' ? PLAY.winR : PLAY.winT); if (n || (yield* choose('again')) !== 'y') break;
  } front.off();
}
function* water() {
  yield tell(DAY.toLake); perform('soak'); yield [() => st === 'soak' && T > .8 && buddy.afloat, 34]; yield tell(odd('wa') ? DAY.water : DAY.waterP); perform('float'); yield [() => st === 'float' && T > 1.5 && buddy.afloat, 25]; yield tell(DAY.float);
  yield [() => st !== 'float' || T > 18, 24]; splashy.i = SPLASH.length; front.w = 1; yield 1.6; const j = yield* choose('join'); if (st === 'float' && j !== 'n') { spray('p'); drops2(9); yield .5; spray('p'); drops2(7); yield .4; yield tell(DAY.splashP); }
  poke.wet = 0; poke.last = clock; yield tell(PLAY.splash); poke.last = clock; const t0 = clock; yield [() => clock - poke.last > (poke.wet ? 4.5 : 8) || clock - t0 > 26, 28]; if (poke.wet > 2) yield tell(PLAY.splashEnd); else if (!poke.wet && st === 'float') { yield tell(PLAY.noTap); spray('p'); drops2(8); yield .8; }
  yield tell(odd('fish') ? DAY.fish : DAY.fishP.slice(0, 1)); yield tell(DAY.diveP); front.w = 0; perform('dive'); yield [() => dv.on, 40]; if (!dv.on) return; dv.len = 34; day.free = true; yield [() => !dv.on, 90]; day.free = false; yield [still2, 30];
}
// ซ่อนหา: ส้มวิ่งไปซ่อน เขียวถามพี่ว่าอยู่ไหน แล้วเดินไปหาตามที่พี่บอก
function* seek() {
  yield* meet(PLAY.count); front.off(); buddy.play('sit', 'sleepy', 60); const y = view.yaw, c = cos(y), s = sin(y), S3 = [[-3.2 * c - 2.2 * s, 3.2 * s - 2.2 * c], [spot3(-.6, -.5).x, spot3(-.6, -.5).z], [3.2 * c - 2.2 * s, -3.2 * s - 2.2 * c]], NM = ['ทางซ้าย', 'ในถ้ำ', 'ทางขวา'], k = odd('hs', 3), at = S3[[2, 1, 0][k]], me = [2, 1, 0][k];
  day.apart = day.seek = true; day.gaze = view.yaw; walkTo([...(me === 1 ? [MOUTH.clone()] : []), new THREE.Vector3(at[0], 0, at[1])], null, 1.7); yield [() => still2(), 16]; snd.play('t_laugh', { gain: .3 }); buddy.play('stand', 'laugh', 60); yield tell(PLAY.ready); let left = [0, 1, 2], ok = false;
  for (let n = 0; n < 2 && !ok; n++) { day.gaze = view.yaw; const i = yield* pickOne(n ? PLAY.where2 : PLAY.where, left.map(q => NM[q])), g = i === null ? me : left[i]; buddy.play('stand', 'curious', 60); buddy.goTo(S3[g][0], S3[g][1], true); const q = buddy.g.position; yield [() => Math.hypot(q.x - S3[g][0], q.z - S3[g][1]) < (g === me ? 2.3 : 1) || !buddy.to, 12]; buddy.play('stand', 'wow', 60); yield .5; ok = g === me; if (ok) { day.apart = day.seek = false; buddy.hold = 0; yield tell(PLAY.gotit); hop('laugh'); } else { left = left.filter(v => v !== g); yield tell(PLAY.nope); } }
  day.seek = false; if (!ok) { yield tell(PLAY.outs); } day.apart = false; buddy.hold = 0; yield [() => st === 'idle', 6]; if (inCave() || buddy.inCave()) { walkTo([new THREE.Vector3(.6, 0, .6)], null, 1.2); yield [() => still2() && !buddy.inCave(), 16]; }
}
function* noon() {
  yield* meet(DAY.backP); yield* choose('lunch'); front.off(); S.food = min(S.food, 90); perform('eat'); fruity = true; yield [() => hay > .5, 6]; yield tell(DAY.found); yield [() => !dish && !meal.on && st !== 'eat', 80]; yield [still2, 12];
  perform('yawn'); yield .5; yield tell(DAY.nap); yield tell(odd('np') ? DAY.napP.slice(0, 1) : DAY.napRace);
  day.nt = .2; start('doze'); queue = ['sleep']; yield [() => S.sleep && T > 1, 30]; yield 10;
  day.bst = 'wake'; day.nt = 0; yield 1.6; yield tell(DAY.wake.slice(0, 1)); perform('wake'); yield .6; day.bst = null; yield tell(DAY.wake.slice(1)); yield [() => still2() && !inCave() && !buddy.inCave(), 22];
  yield* meet(DAY.noonP.slice(0, 1)); if ((yield* choose('after')) === 'hide') return void (yield* seek()); front.off(); walkTo([new THREE.Vector3(-2.3, 0, 1.2), new THREE.Vector3(-1.2, 0, -1.2)], null, 1.05); yield [still2, 16]; start('curious'); yield 2.4;
  snd.play('farRoar', { gain: .95, far: .7 }); yield .8; route = []; goal = after = null; queue = []; toBed = false; face = false; go('fright'); voice('r', DAY.roar[0][1], 'surprise', 1.8); yield [() => st === 'cower' && T > 1.6 && buddy.inCave(), 26];
  yield [() => boss.done && !giant.on && boss.k < .05, 40]; yield tell(DAY.hideP); yield tell([...DAY.peek.slice(0, 2), ...DAY.peek.slice(3)]); yield* scouting(); yield* meet(DAY.clear); front.off();
}
/* ---------- เรื่องไม่คาดคิดวันละเรื่อง: ไข่ปริศนา ฝนตก ส้มแอบกินผลไม้ ---------- */
const snack = fruits.children[1].clone(); snack.scale.setScalar(1.7); snack.visible = false; scene.add(snack); const nab = { t: 0 };
const side = (r, f) => new THREE.Vector3(cos(view.yaw) * r + sin(view.yaw) * f, 0, -sin(view.yaw) * r + cos(view.yaw) * f);
const flank = () => { const q = buddy.g.position, p = G.position; return (q.x - p.x) * cos(view.yaw) - (q.z - p.z) * sin(view.yaw) >= 0 ? 1 : -1; };   // เขียวอยู่ฝั่งไหนก็ไปยืนฝั่งนั้น ไม่เดินสวนกัน
function* eggDay() {
  const g = flank(), e = side(0, 1.5), E = ev.egg; walkTo([side(-1.75 * g, 1.1)], null, 1.1); yield [still2, 10]; E.show(e.x, e.z, view.yaw); snd.play('rustle', { gain: .6 }); yield .9; day.apart = true; day.gaze = view.yaw; buddy.play('stand', 'wow', 60); { const q = side(1.85 * g, 1.0); buddy.goTo(q.x, q.z, true); } faceTo(e); yield tell(PLAY.egg); yield [() => !buddy.to, 9]; day.gaze = Math.atan2(e.x - buddy.g.position.x, e.z - buddy.g.position.z);
  yield tell(PLAY.eggAsk); day.hit = () => { if (ray.ray.distanceToPoint(V.set(e.x, .55, e.z)) > .85) return false; E.tap(); snd.play('twig', { gain: .8, rate: 1.3 }); buddy.mv.jolt(.5); return true; }; yield [() => E.open > 0 || day.t > 15, 17]; if (!E.open) { yield tell(PLAY.eggOwn); while (!E.open) { E.tap(); snd.play('twig', { gain: .7, rate: 1.3 }); yield .7; } } day.hit = null;
  snd.play('t_surprise', { gain: .5 }); startChase(); bf.enter(e.x, .9, e.z); yield .6; day.apart = false; buddy.hold = 0; yield tell(PLAY.eggOut); E.hide(); yield 13; endChase(); if (st !== 'idle') go('idle'); yield [still2, 12]; yield* meet(PLAY.eggEnd); front.off();
}
function* rainDay() {
  ev.to = 1; yield 2.6; yield tell(PLAY.rain); yield* meet(); const r = yield* choose('rain'); front.off();
  if (r === 'cave') { walkTo([MOUTH.clone(), DEEP.clone()], null, 1.5); yield [() => still2() && buddy.inCave(), 18]; yield tell(PLAY.drip); yield 5; ev.to = 0; yield 4; walkTo([new THREE.Vector3(.4, 0, .8)], null, 1.1); yield [() => still2() && !buddy.inCave(), 18]; }
  else { hop('happy', 'celebrate', 'laugh', 4); yield [still2, 8]; yield tell(PLAY.wet); tag.want = true; start('tag'); yield [() => !tag.on || tag.ph === 'got' && tag.t > 1.8, 40]; if (tag.on) endTag(true); yield [still2, 10]; ev.to = 0; yield 3; }
  yield* meet(PLAY.dry); front.off();
}
function* thief() {
  const g = flank(), f = side(1.05 * g, 1.3); day.apart = true; day.gaze = view.yaw; buddy.play('stand', 'smile', 60); { const q = side(1.8 * g, -.35); buddy.goTo(q.x, q.z); } walkTo([side(-2 * g, .2)], null, 1); yield [() => still2() && !buddy.to, 12]; day.gaze = view.yaw; snack.position.set(f.x, .3, f.z); snack.scale.setScalar(1.7); snack.visible = true; nab.t = 0; yield tell(PLAY.keep); buddy.play('sit', 'sleepy', 60); yield 1;
  yield tell(PLAY.sneak); walkTo([side(-.3 * g, 1.6)], null, .5); yield [() => still2(), 14]; faceTo(f); yield .8; start('curious'); yield .5; nab.t = .01; yield 1.3; snd.play('chomp', { gain: .6 }); yield [() => st === 'idle', 5]; walkTo([side(-1.7 * g, 1.2)], null, 1.2); yield [still2, 8]; buddy.play('alert', 'shock', 60); buddy.mv.jolt(.9); yield tell(PLAY.gone);
  day.apart = false; buddy.hold = 0; yield* meet(); const r = yield* choose('thief'); front.off(); if (r === 'told') { tag.want = false; start('tag'); yield [() => !tag.on || tag.ph === 'got' && tag.t > 1.6, 40]; if (tag.on) endTag(true); yield [still2, 10]; yield tell(PLAY.sorry); }
}
function* dusk() {
  day.nt = .3; yield 2; yield tell(odd('du') ? DAY.dusk : DAY.dusk2); yield* meet(DAY.duskP.slice(0, 1)); const r = yield* choose('tired');
  if (r === 'tired') { const y = view.yaw, rx = cos(y), rz = -sin(y), c = front.c.clone().add(new THREE.Vector3(sin(y) * .9, 0, cos(y) * .9)); front.b = { x: c.x + rx * 1.2 * front.s, z: c.z + rz * 1.2 * front.s }; walkTo([new THREE.Vector3(c.x - rx * 1.2 * front.s, 0, c.z - rz * 1.2 * front.s)], null, 1); yield [still2, 7]; perform('love'); buddy.play('sit', 'love', 5); for (let i = 0; i < 4; i++) { fx('h', '♥', headPt()); fx('h', '♥', proj(buddy.headTop())); yield .3; } yield tell(PLAY.hug); yield 1.2; }
  else if (r === 'ok') { hop('happy', 'prance', 'laugh', 4); yield [still2, 8]; }
  yield tell(odd('bye') ? extra('bed') : odd('ev2') ? DAY.homeP.slice(2, 4) : extra('evening')); yield tell(DAY.homeP.slice(4)); front.off();
  start('doze'); queue = ['sleep']; yield [() => st === 'doze' && T > .6 || S.sleep, 30]; yield tell(DAY.night); yield [() => S.sleep, 12]; day.nt = 1; yield 4;
}
/* ---------- ชวนคนดูคุยด้วยปุ่ม จำคำตอบไว้ถามต่อวันหลัง ---------- */
const hour = () => new Date().getHours(), inH = h => !h || (h[0] <= h[1] ? hour() >= h[0] && hour() < h[1] : hour() >= h[0] || hour() < h[1]), dayNo = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5), here = () => nap.t < 100;
const mem = () => S.mem ||= {}, asked = () => S.asked ||= {};
const nextTalk = () => { const d = dayNo(), M = mem(), A = asked(), old = RECALL.filter(r => { const x = M[r.k]; return x && x.v && (!r.v || x.v === r.v) && x.d < d && A['r_' + r.k] !== d && d - (A['r_' + r.k] || 0) > (r.v ? 0 : 3); }); if (old.length && Math.random() < .6) { const r = pick(old), x = M[r.k], w = d - x.d === 1 ? 'เมื่อวาน' : 'วันก่อน'; return { id: 'r_' + r.k, k: r.k, o: r.o, q: r.q.map(l => [l[0], l[1].replace('{w}', w).replace('{v}', x.v), ...l.slice(2)]) }; }
  const L = Object.keys(TOPICS).filter(k => inH(TOPICS[k].h) && A[k] !== d), P = L.length ? L : Object.keys(TOPICS).filter(k => inH(TOPICS[k].h)); P.sort((a, b) => (A[a] || 0) - (A[b] || 0) || Math.random() - .5); const hot = P.filter(k => TOPICS[k].h && A[k] !== d), k = hot.length && Math.random() < .55 ? pick(hot) : P[Math.random() * min(5, P.length) | 0]; return { id: k, k, ...TOPICS[k] }; };
function* effect(e) {
  if (e === 'dance') { hop('happy', 'celebrate', 'laugh', 4); yield [still2, 7]; }
  else if (e === 'hug') { const y = view.yaw, rx = cos(y), rz = -sin(y), c = front.c.clone().add(new THREE.Vector3(sin(y) * .9, 0, cos(y) * .9)); front.b = { x: c.x + rx * 1.2 * front.s, z: c.z + rz * 1.2 * front.s }; walkTo([new THREE.Vector3(c.x - rx * 1.2 * front.s, 0, c.z - rz * 1.2 * front.s)], null, 1); yield [still2, 7]; perform('love'); buddy.play('sit', 'love', 5); for (let i = 0; i < 4; i++) { fx('h', '♥', headPt()); fx('h', '♥', proj(buddy.headTop())); fx('h', '♥', proj(fah.headTop())); yield .3; } yield 1.6; }
  else if (e === 'breath') { for (let i = 0; i < 2; i++) for (const l of LACT.breath) { yield tell([l]); yield 2.4; } yield tell(LACT.breathEnd); }
  else if (e === 'quiet') { yield 3; yield tell(LACT.quiet); yield 3; }
}
const none = () => { miss.n++; miss.at = nap.t; return tell(NOANS[odd('no', NOANS.length)]); }, miss = { n: 0, at: 0 };
function* talkUp() {
  const c = nextTalk(); asked()[c.id] = dayNo(); save(); yield* meet(); const i = yield* pickOne(c.q, c.o.map(o => o[0]), 18); if (i === null) { yield none(); front.off(); return; }
  miss.n = 0; const o = c.o[i]; if (o[1] === '') { delete mem()[c.k]; delete asked()[c.k]; } else if (o[1] !== 0) mem()[c.k] = { v: o[1], d: dayNo() }; S.joy = min(100, S.joy + 4); save(); yield tell(o[2]); if (o[3]) yield* effect(o[3]); front.off();
}
/* ---------- เกมสั้น ๆ ที่เล่นกับคนดู ---------- */
function* rps() {
  yield* meet(); let n = 0; for (; n < 3; n++) { const i = yield* pickOne(n ? RPS.more : RPS.ask, RPS.n); if (i === null) { if (!n) yield none(); break; } miss.n = 0; const j = Math.random() * 3 | 0, w = (j - i + 3) % 3; hop('jump'); yield .5; yield tell([['r', RPS.me[j], 'yeah', 'curious']]); yield tell(w === 0 ? RPS.tie : w === 1 ? RPS.win : RPS.lose); if (w === 1) fx('h', '★', headPt()); } if (n) yield tell(RPS.end); front.off();
}
function* riddle() {
  yield* meet(RIDL.open); let n = 0; for (; n < 2; n++) { const [q, L, ok, ans] = RIDDLE[odd('rd', RIDDLE.length)], i = yield* pickOne([['f', q, 'curious', 'curious']], L); if (i === null) yield tell(RIDL.none); else { miss.n = 0; yield tell(i === ok ? RIDL.ok : RIDL.no); if (i === ok) { hop('happy', 'hop'); fx('h', '★', proj(fah.headTop())); } } yield tell([['f', ans, 'laugh', 'laugh', 'hop']]); if (i === null) { miss.n++; break; } if (!n) yield tell(RIDL.end); } front.off();
}
function* handAct() { yield* meet(); const k = Math.random() * 2 | 0, i = yield* pickOne(HAND.open, HAND.n); if (i === null) yield none(); else { miss.n = 0; yield tell(i === k ? HAND.ok : HAND.no); hop('laugh', 'hop'); yield [still2, 6]; } front.off(); }
function* dance() { yield* meet(); const i = yield* pickOne(DANCE.ask, DANCE.n); if (i !== null) miss.n = 0; yield tell(i === null ? DANCE.self : DANCE.go); const c = i ?? Math.random() * 3 | 0; for (let n = 0; n < 2; n++) { hop(['tail', 'jump', 'turn'][c], ['prance', 'hop', 'celebrate'][c], 'laugh', 3); yield [() => st === 'idle', 7]; } hop('happy', 'celebrate'); yield [still2, 7]; yield tell(DANCE.end); front.off(); }
function* story() { yield* meet(); const s = STORY[odd('st', STORY.length)]; yield tell(s.a); const i = yield* pickOne(s.q, s.o.map(o => o[0])); if (i !== null) miss.n = 0; yield tell(s.o[i ?? Math.random() * 2 | 0][1]); front.off(); }
function* napTime() {
  yield tell(LACT.nap[odd('nt', 3)]); if (here()) yield tell(LACT.napBye); perform('yawn'); yield .6; day.nt = .2; start('doze'); queue = ['sleep']; yield [() => S.sleep && T > 1, 30]; yield 22 + Math.random() * 16;
  day.bst = 'wake'; day.nt = 0; yield 1.6; yield tell(DAY.wake.slice(0, 1)); perform('wake'); yield .6; day.bst = null; yield tell(DAY.wake.slice(1)); yield [() => still2() && !inCave() && !buddy.inCave(), 22];
}
function* fly() { const e = side(0, 1.6); startChase(); bf.enter(e.x, .9, e.z); yield tell(LACT.fly); yield 12; endChase(); if (st !== 'idle') go('idle'); yield [still2, 12]; }
function* hide() { yield tell(LACT.seek); yield* seek(); }
// ตารางวันที่ไม่ซ้ำ: เลือกช่วงถัดไปจากน้ำหนัก เว้นช่วงที่เพิ่งเล่น  p = ต้องมีคนดูอยู่
const LIFE = { talk: { f: talkUp, w: 3, p: 1 }, rps: { f: rps, w: .9, p: 1 }, riddle: { f: riddle, w: .9, p: 1 }, hand: { f: handAct, w: .7, p: 1 }, dance: { f: dance, w: .8 }, story: { f: story, w: .9 }, race: { f: race, w: 1 }, water: { f: water, w: 1.2 }, noon: { f: noon, w: 1, gap: 7 }, egg: { f: eggDay, w: .5, gap: 7 }, rain: { f: rainDay, w: .5, gap: 7 }, thief: { f: thief, w: .5, gap: 7 }, nap: { f: napTime, w: .7 }, fly: { f: fly, w: .7 }, hide: { f: hide, w: .7 } };
const plan = { n: 0, len: 8, done: [], key: '' };
const nextAct = () => {
  if (day.act === 0) { plan.n = 0; plan.len = 7 + (Math.random() * 4 | 0); plan.done = []; plan.key = 'morning'; return morning(); }
  if (plan.n >= plan.len) { plan.key = 'dusk'; return dusk(); }
  const D = plan.done, R0 = S.recent ||= [], last = R0[R0.length - 1], shy = miss.n && nap.t > miss.at; let L = Object.keys(LIFE).filter(k => { const q = LIFE[k]; if (q.p && (shy || LIFE[last]?.p && k !== 'talk' || last === 'talk' && k === 'talk')) return false; if (k === 'nap' && (D.length < 3 || D.slice(-3).includes('noon') || D.includes('nap'))) return false; if (k === 'noon' && (D.length < 2 || D.slice(-2).includes('nap') || D.includes('noon'))) return false; if (k === 'water' && D.length < 1) return false; return k === 'talk' || !D.includes(k) && !R0.slice(-5).includes(k); });
  if (D.length === 5 && !D.includes('noon') && !D.includes('nap')) L = ['noon']; const w = k => LIFE[k].w * (LIFE[k].p ? here() ? 1.5 : .35 : 1); let t = L.reduce((s, k) => s + w(k), 0) * Math.random(), k = L.find(k => (t -= w(k)) <= 0) || L[0] || 'race';
  plan.n++; plan.key = k; D.push(k); R0.push(k); if (R0.length > 8) R0.shift(); save(); return LIFE[k].f();
};
const tidyDay = () => { day.seek = false; ask.off(); day.hit = null; if (day.apart || ev.to || ev.egg.g.visible) { day.apart = false; buddy.hold = 0; ev.to = 0; ev.egg.hide(); } snack.visible = false; tag.cheer = null; };
function living(dt) {
  if (!$('#start').hidden) return; const D = day; front.pi = max(0, front.pi - dt); if (st === 'spot' && !tag.on && !chase.on) go('idle'); if (D.on && front.on && st === 'idle' && !route.length && !goal) { const a = -front.s * .2; if (abs(angTo(G.rotation.y, view.yaw - a)) > .16) { aim = a; face = true; } }
  if (!D.on) {
    if (S.sleep && D.act) { D.act = 0; D.gap = 1e9; } if (!S.sleep && D.act === 0 && D.gap < 1e8) D.act = 1; if (!S.sleep && D.gap > 1e8) { D.act = 1; D.gap = 9; } if (nap.on) return;
    dv.thirst = max(dv.thirst, 18); if (D.gap < 60) tag.cool = max(tag.cool, 12); const free = D.act === 0 ? st === 'sleep' : still2() && !tag.on && !chase.on && !dv.on && !lead.on && !dish && !meal.on && !hid.ph && scare.t <= 0 && !hug.on && !nose.on && !toBed && !inCave() && !tour && snd.quiet > .9;
    if ((D.gap -= dt) > 0 || !free) return; due.k = ''; dv.plan = []; dv.deep = dv.exit = dv.go = false; talk.on = false; talk.q = []; Object.assign(D, { on: true, fresh: false, free: false, bst: null, nt: S.sleep ? night : 0, q: [], w: 0, t: 0, g: nextAct() });
  }
  snd.prowlIn(20); snd.bustIn(20); nap.t = min(nap.t, 1e6); dv.bye = true; S.energy = max(S.energy, 30);
  if (!D.free) { talk.cool = max(talk.cool, 1.5); mumble.t = max(mumble.t, 1.5); talk.asked = true; if (st === 'soak') T = min(T, 12.8); if (st === 'float' && (D.q.length || front.w)) T = min(T, 34); if (st === 'cower' && (D.q.length || talk.on)) T = min(T, DUR.cower - 1); }
  if (ask.on) { ask.t += dt; front.pi = max(front.pi, .5); } if (poke.back > 0 && (poke.back -= dt) <= 0 && st === 'float') { spray('p'); drops2(8); }
  if (D.q.length) { if (!talk.on) Object.assign(talk, { on: true, q: [D.q.shift()], t: .05, st, pose: null, free: st !== 'idle' }); else if (!talk.q.length && talk.t < .25) talk.q.push(D.q.shift()); }
  D.t += dt; if (typeof D.w === 'number' ? D.t < D.w : !D.w[0]() && D.t < D.w[1]) return;
  if (typeof D.w !== 'number' && D.t >= D.w[1]) (D.late ||= []).push(D.act + ':' + String(D.w[0]).slice(6, 60));
  const n = D.g.next(); D.t = 0;  if (!n.done) { D.w = n.value; return; }
  D.on = false; D.bst = null; D.g = null; tidyDay(); if (D.side) { D.side = false; front.off(); D.gap = max(D.gap, 6); talk.cool = 4; return; } const k = plan.key; D.act = k === 'dusk' ? 0 : 1; D.gap = k === 'dusk' ? (hour() >= 21 || hour() < 5 ? 150 : 24) : LIFE[k]?.gap ?? 4 + Math.random() * 6; talk.cool = 4;
}
// พูดแล้วทำจริง: คำชวนให้มาใกล้ พาทั้งคู่ขยับเข้าหากันจนถึงตัว
const hug = { on: false, t: 0, x: 0, who: 't', got: false, say: null, wait: 0, z: '', sit: 0, side: 1 };
const nearZ = () => dv.on ? 'u' : inCave() ? 'c' : atLake() ? 'l' : 'y';
const deed = text => { const d = DEED[text]; if (!d) return; if (d.slow && st === 'walk' && after !== hideIn && !toBed) pace = min(pace, .5); if (d.show && dv.on && !dv.up && dv.m !== 'lurk') { dv.m = 'hello'; dv.mt = 0; buddy.swim.spin = 1; } if (!d.near || tag.on || lead.on || nose.on || meal.on || dish) return; Object.assign(hug, { on: true, t: 0, who: d.near, got: false, say: d.say || null, wait: d.wait ? 5 : 0, z: nearZ(), sit: d.sit ? .9 : 0 }); buddy.hold = buddy.wait = buddy.jam.rest = 0; };
function nearing(dt) {
  if (hug.on) { hug.t += dt; hug.wait -= dt; if (hug.t > (hug.z === 'y' ? 9 : 13) || hug.z !== nearZ() || dv.on && dv.m === 'race' || upFloat() || tag.on || chase.on || lead.on || nose.on || meal.on || dish || S.sleep || scare.t > 0 && st !== 'cower' || ['run', 'shake', 'emerge'].includes(st)) hug.on = false; }
  const q = buddy.g.position, d = Math.hypot(q.x - G.position.x, q.z - G.position.z);
  if (!hug.on) { hug.wait = 0; hug.x = max(0, hug.x - dt * .45); return; }
  if (st === 'idle') wait = max(wait, 1.7); if (hug.t < 5) { if (dv.on && dv.m !== 'race') dv.mt = min(dv.mt, 1.2); mumble.t = max(mumble.t, 1.5); if (!talk.on) talk.cool = max(talk.cool, 1.5); } if (hug.sit > 0 && (hug.sit -= dt) <= 0 && st === 'idle' && (hug.z === 'y' || hug.z === 'l' && !inWater())) { go('sit'); talk.g = 'sit'; }
  if (buddy.clear > .26) hug.x = min(1.5, hug.x + dt * .7); else hug.x = max(0, min(hug.x, max(hug.x - dt, 2.85 - d)));
  if (!hug.got && hug.t > 1.9 && (buddy.clear < .42 || hug.x >= 1.5 && d < 1.9)) { hug.got = true; hug.wait = 0; fx('h', '♥', proj(buddy.headTop())); }
  if (hug.got && hug.say && !talk.on && talk.r <= 0 && talk.b <= 0) { const [w, x, tone, f] = hug.say; hug.say = null; voice(w, x, tone, 1.6); buddy.mv.setFace(f); talk.cool = max(talk.cool, 2.5); }
}
const voice = (who, text, tone, d, mute) => { if (st === 'float' && /ปลา/.test(text) && !/ปลาส้ม|ดำน้ำ/.test(text)) surf.want = 5; deed(text); front.pi = toP(text) ? d + .5 : 0; if (who === 't' && VJ[tone] && !buddy.fear) buddy.mv.jolt(VJ[tone]); text = bro(text); const g = (st === 'cower' ? .4 : .75) * (who === 't' ? 1.35 : 1), r = who === 't' ? .82 : who === 'f' ? 1.24 : 1; if (who === 'f') { say3(text, d); talk.f = d - .2; talk.r = talk.b = 0; fah.say(d - .2); } else if (who === 'r') { say(text, d); talk.r = d - .2; talk.b = 0; } else { say2(text, d); talk.b = d - .2; talk.r = 0; } const q = mute ? .8 : snd.play('t_' + tone, { gain: g, rate: r }) || .4; Object.assign(vo, { left: d - .3, next: min(q * .9, d), n: 0, gain: g * .8, rate: r, ask: /(มั้ย|หรอ|ไหน|อะไร|ดี|อะ|ไหม|กันดี)(…|\.\.\.)?\??$/.test(text) }); };
function babble(dt) { if (vo.left <= 0) return; vo.left -= dt; vo.next -= dt; if (vo.next > 0 || vo.left < .12) return; let k; do k = 't_s' + (1 + Math.floor(Math.random() * 8)); while (k === vo.last); vo.last = k; vo.n++; const end = vo.left < .45, q = snd.play(k, { gain: vo.gain * (end ? .9 : 1), rate: vo.rate * (end ? vo.ask ? 1.22 : .93 : 1 + .09 * sin(vo.n * 1.9) + (Math.random() - .5) * .12) }) || .22; vo.next = q * .84 + (Math.random() < .22 ? .13 : .01); }
const GEST = ['laugh', 'happy', 'surprise', 'roar', 'jump', 'love', 'wink'], gest = k => { if (k && GEST.includes(k) && st === 'idle' && !tag.on && !lead.on) { go(k); talk.g = k; return true; } };
/* เขียวอี๋ลงน้ำไปก่อน แล้วเรียกให้ตาม */
const lead = { on: false, ph: 0, t: 0, to: 'dive' };
// คำชวนที่รับปากแล้ว ถ้าโดนขัดจังหวะ (ตกใจ กิน ถูกจิ้ม) จะกลับมาทำต่อเมื่อว่าง
const due = { k: '', t: 0 };
const promise = k => { due.k = k; due.t = 45; };
// จมูกชนกันทักทาย: หันหน้าเข้าหากัน ค่อย ๆ ยื่นคอมาแตะ ค้างไว้ แล้วยิ้ม
const nose = { on: false, t: 0, h: 0, k: 0, d: 3.2, cool: 25 };
function nosing(dt) {
  nose.cool -= dt; nose.k += ((nose.on && nose.h > 0 && nose.h < 3 ? 1 : 0) - nose.k) * (1 - exp(-dt * 3.2)); if (!nose.on) return; nose.t += dt; talk.cool = max(talk.cool, 2); mumble.t = max(mumble.t, 1.5); const q = buddy.g.position, dx = q.x - G.position.x, dz = q.z - G.position.z;
  if (st !== 'idle' && st !== 'walk' || tag.on || chase.on || scare.t > 0 || scare.pend > 0 || S.sleep || dish || meal.on || atLake() || inCave() || queue.length || nose.t > 18) { nose.on = false; nose.cool = 40; return; }
  wait = max(wait, 1.2); const b = Math.atan2(dx, dz); aim = view.yaw - b; face = true; const ok = !buddy.to && Math.hypot(dx, dz) < nose.d + .45 && abs(angTo(G.rotation.y, b)) < .3 && abs(angTo(buddy.yaw, b + PI)) < .55 && stand() > .9;
  if (!nose.h) { if (ok) { nose.h = .01; buddy.mv.setFace('shy'); } return; } nose.h += dt; if (nose.h > .5 && nose.h < 3 && buddy.clear > .02) nose.d = max(2, nose.d - dt * .55);
  if (nose.h > 1.5 && nose.h - dt <= 1.5) { voice('t', 'จมูกชนกัน!', 'love', 1.5); buddy.mv.setFace('love'); fx('h', '♥', headPt()); } if (nose.h > 3.1 && nose.h - dt <= 3.1) { voice('r', 'จั๊กจี้อะ', 'laugh', 1.4); buddy.mv.setFace('laugh'); }
  if (nose.h > 4.8) { nose.on = false; nose.cool = 70 + Math.random() * 60; }
}
const keep = k => { due.k = ''; talk.cool = 20; if (k === 'nose') { buddy.side = G.position.x * cos(view.yaw) - G.position.z * sin(view.yaw) > 0 ? -1 : 1; Object.assign(nose, { on: true, t: 0, h: 0, d: 3.2 }); return; } if (k === 'dive') { dv.exit = true; perform('dive'); } else if (k.startsWith('lead')) Object.assign(lead, { on: true, ph: 0, t: 0, to: k === 'leadf' ? 'float' : 'dive' }); else { loopNext = k === 'loop'; tag.want = k === 'tag' ? false : null; perform('tag'); } };
function keeping(dt) { if (!due.k) return; if ((due.t -= dt) <= 0 || S.sleep || dv.on || tag.on) { due.k = ''; return; } if (due.k === 'dive' && !atLake()) { due.k = ''; return; } if (st !== 'idle' || talk.on || lead.on || scare.t > 0 || scare.pend > 0 || dish || meal.on || inCave() || toBed || queue.length) return; const k = due.k; if (k.startsWith('lead')) voice('r', 'ไปเล่นน้ำต่อกันเถอะ!', 'play', 1.8); keep(k); }
function leading(dt) {
  if (!lead.on) return; lead.t += dt; const q = buddy.g.position; if (tag.on || chase.on || scare.t > 0 || S.sleep || lead.ph < 3 && !['idle', 'walk'].includes(st) || lead.t > 18) { lead.on = false; if (lead.ph < 3 && !S.sleep && !tag.on) promise(lead.to === 'float' ? 'leadf' : 'lead'); return; }
  if (lead.ph < 3) { wait = max(wait, 1.5); const b = Math.atan2(q.x - G.position.x, q.z - G.position.z); aim = view.yaw - b; face = true; }
  if (lead.ph === 0 && (nearLake(q.x, q.z) && shoreQ(q.x, q.z) < .86 || lead.t > 14)) { lead.ph = 1; lead.t = 0; garden.lake.splash(q.x, q.z, .6); snd.play('splash', { gain: .5 }); voice('t', pick(['น้ำเย็นดี ลงมาได้เลยพี่ส้ม!', 'ตรงนี้ไม่ลึก มาเลย!']), 'woohoo', 2.2); buddy.mv.setFace('laugh'); }
  else if (lead.ph === 1 && lead.t > 2.3) { lead.ph = 2; lead.t = 0; voice('r', pick(['พี่ไปล่ะนะ เย้!', 'หลบหน่อย พี่มาแล้ว!']), 'yeah', 1.7); }
  else if (lead.ph === 2 && lead.t > .7) { lead.ph = 3; lead.t = 0; wade(lead.to === 'float' ? 'float' : 'soak'); }
  else if (lead.ph === 3 && (dv.on || ['dive', 'float', 'soak'].includes(st))) lead.on = false;
}
// เขียวอี๋พูดเองเป็นระยะ ตามสิ่งที่กำลังทำ
const mumble = { t: 6, last: [] };
function soloing(dt) {
  if (buddy.push > .4) bump = clock;
  if (!$('#start').hidden || talk.on || talk.f > 0 || talk.b > 0 || talk.r > 0 || sayT > .3 || lead.on || hid.ph || S.sleep || S.mute) { mumble.t = max(mumble.t, 1.2); return; } if ((mumble.t -= dt) > 0) return;
  const q = buddy.g.position, k = dv.on ? (dv.m === 'race' ? null : 'swim') : scare.t > 0 || ['cower', 'fright', 'doze', 'yawn', 'sleep'].includes(st) || inCave() || toBed || due.k ? null : tag.on ? (tag.ph === 'run' ? (buddy.chasing ? 'chase' : 'flee') : null) : buddy.dining ? (st === 'eat' ? 'eat' : 'graze') : st === 'float' && buddy.afloat ? 'float' : atLake() ? way() : buddy.v > .25 ? (st === 'walk' || st === 'run' ? 'follow' : 'walk') : st === 'idle' && Math.random() < .75 && ['safe', 'wet', 'played', 'full', 'woke'].find(q => fresh(q, 40)) || (SOLO[buddy.act] ? buddy.act : 'idle');
  if (!k || far(q.x, q.z) > 8) { mumble.t = 1; return; } const call = fahNear() && (FCALL[k] || []).filter(l => !mumble.last.includes(l[0])), L = call && call.length && Math.random() < .7 ? call : SOLO[k].filter(l => !mumble.last.includes(l[0]) && !(DEED[l[0]]?.near && (st === 'soak' && (T < 1.5 || T > 9) || st === 'float' && !(T > 2 && T < 6 || T > 24 && T < 29 || T > 44 && T < 50)))), l = pick(L.length ? L : SOLO[k]); mumble.last = [l[0], ...mumble.last].slice(0, 9);
  voice(l[3] || 't', l[0], l[1], 1.2 + l[0].length * .055); if (l[4]) Object.assign(talk, { on: true, q: [[...l[4]]], t: 1.35 + l[0].length * .055, pose: null, free: true }); buddy.mv.setFace(l[2]); talk.cool = max(talk.cool, 2.2); mumble.t = (tag.on ? 3.2 : 6) + Math.random() * 5;
}
// กำลังเดินลงน้ำ อยู่ในน้ำ หรือกำลังขึ้นฝั่ง: บทพูดริมน้ำเลือกตามนี้
const way = () => { const f = route[route.length - 1] || goal; if (f) return nearLake(f.x, f.z) && shoreQ(f.x, f.z) < 1 ? 'enter' : shoreQ(G.position.x, G.position.z) < 1.15 ? 'leave' : 'walk'; return st === 'shake' || st === 'emerge' || dv.exit && st === 'idle' ? 'leave' : inWater() ? 'soak' : 'shore'; };
function talking(dt) {
  splashy.sw = max(0, splashy.sw - dt); nosing(dt);
  if (st !== ago.st) { const k = { shake: 'wet', cower: 'safe', wake: 'woke', eat: 'full' }[ago.st]; if (k) ago[k] = clock; ago.st = st; } if (ago.tag && !tag.on) ago.played = clock; ago.tag = tag.on;
  nearing(dt); babble(dt); keeping(dt); leading(dt); soloing(dt);
  const near = Math.hypot(buddy.g.position.x - G.position.x, buddy.g.position.z - G.position.z) < 6.5, beat = 1 - .75 * abs(sin(clock * 9.5)); talk.r = max(0, talk.r - dt); talk.b = max(0, talk.b - dt); talk.f = max(0, (talk.f || 0) - dt); if (!talk.on && !talk.f) talk.see3 = talk.last3 = talk.tri = false; buddy.mouth = talk.b > 0 ? 1.1 * beat : 0;
  if (talk.gt && (talk.gt[1] -= dt) < 0) { if (talk.on && talk.st === 'idle') gest(talk.gt[0]); talk.gt = null; }
  if (talk.on) {
    if (!talk.free && st !== talk.st && !(talk.st === 'idle' && ['idle', 'walk', talk.g].includes(st)) || tag.on || scare.t > 0 && st !== 'cower') { const v = talk.q.find(x => typeof x === 'string'); if (v && !tag.on) promise(v.slice(1)); talk.on = false; talk.q = []; } else {
      if (st === 'cower' && scare.t > 0 && !talk.eek && talk.asked && !day.on) { talk.eek = true; talk.t = .3; talk.q = [['t', 'เดี๋ยวก่อน! มันยังไม่ไป', 'surprise', 'wow', 'scared'], ['r', 'ชู่ว... อยู่หลังพี่ไว้ทุกคน', 'hm'], ...(T < 9 ? [['t', 'คราวนี้ไปหรือยังนะ...', 'uhh', 'sad', 'scared'], ['r', 'ไปแล้ว ปลอดภัยแล้ว', 'nice']] : [])]; }   // มีเสียงบุกป่าอีกระหว่างกระซิบกัน
      if (st === 'idle' && !talk.free && !front.on) { wait = max(wait, 1.6); const b = Math.atan2(buddy.g.position.x - G.position.x + sin(view.yaw) * 2.8, buddy.g.position.z - G.position.z + cos(view.yaw) * 2.8); if (abs(angTo(G.rotation.y, b)) > .3) { aim = view.yaw - b; face = true; } }
      if (!(hug.on && !hug.got && hug.wait > 0 && talk.t < .3) && (talk.t -= dt) <= 0) { const l = talk.q.shift(); if (!l) { talk.on = false; talk.cool = 5 + Math.random() * 6; } else if (typeof l === 'string' && st !== 'idle' && talk.st === 'idle') { talk.q.unshift(l); talk.t = .2; } else if (typeof l === 'string') { const k = l.slice(1); talk.on = false; keep(k); }
        else { const d = 1.25 + l[1].length * .055; talk.t = d + .1; talk.see3 = l[0] === 'f' || talk.last3 || talk.q[0]?.[0] === 'f'; talk.last3 = l[0] === 'f'; if (l[0] === 'f') { voice('f', l[1], l[2], d); if (l[3]) buddy.mv.setFace(l[3]); if (l[4]) fah.act(l[4]); if (l[5]) talk.gt = [l[5], d * .7]; talk.pose = null; } else if (l[0] === 'r') { const g = talk.st === 'idle' && gest(l[4]); voice('r', l[1], l[2], d, g); if (l[3]) buddy.mv.setFace(l[3]); } else { voice('t', l[1], l[2], d); if (l[5]) talk.gt = [l[5], d * .7]; if (l[3] !== undefined) buddy.mv.setFace(l[3] || 'auto'); talk.pose = l[4] || null; } } }
    }
  } else if (st === 'cower') { const [a, b] = toCave(buddy.g.position.x, buddy.g.position.z); if (T < 2) talk.asked = talk.eek = false; else if (!talk.asked && T > 2.5 && T < 7 && scare.t <= 0 && (abs(a) < 1.6 && b < 1.2 && !buddy.to || T > 5)) { talk.asked = true; chat('cower'); }
  } else if (st === 'float' && buddy.afloat && !hid.ph && splashy.i < SPLASH.length && T > SPLASH[splashy.i][0] && T < DUR.float - 13) { splashy.i++; const [, w, l, tone, f] = SPLASH[splashy.i - 1]; voice(w, l, tone, 1.7); buddy.mv.setFace(f); talk.cool = max(talk.cool, [1, 2, 3, 5].includes(splashy.i) ? 4 : 2.5); spray(w);
  } else if (dv.deep && st === 'float' && T > DUR.float - 9.5 && T < DUR.float - 7) { dv.deep = false; dv.bye = true; chat('deep');
  } else if (['float', 'soak'].includes(st) && !dv.deep && !dv.bye && !dv.plan?.length && !hid.ph && !due.k && !queue.length && T > DUR[st] - 5.5) { dv.bye = true; together(st === 'float' ? [['t', 'ลอยจนตัวเปื่อยแล้ว ขึ้นกันไหม?', 'hm', 'silly'], ['r', 'ไปสิ! ใครถึงฝั่งก่อนชนะ', 'play', 'smile']] : [['r', 'ขึ้นไปตากแดดกันไหม?', 'play', 'smile'], ['t', 'ดีเลย! ขึ้นดี ๆ นะ', 'nice', 'smile']]);
  } else if (near && $('#start').hidden) { if (st === 'float' && dv.deep && T > DUR.float - 15) talk.cool = max(talk.cool, 1); talk.cool -= dt; if (talk.cool < 0 && !queue.length && !hungry() && !(meal.on && !dv.on)) { const k = lead.on ? null : st === 'idle' && !inCave() && !atLake() && !buddy.to && !lead.on ? (dv.thirst < 45 && Math.random() < .6 || Math.random() < .16 ? 'invite' : 'idle') : st === 'swim' && T > 3 && !dv.up && dv.m !== 'race' ? 'swim' : (st === 'float' || st === 'soak') && T > 4 && T < DUR[st] - (st === 'float' ? 19 : 8.5) ? 'lake' : st === 'doze' && !buddy.to ? 'bed' : null; if (k) chat(k); } }
  talk.h += ((front.pi > 0 && !dv.on ? clamp(angTo(G.rotation.y, view.yaw), -.9, .9) : talk.see3 && (talk.f > 0 || talk.r > 0) && !dv.on ? clamp(angTo(G.rotation.y, Math.atan2(fah.g.position.x - G.position.x, fah.g.position.z - G.position.z)), -.9, .9) : talk.on && near && !dv.on ? clamp(angTo(G.rotation.y, Math.atan2(buddy.g.position.x - G.position.x, buddy.g.position.z - G.position.z)), -.9, .9) : 0) - talk.h) * (1 - exp(-dt * 4));
}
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
function flip(on) { const y0 = G.position.y, y1 = on ? 5.1 : footY(...(q => [q.x, q.z])(lakePt(.42))) - 1.6, p = on ? null : lakePt(.42), dx = p ? p.x - G.position.x : 0, dz = p ? p.z - G.position.z : 0, d = new THREE.Vector3(dx, y1 - y0, dz); for (const f of FLOP) f.p?.add(d); GUT.p?.add(d); G.position.x += dx; G.position.z += dz; view.tx += dx; view.tz += dz; view.ty += on ? 5.1 : -view.ty + .4; view.fw = on ? .75 : 0; dv.on = on; garden.dive(on); dv.up = false; if (TR.W && TR.on) TR.W.root.visible = !on; if (TR.hop) { TR.hop = false; view.ax += dx; view.az += dz; view.gx += dx; view.gz += dz; } }
function swimTo() { const f = Math.random() < .45 && garden.under.nearFish(dv.p); if (f) { f.y = clamp(f.y - .7, .6, 4.4); dv.to.copy(f); } else { const a = Math.random() * 6.28, q = 1.2 + Math.random() * 3.4; dv.to.set(LK.x + cos(a) * q, .7 + Math.random() * 3.4, LK.z + sin(a) * q); } dv.t = 0; }
// ไล่จับใต้น้ำ: คนหนีว่ายวน คนไล่เร่งตาม พอถึงตัวก็สลับกัน
const ringAt = (p, out) => { const a = Math.atan2(p.x - LK.x, p.z - LK.z) + dv.rd * .75; return out.set(LK.x + sin(a) * 2.2, 2.7 + .9 * sin(dv.mt * .8 + 1), LK.z + cos(a) * 2.2); };
function racing(dt) {
  dv.rt += dt; const q = buddy.mid; if (dv.it === 'r') dv.to.copy(q); else ringAt(dv.p, dv.to); if (dv.it === 'r') ringAt(q, dv.flee ||= new THREE.Vector3()); dv.t = 0;
  if (dv.rt > 3.6 && buddy.clear < .22 || dv.rt > 7.5) { dv.rt = 0; dv.rn++; dv.it = dv.it === 'r' ? 't' : 'r'; if (dv.rn > 2) { dv.mt = 99; return; } dv.it === 't' ? voice('r', 'จับได้แล้ว! ตาเขียวไล่บ้าง', 'yeah', 1.9) : voice('t', 'โดนแล้ว! ตาพี่ส้มบ้างนะ', 'laugh', 1.9); garden.under.bubble(q, 14, 1.6); buddy.swim.spin = 1; }
}
let want0 = false;
function watering(dt) {
  padStep(dt); flopStep(dt);
  dv.thirst -= dt; if ((dv.uiT = (dv.uiT || 0) - dt) < 0) { dv.uiT = .3; if (dv.go && !['walk', 'dive'].includes(st) && !route.length && !queue.length && !dv.on) dv.go = false; const b = $('#swim'); if (b.dataset.w !== '' + wet2()) ui(); }
  if (dv.wf) { if (!['walk', 'soak'].includes(st)) dv.wf = 0; else if (st === 'soak') { if (T > 1.6 && !buddy.afloat && !talk.on) once('wf', () => voice('r', 'ลงมาเลยเขียว! พี่รออยู่', 'play', 1.8)); if (buddy.afloat && T > 1.2 || T > 20 || T > DUR.soak - 1) { start('dive'); dv.wf = 0; } } }
  const p = G.position; let want = 0;
  if (st === 'dive') {
    // สูดหายใจรอเขียวมาอยู่ข้าง ๆ ก่อน แล้วค่อยดำลงไปด้วยกัน
    if (T < .2) { dv.ok = false; dv.hold = 0; } if (T > .3 && !hid.ph && !talk.on) once('rd', () => voice('r', 'พร้อมนะเขียว...', 'hm', 1.5));
    if (!dv.ok && T > .85) { dv.hold += dt; const q = buddy.g.position, d = Math.hypot(q.x - p.x, q.z - p.z); if (dv.hold > .5 && buddy.afloat && d < 3.3 && buddy.clear > .1 || dv.hold > (hid.ph ? 6 : 11)) { dv.ok = true; if (!hid.ph) voice('t', 'ฮึบ!', 'yeah', 1); } else T = .85; }
    if (T > 1.05) once('sp', () => { garden.lake.splash(p.x, p.z, 1.1); snd.play('splash', { gain: .9 }); }); want = T > 2.15 ? 1 : 0; if (T > 2.7 && dv.f > .985) { flip(true); dv.ask = 0; dv.said = false; dv.top = 1; dv.p.set(p.x, 5.1, p.z); dv.v.set(0, -.9, 0); dv.len = 58; dv.z = 0; dv.m = 'happy'; dv.mt = 2; dv.go = false; if (dv.quick) { dv.quick = false; dv.rise = true; } dv.mi = 0; dv.roll = dv.rv = 0; swimTo(); dv.to.y = 1.8; go('swim'); snd.play('blub'); garden.under.bubble(headW(), 22, 2.4); ui(); } }
  else if (st === 'swim') {
    dv.t += dt; dv.mt += dt; const D3 = { happy: 4, down: 4.2, glide: 4.2, hello: 3.4, roll: 5.2, dash: 2.6, race: 15, straight: 4.4, turn: 2.3, play: 6.5, visit: 99 }; if (dv.mt > D3[dv.m] || (dv.up && !['happy', 'dash'].includes(dv.m)) || (dv.m === 'straight' && dv.mt > 1.5 && Math.hypot(dv.to.x - dv.p.x, dv.to.z - dv.p.z) < .8)) { const O2 = ['race', 'straight', 'turn', 'play', 'hello', 'roll', 'race', 'glide', 'dash', 'turn', 'down', 'happy']; dv.m = dv.up ? 'happy' : O2[dv.mi++ % O2.length]; dv.mt = 0; hand = true; const rx = cos(view.yaw), rz = -sin(view.yaw);
      if (dv.m === 'straight') { const o = (dv.p.x - LK.x) * rx + (dv.p.z - LK.z) * rz, q = (dv.mi > 1 && O2[(dv.mi - 2) % O2.length] === 'turn' ? sin(G.rotation.y) * rx + cos(G.rotation.y) * rz : -o) > 0 ? 1 : -1; dv.to.set(LK.x + rx * 4.3 * q, clamp(dv.p.y, 1.6, 3.2), LK.z + rz * 4.3 * q); dv.t = 0; }   // ข้ามจอไปตรง ๆ เห็นด้านข้าง
      if (dv.m === 'turn') { dv.y0 = G.rotation.y; dv.dir = angTo(G.rotation.y, view.yaw) >= 0 ? 1 : -1; snd.play('whoosh', { gain: .3 }); }   // หมุนผ่านด้านที่หันหากล้อง
      if (dv.m === 'race') { dv.it = Math.random() < .5 ? 'r' : 't'; dv.rt = 0; dv.rn = 0; dv.rd = Math.random() < .5 ? 1 : -1; talk.on = false; dv.it === 'r' ? voice('r', 'พี่ไล่นะ ว่ายหนีให้ทันล่ะ!', 'play', 1.9) : voice('t', 'ผมจะจับหางพี่ส้มให้ได้!', 'play', 1.9); }
      if (dv.m === 'play') { dv.to.set(LK.x + sin(view.yaw) * 1.6, 2.6, LK.z + cos(view.yaw) * 1.6); dv.t = 0; snd.play('t_woohoo', { gain: .7 }); }
      if (dv.m === 'dash') { const a = Math.atan2(dv.p.x - LK.x, dv.p.z - LK.z) + PI + (Math.random() - .5); dv.to.set(LK.x + sin(a) * 4.4, clamp(dv.p.y, 1.4, 3.4), LK.z + cos(a) * 4.4); dv.t = 0; snd.play('whoosh', { gain: .5 }); } if (dv.m === 'roll') snd.play('t_lol', { gain: .6 }); if (dv.m === 'hello') snd.play('t_woohoo', { gain: .7 }); }
    if (dv.m === 'lurk') { const x = LK.x - cos(view.yaw) * 1.25, z = LK.z + sin(view.yaw) * 1.25; dv.to.set(x, garden.under.floorY(x - LK.x, z - LK.z) + .8 + .05 * sin(clock * 1.2), z); dv.t = 0; }
    if (dv.m === 'race') racing(dt); const vm = { lurk: 1.9, race: dv.it === 'r' ? 1.5 + 1.3 * ease(1.2, 4.5, dv.rt || 0) : 2.9 - .65 * ease(1.2, 3, dv.rt || 0) - .75 * ease(3, 6, dv.rt || 0), happy: 1.35, down: 1.45, glide: .8, hello: .12, roll: .4, dash: 3.3, straight: 1.6, turn: .12, play: 1, visit: 1.7 }[dv.m]; { const g = dv.m === 'roll' ? 1 : 0; dv.rv += (22 * (g - dv.roll) - 9 * dv.rv) * dt; dv.roll += dv.rv * dt; }
    dv.z += ((dv.m === 'play' ? 1 : 0) - dv.z) * (1 - exp(-dt * 1.6));
    if (dv.up || hid.ph) dv.ask = 0; else if (dv.ask > 0) { dv.ask += dt; dv.mt = min(dv.mt, 1); if (dv.ask > 1 && !talk.on || dv.ask > 8) { dv.ask = 0; dv.rise = true; dv.said = true; } }
    else if ((dv.rise || T > dv.len) && !dv.said && !queue.length && !tour) { dv.ask = .01; dv.m = 'hello'; dv.mt = 0; together(dv.rise ? [['r', 'ขึ้นบกกันเถอะเขียว!', 'play', 'smile'], ['t', 'ไปสิ! ขึ้นพร้อมกันนะ', 'yeah', 'excited']] : pick(UPS)); dv.rise = false; }
    if (!dv.up && !dv.ask && (dv.rise || T > dv.len || (queue.length && !tour && T > 2) || (tour && T > 41))) { dv.up = true; dv.rise = false; dv.t = 0; dv.to.set(LK.x - AX.x, TOP, LK.z - AX.z); }
    V.copy(dv.to).sub(dv.p); const L = V.length(); if (!dv.up && dv.m !== 'play' && dv.m !== 'turn' && dv.m !== 'race' && dv.m !== 'lurk' && dv.m !== 'straight' && dv.m !== 'visit' && (L < .55 || dv.t > 7)) swimTo(); if (dv.m === 'turn') V.set(sin(G.rotation.y), 0, cos(G.rotation.y)); if (dv.m === 'turn') V.multiplyScalar(.1 + 1.5 * ease(1.35, 2.1, dv.mt)); else V.multiplyScalar(min(vm, L * 1.6 + (dv.m === 'play' ? 0 : .2)) / (L || 1)); dv.v.lerp(V, 1 - exp(-dt * (dv.m === 'dash' ? 3 : dv.m === 'race' ? 2.4 : 1.5))); const hv = Math.hypot(dv.v.x, dv.v.z), da = angTo(G.rotation.y, Math.atan2(dv.v.x, dv.v.z)); if (dv.m === 'turn') { const q = (dv.dir * PI * ease(.12, 1.75, dv.mt)); G.rotation.y = dv.y0 + q; } else if (dv.m === 'hello' || dv.m === 'play') G.rotation.y += clamp(angTo(G.rotation.y, view.yaw + (dv.m === 'play' ? .95 * Math.tanh(2.2 * sin(dv.mt * 1.05 + .3)) * (dv.dir || 1) : 0)) * 2.4, -2.4, 2.4) * dt; else if (dv.m === 'roll') G.rotation.y += clamp(angTo(G.rotation.y, view.yaw + 1.15) * 1.6, -1.4, 1.4) * dt; else if (dv.m === 'lurk' && hv < .35) G.rotation.y += clamp(angTo(G.rotation.y, view.yaw + .75) * 2, -1.8, 1.8) * dt; else if (hv > .12) G.rotation.y += clamp(da * 2.6, -2.1, 2.1) * dt * (dv.m === 'dash' ? 1.6 : 1);
    dv.p.addScaledVector(dv.v, dt * (.55 + .45 * max(0, cos(da)))); const fy = garden.under.floorY(dv.p.x - LK.x, dv.p.z - LK.z) + .35; if (dv.p.y < fy) dv.p.y = fy; p.x = dv.p.x; p.z = dv.p.z; dv.pit += ((dv.m === 'lurk' && hv < .3 && abs(dv.v.y) < .3 ? .34 : clamp(Math.atan2(dv.v.y, max(hv, .35)) * .75, -.75, .7)) - dv.pit) * (1 - exp(-dt * 2.4));
    if (dv.m !== 'lurk' && (dv.bub -= dt) < 0) { dv.bub = dv.m === 'dash' ? .07 : .5 + Math.random() * 1.3; if (dv.m === 'dash') { const q = B.tail3.getWorldPosition(new THREE.Vector3()); garden.under.bubble(q, 1, .8); } garden.under.bubble(headW(), 1 + Math.random() * 4 | 0); if (dv.m !== 'dash' && Math.random() < .5) snd.play('blub', { gain: .3 }); }
    const thru = TR.thru && dv.p.distanceTo(TR.thru) < 1.5; want = dv.up && dv.p.y > 4.7 || thru || TR.thru && want0 ? 1 : 0; want0 = !!want && !!TR.thru; if ((dv.up || TR.thru) && dv.f > .985) { if (TR.thru) { TR.thru = null; want0 = false; tripLake('cave'); TR.hop = true; TR.i = 4; TR.at = 'cave'; TR.stop = 160; TR.cs = 160; TR.s = 160; } flip(false); dv.sub = 1; go('emerge'); G.rotation.y = Math.atan2(-AX.x, -AX.z); snd.play('splash'); garden.lake.splash(p.x, p.z, 1.2); ui(); }
  } else if (st === 'emerge' && T > DUR.emerge - .05) { S.joy = min(100, S.joy + 20); S.food = max(5, S.food - 4); S.energy = max(5, S.energy - 8); S.clean = 100; glad = 9; save(); go('idle'); walkTo([LAND.clone()], () => start('shake'), 1); if (!hid.ph && !TR.ph) together([['r', 'ฮ้า! สนุกจังเลย!', 'woohoo', 'excited'], ['t', 'ขึ้นไปสะบัดน้ำกันก่อนนะ', 'nice', 'smile']]); ui(); }
  else if (st === 'soak') { if (T < 1) dv.bye = false; { const q = lakePt(.5, .1 + .16 * sin(T * .33)); if (hug.x > 0 && hug.who === 'r') { const b = buddy.g.position, dx = b.x - p.x, dz = b.z - p.z, l = Math.hypot(dx, dz) || 1; q.x += dx / l * hug.x * 1.3; q.z += dz / l * hug.x * 1.3; } p.x += (q.x - p.x) * dt * .3; p.z += (q.z - p.z) * dt * .3; } if (T > .1 && (dv.rip -= dt) < 0) { dv.rip = 1.3 + Math.random(); garden.lake.ripple(p.x + (Math.random() - .5) * .5, p.z + (Math.random() - .5) * .5, .45); } if (T > 5.2) once('b', () => snd.play('blub', { gain: .6 })); if (T > 8.4) once('s', () => { snd.play('slosh'); snd.play('t_yeah', { gain: .7 }); }); if (T > 8.4 && T < 10.2 && Math.random() < dt * 14) { const h = headW(); garden.lake.drop(h.x, LK.wl, h.z, (Math.random() - .5) * 1.4, 1.2 + Math.random(), (Math.random() - .5) * 1.4, .02); }
    if (T > DUR.soak - .1) { S.clean = min(100, S.clean + 12); S.joy = min(100, S.joy + 10); S.energy = min(100, S.energy + 6); glad = 9; save(); go('idle'); if (dv.plan?.[0] === 'float' && !queue.length && !tour && !hid.ph) { dv.plan.shift(); dv.exit = true; perform('float'); } else { walkTo([LAND.clone()], () => start('shake'), .9); } ui(); } }
  else if (st === 'float') { if (T < 1) { splashy.i = 0; dv.bye = false; } const q = lakePt(.42); if (front.w > 0) { q.x += sin(view.yaw) * 1.1; q.z += cos(view.yaw) * 1.1; } { const sh = 1.4 - hug.x * (hug.who === 'r' ? 1.2 : .35); q.x += cos(view.yaw) * sh + .25 * sin(T * .3); q.z -= sin(view.yaw) * sh; const r = Math.hypot(q.x - LK.x, q.z - LK.z), k = r > 3.9 ? 3.9 / r : 1; q.x = LK.x + (q.x - LK.x) * k; q.z = LK.z + (q.z - LK.z) * k; } if (T > .2) { const hk = 1 - padK(); if (surf.on || surf.r > .05) padMove(q, dt); p.x += (q.x - p.x) * dt * .35 * hk; p.z += (q.z - p.z) * dt * .35 * hk; G.rotation.y += hk * clamp(angTo(G.rotation.y, upFloat() ? Math.atan2(buddy.g.position.x - p.x + sin(view.yaw) * 1.1, buddy.g.position.z - p.z + cos(view.yaw) * 1.1) : view.yaw + (front.w > 0 ? .4 : 1.05) * (buddy.fs === 1 ? -1 : 1) + .2 * sin(T * .35)) * (upFloat() ? 1.8 : .8), upFloat() ? -1.5 : -.7, upFloat() ? 1.5 : .7) * dt; } if ((dv.rip -= dt) < 0) { dv.rip = 1.1 + Math.random(); garden.lake.ripple(p.x + (Math.random() - .5), p.z + (Math.random() - .5), .4); } if (T > .3) once('s', () => { snd.play('slosh'); garden.lake.splash(p.x, p.z, .4); }); if (T > 4) once('g', () => snd.play('t_hm', { gain: .5 }));
    if (T > DUR.float - .1) { S.joy = min(100, S.joy + 12); S.energy = min(100, S.energy + 10); S.clean = min(100, S.clean + 8); glad = 9; save(); go('idle'); walkTo([LAND.clone()], () => start('shake'), .9); ui(); } }
  else if (st === 'shake') { if (T > .1) once('r', () => snd.play('rustle', { gain: .8 })); if (T > .15 && T < 1.4) for (let i = 0; i < 2; i++) { const b = B[['hips', 'chest', 'head', 'tail2'][Math.random() * 4 | 0]].getWorldPosition(V), a = Math.random() * 6.28, v = 1.6 + Math.random() * 1.8; garden.lake.drop(b.x + cos(a) * .4, b.y + .15, b.z + sin(a) * .4, cos(a) * v, .8 + Math.random() * 1.6, sin(a) * v, .012 + Math.random() * .018, .05); } }
  dv.f = clamp(dv.f + (want ? dt * (dv.on ? 1.8 : 1.15) : -dt * (dv.on ? 1.1 : .8)), 0, 1); lens.U.uF.value = dv.f * dv.f * (3 - 2 * dv.f); lens.U.uW.value = dv.on ? 1 : 0; lens.U.uL.value = dv.on ? 0 : 1; { const s = !dv.on && (st === 'dive' && T > 1.3) ? 1 : 0; dv.sub = dv.sub || 0; dv.sv = (dv.sv || 0) + ((s ? 5 : 2.2) * (s - dv.sub) - (s ? 4.2 : 3) * (dv.sv || 0)) * dt; if (dv.on) { dv.sub = 1; dv.sv = 0; } else dv.sub = clamp(dv.sub + dv.sv * dt, 0, 1); dv.top = (dv.top || 0) + ((dv.on && (T < .5 && st === 'swim' || dv.up && dv.p.y > 2.6) ? 1 : 0) - (dv.top || 0)) * (1 - exp(-dt * 1.3)); } lens.U.uT.value = clock;
  { dv.fl += clamp((st === 'float' && T > 0 ? 1 : 0) - dv.fl, -dt * 1.5, dt * .9); if (st === 'float') dv.fy = LK.wl - .34 - .6 * stand() * ease(0, 1, T) + .035 * sin(clock * 1.2) - (.2 + .05 * surf.lk) * padK(); }
  { const k = dv.fl * dv.fl * (3 - 2 * dv.fl), f0 = footY(p.x, p.z), fb = LK.wl - 1.06 + .035 * sin(clock * 1.5), dq = f0 - fb, b = fb + .5 * (dq + Math.sqrt(dq * dq + .02)) ; lvl = dv.on ? dv.p.y : st === 'swim' ? lvl : (f0 > 0 ? f0 : b) + (dv.fy - (f0 > 0 ? f0 : b)) * k + (TR.dy || 0); } dv.w += ((!dv.on && atLake() ? 1 : 0) - dv.w) * (1 - exp(-dt * 1.4));
  const im = clamp((LK.wl - G.position.y) / .25, 0, 1), pr = W3.prone[0]; garden.lake.U.uB.value.set(p.x + sin(G.rotation.y) * .25 * (pr - W3.supine[0]), p.z + cos(G.rotation.y) * .25 * (pr - W3.supine[0]), .55 + .35 * max(pr, W3.supine[0]), im * .8);
}

/* ---------- กดดิน: ทุกส่วนที่แตะพื้นฝากรอยยุบไว้ตามน้ำหนัก ---------- */
const BODY = [['hips', [0, .02, .0], [.45, .5, .46], .95], ['chest', [0, .05, .05], [.4, .42, .4], .8], ['head', [0, .3, .35], [.58, .5, .66], 1.05]], IP = new THREE.Vector3(), IF = new THREE.Vector3();
let trT = -9;
// เท้าลงพื้น: บนดินหนักและแกรก ๆ ริมน้ำย่ำจ๋อม ๆ ยิ่งลึกเสียงยิ่งทุ้ม (คืนค่า true เมื่อเหยียบน้ำ)
let tr2 = 0; const tr2n = [0];
function tread2(q, run) {   // ฝีเท้าเขียวอี๋
  if (clock - tr2 < .07 || dv.on) return; tr2 = clock; const n = tr2n[0]++ % 4, dep = LK.wl - footY(q.x, q.z), k = clamp(run, 0, 1.2), pan = clamp(((q.x - view.ax) * cos(view.yaw) - (q.z - view.az) * sin(view.yaw)) / 5, -.7, .7);
  if (dep < .015) snd.play('footT', { gain: (.42 + .3 * k) * [1, .8, .92, .74][n], rate: 1 + .08 * k + [0, .07, -.05, .04][n], pan, far: .12 }); else snd.play('wade', { gain: .35 + .2 * k, rate: 1.25, pan });
}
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
    const b = B['foot' + L], e = b.matrixWorld.elements; IP.set(0, 0, .16).applyMatrix4(b.matrixWorld); B['toe' + L].getWorldPosition(IF); const fl = clamp(e[5], 0, 1), k = hide ? 0 : clamp(1 - (IF.y - (q => q > 0 ? q : min(0, q))(footY(IF.x, IF.z)) - rex.rest['toe' + L][1]) / .09, 0, 1) * ease(.5, .85, fl);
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
  if (buddy) return;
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
  dishT += dtp; if (st === 'eat' && T > .05) dish = false; if (!dish && st !== 'eat') fruity = false; dress(); if (dish) for (const f of fruits.children) f.scale.setScalar(1); const eating = st === 'eat' && T > .02 && T < DUR.eat - .05; meat.visible = eating || (dish && hay >= .6);
  if (meat.visible && !eating) { const q = min(1, dishT / .42), b = dishT > .42 ? .1 * abs(sin((dishT - .42) * 11)) * exp(-(dishT - .42) * 6) : 0; meat.position.set(meal.m.x, .3 + 1.7 * (1 - q * q) + b, meal.m.z); meat.rotation.set(0, Math.atan2(meal.m.x - meal.r.x, meal.m.z - meal.r.z) + .3, .06); meat.scale.setScalar(.82 * min(1, .2 + q)); flesh.scale.setScalar(1); flesh.visible = !fruity; }
  if (eating) {
    // เนื้อวางอยู่บนพื้น ขยับตามแรงฉีกของปาก กัดแล้วเล็กลง เหลือกระดูก
    let tug = 0, left = 1; for (const q of BITES) { tug += hump(q + .06, q + .2, q + .42, q + .62, T); left -= .22 * ease(q, q + .25, T); }
    const a = Math.atan2(meal.m.x - meal.r.x, meal.m.z - meal.r.z); meat.position.set(meal.m.x, .12 + .18 * left + .1 * tug, meal.m.z).addScaledVector(f, -.09 * tug); meat.rotation.set(-.35 * tug, a + .3 + .13 * tug * sin(T * 21), .06 + .12 * tug * sin(T * 21 + .6));
    meat.scale.setScalar(max(.001, .82 * (1 - ease(9.1, 9.6, T)))); flesh.scale.setScalar(max(.001, left)); flesh.visible = !fruity && left > .03; flesh.rotation.x = 0;
    if (fruity) { meat.position.set(meal.m.x, .3, meal.m.z); meat.rotation.set(0, a + .3 + .05 * tug * sin(T * 21), 0); meat.scale.setScalar(.82); fruits.children.forEach((q, i, L) => { const u = [4, 0, 1, 2, 3, 5, 6].indexOf(i), t0 = 1.5 + u * .78; q.scale.setScalar(max(.001, 1 - ease(t0, t0 + .3, T))); }); }
  }
  // พุ่มไม้: โผล่จากพื้น สั่นตามการขยับ
  let bs = 0; if (st === 'hide') { bs = hump(0, .5, 6.4, 7.2, T); bush.position.copy(G.position).setY(0).addScaledVector(f, .12); bs *= 1 + .025 * sin(T * 22) * hump(.8, 1.2, 5.2, 5.7, T); }
  bush.visible = bs > .01; if (bush.visible) bush.scale.set(bs, bs * (st === 'hide' ? .7 : 1), bs);
  { const q = spot3(.05); nest.position.copy(q); nest.rotation.y = CAVE.yaw; nest.scale.set(1.5, .62, 1.35); nest.visible = garden.home.cave.scale.x > .5; }
  puffT += dtp; breath.visible = puffT < 1.3; if (breath.visible) { const q = puffT / 1.3; B.head.localToWorld(breath.position.set(0, .1, 1.3)); breath.position.addScaledVector(f, .35 + q * .75); breath.position.y += q * .3; breath.scale.setScalar(sin(PI * min(1, q * .9 + .08)) * (1 + q * .7)); breath.rotation.y = G.rotation.y; }
  friend(f);
  const sk = st === 'sick' ? hump(0, .7, DUR.sick - .7, DUR.sick - .05, T) : 0; sick.visible = surf.visible = thermo.visible = sk > .01;
  if (sick.visible) { sick.position.copy(G.position).setY(0); sick.rotation.y = G.rotation.y; sick.scale.setScalar(max(.01, sk)); const bl = sick.userData.bl; bl.position.x = .006 * sin(T * 46); bl.position.y = (1 - sk) * 1.6; surf.scale.setScalar(max(.01, sk)); thermo.scale.setScalar(max(.01, sk * (1 - hump(4, 4.2, 5.3, 5.6, T)))); }
  fumes.forEach((q, i) => { const c = (T * .85 + i / 3) % 1, k = st === 'angry' ? hump(.2, .5, 3.3, 3.8, T) : 0; q.visible = k > .01; if (!q.visible) return; const s = i === 1 ? -1 : 1; B.head.localToWorld(q.position.set(s * (.72 + c * .6), .55 + c * .45 - (i === 2 ? .35 : 0), .35)); q.scale.setScalar(max(.01, sin(PI * min(1, c + .1)) * 1.25 * k)); q.rotation.y = view.yaw; });
  const pf = st === 'happy' && !TR.on ? hump(.1, .7, 3.3, 3.9, T) : 0; posies.visible = pf > .01; if (posies.visible) { posies.position.copy(G.position).setY(0); posies.rotation.y = view.yaw; posies.scale.setScalar(pf); posies.children.forEach((q, i) => { if (!q.isInstancedMesh) q.rotation.z = .1 * sin(T * 5 + i); }); }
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


/* ---------- ออกเดินทาง: เดินผ่านหกฉากต่อกัน แล้ววนกลับบ้าน ---------- */
const TR = { on: false, k: 0, ph: '', t: 0, s: 0, W: null, at: '', i: 0, cs: 0, mx: 0, pool: false, hold: 0, thru: null, hop: false, lc: { x: 0, z: 0, D: 19, up: 0, s: 0 }, g: null, w: 0, gt: 0, stop: 0, up: 0, ra: null, b: null, f: null, cam: null }, YAW = HEAD - PI / 2, V1 = 1.15;
const FAR = 1.24;   // เดินทาง: เฝ้าดูอยู่ห่าง ๆ
const SEE = { meadow: ['f', 'ว้าว! ดอกไม้เต็มไปหมดเลย', 'happy', 'excited'], tree: ['r', 'ดูสิ มีบ้านอยู่บนต้นไม้ด้วย!', 'surprise', 'wow'], fall: ['t', 'น้ำตกใหญ่จังเลย เดินดี ๆ นะ พื้นลื่น', 'hm', 'curious'], cave: ['r', 'ในถ้ำมีแสงด้วย ตามพี่มา!', 'play', 'excited'], beach: ['f', 'ทะเล! นู๋ได้ยินเสียงคลื่น', 'happy', 'excited'], stars: ['t', 'ค่ำแล้ว ดาวเต็มฟ้าเลย', 'love', 'love'], home: ['r', 'ใกล้ถึงบ้านเราแล้ว', 'happy', 'laugh'] };
const veil = (() => { const c = document.createElement('canvas'); c.id = 'veil'; c.hidden = true; $('#fx').after(c); let done = false; c.paint = () => { if (done) return; done = true; const w = c.width = 1300, h = c.height = 900, x = c.getContext('2d'), I = [PH.branch(), PH.bough(), PH.frond()]; x.fillStyle = '#0c1a10'; x.fillRect(w * .2, 0, w * .6, h); for (let i = 0; i < 620; i++) { const l = i / 620, im = I[i % 3], q = 130 + Math.random() * 150; x.save(); x.translate(w * (.13 + .74 * Math.random()), Math.random() * h); x.rotate(Math.random() * 6.28); x.filter = `hue-rotate(18deg) saturate(.8) brightness(${(.26 + .46 * l).toFixed(2)})`; x.drawImage(im, -q / 2, -q / 2, q, q); x.restore(); } }; return c; })();
/* ---------- กิจกรรมประจำฉาก: แวะหยุดเล่นแล้วเดินต่อ (x = ตามทาง, z = เข้าหากล้อง, มุม 0 = หันหากล้อง) ---------- */
const spot = (x, z) => tripAt(TR.stop + x, -z), here2 = p => { const [s, l] = tripS(p.x, p.z); return { x: s - TR.stop, z: -l, a: PI / 2 }; };
const rexTo = (x, z, a = 0, v = 1.1) => { TR.ra = null; go('walk'); goal = spot(x, z); route = []; after = null; pace = v; TR.ra2 = a; return [() => st !== 'walk', 9]; };
const put = (b, f) => { if (b) TR.b = b; if (f) TR.f = f; }, off2 = (o, p) => { const q = spot(o.x, o.z); return Math.hypot(q.x - p.x, q.z - p.z); }, there = (t = 8) => [() => st !== 'walk' && off2(TR.b, buddy.g.position) < .55 && (TR.f.ride || off2(TR.f, fah.g.position) < .5), t];
const local = (x, y, z) => spot(x, z).setY(y), idle2 = [() => st === 'idle', 6];
// มงกุฎดอกไม้บนหัวส้ม
// มงกุฎดอกไม้ของทั้งสามตัว: หาผิวหัวจริงแล้ววางดอกตามแนว (ส้มกับฟ้าเป็นวงบนหัว เขียวเรียงตามขอบแผงคอ)
const headGeo = g0 => { let g = null; g0.traverse(o => { if (o.isSkinnedMesh && (!g || o.geometry.attributes.position.count > g.attributes.position.count)) g = o.geometry; }); return g.attributes.position; };
const ringOn = (g0, c, rx, rz, dz, n, up, r = .06) => { const p = headGeo(g0), L = []; for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, x = cos(a) * rx, z = dz + sin(a) * rz; let y = -9; for (let k = 0; k < p.count; k++) if (Math.hypot(p.getX(k) - x - c[0], p.getZ(k) - c[2] - z) < r) y = max(y, p.getY(k) - c[1]); L.push([x, y, z, a]); } const t = L.map(q => q[1]).sort((u, v) => u - v)[n >> 1]; for (const q of L) if (q[1] < t - .25) q[1] = t - .25; return L.map((q, i) => [q[0], (L[(i + n - 1) % n][1] + 2 * q[1] + L[(i + 1) % n][1]) / 4 + up, q[2], [cos(q[3]) * .8, .75, sin(q[3]) * .8]]); };
const frillOn = (g0, c, n) => { const p = headGeo(g0), L = []; for (let i = 0; i < n; i++) { const a = PI * (.06 + .88 * i / (n - 1)), dx = cos(a), dy = sin(a); let m = 0, P = null; for (let k = 0; k < p.count; k++) { const x = p.getX(k) - c[0], y = p.getY(k) - c[1], z = p.getZ(k) - c[2]; if (z > .25 || z < -1.1) continue; const d = x * dx + y * dy, o = abs(x * dy - y * dx); if (o < .07 && d > m) { m = d; P = [x, y, z]; } } if (P) L.push(P); } return L.map(([x, y, z], i) => { const h = Math.hypot(x, y) || 1; return [x * (1 - .07 / h), y * (1 - .07 / h), z + .06, [x / h * .55, y / h * .55, .8]]; }); };
const CROWNS = { r: { b: B.head, s: 2.0, mk: () => ringOn(rex.group, rex.rest.head, .33, .27, 0, 13, .055) }, t: { b: buddy.crownAt.bone, s: 2.1, mk: () => frillOn(buddy.crownAt.group, buddy.crownAt.rest, 13) }, f: { b: fah.crownAt.bone, s: 1.5, mk: () => ringOn(fah.crownAt.group, fah.crownAt.rest, .2, .2, .0, 11, .035, .05) } };
for (const k in CROWNS) { const c = CROWNS[k]; c.g = new THREE.Group(); c.g.visible = false; c.b.add(c.g); }
const crown = CROWNS.r.g, crownOf = (cols, who = 'r') => { const C = CROWNS[who], RING = C.ring ||= C.mk(); for (const o of C.g.children) { o.geometry.dispose(); o.material.dispose(); o.dispose?.(); } C.g.clear(); const n = RING.length, q = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 7), std('#ffffff', { roughness: .7 }), n * 9), o = new THREE.Object3D(), c = new THREE.Color(), up = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1), m = new THREE.Matrix4(), l = new THREE.Matrix4(); let k = 0; RING.forEach(([x, y, z, u], i) => { up.set(...u).normalize(); const s = C.s * (1 + .17 * sin(i * 5)); o.position.set(x, y, z); o.quaternion.setFromUnitVectors(Z, up); o.scale.setScalar(s); o.updateMatrix(); m.copy(o.matrix); for (let j = 0; j < 9; j++) { const b = j * 2 * PI / 6 + i, e = j < 6 ? [cos(b) * .042, sin(b) * .042, .012, .034, .022, .012, b] : j === 6 ? [0, 0, .02, .02, .02, .015, 0] : [(j === 7 ? 1 : -1) * .075 * cos(i), .06 * sin(i * 2), -.008, .05, .022, .008, i + j]; l.makeRotationZ(e[6]); l.scale(new THREE.Vector3(e[3], e[4], e[5])); l.setPosition(e[0], e[1], e[2]); q.setMatrixAt(k, l.premultiply(m)); q.setColorAt(k++, c.set(j < 6 ? cols[i % cols.length] : j === 6 ? '#d8b84a' : '#4f7a35')); } }); q.castShadow = true; q.frustumCulled = false; C.g.add(q); C.g.visible = true; };
function* askT(lines, L) { return yield* pickOne(lines, L, 6); }
// 1 ทุ่งดอกไม้: ฟ้าไล่ผีเสื้อ แล้วทำมงกุฎดอกไม้ให้พี่ส้ม
function* actMeadow() {
  const bfy = TR.W.P.bf, P = TR.W.P; TR.cam = { x: 0, z: .6, D: 17, up: 0 }; put({ x: 2.4, z: -1.1, a: -.35 }, { x: .2, z: 1.7, a: .2 }); yield rexTo(-2.2, -.6, .45); yield there();
  yield tell([['t', 'หยุดดมดอกไม้กันก่อนนะ', 'nice', 'smile', 'sniff']]); yield 1.6; TR.b.pose = null; P.burst(TR.stop + 1.6, .5, -.2, ['#d94f8c', '#f3f0f4', '#9a6bd0', '#f1c7d8'], 60, 2.2, 3.2, 1.6); buddy.mv.jolt(1); snd.play('t_surprise', { gain: .5, rate: .8 }); yield tell([['t', 'ฮัดเช้ย! ละอองเข้าจมูกเขียว', 'surprise', 'shock'], ['r', 'ฮ่า ๆ กลีบปลิวเต็มเลย', 'laugh', 'laugh', 'laugh']]);
  yield tell([['f', 'ผีเสื้อ! นู๋จะจับให้ได้เลย', 'play', 'excited']]); TR.bfm = 'fly'; TR.bft = 0; TR.f.v = 2.3; TR.f.chase = true; yield 7.5; TR.f.chase = false; TR.bfm = 'horn'; put(null, { x: .3, z: 1.2, a: 1.2 }); yield there(5);
  yield tell([['f', 'มันไปเกาะเขาพี่เขียวแล้ว', 'surprise', 'wow'], ['t', 'ชู่ว... เขียวจะยืนนิ่ง ๆ เลยนะ', 'hm', 'shy']]); yield 1; TR.bfm = 'away'; yield tell([['f', 'บ๊ายบายนะผีเสื้อ', 'happy', 'smile', 'hop']]);
  const i = yield* askT([['f', 'พี่จ๋า นู๋จะทำมงกุฎให้พี่ส้ม เอาสีอะไรดี', 'curious', 'curious']], ['สีชมพู', 'สีม่วง', 'สีขาว']), k = i ?? Math.random() * 3 | 0; put(null, { x: -1.1, z: .9, a: -.9, pose: 'sniff' }); yield there(5); yield 1.8; TR.f.pose = null; fah.act('hop'); yield .5; const CC = [['#d94f8c', '#e58ab4', '#f1c7d8'], ['#9a6bd0', '#7a5ad0', '#c8a8ea'], ['#f3f0f4', '#e6e2ee', '#ffffff']]; crownOf(CC[k]); P.burst(TR.stop - 2, 2.4, -.4, ['#f1c7d8', '#ffffff', '#c8a8ea'], 26, 1.2, 1, 1.2); fx('h', '♥', headPt()); snd.play('t_love', { gain: .5 });
  yield tell([['r', 'ว้าว พี่หล่อขึ้นไหม', 'love', 'love', 'love'], ['t', 'เหมาะกับพี่ส้มมากเลย', 'laugh', 'laugh'], ['f', 'นู๋ทำเองเลยนะ!', 'happy', 'excited', 'happy']]); yield idle2;
  // ของพี่เขียว แล้วพี่ ๆ ทำคืนให้ฟ้า
  yield tell([['t', 'แล้ว... ของเขียวมีไหม', 'hm', 'shy'], ['f', 'มีสิ! นู๋ไม่ลืมพี่เขียวหรอก', 'happy', 'smile']]); put(null, { x: .9, z: .9, a: .9, pose: 'sniff' }); yield there(5); yield 1.7; TR.f.pose = null; fah.act('hop'); yield .5; crownOf(CC[(k + 1) % 3], 't'); P.burst(TR.stop + 2.2, 2.2, -.4, CC[(k + 1) % 3], 26, 1.2, 1, 1.2); fx('h', '♥', proj(buddy.headTop())); snd.play('t_love', { gain: .5, rate: .82 }); TR.b.pose = 'celebrate'; yield tell([['t', 'สวยจัง พี่จะใส่ไว้ทั้งวันเลย', 'love', 'love']]); yield .6; TR.b.pose = null;
  put(null, { x: .1, z: 1.3, a: 0 }); yield there(5); yield tell([['r', 'น้องฟ้าหลับตาก่อนนะ', 'play', 'smile'], ['t', 'พี่ ๆ ก็ทำไว้ให้เหมือนกัน', 'nice', 'smile']]); TR.b.pose = 'sniff'; perform('love'); yield 1.4; TR.b.pose = null; crownOf(CC[(k + 2) % 3], 'f'); P.burst(TR.stop + .1, 1.9, 1.3, CC[(k + 2) % 3], 26, 1.2, 1, 1.2); fx('h', '♥', proj(fah.headTop())); snd.play('sparkle', { gain: .35 }); snd.play('t_love', { gain: .45, rate: 1.24 });
  yield tell([['f', 'ของนู๋ก็มีด้วย! รักพี่ ๆ ที่สุดเลย', 'love', 'excited', 'happy'], ['r', 'ครบสามมงกุฎแล้ว สามพี่น้องเหมือนกันเลย', 'happy', 'laugh', 'happy']]); yield idle2;
}
// 2 บ้านต้นไม้: ฟ้านั่งชิงช้า พี่ช่วยแกว่ง
function* actTree() {
  const sw = TR.W.P.swing; TR.sw = { a: 0, k: 0, ph: 0 }; TR.cam = { x: 2.1, z: -2, D: 19, up: .02 }; put({ x: -.5, z: -1.6, a: PI / 2 + .35 }, { x: 1.9, z: -3.1, a: PI / 2, v: 1.6 }); yield rexTo(4.9, -2.3, -2.1); yield there(10);
  yield tell([['f', 'ชิงช้า! นู๋ขอเล่นก่อนนะ', 'play', 'excited', 'hop']]); put(null, { x: 2.5, z: -4.9, a: .55 - PI / 2 }); yield there(6); { const p = fah.g.position; TR.sw.from = [p.x, p.y, p.z]; TR.sw.on = 0; TR.f.pose = 'sit'; } yield 1.3;
  const i = yield* askT([['r', 'พี่แกว่งให้นะ จับแน่น ๆ', 'yeah', 'smile'], ['f', 'พี่จ๋า ให้พี่ส้มแกว่งแค่ไหนดี', 'curious', 'curious']], ['เบา ๆ ก็พอ', 'สูง ๆ เลย']), hi = i !== 0;
  for (let n = 0; n < 3; n++) { yield tell([['r', ['หนึ่ง...', 'สอง...', 'ฮึบ!'][n], 'yeah', 'laugh', n === 2 ? 'jump' : 0]]); TR.sw.k = (hi ? [.08, .15, .22] : [.05, .08, .11])[n]; snd.play('whoosh', { gain: .3 }); yield 1.2; }
  yield tell(hi ? [['f', 'วี้ด! เห็นยอดเขาเลย', 'laugh', 'laugh'], ['t', 'ระวังนะน้องฟ้า จับเชือกไว้', 'surprise', 'shock'], ['f', 'นู๋บินได้แล้ว!', 'happy', 'excited']] : [['f', 'สบายจังเลย เหมือนนอนเปล', 'nice', 'smile'], ['t', 'แบบนี้เขียวสบายใจหน่อย', 'nice', 'smile']]); yield 3.5;
  TR.sw.k = 0; yield [() => TR.sw.a < .035, 9]; TR.sw.off = 0; TR.f.pose = null; yield .9; TR.sw.on = undefined; TR.f.ride = null; put(null, { x: 2.3, z: -2.1, a: 0 }); yield there(5);
  yield tell([['f', 'ขอบคุณนะพี่ส้ม', 'love', 'love', 'happy'], ['r', 'ไว้เขียวตัวเล็กลงแล้วค่อยเล่นนะ', 'laugh', 'laugh', 'laugh'], ['t', 'พี่ส้ม! เชือกไม่ขาดหรอกน่า', 'hm', 'grumpy']]); yield idle2;
  const w = yield* askT([['r', 'ข้างหน้ามีทางแยก ไปทางไหนดี', 'curious', 'curious']], ['สไลด์ลงน้ำตก', 'สะพานลัดเข้าถ้ำ']); tripWay((w ?? +(Math.random() < .35)) ? 'bridge' : 'slide'); yield tell([TR.way === 'slide' ? ['f', 'สไลเดอร์! นู๋ชอบ!', 'happy', 'excited', 'hop'] : ['t', 'สะพานเชือกเหรอ เขียวจะเดินช้า ๆ นะ', 'hm', 'curious']]); yield idle2;
}
// 3 น้ำตก: ตะโกนแล้วน้ำตกตะโกนกลับ ละอองน้ำสาดเปียกทั้งสามตัว
function* actFall() {
  const P = TR.W.P; TR.cam = { x: 0, z: -.6, D: 18.5, up: .03 }; put({ x: 3, z: -.4, a: -.7 }, { x: .5, z: 1.5, a: .1 }); yield rexTo(-1.9, -.9, 1.9); yield there();
  const L = ['สวัสดีน้ำตก!', 'หิวข้าวแล้ว!', 'พวกเรารักกัน!'], i = yield* askT([['t', 'ที่นี่ตะโกนแล้วมีเสียงตอบด้วยนะ', 'hm', 'curious'], ['r', 'ให้พี่ตะโกนว่าอะไรดี', 'curious', 'smile']], L.map(x => x.slice(0, -1))), w = L[i ?? 2]; TR.ra = 2.6; yield 1.2; go('roar'); yield .35; voice('r', w, 'roar', 1.8); yield 1.9;
  for (let n = 0; n < 3; n++) { const p = proj(local(-1.5 + n * 1.6, 5.5 + n * 1.4, -11)); fx('echo', w.slice(0, -1) + '~', { x: clamp(p.x, 60, W2w() - 150), y: p.y }); snd.play('t_roar', { gain: .22 - n * .06, rate: 1.05 + n * .08 }); yield .65; }
  yield .5; yield tell([['f', 'น้ำตกพูดตามพี่ส้มด้วย!', 'surprise', 'wow', 'hop'], ['f', 'นู๋เอาบ้างนะ... แฮ่!', 'play', 'excited', 'roar']]); yield .3; fx('echo', 'แฮ่~', proj(local(1, 6, -11))); yield .9;
  snd.play('splash', { gain: .8 }); for (let n = 0; n < 5; n++) { P.burst(TR.stop - 4 + n * 2, 2.6, -3.6, ['#dfeef2', '#b8d8e0', '#ffffff'], 26, 2.6, 3, 5, .55); } drops2(16); buddy.mv.jolt(1); if (st === 'idle') perform('surprise'); fah.act('hop'); yield .5; yield tell([['t', 'หวาย! มันสาดน้ำกลับมา', 'surprise', 'shock']]); yield idle2;
  perform('shake'); fah.mv.shake(); buddy.mv.jolt(.8); TR.b.pose = 'prance'; for (let n = 0; n < 4; n++) { for (const p of [G.position, buddy.g.position, fah.g.position]) { const [s, l] = tripS(p.x, p.z); P.burst(s, 1.1, -l, ['#dfeef2', '#b8d8e0'], 7, 2.4, 1.6, 6, .5); } yield .35; } TR.b.pose = null; yield idle2; yield tell([['r', 'เปียกหมดเลย แต่เย็นดีจัง', 'laugh', 'laugh', 'laugh'], ['f', 'อีกรอบได้ไหม', 'happy', 'laugh']]); yield idle2;
}
// 3 ต่อ: ลงแอ่งน้ำตก ลอยตัว สาดน้ำ ดำลงเมืองหิน แล้วเลือกทางออก
const lookU = (x, y, z) => { const v = garden.under.ruins().at(x, y, z); v.x += LK.x; v.z += LK.z; return v; }, visit = v => { dv.m = 'visit'; dv.mt = 0; dv.mi = 0; dv.to.copy(v); dv.t = 0; return [() => dv.p.distanceTo(v) < .9, 9]; };
function* actPool(wet) {
  TR.pool = true; TR.hold = 34; TR.ra = null; TR.ra2 = undefined; dv.plan = []; dv.deep = dv.exit = dv.go = false; splashy.i = SPLASH.length; if (wet) { queue = []; route = []; go('soak'); } else perform('soak'); yield tell(wet ? [['r', 'รับแล้ว! เห็นไหม พี่บอกว่าจะรอ', 'laugh', 'laugh'], ['f', 'นู๋ทำได้แล้ว! ไม่กลัวแล้ว', 'play', 'excited']] : [['t', 'ค่อย ๆ เดินลงนะ ตรงกลางลึก', 'hm', 'curious']]); yield [() => st === 'soak' && T > 1.2 && buddy.afloat && fah.afloat, 22];
  const a = yield* askT([['r', 'น้ำเย็นชื่นใจจัง', 'nice', 'smile'], ['f', 'พี่จ๋า เล่นอะไรก่อนดี', 'curious', 'curious']], ['ลอยตัว', 'สาดน้ำ', 'ดำน้ำเลย']);
  if (a !== 2) { perform('float'); yield [() => st === 'float' && T > 1.5, 12];
    if (a !== 1) { TR.hold = 9.8; yield tell([['r', 'ลอยตัวดูน้ำตกสบายจัง', 'nice', 'smile'], ['f', 'นู๋ลอยได้เหมือนใบไม้เลย', 'happy', 'laugh']]); yield 5; }
    TR.hold = 20; if (st === 'float') T = max(T, 12.4); yield 2; for (const [w, l, tone, f] of [['r', 'รับไปเลย! ซ่า', 'play', 'shock'], ['t', 'หวาย! เอาคืนบ้างนะ', 'yeah', 'excited'], ['f', 'นู๋ก็สาดเป็น! จึ๋ง ๆ', 'play', 'laugh']]) { voice(w, l, tone, 1.6); buddy.mv.setFace(f); yield .4; for (let n = 0; n < 2; n++) { spray(w); snd.play('splash', { gain: .5, rate: 1 + n * .1 }); yield .45; } yield .8; } spray('p'); drops2(10); yield 1.2; }
  yield tell([['t', 'ข้างล่างมีอะไรแวววาวด้วย', 'curious', 'curious'], ['r', 'ดำลงไปดูกัน กลั้นหายใจนะ', 'play', 'excited']]); TR.hold = 34; perform('dive'); yield [() => st === 'swim', 32]; yield 2.6;
  yield tell([['f', 'ว้าว! มีเมืองหินอยู่ใต้น้ำตก', 'surprise', 'wow'], ['t', 'เสาพวกนี้เก่ามากเลยนะ', 'hm', 'curious']]);
  const RU = garden.under.ruins(); yield visit(lookU(-1.8, 2.6, -3.2)); RU.lit = 1; dv.m = 'hello'; dv.mt = 0; dv.mi = 9; snd.play('sparkle', { gain: .3 }); yield tell([['f', 'แมงกะพรุนส่องแสงให้นู๋ด้วย', 'happy', 'excited']]); yield 1.2; RU.lit = 0;
  yield visit(lookU(2.0, 2.0, -2.8)); dv.m = 'hello'; dv.mt = 0; dv.mi = 9; yield tell([['t', 'นั่นหอยโบราณ ตัวเป็นเกลียวเลย', 'surprise', 'wow'], ['r', 'ว่ายถอยหลังเก่งกว่าพี่อีก', 'laugh', 'laugh']]); dv.m = 'happy'; dv.mt = 0; swimTo(); yield 6; visit(lookU(0, 2.4, -1.5));
  const i = yield* askT([['r', 'มีทางไปสองทาง ไปทางไหนดี', 'curious', 'curious']], ['ลอดซุ้มเข้าถ้ำ', 'ขึ้นหน้าน้ำตก']);
  if (i !== 1) { yield tell([['r', 'ตามพี่มา ในซุ้มมีแสงด้วย!', 'play', 'excited']]); const g = RU.gate; yield visit(lookU(g[0], g[1] + .3, g[2] + 2.6)); TR.thru = lookU(...g); visit(TR.thru); snd.play('whoosh', { gain: .3 }); yield [() => !dv.on, 14]; }
  else { yield tell([['t', 'ขึ้นไปหายใจกันก่อนนะ', 'nice', 'smile']]); TR.hold = 0; dv.said = true; dv.m = 'happy'; dv.rise = true; yield [() => !dv.on, 16]; }
  TR.hold = 0; yield 1.4; yield tell(i !== 1 ? [['f', 'โผล่มาในถ้ำคริสตัลแล้ว!', 'surprise', 'wow'], ['t', 'ที่แท้น้ำตกกับถ้ำเชื่อมกันนี่เอง', 'nice', 'smile']] : [['f', 'กลับมาหน้าน้ำตกแล้ว', 'happy', 'laugh']]); yield [() => st === 'idle' && !inWater() && !route.length, 25];
  TR.pool = false; TR.b = here2(buddy.g.position); TR.f = here2(fah.g.position); if (i !== 1) { yield* actCave(); return; } TR.ra = .5; put({ x: 2.8, z: -.5, a: -.4 }, { x: .3, z: 1.5, a: .1 }); yield rexTo(-1.9, -.6, .4); yield there(); yield* actFall(); yield tell([['r', 'เดินไปดูถ้ำข้างหน้ากันต่อ', 'yeah', 'smile']]);
}
// ย้ายน้ำที่ลงเล่นได้ไปแอ่งที่กำลังใช้
function tripLake(k) { moveLake(k ? poolSpec(k === 'cave' ? POND : FALL) : null); LAND.copy(lakePt(1.24)); GATE.forEach((q, i) => q.set(GATES[i][0], 0, GATES[i][1])); garden.lake.place(!!k); garden.lake.U.dk.value.set(k === 'cave' ? '#7088b0' : '#ffffff'); if (TR.W?.P.cw) TR.W.P.cw.visible = k !== 'cave'; }
function tripDry() { if (dv.on) flip(false); Object.assign(dv, { f: 0, sub: 0, sv: 0, fl: 0, w: 0, top: 0, rise: false, up: false, ask: 0, plan: [], deep: false, exit: false, go: false, wf: 0 }); buddy.dryOff(); fah.dryOff(); TR.pool = false; TR.car = null; TR.dy = 0; RIDE.raft = null; TR.pig = null; TR.thru = null; TR.hold = 0; TR.hop = want0 = false; if (garden.under.ruins()) garden.under.ruins().lit = 0; }
// 4 ถ้ำคริสตัล: ร้องเพลงแล้วคริสตัลสว่างตามเสียง
const CRY = ['#1684a8', '#1fa880', '#b8388c', '#6a38c8'];
function* sing(w, c, n = 5) { const P = TR.W.P, h = () => proj(w === 'r' ? B.head.localToWorld(new THREE.Vector3(0, 1.1, .4)) : w === 't' ? buddy.headTop() : fah.headTop()); if (w === 't') TR.b.pose = 'bellow'; if (w === 'f') fah.act('happy'); if (w === 'r' && st === 'idle') go('happy'); for (let i = 0; i < n; i++) { talk[{ r: 'r', t: 'b', f: 'f' }[w]] = .34; if (w === 'f') fah.say(.34); P.lv[c] = 1; fx('note', i % 2 ? '♪' : '♫', h()); snd.play('t_hm', { gain: .4, rate: { r: 1, t: .82, f: 1.3 }[w] * [1, 1.12, 1.26, 1.12, 1.34][i] }); snd.play('sparkle', { gain: .16, rate: 1 + i * .08 }); yield .34; P.lv[c] = .25; yield .2; } if (w === 't') TR.b.pose = null; }
function* actCave() {
  const P = TR.W.P; TR.cam = { x: 0, z: -.4, D: 16.5, up: .02 }; put({ x: 2.7, z: -.6, a: -.5 }, { x: .1, z: 1.4, a: 0 }); yield rexTo(-2.1, -.8, .5); yield there();
  const who = ['r', 't', 'f'], i = yield* askT([['f', 'คริสตัลกะพริบตามเสียงนู๋ด้วย!', 'surprise', 'wow', 'hop'], ['t', 'ลองร้องเพลงกันไหม ใครร้องก่อนดี', 'nice', 'smile']], ['พี่ส้ม', 'เขียว', 'น้องฟ้า']), a = i ?? 2;
  for (let n = 0; n < 3; n++) { const k = (a + n) % 3; yield* sing(who[k], CRY[k]); yield .5; } yield idle2; yield tell([['r', 'พร้อมกันเลยนะ หนึ่ง สอง สาม!', 'yeah', 'excited']]);
  for (let n = 0; n < 7; n++) { for (const c of CRY) P.lv[c] = 1; P.lv[CRY[n % 4]] = .4; if (n % 2 === 0) { talk.r = talk.b = talk.f = .4; fah.say(.4); snd.play('t_happy', { gain: .3, rate: 1 + .06 * n }); } if (!n) { hop('happy', null); TR.b.pose = 'celebrate'; fah.act('happy'); } fx('note', '♪', headPt()); fx('note', '♫', proj(fah.headTop())); snd.play('sparkle', { gain: .2, rate: .9 + n * .07 }); P.burst(TR.stop + R2(-4, 4), 4 + R2(0, 2), R2(-4, 0), ['#9fe8ff', '#d0b8ff', '#b0ffe0'], 12, 1, .6, .7, .5); yield .5; }
  TR.b.pose = null; yield 1; yield tell([['t', 'ทั้งถ้ำสว่างไปหมดเลย', 'love', 'love'], ['f', 'เพลงของพวกเรา!', 'happy', 'excited', 'happy']]); for (const c of CRY) P.lv[c] = .12; yield idle2;
}
// 5 ชายหาด: ก่อปราสาททราย เลือกของปักยอด
function* actBeach() {
  const P = TR.W.P, dust = () => P.burst(TR.stop + R2(-.6, .6), .3, 2 + R2(-.4, .4), ['#c9bda6', '#a3957c'], 10, 1.2, 1.4, 5, .6); TR.cam = { x: 0, z: 1, D: 17, up: 0 }; put({ x: 2.6, z: 1.3, a: -PI / 2 + .3 }, { x: .1, z: -.3, a: 0, v: 1.6 }); yield rexTo(-2.5, 1.2, PI / 2 - .3); yield there();
  yield tell([['r', 'มาก่อปราสาททรายกันเถอะ', 'play', 'excited'], ['t', 'เขียวขุดทรายเก่งนะ ดูนี่', 'yeah', 'smile']]); TR.b.pose = 'dig'; fah.act('sniff'); for (let v = 0; v < 1; v += .05) { P.build(v); if ((v * 20 | 0) % 2 === 0) { dust(); snd.play('rustle', { gain: .22, rate: 1.2 }); } if (v > .4 && v < .46) { if (st === 'idle') perform('happy'); fah.act('hop'); } yield .38; } P.build(1); TR.b.pose = null; yield idle2;
  const i = yield* askT([['f', 'พี่จ๋า ปักอะไรบนยอดดี', 'curious', 'curious', 'hop']], ['เปลือกหอย', 'ปลาดาว', 'ธงใบไม้']); P.top[i ?? 2].visible = true; dust(); snd.play('sparkle', { gain: .4 }); yield .6; yield tell([['f', 'เสร็จแล้ว ปราสาทของพวกเรา!', 'happy', 'excited', 'happy']]);
  perform('jump'); yield .9; for (let n = 0; n < 24; n++) { P.castle.rotation.z = .07 * sin(n * 1.1) * (1 - n / 24); if (n % 6 === 0) dust(); yield .05; } P.castle.rotation.z = 0; buddy.mv.jolt(1); yield tell([['t', 'พี่ส้มอย่ากระโดด! มันโยกแล้ว', 'surprise', 'panic'], ['r', 'แหะ ๆ เกือบไปแล้ว', 'laugh', 'laugh', 'laugh']]); yield idle2; buddy.mv.setFace('auto');
}
// 6 เนินดูดาว: นั่งดูดาวตก ขอพรกับพี่
function* actStars() {
  const P = TR.W.P; TR.cam = { x: 0, z: 0, D: 18.5, up: .07 }; put({ x: 2.3, z: -.3, a: -.3, pose: 'sit' }, { x: .2, z: 1.1, a: .1, pose: 'sit' }); yield rexTo(-1.9, -.4, .4); yield there(); go('sit');
  yield tell([['t', 'นั่งพักตรงนี้กันนะ ลมเย็นดี', 'nice', 'smile'], ['f', 'ดาวเยอะจัง นู๋นับไม่หมดเลย', 'ah', 'wow']]); if (st === 'idle') go('sit'); yield 1; P.meteor(); snd.play('sparkle', { gain: .25, rate: .8 }); yield .8; yield tell([['r', 'ดาวตก! รีบขอพรเร็ว', 'surprise', 'excited']]); if (st === 'idle') go('sit');
  const i = yield* askT([['f', 'พี่จ๋า ขอพรว่าอะไรดี', 'curious', 'curious']], ['ขอให้แข็งแรง', 'ได้เที่ยวด้วยกันอีก', 'คืนนี้ฝันดี']); P.meteor(); snd.play('sparkle', { gain: .25, rate: .9 }); if (st === 'idle') go('sit');
  yield tell([[['r', 'พี่จะช่วยดูแลให้แข็งแรงทุกวันเลย', 'yeah', 'smile'], ['t', 'เขียวก็อยากไปกับทุกคนอีก', 'love', 'love'], ['f', 'นู๋จะไปหาในฝันนะพี่จ๋า', 'love', 'love']][i ?? 1]]); for (let n = 0; n < 6; n++) { P.meteor(); if (n % 2) snd.play('sparkle', { gain: .14, rate: .8 + n * .06 }); if (st === 'idle') go('sit'); yield .55; }
  yield tell([['f', 'ดาวตกเต็มฟ้าเลย!', 'surprise', 'wow'], ['r', 'จำคืนนี้ไว้นะน้อง ๆ', 'love', 'love']]); fx('h', '♥', headPt()); fx('h', '♥', proj(fah.headTop())); fx('h', '♥', proj(buddy.headTop())); yield 2; TR.b.pose = TR.f.pose = null; if (st === 'sit') T = max(T, DUR.sit - .1); yield idle2; yield 1;
}
// 2 ไป 3: สไลเดอร์ท่อนซุง ไหลลงแอ่งน้ำตก
function* actSlide() {
  TR.cam = { x: 1, z: .4, D: 20, up: .02 }; put({ x: -2.5, z: 0, a: PI / 2 - .2 }, { x: -.7, z: .1, a: PI / 2 - .3 }); yield rexTo(1.2, 0, PI / 2 - .35); yield there(); TR.f.pose = 'cower'; yield tell([['f', 'สูงจัง... นู๋ไม่กล้าลง', 'cry', 'shock'], ['t', 'เขียวนั่งข้างหลังให้ ไม่ปล่อยแน่', 'nice', 'smile'], ['r', 'พี่ลงก่อน แล้วจะรอรับข้างล่างเอง', 'yeah', 'smile']]); yield idle2; TR.f.pose = 'nuzzle'; yield 1.2; TR.f.pose = null; yield tell([['f', 'งั้น... นู๋ไปด้วย! หนึ่ง สอง ไป!', 'play', 'excited', 'hop']]); yield [() => !talk.on, 6]; go('sit'); TR.b.pose = TR.f.pose = 'sit'; yield .7; snd.play('whoosh', { gain: .5 }); TR.car = { k: 'slide', v: .6, z: 0, off: [1.2, -2.5, -.7] }; yield 1.5; voice('f', 'วี้ดดด!', 'laugh', 1.4); yield 1.1; voice('t', 'เร็วไปแล้วววว', 'surprise', 1.5); buddy.mv.setFace('shock'); yield [() => !TR.car, 9]; TR.b.pose = TR.f.pose = null; buddy.mv.setFace('laugh'); yield* actPool(true);
}
// 4 ไป 5: ล่องแพตามธารใต้ดิน ออกปากถ้ำไปถึงทะเล
function* actRaft() {
  const P = TR.W.P, z = riv(DOCK); RIDE.raft = [DOCK, z]; TR.cam = { x: 0, z: -1.4, D: 18, up: .02 }; yield tell([['t', 'มีแพผูกไว้ด้วย ธารนี้ไหลไปไหนนะ', 'curious', 'curious'], ['r', 'ขึ้นมาเลย เดี๋ยวพี่นำทางเอง', 'yeah', 'excited']]); const o = DOCK - TR.stop; put({ x: o - 1.25, z: 0, a: .2, v: 1.4 }, { x: o + .1, z: .1, a: 0, v: 1.5 }); yield rexTo(o + 1.35, 0, 0); put({ x: o - 1.2, z: z - .1, a: .35, v: 1.4 }, { x: o + .1, z: z + .55, a: .1, v: 1.5 }); yield rexTo(o + 1.35, z - .1, .45); yield there(9); go('sit'); TR.f.pose = 'sit'; yield .8;
  { const d = TR.stop - DOCK; for (const q of [TR.b, TR.f, TR.lc, TR.cam]) q.x += d; TR.stop = DOCK; } TR.car = { k: 'raft', v: 0, a: atan2_(riv(DOCK + .4) - riv(DOCK - .4), .8) }; snd.play('splash', { gain: .3, rate: .8 }); yield 1.5; yield tell([['f', 'ลอยไปเองได้ด้วย!', 'happy', 'excited'], ['t', 'ผนังวิบวับเหมือนดาวเลย', 'love', 'love']]); yield [() => TR.stop > 176, 12]; voice('r', 'เห็นแสงข้างหน้าแล้ว', 'surprise', 2); yield [() => TR.stop > 183.6, 12]; TR.car.stuck = true; snd.play('thud', { gain: .5 }); buddy.mv.jolt(1); yield tell([['r', 'อ๊ะ แพติดหิน!', 'surprise', 'shock'], ['t', 'เขียวแรงเยอะ เดี๋ยวดันให้', 'yeah', 'smile']]); yield [() => !talk.on, 5]; for (let n = 0; n < 3; n++) { voice('t', ['ฮึบ...', 'ฮึบ...', 'ฮึ้บ!'][n], 'yeah', .8); TR.b.pose = 'dig'; buddy.mv.jolt(.7); TR.car.push = 1; snd.play('splash', { gain: .25 + .15 * n, rate: .8 }); yield .95; } TR.b.pose = null; TR.car.stuck = false; TR.car.v = 1.6; yield tell([['f', 'หลุดแล้ว! พี่เขียวเก่งที่สุดเลย', 'happy', 'excited']]); yield tell([['f', 'ทะเล! ออกมาถึงทะเลแล้ว', 'laugh', 'laugh']]); yield [() => !TR.car, 25];
  TR.b.pose = TR.f.pose = null; if (st === 'sit') T = max(T, DUR.sit - .1); yield idle2; yield tell([['t', 'ถึงฝั่งแล้ว ค่อย ๆ ลงนะ', 'nice', 'smile']]); put({ x: -.9, z: -3.4, a: PI / 2, v: 1.4 }, { x: 1, z: -2.6, a: PI / 2, v: 1.6 }); yield rexTo(1.6, -3.9, PI / 2); yield there(6);
}
// 5 ไป 6: รอน้ำลด แล้วเดินข้ามสันทราย
function* actTide() {
  const P = TR.W.P; TR.cam = { x: .9, z: -.4, D: 19.5, up: .03 }; put({ x: -2.6, z: -1, a: PI / 2 - .3 }, { x: -1.2, z: 1.1, a: PI / 2 - .5 }); yield rexTo(-.3, -.2, PI / 2 - .4); yield there(); yield tell([['r', 'อ้าว น้ำท่วมทางเดินหมดเลย', 'surprise', 'shock'], ['t', 'รอแป๊บนะ น้ำกำลังลดแล้ว', 'hm', 'curious']]); snd.play('whoosh', { gain: .2, rate: .6 }); for (let v = 1; v > 0; v -= .0125) { P.tide(v * v * (3 - 2 * v)); yield .05; } P.tide(0); snd.play('sparkle', { gain: .3 });
  yield tell([['f', 'ว้าว! มีทางโผล่ขึ้นมาจากน้ำ', 'surprise', 'wow', 'hop'], ['f', 'แต่น้ำยังเย็นอยู่เลย...', 'hm', 'curious'], ['t', 'ขึ้นหลังพี่มา เดี๋ยวพี่พาข้ามเอง', 'love', 'smile'], ['r', 'พี่เดินนำ คอยดูทางให้', 'yeah', 'smile']]); yield idle2; put(null, { x: -2.5, z: .3, a: PI / 2, v: 1.6 }); yield there(6); { const p = fah.g.position; TR.pig = { k: 0, d: 1, from: p.clone() }; } snd.play('whoosh', { gain: .2, rate: 1.3 }); yield 1.4; yield tell([['f', 'หลังพี่เขียวอุ่นจัง', 'love', 'love']]);
}
function* actBridge() {
  TR.cam = { x: 0, z: 0, D: 19, up: .02 }; put({ x: -2.8, z: 0, a: PI / 2 - .2 }, { x: -1.0, z: 0, a: PI / 2 - .5 }); yield rexTo(1.6, 0, PI / 2 - .5); TR.f.pose = 'cower'; yield tell([['f', 'สะพานโยก! นู๋ขาสั่นหมดแล้ว', 'cry', 'shock'], ['t', 'เชือกแน่นดี ไม้ก็แข็ง เขียวเช็กแล้ว', 'hm', 'curious'], ['r', 'มองหน้าพี่ไว้นะ อย่ามองข้างล่าง', 'nice', 'smile']]); yield idle2; TR.f.pose = null; put({ x: -1.6, z: 0, a: PI / 2 }, { x: .2, z: 0, a: PI / 2, v: .7 }); yield there(6); TR.f.pose = 'nuzzle'; yield tell([['f', 'พี่ส้มอยู่ตรงนี้ นู๋ก็ไม่กลัวแล้ว', 'love', 'love'], ['r', 'เก่งมาก ไปต่อด้วยกันนะ', 'yeah', 'smile']]); yield idle2; TR.f.pose = null;
}
const LINKA = () => { const s = TR.s, d = TR.done; return TR.way === 'bridge' && !d.bridge && s > 114 && s < 125 ? ['bridge', 115.4, actBridge] : TR.way === 'slide' && TR.i === 2 && s > 97.4 ? ['slide', 98.4, actSlide] : TR.i === 4 && !d.raft && s > 165.6 ? ['raft', 166.2, actRaft] : TR.i === 5 && !d.tide && s > 212 ? ['tide', 212.6, actTide] : null; }, HINT = [[56.5, 'r', 'มีโพรงใต้รากไม้ ลอดเข้าไปดูกัน', 'play'], [63, 'f', 'เห็ดเรืองแสงด้วย เหมือนในนิทานเลย', 'surprise'], [102, 't', 'สะพานโยกนิดหน่อย เดินกลาง ๆ นะ', 'hm', 'bridge'], [113, 'f', 'เดินผ่านหน้าน้ำตกเลย ละอองเย็นจัง', 'happy', 'bridge'], [128, 'r', 'อย่ามองลงข้างล่างก็พอ!', 'laugh', 'bridge'], [142, 't', 'ทางลัดเข้าถ้ำอยู่ข้างหน้านี่เอง', 'nice', 'bridge'], [257, 'f', 'หิ่งห้อยพาเรากลับบ้านด้วย!', 'love']];
// พาทั้งสามตัวเลื่อนไปกับสไลเดอร์หรือแพ
function riding(dt) {
  const c = TR.car, B3 = [G.position, buddy.g.position, fah.g.position], P = TR.W.P; if (st === 'sit') T = min(T, 3); if (c.k === 'slide') { c.v = min(6.4, c.v + dt * 2.3); c.d = (c.d || 0) + c.v * dt; let all = true; TR.b.v = TR.f.v = 0; B3.forEach((p, i) => { const s0 = 98.4 + c.off[i], e = [122.1, 118.9, 120.3][i], s = min(e, s0 + c.d), z = slideZ(s) - (s > SLE ? (s - SLE) * .5 : 0), q = tripAt(s, -z), dx = q.x - p.x, dz = q.z - p.z; if (s < e) all = false; p.x = q.x; p.z = q.z; if (!i) { shiftSoft(dx * .8, dz * .8); TR.s = s; } else { const w = i === 1 ? TR.b : TR.f; w.x = s - TR.stop; w.z = z; } if (s > SLE + .2 && !(c.sp ||= [])[i]) { c.sp[i] = 1; garden.lake.splash(p.x, p.z, 1.6); snd.play('splash', { gain: .8, rate: 1 - i * .08 }); drops2(12); if (!i) { TR.dy = 1.2; } } }); TR.cam.x = min(B3[0] ? tripS(G.position.x, G.position.z)[0] - .8 : 0, 121) - TR.stop; TR.cam.x += c.v * .38; TR.lc.x += (TR.cam.x - TR.lc.x) * (1 - exp(-dt * 6)); TR.cam.z = max(-2.6, slideZ(TR.stop + TR.cam.x) * .6) + .4; if (all) { TR.car = null; TR.b.x += TR.stop - 121; TR.f.x += TR.stop - 121; TR.lc.x += TR.stop - 121; TR.cam.x += TR.stop - 121; TR.stop = 121; } }
  else { const left = LANDS - TR.stop; c.push = max(0, (c.push || 0) - dt * 1.6); c.v += ((c.stuck ? .10 * sin(PI * c.push) : clamp(left * .7, .12, 2.5)) - c.v) * (1 - exp(-dt * (c.stuck ? 6 : .7))); const s = min(LANDS, TR.stop + c.v * dt), ds = s - TR.stop, a0 = c.a || 0, a = atan2_(riv(s + .4) - riv(s - .4), .8), o0 = tripAt(TR.stop, -riv(TR.stop)), o1 = tripAt(s, -riv(s)), da = a - a0; c.a = a; B3.forEach((p, i) => { const [ps, pl] = tripS(p.x, p.z), x = ps - TR.stop, z = -pl - riv(TR.stop), X = x * cos(da) - z * sin(da), Z = x * sin(da) + z * cos(da), q = tripAt(s + X, -(riv(s) + Z)), dx = q.x - p.x, dz = q.z - p.z; p.x = q.x; p.z = q.z; if (!i) shiftSoft(dx, dz); else { const w = i === 1 ? TR.b : TR.f; w.x = X; w.z = riv(s) + Z; } }); TR.stop = s; TR.cam.x = .4 + c.v * .3; TR.cam.z = riv(s) * .55; RIDE.raft = [s, riv(s)]; if ((c.w = (c.w || 0) - dt) < 0) { c.w = 1.6; snd.play('splash', { gain: .10, rate: .7 }); } if (left < .04) TR.car = null; }
}
function piggy(dt) {
  const p = TR.pig, q = buddy.g.position, y = buddy.g.rotation.y; if (p.d > 0 && TR.s > 226.5) { p.d = -1; const s = tripAt(TR.s - 1.6, -1.3); p.to = s; voice('f', 'ขอบคุณนะพี่เขียว', 'love', 1.6); } p.k = clamp(p.k + p.d * dt / 1.0, 0, 1); const k = p.k * p.k * (3 - 2 * p.k), f = p.d > 0 ? p.from : p.to, B = BACK.set(-.12, 1.42, 0); B.set(q.x - .22 * sin(y), q.y + PIGY + .025 * sin(clock * 6) * min(1, vel), q.z - .22 * cos(y)); p.ride = { x: f.x + (B.x - f.x) * k, y: B.y * k + .8 * sin(PI * p.k) * (p.k < 1 ? 1 : 0), z: f.z + (B.z - f.z) * k, t: 0 }; fah.setYaw?.(y); if (p.d < 0 && p.k <= 0) TR.pig = null;
}
const BACK = new THREE.Vector3(), PIGY = 1.12;
const atan2_ = Math.atan2, shiftSoft = (dx, dz) => { V.set(dx, 0, dz); for (const f of FLOP) f.p?.add(V); GUT.p?.add(V); };
RISE.f = (x, z) => { if (!TR.on || TR.pool) return 0; const [s, l] = tripS(x, z); return rise(s, l); };
const R2 = (a, b) => a + (b - a) * Math.random(), W2w = () => W, ACTT = [[44, actMeadow], [83, actTree], [121, actFall], [160, actCave], [203, actBeach], [245, actStars]];
function* toured(g) { yield .6; yield* g; const h = TR.i === 5, b = here2(buddy.g.position), f = here2(fah.g.position); TR.cam = { x: 0, z: 0, D: 18.5, up: 0 }; put({ x: TR.i === 2 ? 2 : b.x, z: h ? -2.9 : -2.5, a: PI / 2 }, { x: h ? 1.7 : f.x, z: h ? -.5 : 1.7, a: PI / 2, v: 1.5 }); yield there(4); }
function tripTalk(dt) {
  front.pi = max(0, front.pi - dt); if (ask.on) ask.t += dt; babble(dt); const beat = 1 - .75 * abs(sin(clock * 9.5)); talk.r = max(0, talk.r - dt); talk.b = max(0, talk.b - dt); talk.f = max(0, (talk.f || 0) - dt); buddy.mouth = talk.b > 0 ? 1.1 * beat : 0;
  if (talk.q.length) { day.q.push(...talk.q.filter(Array.isArray)); talk.q = []; talk.t = min(talk.t, .1); } if (TR.hold) { if (st === 'soak') T = min(T, 12.8); if (st === 'float') T = min(T, TR.hold); if (dv.on && !dv.up) { dv.len = T + 9; } }
  if (talk.on && (talk.t -= dt) <= 0) talk.on = false; if (!talk.on && day.q.length) { const l = day.q.shift(), d = 1.35 + l[1].length * .06; if (l[0] === 'r' && l[4] && st === 'idle') go(l[4]); voice(l[0], l[1], l[2], d, l[0] === 'r' && !!l[4]); if (l[3]) buddy.mv.setFace(l[3]); if (l[0] === 'f' && l[4]) fah.act(l[4]); if (l[0] === 't' && l[4] && TR.b) TR.b.pose = l[4]; Object.assign(talk, { on: true, free: true, q: [], t: d + .15 }); }
}
function tripAct(dt) {
  const w = TR.w, P = TR.W.P; TR.gt += dt; if (TR.pool) ; else if (st === 'idle' && TR.ra2 !== undefined && TR.ra === null) { TR.ra = TR.ra2; } if (st === 'idle' && TR.ra !== null && abs(angTo(G.rotation.y, YAW + TR.ra)) > .1) { aim = view.yaw - YAW - TR.ra; face = true; }
  // ผีเสื้อ: บินหนีฟ้า เกาะเขาเขียว แล้วบินจากไป
  if (TR.bfm) { TR.bft += dt; const b = P.bf, t = TR.bft, tg = V.clone(); if (TR.bfm === 'fly') tg.set(1.9 * sin(t * .95), 1.75 + .35 * sin(t * 2.3), 1.7 + .9 * cos(t * .95)); else if (TR.bfm === 'horn') { const h = tripS(...(q => [q.x, q.z])(buddy.headTop(V))), y = buddy.headTop().y; tg.set(h[0] - TR.stop, y - .02, -h[1] + .1); } else { tg.set(6 + t * .3, 7, -8); if (t > 40) TR.bfm = ''; } b.position.lerp(tg, 1 - exp(-dt * (TR.bfm === 'away' ? .5 : 2.2))); b.rotation.y = Math.atan2(tg.x - b.position.x, tg.z - b.position.z) + PI; if (TR.f?.chase) { TR.f.x = clamp(b.position.x, -2.4, 2.2); TR.f.z = clamp(b.position.z, .9, 2.9); TR.f.a = Math.atan2(b.position.x - TR.f.x, b.position.z - TR.f.z); if ((TR.hp = (TR.hp || 1.5) - dt) < 0) { TR.hp = 2.2; fah.act('hop'); } } }
  // ชิงช้า: แกว่งจริงตามคาบ ฟ้านั่งไปด้วย
  const sw = TR.sw; if (sw) { sw.a += (sw.k - sw.a) * (1 - exp(-dt * (sw.k ? .9 : .5))); sw.ph += dt * 1.55; const th = sw.a * sin(sw.ph); P.swing.rotation.z = th; if (sw.on !== undefined) { const L = 8.2, q = local(3.15 + L * sin(th) * cos(.55), 9.2 - L * cos(th), -5.28 - L * sin(th) * sin(.55)); sw.on = min(1, sw.on + dt / .9); let k = sw.on * sw.on * (3 - 2 * sw.on), f = sw.from; if (sw.off !== undefined) { sw.off = min(1, sw.off + dt / .8); k = 1 - sw.off * sw.off * (3 - 2 * sw.off); const g = local(2.9, 0, -3.7); f = [g.x, 0, g.z]; } TR.f.ride = { x: f[0] + (q.x - f[0]) * k, y: f[1] + (q.y - f[1]) * k + .7 * sin(PI * k), z: f[2] + (q.z - f[2]) * k, t: th * k }; } }
  if (typeof w === 'number' ? TR.gt < w : !w[0]() && TR.gt < w[1]) return; if (typeof w !== 'number' && TR.gt >= w[1]) (TR.late ||= []).push([TR.i, st, String(w[0]).slice(6, 40), ...(TR.b && TR.f ? [off2(TR.b, buddy.g.position), off2(TR.f, fah.g.position), TR.b.x, TR.f.x] : [])].map(x => x.toFixed && x % 1 ? x.toFixed(2) : x).join(' '));
  let n; try { n = TR.g.next(); } catch (e) { console.error(e); n = { done: true }; } TR.gt = 0;   // กิจกรรมพลาดก็เดินทางต่อ
  if (n.done) tripFree(); else TR.w = n.value;
}
function tripWay(w) { TR.way = RIDE.way = w; TR.W.P.slide.visible = w === 'slide'; TR.W.P.bridge.visible = w === 'bridge'; if (w === 'bridge') TR.i = 3; }
function tripFree() { TR.cs = TR.stop; TR.g = null; TR.b = TR.f = null; TR.cam = null; TR.ra = null; TR.sw = null; if (TR.bfm !== 'away') TR.bfm = ''; }
function tripEnd() { tripFree(); ask.off(); day.q = []; talk.on = false; TR.bfm = ''; if (TR.W) { TR.W.P.swing.rotation.z = 0; TR.W.P.lv = {}; TR.W.P.castle.rotation.z = 0; } }
function tripTap(e) { if (TR.ph !== 'walk') return; const r = canvas.getBoundingClientRect(); ray.setFromCamera({ x: (e.clientX - r.left) / W * 2 - 1, y: 1 - (e.clientY - r.top) / H * 2 }, cam); const w = fah.hit(ray.ray) ? 'f' : hitBuddy() ? 't' : hitRex() ? 'r' : ''; if (!w && TR.pool && !dv.on && ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -LK.wl), V) && shoreQ(V.x, V.z) < 1.05) { garden.lake.splash(V.x, V.z, 1); snd.play('splash', { gain: .5, rate: 1.1 }); return; } if (!w) return; fx('h', '♥', w === 'r' ? headPt() : proj((w === 't' ? buddy : fah).headTop())); S.joy = min(100, S.joy + 1); snd.play('t_laugh', { gain: .4, rate: { r: 1, t: .82, f: 1.24 }[w] }); if (w === 't') buddy.mv.jolt(.6); if (w === 'f' && TR.g) fah.act('hop'); }

function tripGo() {
  if (TR.ph) { if (TR.ph === 'walk') { ask.off(); TR.ph = 'out'; TR.t = 0; } return; }
  if (dv.on || boss.on || inWater() || S.sleep || MUST.includes(st) || inCave()) return say('รอแป๊บนะ เดี๋ยวไปกัน');
  day.stop(); if (tag.on) endTag(); if (chase.on) endChase(); snd.play('tap'); veil.paint(); Object.assign(TR, { ph: 'in', t: 0, k: 0 }); say('ไปเที่ยวกัน!'); $('#trip b').textContent = 'กลับบ้าน';
}
function tripPut(p, a, yaw) { queue = []; route = []; after = null; toBed = false; tour = false; dish = false; meal.on = false; talk.on = false; talk.q = []; hug.on = false; G.position.set(p[0].x, 0, p[0].z); G.rotation.y = yaw0 = a[0]; vel = yawV = 0; buddy.place(p[1].x, p[1].z, a[1]); fah.place(p[2].x, p[2].z, a[2]); view.yaw = view.home = yaw; view.bk = 0; view.pit0 = undefined; view.tx = view.ax = view.gx = p[0].x; view.tz = view.az = view.gz = p[0].z; view.lean = 0; camP.reset(); camL.reset(); silk.reset?.(); }
function tripping(dt) {
  if (!TR.ph) return; TR.t += dt; const W2 = TR.W;
  if (TR.ph === 'in' || TR.ph === 'out') { TR.k = min(1, TR.t / 1.5); if (TR.k >= 1) { TR.ph += '2'; TR.t = 0; } }
  else if (TR.ph === 'in2') { if (TR.t < .1) return tripVeil(); if (!TR.W) { TR.W = createTrip({ scene, world: garden.world, kit: garden.kit, rockM: garden.home.cave.children[0].material }); return; } if (!W2.build()) return;
    if (!TR.on) { TR.on = garden.trip = true; TR.yaw0 = view.yaw; TR.s = 4; TR.at = 'wood'; TR.i = 0; TR.cs = 0; TR.mx = 0; W2.P.build(0); W2.P.tide(1); W2.P.raftAt(DOCK, 0, 0); scare.t = scare.wait = 0; TR.done = {}; TR.hint = 0; TR.pig = null; TR.car = null; TR.dy = 0; RIDE.raft = null; tripWay('slide'); for (const k in CROWNS) CROWNS[k].g.visible = false; garden.under.make(); W2.show(true); tripLake('fall'); for (const v of [true, false]) { for (const l of W2.LT) l.visible = v; R.compile(scene, cam); } tripPut([tripAt(4), tripAt(.7, 1.2), tripAt(2.65, -1.55)], [HEAD, HEAD, HEAD], YAW); go('walk'); env = 9; TR.t = .2; }
    if (TR.t > 1.1) { TR.ph = 'walk'; TR.t = 0; } }
  else if (TR.ph === 'out2') { if (TR.on) { tripEnd(); tripDry(); tripLake(null); TR.on = garden.trip = false; W2.show(false); tripPut([new THREE.Vector3(.2, 0, .3), new THREE.Vector3(2.4, 0, -.9), new THREE.Vector3(-1.9, 0, -.8)], [.1, -.3, .5], TR.yaw0); goal = null; go('idle'); wait = 2.5; env = 9; day.cool = 6; } if (TR.t > .9) { TR.ph = 'bye'; TR.t = 0; } }
  else if (TR.ph === 'bye') { if (TR.t > 1.5) { TR.ph = ''; veil.hidden = true; $('#trip b').textContent = 'ออกเดินทาง'; } }
  if (TR.on && !dv.on && abs(TR.s - 121) < 24 && !W2.P.cw?.hid && (TR.rp = (TR.rp || 0) - dt) < 0) { TR.rp = .35; const [x, z] = [[.2, -12.9], [-3.3, -12.8], [4, -12.5]][Math.random() * 3 | 0], q = tripAt(121 + x, -z); garden.lake.ripple(q.x, q.z, .8); }
  if (TR.on) { W2.P.anim(dt, clock, TR.s); RIDE.bob = .035 * sin(clock * 1.5); if (RIDE.raft) W2.P.raftAt(RIDE.raft[0], RIDE.bob, .02 * sin(clock * 1.1)); if (TR.car) riding(dt); if (TR.pig) piggy(dt); TR.dy *= exp(-dt * 3.2); tripTalk(dt); TR.s = tripS(G.position.x, G.position.z)[0]; if (TR.ph === 'walk' && !TR.g) { const L = LINKA(); if (L) { TR.done[L[0]] = 1; if (L[0] === 'slide') TR.i = 3; TR.stop = L[1]; TR.w = 0; TR.gt = 0; TR.cam = { x: 0, z: 0, D: 18, up: 0 }; go('idle'); goal = null; route = []; TR.b = here2(buddy.g.position); TR.f = here2(fah.g.position); TR.ra = .5; TR.g = L[0] !== 'slide' ? L[2]() : toured(L[2]()); } } while (HINT[TR.hint] && TR.s > HINT[TR.hint][0]) { const h = HINT[TR.hint++]; if (TR.s < h[0] + 4 && !TR.g && (!h[4] || h[4] === TR.way)) voice(h[1], h[2], h[3], 1.4 + h[2].length * .055); } if (TR.ph === 'walk' && !TR.g && ACTT[TR.i] && TR.s > ACTT[TR.i][0] - .6) { const a = ACTT[TR.i++]; TR.stop = a[0]; TR.w = 0; TR.gt = 0; TR.cam = { x: 0, z: 0, D: 17.5, up: 0 }; go('idle'); goal = null; route = []; TR.b = here2(buddy.g.position); TR.f = here2(fah.g.position); TR.ra = .5; TR.g = toured(a[1]()); } }
  if (TR.on && TR.g) tripAct(dt);
  else if (TR.on) { const s = TR.s; if (st !== 'walk') go('walk'); goal = tripAt(s + 6, 0); route = [tripAt(s + 12, 0)]; after = null; pace = TR.way === 'bridge' && s > 104 && s < 143 ? 1.6 : V1; const p = place(s - 2); if (p.k !== TR.at && TR.ph === 'walk') { TR.at = p.k; const l = SEE[p.k]; if (l) voice(l[0], l[1], l[2], 1.4 + l[1].length * .055); } if (s > LEN && TR.ph === 'walk') { TR.ph = 'out'; TR.t = 0; } }
  tripVeil();
}
function tripVeil() { const k = TR.ph === 'in' || TR.ph === 'out' ? TR.k * TR.k * (3 - 2 * TR.k) * .5 : /2$/.test(TR.ph) ? .5 : (q => .5 + .5 * q * q * (3 - 2 * q))(min(1, TR.t / 1.5)); veil.hidden = !TR.ph || TR.ph === 'walk' && TR.t > 1.5; if (!veil.hidden) veil.style.transform = `translateX(${(100 - k * 200).toFixed(2)}%)`; }
const sm2 = (a, b, v) => { const k = clamp((v - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
const tripC = (d, l, w) => { if (!TR.on || TR.pool) return null; if (TR.pig && d < 2) return { at: true, x: fah.g.position.x, z: fah.g.position.z, a: HEAD, pose: 'sit', ride: TR.pig.ride }; if (TR.g && w) { const q = tripAt(TR.stop + w.x, -w.z); return { at: true, x: q.x, z: q.z, a: YAW + w.a, v: w.v, pose: w.pose, ride: w.ride }; } { const k = sm2(86, 89, TR.s) * (1 - sm2(TR.way === 'bridge' ? 152 : 101, TR.way === 'bridge' ? 157 : 104, TR.s)); l *= 1 - .75 * k; if (d < 2) d += .75 * k; else d += 1.3 * k; } const q = tripAt(TR.s - d, l); return { x: q.x, z: q.z, a: HEAD, v: max(vel, .3) }; };
$('#trip').onclick = tripGo;

/* ---------- วนรอบ ---------- */
let lvl = 0, topV = 0, last = performance.now(), sec = 0, zz = 0, zB = 1.4, zF = 1.9, nag = 6, clock = 0;
const DUSK = new THREE.Color('#ffc3a4'), RIMC = [new THREE.Color('#f3f1ec'), new THREE.Color('#cfe6ff')], SUNC = [new THREE.Color('#faf6f0'), new THREE.Color('#8fa4ff')];
// ระหว่างเดินทาง: ไม่มีเรื่องของที่บ้านมาแทรก (เสียงคำราม ถ้ำ มื้ออาหาร วิ่งเล่น) อยู่ในแอ่งก็อยู่กับพี่ในน้ำเสมอ
const away = c => { if (TR.on) { Object.assign(c, { fear: false, flee: false, home: false, sleep: false, seek: false, tag: false, front: null, hay: false, zz: 0 }); c.meal = typeof c.meal === 'boolean' ? false : null; if (TR.pool) { c.lake = st !== 'shake' && st !== 'idle' || inWater(); if (TR.hold) c.lake = true; if (TR.way === 'slide') { const q = tripAt(SLE + .5, -slideZ(SLE)); c.avoid = q; } } } return c; };
const palC = () => { const hide = after === hideIn || hid.ph > 0; return { trip: tripC(1.35, -1.55, TR.f), rex: G.position, ry: G.rotation.y, vel, st, T, yaw: view.yaw, cx: view.gx, cz: view.gz, hw: Math.tan(cam.fov * PI / 360) * cam.aspect * (view.D || 19.5), hay: hay > .1, meal: dish || st === 'eat' || meal.on, fear: !S.sleep && !dv.on && (scare.t > 0 && !hid.ph || st === 'fright' || st === 'cower' || after === hideIn || front.hold && !talk.on), flee: hide || toBed && pace === 1.6, home: !!day.bst || front.hold || inCave() || toBed || S.sleep, sleep: S.sleep && st === 'sleep' || day.bst === 'sleep', lake: atLake() || !!goal && nearLake(goal.x, goal.z) || route.some(q => nearLake(q.x, q.z)) || lead.on, dive: dv.on, dv, wade: ['float', 'emerge'].includes(st) || st === 'idle' && inWater() ? G.position : wadeTo(), dunk: st === 'dive' ? max(0, T - 1.2) : 0, up: upFloat(), flopF: flop.f.on, seek: day.apart && day.seek, floor: garden.under.floorY, bubble: garden.under.bubble, ripple: garden.lake.ripple, splash: garden.lake.splash, drop: garden.lake.drop, tag: tag.on || chase.on && chase.ph !== 'perch', running: tag.on ? tag.ph === 'run' : chase.ph === 'run', chaser: !tag.on || tag.rex ? 'r' : 't', play: tag.on, front: front.on ? front.c : null, busy: !$('#start').hidden || talk.on || day.on || sayT > 0 || say2T > 0 || say3T > 0 || S.sleep || nose.on || lead.on, tri: talk.on && talk.tri && !talk.free, pi: front.pi > 0, who: talk.f > 0 ? '' : talk.r > 0 ? 'r' : talk.b > 0 ? 't' : '', heart: v => fx('h', '♥', proj(v)), stay: w => { if (st === 'idle') wait = max(wait, 1.6); talk.cool = max(talk.cool, .6); tag.cool = max(tag.cool, .6); chase.cool = max(chase.cool, .6); if (w === 't') buddy.hold = max(buddy.hold, .3); }, call: l => { const d = 1.2 + l[0].length * .055; voice(l[3], l[0], l[1], d); buddy.mv.setFace(l[2]); Object.assign(talk, { on: true, q: [[...l[4]]], t: d + .15, pose: null, free: true, tri: false, see3: true, last3: false }); }, say: (x, tone, d, rep) => { voice('f', x, tone, d); if (rep) Object.assign(talk, { on: true, q: [[...rep]], t: d + .15, pose: null, free: true, tri: false, last3: true }); } }; };
function step(dt) {
  clock += dt; posture(dt); if (ready() || T > 0) T += dt; dustT += dt; const t = clock;
  tripping(dt); if (!TR.ph) { chasing(dt); tagging(dt); living(dt); talking(dt); watering(dt); tickle(dt); scared(dt); } else if (TR.pool) watering(dt); else lvl = TR.on ? footY(G.position.x, G.position.z) + (TR.dy || 0) : 0; if (st in DUR && T > DUR[st] && !(st === 'run' && after === hideIn)) finish();
  if (queue.length && ((st === 'sleep' && T > 4) || (st === 'walk' && T > 3.2 && !after && !route.length) || st === 'idle')) { start(queue.shift()); ui(); }
  if (TR.ph) wait = max(wait, 1); if (TR.ph) ; else if (st === 'idle' && !window.dino?.hold && (talk.on && !talk.free || lead.on || nose.on || due.k && !inCave() || hid.ph) && !(dish && !lead.on) || st === 'idle' && day.on) wait = max(wait, 1); else if (st === 'idle' && !window.dino?.hold) { wait -= dt; if (dv.exit) { dv.exit = false; dv.thirst = 80 + Math.random() * 70; if (atLake()) walkTo([new THREE.Vector3(.9, 0, -1)]); } else if (dish && wait < 1.5) perform('eat'); else if (meal.on && !inCave() && !atLake() && !tour) { if (!buddy.dining && far(meal.t.x, meal.t.z) < 1.9 && far(meal.r.x, meal.r.z) > .35) walkTo([meal.r.clone()], () => { wait = 1.5; }, .8); else if (wait < 0) perform(pick(['sit', 'laugh', 'happy', 'wink', 'love'])); } else if (wait < (inWater() ? 1.8 : 0) && dv.plan?.length && !tour && !inCave()) { const k = dv.plan.shift(); dv.exit = !dv.plan.length; perform(k); } else if (wait < 0 && dv.thirst < 0 && !inCave() && !tour && !dish && S.energy > 25) { dv.thirst = 75 + Math.random() * 60; dv.plan = ['soak', 'float']; dv.deep = true; dv.face = 4; perform('drink'); } else if (wait < 0 && hungry() && S.food <= mood() + 8) { if (++loopN % 2) circle(); else perform('beg'); } else if (wait < 0 && atLake() && !tour && !hungry() && Math.random() < .35) perform(pick(['soak', 'float', 'soak', 'drink', 'look', 'curious', 'sit', 'happy'])); else if (wait < 1.5 && tag.cool < 0 && !hay && mood() > 30 && !inCave() && !atLake() && !tour && far(buddy.g.position.x, buddy.g.position.z) < 5) perform('tag'); else if (wait < 0 && chase.cool < 0 && mood() > 35 && !inCave() && !tour) perform('chase'); else if (wait < 0 && Math.random() < .5) { const low = mood() < 30; perform(low ? feeling() : any()); }
    else if (wait < 0) { const a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * 2.4; const p = new THREE.Vector3(cos(a) * r, 0, sin(a) * r); if (p.distanceTo(feedAt) < 1.3) p.sub(feedAt).setLength(1.3).add(feedAt); toBed = false; walkTo([p]); } }
  if (st === 'run' && !goal) { const a = Math.atan2(G.position.x, G.position.z) + 2 + Math.random(); goal = new THREE.Vector3(sin(a) * 2.6, 0, cos(a) * 2.6); }
  let wantV = 0; if ((st === 'walk' || st === 'run') && goal) { const run = st === 'run';
    flat.copy(goal).sub(G.position).setY(0); const d = flat.length();
    if (d < (run ? .5 : route.length ? .4 : .12)) { goal = route.shift() || null; if (goal) ; else if (after) { const f = after; after = null; f(); } else { if (!run) go('idle'); wait = hungry() ? .9 : 3 + Math.random() * 4; face = !hungry() && Math.random() < .7; } }
    else { let hd = Math.atan2(flat.x, flat.z); { const cx = FEED.x - G.position.x, cz = FEED.z - G.position.z, cd = Math.hypot(cx, cz), al = (cx * flat.x + cz * flat.z) / d, sd = (cx * flat.z - cz * flat.x) / d; if (hay && al > 0 && al < d && abs(sd) < 1.12 && cd < 2.6) hd = Math.atan2(cx, cz) - (sd >= 0 ? 1 : -1) * Math.asin(min(1, 1.2 / cd)); } if (!inCave() && !toBed && !(talk.on && lead.on)) { const q = buddy.g.position, cx = q.x - G.position.x, cz = q.z - G.position.z, cd = Math.hypot(cx, cz), al = (cx * flat.x + cz * flat.z) / d, sd = (cx * flat.z - cz * flat.x) / d; if (al > 0 && al < d - .2 && abs(sd) < 1.6 && cd < 3.2) hd = Math.atan2(cx, cz) - (sd >= 0 ? 1 : -1) * Math.asin(min(1, 1.8 / cd)); }   /* เดินอ้อมเพื่อน ไม่ชน */ const da = angTo(G.rotation.y, hd); G.rotation.y += clamp(da, -(run ? 4.5 : 2.6) * dt * stand(), (run ? 4.5 : 2.6) * dt * stand()); const v = stand() ** 2 * (run ? 2.5 * runK : pace) * max(0, cos(da)) ** 2 * (route.length ? 1 : min(1, d * 2 + .3 + run)); wantV = v * yieldTo(dt); }
  } else if (face && st !== 'tail' && st !== 'turn') { const da = angTo(G.rotation.y, inCave() ? CAVE.yaw : st === 'drink' ? Math.atan2(LK.x - G.position.x, LK.z - G.position.z) : st === 'eat' ? Math.atan2(meal.m.x - G.position.x, meal.m.z - G.position.z) : st === 'beg' ? Math.atan2(FEED.x - G.position.x, FEED.z - G.position.z) : view.yaw - aim); G.rotation.y += clamp(da * 4, -2.4, 2.4) * dt; if (abs(da) < .02) face = false; }
  { const v0 = vel; vel += (wantV - vel) * (1 - exp(-dt * (wantV > vel ? 4.5 : 8))); if (vel < .004) vel = 0; acc += ((vel - v0) / dt - acc) * (1 - exp(-dt * 10)); const f = fwd(); G.position.x += f.x * vel * dt; G.position.z += f.z * vel * dt; { const q = far(FEED.x, FEED.z); if (hay && q < 1.14 && q > .01) { const k = min(1, dt * 9) * (1.14 - q) / q; G.position.x += (G.position.x - FEED.x) * k; G.position.z += (G.position.z - FEED.z) * k; } } prV = max(8 * Math.sqrt(min(vel, 1)) + 2.6 * max(0, vel - 1), 3.4 * min(1, abs(yawV) * .9), 1.4); if (st !== 'turn' && (gwT || gw > .05)) phase += dt * prV; }
  const y1 = G.rotation.y; yawV += (angTo(yaw0, y1) / dt - yawV) * (1 - exp(-dt * 9)); gj.step(dt, angTo(yaw0, y1), dv.on ? max(dv.v.length(), { hello: .9, roll: .8 }[dv.m] || 0) : vel, dv.on && dv.m === 'glide' ? .35 : 1); yaw0 = y1; if (st === 'tail') yawV *= .8; pose(t, dt); legs(dt); follow(dt); silk.step(dt); snooze(dt); rest(); if (rollR.live) { silkT.step(dt); silkU.reset(); } else { silkT.reset(); silkU.step(dt); } G.updateMatrixWorld(true); buddy.update(dt, away({ trip: tripC(3.3, 1.2, TR.b), fear: !S.sleep && (scare.t > 0 && !hid.ph || st === 'fright' || st === 'cower' || front.hold && !talk.on || after === hideIn || hid.ph > 0 && !(dv.m === 'lurk' && dv.mt > 20)), meal: (dish || st === 'eat' || meal.on) && scare.t <= 0 && after !== hideIn && !['fright', 'cower'].includes(st) ? meal.t : null, rex: G.position, ry: G.rotation.y, vel: giveWay.on ? max(vel, .5) : vel, st: day.bst || st, T, yaw: view.yaw, hay: hay > .1, tread: tread2, back: st === 'sleep' && !day.bst && doze2.b, zz: day.bst ? +(day.bst === 'sleep') : st === 'sleep' ? 1 : st === 'doze' ? .85 : st === 'yawn' && (nap.on || queue.includes('sleep')) || toBed && pace !== 1.6 || queue.includes('sleep') ? .6 : 0, home: !!day.bst || front.hold || inCave() || toBed || after === hideIn, flee: after === hideIn || toBed && pace === 1.6, lake: atLake() || !!goal && nearLake(goal.x, goal.z) || route.some(q => nearLake(q.x, q.z)), dive: dv.on, dv, wade: wadeTo(), dunk: st === 'dive' ? max(0, T - 1.15) : 0, lead: lead.on, nose: nose.on ? nose.d : 0, front: front.on ? front.b : null, apart: day.apart, gaze: day.gaze, pi: front.pi > 0, flop: flop.t.on, near: hug.x, nearOn: hug.on ? hug.got ? 2 : 1 : 0, noseH: nose.h, splash: upFloat(), tag: tag.on, loop: tag.loop, talk: talk.on && !talk.free, see: talk.see3 && (talk.f > 0 || talk.b > 0) ? fah.g.position : null, pose: talk.pose, mouth: buddy.mouth, floor: garden.under.floorY, bubble: garden.under.bubble, ripple: garden.lake.ripple, splash: (x, z, k) => garden.lake.splash(x, z, k), voice: k => { if (k === 'yawn') { if ($('#start').hidden) snd.play('t_yawn', { gain: .5, rate: .8 }); return; } const v = { celebrate: 'yeah', prance: 'happy', scratch: 'hm', sniff: 'curious' }[k]; if (v && $('#start').hidden && Math.random() < .7) snd.play('t_' + v, { gain: .4, rate: .78 }); } })); fah.update(dt, away(palC())); bf.update(dt, t); imprint(dt); props(t, dt);
  // ครีบหลังบอกอารมณ์: กางตอนดุหรือดีใจ ลู่ตอนเศร้าหรือหลับ แนบตัวตอนนอนหงาย
  { const q = clamp(W3.supine[0] * 1.6 * (1 - padK()) + rollR.a * 1.6, 0, 1), up = ['roar', 'angry', 'stern', 'surprise', 'fright'].includes(st) ? 1.2 + .03 * sin(clock * 23) : ['happy', 'play', 'love', 'wink'].includes(st) ? 1.1 + .04 * sin(clock * 6) : ['sad', 'lonely', 'cry', 'sick', 'sleep', 'doze'].includes(st) || hungry() ? .62 : 1 + .025 * sin(clock * 1.7); rex.fold.value += ((up + (.08 - up) * q) - rex.fold.value) * (1 - exp(-dt * (q > .1 ? 9 : 5))); }
  rex.dirt(st === 'bath' ? clamp(1 - S.clean / 100, 0, 1) * clamp(1 - T / 3.5, 0, 1) : S.clean < 60 ? (60 - S.clean) / 60 : 0);
  const e = 1 - exp(-dt * (dv.on ? 6 : atLake() ? 4.5 : 3)); chase.w += ((chase.on && chase.ph !== 'perch' ? 1 : 0) - chase.w) * (1 - exp(-dt * 1.8)); { view.lean += ((TR.on || inCave() || toBed || S.sleep || chase.on || toBed ? 0 : .34 * hay * (1 - ease(2, 4.6, along(G.position.x, G.position.z)))) - view.lean) * (1 - exp(-dt * 1.5)); view.tx += (G.position.x + (FEED.x - G.position.x) * view.lean - view.tx) * e; view.tz += (G.position.z + (FEED.z - G.position.z) * view.lean - view.tz) * e; } view.ty += (1.25 + max(0, py) * .55 * (1 - view.duo) + (dv.on ? dv.p.y - .15 : max(lvl, -1) * .75) - view.ty) * (1 - exp(-dt * 7));
  const e2 = 1 - exp(-dt * 2.6), fw = (st === 'soak' ? 1.15 : .75) * W3.prone[0] - (st === 'float' ? .75 : 0) + (st === 'drink' ? .9 : st === 'swim' ? (dv.m === 'hello' ? .2 : dv.m === 'roll' ? .3 : dv.m === 'play' ? .1 : dv.m === 'turn' ? .3 : .8) : 0), pair = st === 'friend' && T < 8 ? 1 : 0; view.fw += (fw - view.fw) * e2; view.pair += (pair - view.pair) * e2;
  { const q = clamp((-sin(view.yaw) * AX.x - cos(view.yaw) * AX.z - .62) / .3, 0, 1) * (dv.on || atLake() || inCave() || toBed || S.sleep || view.top > .1 ? 0 : 1); dv.see += (q - dv.see) * (1 - exp(-dt * 3)); }   // หันกล้องไปทางบึง: ยกมุมขึ้น เลื่อนน้องไปข้าง ๆ ฉากหลังชัดขึ้น
  const f = fwd(), ox = f.x * view.fw * (1 - view.duo), oz = f.z * view.fw * (1 - view.duo), q0 = buddy.g.position, bdx = q0.x - G.position.x, bdz = q0.z - G.position.z, bd = Math.hypot(bdx, bdz), duoOn = st !== 'belly' && bd < 10; view.duo += ((duoOn ? 1 : 0) - view.duo) * (1 - exp(-dt * 1.8));
  // กล้องนิ่ง: ตั้งมุมกว้างค้างไว้ ขยับเฉพาะเมื่อน้องใกล้หลุดขอบจอ แล้วเลื่อนช้า ๆ ไปหยุดที่ใหม่
  { const rx = cos(view.yaw), rz = -sin(view.yaw), bx2 = sin(view.yaw), bz2 = cos(view.yaw), [lo, hi] = buddy.extent(view.yaw, G.position), tn = Math.tan(cam.fov * PI / 360) * cam.aspect, zoom = view.zs, dp = bdx * bx2 + bdz * bz2, ahead = max(0, dp);
    const cx = G.position.x + rx * (lo + hi) / 2 + bx2 * dp / 2, cz = G.position.z + rz * (lo + hi) / 2 + bz2 * dp / 2, cave = inCave() || toBed || S.sleep, need = ((hi - lo) / 2 + .15) / tn + abs(dp) / 2;
    const yard = !cave && !atLake() && !dv.on && zoom > .9 && Math.hypot(G.position.x, G.position.z) < 3.9 && Math.hypot(q0.x, q0.z) < 3.9;
    const pool = !dv.on && !cave && !tag.on && !lead.on && atLake() && (['soak', 'float', 'dive', 'drink'].includes(st) || dv.deep || inWater());
    if (TR.pool) { const d = angTo(YAW, view.yaw); view.yaw -= (d - clamp(d, -.35, .35)) * (1 - exp(-dt * 3)); TR.up *= exp(-dt * .9); TR.mx = 0; }
    if (TR.on && !TR.pool) { const c = TR.g && TR.cam, L = TR.lc; if (c) { const e = TR.mx > 0 ? 1 - exp(-dt * 1.4) : 1; for (const k of ['x', 'z', 'D', 'up']) L[k] += (c[k] - L[k]) * e; L.s = TR.stop; } TR.mx = clamp(TR.mx + (c ? dt : -dt) / 2.6, 0, 1); const e = TR.mx * TR.mx * (3 - 2 * TR.mx), s0 = max(TR.s - 1.4, TR.cs), q = tripAt(s0 + (L.s + L.x - s0) * e, -L.z * e), D0 = 19 - 2.6 * TR.W.dark(TR.s + 1); view.gx = q.x; view.gz = q.z; view.gD = (D0 + (L.D - D0) * e) * FAR; TR.up = L.up * e; view.mv = true; view.was = 1; view.cave = false; const d = angTo(YAW, view.yaw); view.yaw -= (d - clamp(d, -.35, .35)) * (1 - exp(-dt * 3)); }
    else if (lead.on && lead.ph < 3) { const m = lakePt(.75); view.gx = (G.position.x + m.x) / 2; view.gz = (G.position.z + m.z) / 2; view.gD = 21; view.mv = true; view.was = 1; view.yaw += clamp(angTo(view.yaw, Math.atan2(-AX.x, -AX.z) + .3), -.6, .6) * (1 - exp(-dt * 1.3)); }
    else if (dv.on && dv.m === 'lurk') { view.gx = LK.x; view.gz = LK.z; view.gD = 13; view.mv = true; view.was = 1; }
    else if (dv.on && dv.m === 'race') { view.gx = LK.x * .6 + (G.position.x + q0.x) * .2; view.gz = LK.z * .6 + (G.position.z + q0.z) * .2; view.gD = 22; view.mv = true; view.was = 1; }
    else if (tag.on) { if (tag.loop || tag.first && tag.n === 0 && tag.ph === 'call') { view.gx = CAVE.x * .55; view.gz = CAVE.z * .55; view.gD = 29; view.gx += clamp(((G.position.x + q0.x) / 2 - CAVE.x) * .22, -1.2, 1.2); } else { view.gx = 0; view.gz = -.2; view.gD = 19.5; } view.mv = true; view.was = 1; }
    else if (boss.on) { const c = fromCave(0, -2.2); view.gx = c.x; view.gz = c.z; view.gD = 35; view.mv = true; view.was = 1; }   // ถอยออกให้เห็นตัวใหญ่ทั้งตัว
    else if (front.on) { view.gx = front.c.x; view.gz = front.c.z; view.gD = 13.8; view.mv = true; view.was = 1; }   // เดินเข้ามาใกล้จอ คุยกับพี่
    else if (pool) { const pD = TR.pool ? 24 : front.w > 0 ? 15.5 : 20.5; const m = lakePt(st === 'drink' ? .95 : .45); view.gx = m.x; view.gz = m.z; view.gD = pD; if (front.w > 0) { view.gx += sin(view.yaw) * .9; view.gz += cos(view.yaw) * .9; } view.was = 1; view.cave = false; if (Math.hypot(view.ax - view.gx, view.az - view.gz) > .3 || abs(view.D - pD) > .3) view.mv = true; if (dv.face > 0) { dv.face -= dt; view.yaw += clamp(angTo(view.yaw, Math.atan2(-AX.x, -AX.z) + .3), -.6, .6) * (1 - exp(-dt * 1.6)); } }   // แช่/ลอยน้ำ: จับภาพแอ่งน้ำมุมเดียวนิ่ง ๆ
    else if (yard && (dish || st === 'eat' || meal.on)) { const k = -.05 * meal.sg; view.gx = FEED.x + rx * k; view.gz = FEED.z + rz * k - .5; view.gD = 19.5; view.was = 0; view.cave = false; view.mv = true; }   // มื้ออาหาร: เลื่อนไปให้เห็นครบทั้งสองตัว
    else if (yard) { view.gx = 0; view.gz = -.2; view.gD = 19.5; view.was = 0; view.cave = false; if (Math.hypot(view.ax, view.az + .2) > .3 || abs(view.D - 19.5) > .3) view.mv = true; }   // อยู่ในลาน: มุมกว้างมุมเดียว ไม่ขยับเลย
    else { const L0 = (G.position.x - view.ax) * rx + (G.position.z - view.az) * rz, F0 = (cx - view.ax) * bx2 + (cz - view.az) * bz2, hw = tn * (view.D - max(0, F0) - ahead / 2) * .97, out2 = L0 + lo < -hw || L0 + hi > hw || abs(F0) > 3 || view.was || view.cave !== cave; view.cave = cave; view.was = 0;
      if (out2 || view.mv && Math.hypot(cx - view.gx, cz - view.gz) > 1.2) { view.mv = true; view.gx = cx; view.gz = cz; view.gD = clamp(need * 1.25, cave ? 16 : 16.5, 19); } }
    if (view.mv) { view.ez += (1 - view.ez) * (1 - exp(-dt * 1.4)); const k = 1 - exp(-dt * 1.5 * view.ez); view.ax += (view.gx - view.ax) * k; view.az += (view.gz - view.az) * k; view.D += (view.gD - view.D) * k; if (!tag.on && Math.hypot(view.gx - view.ax, view.gz - view.az) < .06 && abs(view.gD - view.D) < .08) view.mv = false; } else view.ez = 0;
    view.wide += ((tag.on ? 1 : 0) - view.wide) * (1 - exp(-dt * 1.2)); if (tag.loop) { view.yaw += clamp(angTo(view.yaw, CAVE.yaw), -.5, .5) * (1 - exp(-dt * 1.4)); view.pitch += (.44 - view.pitch) * (1 - exp(-dt * .8)); } else if (view.pit0 !== undefined && !tag.on) { view.pitch += (view.pit0 - view.pitch) * (1 - exp(-dt)); if (abs(view.pitch - view.pit0) < .01) view.pit0 = undefined; } if (tag.loop && view.pit0 === undefined) view.pit0 = min(view.pitch, .35); }
  { const z = view.dist / 9.6, w = TR.on && !dv.on ? 1.42 - (1.42 - z) * .4 : boss.on ? 1 : dv.on ? min(z, 1.15) : tag.loop ? clamp(z, 1, 1.12) : z; view.zs += (w - view.zs) * (1 - exp(-dt * (P.size ? 12 : 2.8))); showZoom(); }
  const vz = view.zs * 9.6, base = vz * (1 + .42 * view.pair * (1 - view.duo) + .13 * chase.w * (1 - view.duo) + (dv.on ? .16 : 0) - .24 * dv.z * (1 - view.duo)), dist = base + (view.D * view.zs - base) * view.duo;
  if (inCave() || toBed) { const d = angTo(CAVE.yaw, view.yaw); const lim = P.size ? .42 : .12; view.yaw -= (d - clamp(d, -lim, lim)) * (1 - exp(-dt * (P.size ? 2.4 : 1.6))); view.pitch += (min(view.pitch, .3) - view.pitch) * (1 - exp(-dt * 2.4)); }
  { const w = st === 'belly' && T > .15 && T < DUR.belly - .7 ? 1 : 0; topV += (4.6 * (w - view.top) - 4.3 * topV) * dt; view.top = clamp(view.top + topV * dt, 0, 1); }
  // กลับจากถ้ำหรือบึงมาที่ลานแล้ว ค่อย ๆ หันกลับมุมที่เห็นวิว
  { const aw = inCave() || toBed || S.sleep || atLake() || dv.on || tag.loop; if (P.size) { view.home = view.yaw; view.bk = 0; } else if (aw) view.bk = 1; else if (view.bk) { const d = angTo(view.yaw, view.home); view.yaw += clamp(d, -.5, .5) * (1 - exp(-dt * 1.1)); if (abs(d) < .01) view.bk = 0; } }
  const tp = view.top * view.top * (3 - 2 * view.top), vy = view.yaw + angTo(view.yaw, G.rotation.y + .1) * tp, bk = boss.k * boss.k * (3 - 2 * boss.k), vp = view.pitch + (.42 - view.pitch) * bk + .13 * dv.see * clamp(1.5 - view.pitch * 2, 0, 1) + dv.w * (.1 + .22 * dv.fl + (.2 * (dv.fp = (dv.fp || 0) + ((st === 'float' ? dv.fl : 0) - (dv.fp || 0)) * (1 - exp(-dt * 1.5))))) + (1.2 - view.pitch) * tp, vd = dist + (min(dist, 8.2) - dist) * tp, bfx = (bf.p.x - G.position.x) * .3 * chase.w, bfz = (bf.p.z - G.position.z) * .3 * chase.w, lkx = .42 * cos(view.yaw) * dv.see, lkz = -.42 * sin(view.yaw) * dv.see, tx0 = view.tx + ox + bfx + lkx + (G.position.x - f.x * .42 - view.tx - ox) * tp, tz0 = view.tz + oz + bfz + lkz + (G.position.z - f.z * .42 - view.tz - oz) * tp, ty = view.ty + (.45 - view.ty) * tp, sdx = Math.cos(vy), sdz = -Math.sin(vy), sd = (tx0 - G.position.x) * sdx + (tz0 - G.position.z) * sdz, sl = (.055 + .1 * view.duo) * vd, sk = sl * Math.tanh(sd / sl) - sd, tx = tx0 + sdx * sk + (view.ax - tx0 - sdx * sk) * view.duo * (1 - tp), tz = tz0 + sdz * sk + (view.az - tz0 - sdz * sk) * view.duo * (1 - tp); // น้องอยู่ในจอเสมอ
  const cp = cos(vp); lens.U.uN.value = dv.on ? 0 : max(dv.see, .6 * dv.w); cam.position.set(tx + sin(vy) * cp * vd, ty + sin(vp) * vd, tz + cos(vy) * cp * vd); if (!dv.on && !TR.on) { const dx = cam.position.x - tx, dz = cam.position.z - tz, A = dx * dx + dz * dz, b = tx * dx + tz * dz, c = tx * tx + tz * tz - 676; if (A + 2 * b + c > 0 && c < 0) { const k = (-b + Math.sqrt(b * b - A * c)) / A; cam.position.set(tx + dx * k, ty + (cam.position.y - ty) * k, tz + dz * k); } }   /* กล้องไม่ถอยเข้าไปในป่ารอบนอก */ if (dv.on) { cam.position.y = clamp(cam.position.y, .7, TOP - .5); cam.position.y += (TOP - .55 - cam.position.y) * dv.top; }
  // กล้องลดลงไปใกล้ผิวน้ำพร้อมน้อง แล้วจมตามลงไป (ขาขึ้นก็ค่อย ๆ ลอยกลับ)
  const dip = dv.on ? 0 : (dv.sub || 0) * (dv.sub || 0) * (3 - 2 * (dv.sub || 0)); if (dip) { const r = vd * .56; cam.position.lerp(V.set(tx + sin(vy) * r, .95, tz + cos(vy) * r), dip); } dv.lk = dv.on ? (dv.lk || 0) + ((dv.m === 'lurk' ? 1 : 0) - (dv.lk || 0)) * (1 - exp(-dt * 1.3)) : 0; cam.position.y += (1.7 - cam.position.y) * dv.lk; { const w = dv.on || inCave() || S.sleep || toBed ? 0 : 1; view.up += (w - view.up) * (1 - exp(-dt * 1.6)); } LOOK.set(tx, ty + (4.5 - ty) * dv.lk + (LK.wl + .1 - ty) * dip + .115 * vd * view.up * (1 - tp) * (1 - dip) * (1 - .8 * (dv.fl || 0)) + 4.6 * bk + (TR.on ? TR.up * vd : 0), tz);
  if (camOn !== dv.on) { camOn = dv.on; camP.reset(); camL.reset(); } { const w = P.size ? 34 : 8; cam.position.copy(camP.to(cam.position, w, dt)); cam.lookAt(camL.to(LOOK, w, dt)); if (boss.st < 1.4) { const q = .1 + .16 * bk; cam.position.y += boss.qy * q; cam.position.x += boss.qx * q * .5; cam.rotateZ(boss.qx * .006 * (1 + bk)); } }
  night += ((TR.on ? TR.W.night(TR.s) : day.on ? day.nt : st === 'sleep' && T > 0 ? day.fresh ? .35 : 1 : 0) - night) * (1 - exp(-dt * (day.on ? .7 : 1.6))); garden.sky.night.value = night;
  sun.color.lerpColors(SUNC[0], SUNC[1], night); garden.dusk.v = day.on && plan.key === 'dusk' ? (1 - ease(.35, .8, night)) * ease(0, .28, night) : 0; sun.color.lerp(DUSK, .6 * garden.dusk.v); sun.intensity = 2.9 - night * .9; hemi.intensity = .6 + night * .12; rim.intensity = 2.9 - night * 2.1; rim.color.copy(dv.on ? RIMC[1] : RIMC[0]).lerp(RIMC[1], night).lerp(DUSK, .45 * garden.dusk.v); fill.intensity = .75 - night * .55;
  const ne = .48 - night * .16; if (abs(ne - env) > .01) { env = ne; envMats(); }
  if (dv.on) { sun.color.set('#d6fbff'); sun.intensity = 2.9; hemi.intensity = 1.05; hemi.color.set('#8fd0dc'); hemi.groundColor.set('#1f4650'); rim.intensity = 1.3; fill.intensity = .7; } else { hemi.color.set('#c9d8e6'); hemi.groundColor.set('#40403a'); }
  if (TR.on) { const d = TR.W.tick(TR.s, cam.position, night), k = TR.W.look(TR.s), e = 1 - night; sun.intensity = 6 + (k.sun - 6) * e; hemi.intensity = 2.3 + (k.hemi - 2.3) * e; rim.intensity = 1.1 + (k.rim - 1.1) * e; fill.intensity = .22 + (k.fill - .22) * e; sun.color.lerp(DAYC, .75 * e); rim.color.lerp(DAYC, .8 * e); sun.intensity *= 1 - .97 * d; hemi.intensity *= 1 - .25 * d; rim.intensity *= 1 - .3 * d; fill.intensity *= 1 - .4 * d; }
  sun.position.set(view.tx - 5.4 + 10 * night, dv.on ? view.ty + 11 : 8.8 + 2.8 * night, view.tz + 3.4 + 2.4 * night); { const a = view.yaw; rim.position.set(view.tx - sin(a) * 6 + cos(a) * 5, 7, view.tz - cos(a) * 6 - sin(a) * 5); rim.target.position.set(view.tx, 1, view.tz); fill.position.set(view.tx + sin(a) * 8 + cos(a) * 2, 3.5, view.tz + cos(a) * 8 - sin(a) * 2); fill.target.position.set(view.tx, 1, view.tz); } sun.target.position.set(view.tx, dv.on ? view.ty - 1.2 : 0, view.tz); { const w = TR.on && !dv.on; if (w) { SDV.copy(sun.position).sub(sun.target.position); sun.position.addScaledVector(SDV, 1.7); TR.W.sunAt(sun.target.position, SDV, TR.s, night); } if (w !== sun.wide) { sun.wide = w; const c = sun.shadow.camera, r = w ? 15 : 7; c.left = c.bottom = -r; c.right = c.top = r; c.far = w ? 62 : 36; c.updateProjectionMatrix(); sun.shadow.normalBias = w ? .05 : .03; } }
  sounds(dt, t); ev.update(dt, cam); snd.rain(dv.on ? 0 : ev.wet * (inCave() ? .55 : 1)); garden.wet = ev.wet; if (ev.wet > .3 && Math.random() < dt * 5) { const q = lakePt(Math.random() * .8, Math.random() * 6.28); garden.lake.ripple(q.x, q.z, .3); } if (nab.t > 0 && snack.visible) { nab.t += dt; const h = SNOUT ? B.head.localToWorld(V.set(0, .25, 1)) : V; snack.position.lerp(h, 1 - exp(-dt * max(0, nab.t - .35) * 14)); if (nab.t > 1.25) { snack.scale.multiplyScalar(exp(-dt * 9)); if (nab.t > 1.7) snack.visible = false; } }
  garden.update(t, dt, cam, { x: tx, y: 0, z: tz }, dv.p, tag.loop); scene.fog.density = dv.on ? (dv.fg = (dv.fg ?? .055) + ((dv.m === 'race' ? .036 : .055) - (dv.fg ?? .055)) * (1 - exp(-dt))) : .011 + .009 * night;
  scene.updateMatrixWorld(); cam.updateMatrixWorld();
  if (say2T > 0) { say2T -= dt; const b = $('#bubble2'), p = proj(buddy.headTop()), w = b.offsetWidth, h2 = b.offsetHeight; let x = clamp(p.x - w / 2, 8, W - w - 8), y = max(96, p.y - h2 - 8); if (sayT > 0) { const h = headPt(), c = $('#bubble').offsetWidth, h1 = $('#bubble').offsetHeight, hx = clamp(h.x - c / 2, 8, W - c - 8), hy = max(96, h.y - h1 - 8); if (x < hx + c + 6 && hx < x + w + 6 && y < hy + h1 + 8 && hy < y + h2 + 8) y = hy > 104 + h2 && p.y < h.y ? hy - h2 - 9 : hy + h1 + 9; } b.style.transform = `translate(${x}px,${y}px)`; if (say2T <= 0) b.hidden = true; }
  if (say3T > 0) { say3T -= dt; const b = $('#bubble3'), p = proj(fah.headTop()), w = b.offsetWidth; b.style.transform = `translate(${clamp(p.x - w / 2, 8, W - w - 8)}px,${max(96, p.y - b.offsetHeight - 8)}px)`; if (say3T <= 0) b.hidden = true; }
  if (sayT > 0) { sayT -= dt; const b = $('#bubble'), p = headPt(), w = b.offsetWidth; b.style.transform = `translate(${clamp(p.x - w / 2, 8, W - w - 8)}px,${max(96, p.y - b.offsetHeight - 8)}px)`; if (sayT <= 0) b.hidden = true; }
  if (st === 'sleep' && T > .5 && (zz -= dt) < 0) { zz = 1.1; fx('z', 'z', headPt()); }
  if (['sleep', 'back'].includes(buddy.mv.now) && !buddy.to && !buddy.afloat) { if ((zB -= dt) < 0) { zB = 1.35; fx('z', 'z', proj(buddy.headTop())); } } else zB = 1.4;   // เขียวกับฟ้าหลับก็มี z ของตัวเอง คนละจังหวะ
  if (fah.sleeping && !fah.to) { if ((zF -= dt) < 0) { zF = 1; fx('z zs', 'z', proj(fah.headTop())); } } else zF = 1.9;
  if (talk.on || day.on || lead.on || nose.on || toBed || after === hideIn) nag = max(nag, 3); if (TR.ph) nag = max(nag, 3); if ((nag -= dt) < 0) { nag = 11; if ((st === 'idle' || st === 'walk') && mood() < 40) say(NEED[Object.keys(NEED).reduce((a, b) => S[b] < S[a] ? b : a)], 3); }
  if (!TR.ph) dozeOff(dt); if ((sec += dt) > 1) { sec = 0; decay(); if (!TR.ph) selfCare(); if (S.sleep && S.energy >= 100 && !nap.on && !day.on) { day.fresh = true; day.act = 0; day.gap = 0; } save(); ui(); }
}
const draw = () => lens.render(scene, cam, cam.position.distanceTo(V.set(G.position.x, G.position.y + 1.2, G.position.z)), night);
let even = 1 / 60;   // เฉลี่ยเวลาระหว่างเฟรม การเคลื่อนไหวจึงสม่ำเสมอ
let slow = 0;   // เครื่องช้า: ลดความละเอียดภาพลงให้ยังลื่น
// พลาดหนึ่งเฟรมต้องไม่ทำให้ทั้งสวนค้าง
const oops = new Set(), safe = f => { try { f(); } catch (e) { const k = String(e?.stack).slice(0, 200); if (!oops.has(k)) { oops.add(k); console.error(e); } } };
R.setAnimationLoop(now => { const raw = now - last, dt = clamp(raw / 1000, .004, .05); last = now; if (raw < 70) slow += (raw - slow) * .025; if (slow > 19.5 && R.getPixelRatio() > min(devicePixelRatio, 1.5) + .01) { slow = 14; R.setPixelRatio(max(min(devicePixelRatio, 1.5), R.getPixelRatio() * .86)); } even += (dt - even) * (raw > 60 ? .6 : .14); safe(() => step(clamp(even, .004, .05))); safe(draw); });
// ปิดหรือรีเฟรชหน้า: คืนหน่วยความจำให้หมด ไม่งั้นของเก่าสะสมจนภาพกระตุก
addEventListener('pagehide', () => { save(); R.setAnimationLoop(null); snd.close(); safe(() => { scene.traverse(o => { o.geometry?.dispose(); for (const m of [].concat(o.material || [])) { for (const k in m) if (m[k]?.isTexture) m[k].dispose(); m.dispose?.(); } }); scene.clear(); R.dispose(); R.forceContextLoss(); }); });
addEventListener('pageshow', e => { if (e.persisted) location.reload(); });
ui(); $('#load').classList.add('off'); intro(!S.seen);
const setForm = v => { FORM.k = v; if (!v) { B.head.scale.setScalar(1); rex.tail.forEach(q => B[q.n].position.copy(rex.restPos[q.n])); } DUR.roar = v ? 2.6 : 1.8; CUES.roar[0][0] = v ? .46 : ROAR0; }, ROAR0 = CUES.roar[0][0]; setForm(new URLSearchParams(location.search).get('form') === '0' ? 0 : 1);
if (location.hostname === 'localhost') window.dino = { TR, CROWNS, crownOf, tripGo, tripAt, tripS, plan, mem, asked, miss, LIFE, nextTalk, surf, flop, giant, boss, ev, ask, poke, giveWay, seek, snack, day, front, meet, fruits, set fruity(v) { fruity = v; }, hug, voice, setForm, rex, buddy, fah, tag, talk, lead, vo, chat, loopT: () => { loopNext = true; perform('tag'); }, get hay() { return hay; }, rollR, doze2, nose, keep, splashy, mumble, meal, meat, TUP, EB, B, nap, scare, startChase, gj, dv, garden, bf, chase, SNOUT, tk, due, WHEN, hid, lurker, soft3, fc, get route() { return route; }, inCave, feed, tap, get dish() { return dish; }, dbg: () => [gw, plant, vel, phase % 6.283, wtS()],  snd, CUES, POSES, DUR, perform, R, cam, scene, S, act, step, view, G, go, render: draw, lens, get st() { return st; }, get T() { return T; }, get q() { return queue; }, W3 };
