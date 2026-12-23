// ป่าปลายยุคครีเทเชียส (อ้างอิงพืชจากหมวดหินเฮลล์ครีก ถิ่นของทีเร็กซ์)
// สนวงศ์ไซเปรส, แปะก๊วย, เพลนทรี (Platanites), ปาล์มใบพัด (Sabalites), หญ้าถอดปล้อง, เฟิร์น, Nilssoniocladus — ยังไม่มีทุ่งหญ้า
import * as THREE from 'three';
import { skinTexture } from './rex.js';
const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .95, envMapIntensity: .45, ...o });
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const rr = (a, b) => a + rnd() * (b - a), { sin, cos, PI, max, min, hypot } = Math, TAU = PI * 2;

/* ---------- วาดใบไม้ลงแผ่นภาพโปร่งใส ---------- */
const paint = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.lineCap = 'round'; f(x, w, h); return c; };
const shade = (l, warm = 0) => `rgb(${62 + l * 62 + warm * 46 | 0},${76 + l * 66 + warm * 18 | 0},${34 + l * 32 | 0})`;
const leafTex = c => { // เติมสีใบใต้ส่วนโปร่งใส กันขอบขาว
  const x = c.getContext('2d'), im = x.getImageData(0, 0, c.width, c.height), d = im.data; for (let i = 0; i < d.length; i += 4) if (d[i + 3] < 12) { d[i] = 58; d[i + 1] = 72; d[i + 2] = 34; d[i + 3] = 0; }
  const t = new THREE.DataTexture(new Uint8Array(d.buffer.slice(0)), c.width, c.height); t.flipY = true; t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.needsUpdate = true; return t; };
const stroke = (x, c, w, ...p) => { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); x.moveTo(p[0], p[1]); p.length > 4 ? x.quadraticCurveTo(p[2], p[3], p[4], p[5]) : x.lineTo(p[2], p[3]); x.stroke(); };
const blob = (x, c, X, Y, a, l, w) => { x.save(); x.translate(X, Y); x.rotate(a); x.fillStyle = c; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(w, -l * .4, 0, -l); x.quadraticCurveTo(-w, -l * .4, 0, 0); x.fill(); x.restore(); };
const ART = {
  // กิ่งสน: ใบแบนเรียงสองข้าง
  conifer: () => paint(256, 256, x => { const twig = (X, Y, a, l, d) => { const ex = X + sin(a) * l, ey = Y - cos(a) * l; stroke(x, '#4a3825', d ? 1.6 : 3.4, X, Y, ex, ey); const n = l / (d ? 4.2 : 9) | 0; for (let i = 1; i <= n; i++) { const k = i / n, px = X + (ex - X) * k, py = Y + (ey - Y) * k; for (const s of [1, -1]) d ? blob(x, shade(rnd()), px, py, a + s * 1.05, 15 * (1 - k * .5), 2.6) : (i % 2 === (s > 0 ? 1 : 0) || k > .85) && twig(px, py, a + s * rr(.75, 1), (1 - k * .72) * 92, 1); } }; twig(128, 252, 0, 238, 0); }),
  // เฟิร์น: ใบประกอบแบบขนนก
  fern: () => paint(160, 512, x => { stroke(x, '#5b4a28', 4, 80, 510, 80, 14); for (let i = 0; i < 38; i++) { const k = i / 38, y = 486 - k * 470, L = 76 * Math.pow(sin(PI * min(1, .16 + k * .85)), .8) + 3; for (const s of [1, -1]) { const a = s * (1.35 - k * .45), ex = 80 + sin(a) * L, ey = y - cos(a) * L; stroke(x, shade(.2), 1.5, 80, y, ex, ey); for (let j = 1; j < L / 5; j++) { const q = j * 5 / L, X = 80 + (ex - 80) * q, Y = y + (ey - y) * q; for (const e of [1, -1]) blob(x, shade(rnd() * .9, rnd() < .06 ? 1 : 0), X, Y, a + e * 1.1, 9.5 * (1 - q * .6), 3.2); } } } }),
  // เพลนทรี: กิ่งใบแฉก
  plane: () => paint(256, 256, x => { stroke(x, '#4a3a28', 4, 128, 254, 120, 130, 130, 20); for (let i = 0; i < 17; i++) { const y = rr(26, 220), s = i % 2 ? 1 : -1, X = 128 + s * rr(18, 88), R = rr(24, 38), a0 = rr(-.5, .5) + s * .8, l = rnd(), w = rnd() < .12 ? .8 : 0; stroke(x, '#5b4a2c', 2, 128, y + 18, X, y); x.save(); x.translate(X, y); x.rotate(a0); x.fillStyle = shade(l, w); x.beginPath(); for (let j = 0; j <= 22; j++) { const t = j / 22 * TAU, lobe = .62 + .38 * Math.pow(Math.abs(cos(t * 2.5)), .7) + (j % 2) * .06; x.lineTo(sin(t) * R * lobe, -cos(t) * R * lobe); } x.fill(); for (const t of [-1.25, -.62, 0, .62, 1.25]) stroke(x, shade(min(1, l + .35), w), 1, 0, R * .5, sin(t) * R * .8, -cos(t) * R * .8); x.restore(); } }),
  // แปะก๊วย: ใบพัด
  ginkgo: () => paint(256, 256, x => { stroke(x, '#4d3e2a', 4, 128, 254, 136, 130, 126, 16); for (let i = 0; i < 30; i++) { const y = rr(30, 236), s = i % 2 ? 1 : -1, X = 128 + s * rr(10, 78), R = rr(20, 32), l = rnd(), w = rr(0, .55); stroke(x, shade(.4, .4), 1.4, 128, y + 14, X, y); x.save(); x.translate(X, y); x.rotate(s * rr(.3, 1.5)); x.fillStyle = shade(l, w); x.beginPath(); x.moveTo(0, 0); for (let j = 0; j <= 14; j++) { const t = -1 + j / 7; x.lineTo(sin(t) * R * (j === 7 ? .62 : rr(.94, 1.04)), -cos(t) * R * (j === 7 ? .62 : 1)); } x.fill(); for (let j = -4; j < 5; j++) stroke(x, shade(l * .6, w), .7, 0, 0, sin(j * .2) * R * .9, -cos(j * .2) * R * .9); x.restore(); } }),
  // ปาล์มใบพัด
  fan: () => paint(256, 256, x => { stroke(x, '#5d5c30', 6, 128, 255, 128, 150); for (let i = 0; i < 31; i++) { const a = (i / 30 - .5) * 4, L = 118 * (.84 + .16 * cos(a)) * rr(.9, 1), l = i % 2 ? .75 : .25; blob(x, shade(l * rr(.7, 1.1), rnd() < .15 ? .6 : 0), 128, 152, a, L, 10); stroke(x, shade(.1), 1, 128, 152, 128 + sin(a) * L * .9, 152 - cos(a) * L * .9); } }),
  // ใบปรง: ใบย่อยแข็งเรียงขนาน
  cycad: () => paint(160, 512, x => { stroke(x, '#6a6334', 5, 80, 510, 80, 12); for (let i = 0; i < 58; i++) { const k = i / 58, y = 470 - k * 456, L = 74 * Math.pow(sin(PI * min(1, .2 + k * .8)), .6) + 5; for (const s of [1, -1]) blob(x, shade(rr(.1, .8), rnd() < .05 ? 1 : 0), 80, y, s * (1.25 - k * .7), L, 5.4); } }),
};
const barkTex = () => { const T = skinTexture().image.data, B = (u, v) => T[(((v | 0) & 511) * 512 + ((u | 0) & 511)) * 4 + 2] / 255, d = new Uint8Array(256 * 512 * 4); for (let j = 0; j < 512; j++) for (let i = 0; i < 256; i++) { const a = B(i * 4, j * .5), b = B(i * 8 + 50, j * 2), k = Math.pow(max(0, a * .75 + b * .35), 1.5), moss = max(0, B(i * 2 + 99, j) - .56) * 2.2, o = (j * 256 + i) * 4; d[o] = 255 * min(1, k * 1.05 * (1 - moss * .45)); d[o + 1] = 255 * min(1, k * (.9 + moss * .25)); d[o + 2] = 255 * min(1, k * .76 * (1 - moss * .5)); d[o + 3] = 255; } const t = new THREE.DataTexture(d, 256, 512); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };

/* ---------- รวมหลายชิ้นเป็นเมชเดียว ---------- */
const O = new THREE.Object3D(), VA = new THREE.Vector3(), VB = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
class Bag { constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; }
  // แผ่นใบ: โคนที่ pos ทอดตามทิศ dir ห้อยลงตาม droop
  card(pos, dir, w, h, droop, tint, seg = 3, roll = 0) { const o = this.p.length / 3, d = VA.copy(dir).normalize().clone(), s = VB.crossVectors(d, UP); if (s.lengthSq() < .01) s.set(1, 0, 0); s.normalize().applyAxisAngle(d, roll); const S = s.clone(), N = S.clone().cross(d).normalize(); if (N.y < 0) N.negate(); for (let k = 0; k <= seg; k++) { const v = k / seg; for (const e of [-.5, .5]) { this.p.push(pos.x + d.x * h * v + S.x * w * e, pos.y + d.y * h * v + S.y * w * e - droop * h * v * v, pos.z + d.z * h * v + S.z * w * e); this.n.push(N.x * .5 + d.x * .3, N.y * .5 + .5, N.z * .5 + d.z * .3); this.u.push(e + .5, v); const q = tint * (.62 + .38 * v); this.c.push(q, q, q); } if (k) { const a = o + k * 2; this.i.push(a - 2, a - 1, a, a - 1, a + 1, a); } } }
  // ลำต้น/กิ่ง: ท่อเรียวตามจุด โคนมีพูพอน
  tube(pts, r0, r1, sides = 9, flare = 0, tint = 1) { const cv = new THREE.CatmullRomCurve3(pts), n = max(3, pts.length * 3), L = cv.getLength(), o = this.p.length / 3; for (let k = 0; k <= n; k++) { const v = k / n, c = cv.getPoint(v), t = cv.getTangent(v), a = new THREE.Vector3(1, 0, .01).cross(t).normalize(), b = t.clone().cross(a), base = flare * Math.exp(-v * L * 1.5); for (let j = 0; j <= sides; j++) { const q = j / sides * TAU, R = (r0 + (r1 - r0) * v) * (1 + base * (.75 + .6 * sin(q * 5)) + .06 * sin(q * 3 + v * 9)), nx = a.x * cos(q) + b.x * sin(q), ny = a.y * cos(q) + b.y * sin(q), nz = a.z * cos(q) + b.z * sin(q); this.p.push(c.x + nx * R, c.y + ny * R, c.z + nz * R); this.n.push(nx, ny, nz); this.u.push(j / sides * max(1, Math.round(r0 * 9)), v * L * .32); this.c.push(tint, tint, tint); if (k && j) { const w = sides + 1, e = o + k * w + j; this.i.push(e - w - 1, e - 1, e - w, e - w, e - 1, e); } } } }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i); return g; } }
const v3 = (x, y, z) => new THREE.Vector3(x, y, z);

export function createGarden(scene) {
  const g = new THREE.Group(); scene.add(g);
  const FOG = [new THREE.Color('#6a776f'), new THREE.Color('#0d1420')]; scene.fog = new THREE.FogExp2(FOG[0].clone(), .058);
  const wind = { value: 0 }, hideable = [], anim = [];
  const leafMat = (k, amp = .05) => { const m = M('#ffffff', { map: leafTex(ART[k]()), alphaTest: .42, side: THREE.DoubleSide, vertexColors: true, roughness: .78 }); m.onBeforeCompile = s => { s.uniforms.uW = wind; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uW;').replace('#include <begin_vertex>', `#include <begin_vertex>\n float wq=uW*1.1+position.x*1.7+position.z*2.1+modelMatrix[3].x; transformed.xz+=vec2(sin(wq),cos(wq*.83))*${amp.toFixed(3)}*uv.y; transformed.y+=sin(wq*1.3)*${(amp * .6).toFixed(3)}*uv.y;`)
      // ใบสองด้านรับแสงเท่ากัน ไม่กลับด้านมืด
      s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal*=faceDirection; geometryNormal=normal;'.replace(' geometryNormal=normal;', '')); }; return m; };
  const LM = {}; for (const k in ART) LM[k] = leafMat(k, k === 'fern' ? .035 : .055);
  const bark = M('#8d8272', { map: barkTex(), vertexColors: true }); bark.bumpMap = bark.map; bark.bumpScale = 9;
  const mesh = (geo, mat, x = 0, y = 0, z = 0, par = g, shadow = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; par.add(m); return m; };
  const put = (o, x, z, s = 1, ry = rr(0, TAU)) => { o.position.set(x, 0, z); o.scale.setScalar(s); o.rotation.y = ry; o.userData.s = s; g.add(o); hideable.push(o); return o; };
  const kind = (wood, leaf, k) => { const a = wood && wood.geo(), b = leaf && leaf.geo(); return () => { const o = new THREE.Group(); if (a) mesh(a, bark, 0, 0, 0, o); if (b) mesh(b, LM[k], 0, 0, 0, o); return o; }; };

  /* ---------- พรรณไม้ ---------- */
  const conifer = (h, low) => { const w = new Bag(), l = new Bag(); w.tube([v3(0, -.1, 0), v3(.05, h * .35, .03), v3(-.04, h * .7, 0), v3(0, h, 0)], .3, .03, 12, .85); for (let y = h * low, i = 0; y < h * .985; y += .19, i++) { const k = (y - h * low) / (h * (1 - low)), L = (1 - k) * 1.75 * rr(.7, 1.15) + .25, a = i * 2.4 + rr(-.3, .3), d = v3(cos(a), .22 - (1 - k) * .3, sin(a)); w.tube([v3(0, y, 0), v3(d.x * L * .5, y + d.y * L * .5 + .04, d.z * L * .5), v3(d.x * L, y + d.y * L - .1, d.z * L)], .035 * (1.2 - k), .008, 4, 0, .7); for (let q = .3; q < 1.02; q += .23) for (const s of [1, -1]) { const e = a + s * rr(.35, 1), z = rr(.55, .85) * (1 - k * .4); l.card(v3(d.x * L * q, y + d.y * L * q, d.z * L * q), v3(cos(e), rr(-.25, .1), sin(e)), z * .9, z, .38, rr(.55, 1.05) * (.65 + .35 * k + .1), 2, rr(-.5, .5)); } } return kind(w, l, 'conifer'); };
  const broad = (h, k) => { const w = new Bag(), l = new Bag(), tip = v3(rr(-.4, .4), h * .72, rr(-.3, .3)); w.tube([v3(0, -.1, 0), v3(rr(-.15, .15), h * .3, .05), tip], .26, .12, 11, .6); for (let i = 0; i < 9; i++) { const a = i * 2.4, y = h * rr(.38, .72), L = rr(1.1, 1.9), b = v3(tip.x * y / h, y, tip.z * y / h), m = v3(b.x + cos(a) * L * .55, y + L * .5, b.z + sin(a) * L * .55), e = v3(b.x + cos(a) * L, y + L * .75, b.z + sin(a) * L); w.tube([b, m, e], .085, .02, 6, 0, .8); for (let j = 0; j < 26; j++) { const q = j % 2 ? m : e, u = rr(0, TAU), z = rr(.5, .8); l.card(v3(q.x + rr(-.5, .5), q.y + rr(-.35, .5), q.z + rr(-.5, .5)), v3(cos(u), rr(-.5, .55), sin(u)), z, z, .3, rr(.5, 1.1), 2, rr(-.6, .6)); } } return kind(w, l, k); };
  const palm = h => { const w = new Bag(), l = new Bag(), top = v3(rr(-.3, .3), h, rr(-.2, .2)); w.tube([v3(0, -.1, 0), v3(top.x * .2, h * .5, 0), top], .17, .13, 10, .35); for (let i = 0; i < 30; i++) { const k = i / 30, a = i * 2.4, e = 1.15 - k * 2.3, d = v3(cos(a) * cos(e), sin(e), sin(a) * cos(e)), L = rr(.5, .75), m = v3(top.x + d.x * L, h + d.y * L, top.z + d.z * L); w.tube([top, m], .016, .012, 4, 0, .8); l.card(m, d, 1.15, 1.15, .3 + k * .35, k > .8 ? .5 : rr(.7, 1.05), 3); } return kind(w, l, 'fan'); };
  const rosette = (k, n, L, w0, stem) => { const w = stem && new Bag(), l = new Bag(); if (stem) w.tube([v3(0, -.05, 0), v3(0, stem * .5, 0), v3(0, stem, 0)], .19, .15, 9, .2); for (let i = 0; i < n; i++) { const a = i * 2.4 + rr(-.2, .2), e = rr(.35, 1.15), z = L * rr(.7, 1.1); l.card(v3(0, stem || 0, 0), v3(cos(a) * cos(e), sin(e), sin(a) * cos(e)), w0 * z, z, rr(.55, .85), rr(.65, 1.15), 6, rr(-.2, .2)); } return kind(w, l, k); };
  const horsetail = () => { const w = new Bag(), o = []; for (let i = 0; i < 15; i++) { const x = rr(-.35, .35), z = rr(-.35, .35), h = rr(.5, 1.25), t = rr(-.1, .1); w.tube([v3(x, -.02, z), v3(x + t * .4, h * .5, z), v3(x + t, h, z + t)], .017, .007, 5); for (let y = .16; y < h * .9; y += .12) for (let j = 0; j < 9; j++) { const a = j / 9 * TAU, L = .17 * (1.1 - y / h); w.tube([v3(x + t * y / h, y, z), v3(x + cos(a) * L * .7, y + .05, z + sin(a) * L * .7), v3(x + cos(a) * L, y + .1, z + sin(a) * L)], .004, .002, 3); } } const q = w.geo(), m = M('#5c7038', { roughness: .8 }); return () => { const o = new THREE.Group(); mesh(q, m, 0, 0, 0, o); return o; }; };
  const snag = () => { const w = new Bag(); w.tube([v3(0, -.1, 0), v3(.1, 1.6, 0), v3(-.15, 3.2, .1), v3(.1, 4.6, 0)], .27, .05, 10, .9, .62); for (let i = 0; i < 9; i++) { const a = i * 2.4, y = 1.5 + i * .33, L = rr(.7, 1.5); w.tube([v3(0, y, 0), v3(cos(a) * L * .5, y + .3, sin(a) * L * .5), v3(cos(a + .4) * L, y + rr(.1, .7), sin(a + .4) * L)], .06, .008, 5, 0, .6); } return kind(w, null); };
  const log = () => { const w = new Bag(); w.tube([v3(-1.5, .2, 0), v3(0, .24, .1), v3(1.5, .18, -.05)], .25, .19, 12, .3, .8); w.tube([v3(.4, .3, 0), v3(.55, .75, .2), v3(.5, 1, .35)], .06, .015, 6, 0, .7); return kind(w, null); };
  const rock = () => { const p = new THREE.IcosahedronGeometry(.5, 5), a = p.attributes.position; for (let i = 0; i < a.count; i++) { const X = a.getX(i), Y = a.getY(i), Z = a.getZ(i), k = 1 + .16 * sin(X * 7 + 1) * sin(Z * 6) + .1 * sin(Y * 9 + X * 4) + .03 * sin(X * 25) * sin(Z * 23 + Y * 19); a.setXYZ(i, X * k * 1.25, Y * k * .8, Z * k); } p.computeVertexNormals(); const m = M('#6d6a60', { map: bark.map, bumpMap: bark.map, bumpScale: 6 }); return () => { const o = new THREE.Group(); mesh(p, m, 0, .16, 0, o); return o; }; };
  const TREES = [conifer(9, .22), conifer(7.4, .16), broad(5.4, 'plane'), conifer(10.5, .34), broad(5, 'ginkgo'), palm(3.1)], fernA = rosette('fern', 15, 1.15, .31), fernB = rosette('fern', 11, .8, .33), cyc = rosette('cycad', 20, 1.25, .27, .38), horse = horsetail(), stone = rock(), dead = snag();

  /* ---------- ท้องฟ้าครึ้ม ---------- */
  const sky = { night: { value: 0 }, t: { value: 0 }, f0: { value: FOG[0] }, f1: { value: FOG[1] } };
  const dome = new THREE.Mesh(new THREE.SphereGeometry(70, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: sky,
    vertexShader: 'varying vec3 d; void main(){ d=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 d; uniform float night,t; uniform vec3 f0,f1;
      float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}
      float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}
      float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*vn(p);p=p*2.03+7.1;a*=.5;}return s;}
      void main(){ vec3 e=normalize(d); float y=max(e.y,0.); vec2 c=e.xz/(e.y+.22)*1.3+t*.012; float q=fb(c+fb(c*1.6+t*.01)*1.1);
        vec3 a=mix(vec3(.10,.125,.13),vec3(.40,.44,.42),smoothstep(.28,.8,q)); a=mix(f0,a,smoothstep(.02,.34,y));
        vec3 b=mix(vec3(.008,.012,.024),vec3(.05,.07,.10),smoothstep(.3,.8,q)); b=mix(f1,b,smoothstep(.02,.4,y));
        vec3 m=normalize(vec3(-.42,.46,-.78)); float g=max(dot(e,m),0.); b+=vec3(.55,.62,.66)*(smoothstep(.9985,.9992,g)*(.55+.45*q)+pow(g,90.)*.22+pow(g,12.)*.05);
        gl_FragColor=vec4(mix(a,b,night),1.);
        #include <colorspace_fragment>
      }` })); g.add(dome);

  /* ---------- พื้นป่า: ดินชื้น มอส ใบไม้ร่วง ---------- */
  const N = 1024, T = skinTexture().image.data, B = (u, v) => T[(((v | 0) & 511) * 512 + ((u | 0) & 511)) * 4 + 2] / 255;
  const cv = paint(N, N, x => { const im = x.createImageData(N, N), D = im.data; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = B(i * .5, j * .5), b = B(i * 2 + 90, j * 2 + 31), c = B(i * 7, j * 7), r = hypot(i - 512, j - 512), k = min(1, max(0, (r - 95 + (a - .5) * 150 + (b - .5) * 60) / 45)), o = (j * N + i) * 4, q = .45 + .45 * b + .35 * c; D[o] = (96 * (1 - k) + 48 * k) * q; D[o + 1] = (80 * (1 - k) + 56 * k) * q; D[o + 2] = (60 * (1 - k) + 30 * k) * q; D[o + 3] = 255; } x.putImageData(im, 0, 0);
    for (let i = 0; i < 9000; i++) { const a = rr(0, TAU), r = Math.sqrt(rnd()) * 500, d = r < 100 ? .35 : 1; if (rnd() > d) continue; x.globalAlpha = rr(.35, .85); blob(x, ['#6d5433', '#4f3b23', '#7c6a3c', '#3a2f1e', '#5a5d2e'][i % 5], 512 + cos(a) * r, 512 + sin(a) * r, rr(0, TAU), rr(2.5, 6), rr(1, 2.2)); } });
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const gd = new Uint8Array(512 * 512 * 4); for (let i = 0; i < 512 * 512; i++) { const X = i & 511, Y = i >> 9, k = B(X, Y) * .55 + B(X * 4 + 7, Y * 4) * .3 + B(X * 9, Y * 9 + 50) * .15; gd[i * 4] = gd[i * 4 + 1] = gd[i * 4 + 2] = k * 255; gd[i * 4 + 3] = 255; }
  const gt = new THREE.DataTexture(gd, 512, 512); gt.wrapS = gt.wrapT = THREE.RepeatWrapping; gt.generateMipmaps = true; gt.minFilter = THREE.LinearMipmapLinearFilter; gt.magFilter = THREE.LinearFilter; gt.repeat.set(17, 17); gt.needsUpdate = true;
  const ground = mesh(new THREE.CircleGeometry(24, 64), M('#ffffff', { map: tex, bumpMap: gt, bumpScale: 9, roughness: .96 }), 0, 0, 0, g, false); ground.rotation.x = -PI / 2;
  const far = mesh(new THREE.RingGeometry(23.5, 70, 48), M('#2f3522'), 0, -.02, 0, g, false); far.rotation.x = -PI / 2;

  /* ---------- วางป่า ---------- */
  for (let i = 0; i < 17; i++) { const a = i / 17 * TAU + rr(-.12, .12), r = rr(7.6, 10); put(TREES[[0, 2, 3, 4, 1, 5][i % 6]](), cos(a) * r, sin(a) * r, rr(.85, 1.15)); }
  for (let i = 0; i < 23; i++) { const a = i / 23 * TAU + rr(-.08, .08), r = rr(11.5, 19); put(TREES[[3, 0, 1, 3, 2][i % 5]](), cos(a) * r, sin(a) * r, rr(1.05, 1.5)); }
  for (const [a, r] of [[3.95, 6.9], [.9, 8], [5.6, 9]]) put(dead(), cos(a) * r, sin(a) * r, rr(.95, 1.2));
  put(log()(), 2.9, -5.9, 1, .35); put(log()(), -5.6, 3.8, .9, 1.2);
  for (let i = 0; i < 62; i++) { const a = rr(0, TAU), r = i < 40 ? rr(5.3, 7.6) : rr(7.6, 13), k = i % 8; put(k === 3 ? cyc() : k === 5 ? horse() : k === 7 ? stone() : (k % 2 ? fernA : fernB)(), cos(a) * r, sin(a) * r, rr(.7, 1.3)); }
  for (let i = 0; i < 15; i++) { const a = rr(0, TAU), r = rr(3.5, 4.6); put(i % 5 === 4 ? stone() : fernB(), cos(a) * r, sin(a) * r, i % 5 === 4 ? rr(.2, .45) : rr(.32, .6)); }

  // แนวป่าไกล: เงาต้นไม้ซ้อนสามชั้นจางในหมอก
  [[21, .42, 10], [27, .64, 13], [34, .82, 16]].forEach(([R, mist, H], n) => { const c = paint(2048, 512, (x, w, h) => { x.fillStyle = x.strokeStyle = '#fff'; for (let i = 0; i < 62; i++) { const X = rr(0, w), top = rr(20, 210), W2 = rr(28, 52); for (const s of [0, w, -w]) { x.fillRect(X + s - 3, top, rr(5, 9), h); for (let y = top; y < h * .9; y += 3) { const k = (y - top) / (h * .9 - top), L = W2 * (k * .8 + .05) * (.45 + .75 * rnd()) * (.8 + .3 * sin(y * .21 + i)), e = rnd() < .5 ? -1 : 1; x.beginPath(); x.moveTo(X + s, y - 7); x.lineTo(X + s + e * L, y + L * rr(.1, .5)); x.lineTo(X + s + e * L * .5, y + L * .3 + rr(3, 9)); x.lineTo(X + s, y + 6); x.fill(); } } } x.fillRect(0, h * .84, w, h); for (let i = 0; i < 300; i++) { x.beginPath(); x.arc(rr(0, w), h * .82 + rr(-26, 12), rr(5, 20), 0, 7); x.fill(); } });
    const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4; t.offset.x = n * .31; const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.BackSide, uniforms: { m: { value: t }, o: { value: t.offset.x }, k: { value: mist }, night: sky.night, f0: sky.f0, f1: sky.f1 }, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec2 v; uniform sampler2D m; uniform float k,night,o; uniform vec3 f0,f1; void main(){ float a=texture2D(m,vec2(v.x*3.+o,v.y)).a; vec3 f=mix(f0,f1,night), c=mix(f*.16,f,k+(1.-k)*(1.-smoothstep(.17,.46,v.y))); gl_FragColor=vec4(c,a);
        #include <colorspace_fragment>
      }` }); const r = new THREE.Mesh(new THREE.CylinderGeometry(R, R, H, 64, 1, true), m); r.position.y = H / 2 - 1.6; r.renderOrder = -5 + (2 - n) * 1 - 3; g.add(r); });

  /* ---------- ภูเขาไฟคุกรุ่นหลังหมอก ---------- */
  const v = new THREE.Group(), vm = new THREE.ShaderMaterial({ uniforms: { night: sky.night, f0: sky.f0, f1: sky.f1, t: sky.t }, vertexShader: 'varying vec3 p; void main(){ p=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec3 p; uniform float night,t; uniform vec3 f0,f1; float n(float x){return sin(x)*.5+sin(x*2.3+1.)*.3+sin(x*5.1)*.2;}
      void main(){ vec3 f=mix(f0,f1,night); float an=atan(p.z,p.x); float r=n(an*9.+p.y*.35)+.5*n(an*23.-p.y*.9); vec3 c=mix(f*(.40+.07*r),f,1.-smoothstep(2.,13.,p.y)*.75);
        float hot=smoothstep(.10,.0,abs(an-1.5-.09*sin(p.y*1.3)))+smoothstep(.06,.0,abs(an-1.95-.07*sin(p.y*1.7+2.))); hot*=smoothstep(6.5,14.5,p.y)*(.75+.25*sin(t*1.3+p.y*2.)); hot+=smoothstep(14.,15.,p.y)*.8; c+=vec3(.95,.20,.03)*hot*mix(.5,.9,night); gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }` });
  mesh(new THREE.LatheGeometry(new THREE.SplineCurve([[17, 0], [12, 4], [7.4, 9], [4, 13.2], [2.4, 15.2], [1.7, 14.8]].map(a => new THREE.Vector2(...a))).getPoints(40), 72), vm, 0, 0, 0, v, false); v.position.set(9, -1.5, -46); v.renderOrder = -10; g.add(v);
  const puff = r => paint(128, 128, x => { for (let i = 0; i < 30; i++) { const a = rr(0, TAU), d = rr(0, 28), R = rr(14, 34), X = 64 + cos(a) * d, Y = 64 + sin(a) * d * r, q = x.createRadialGradient(X, Y, 0, X, Y, R); q.addColorStop(0, 'rgba(255,255,255,.17)'); q.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = q; x.fillRect(0, 0, 128, 128); } });
  const st = new THREE.CanvasTexture(puff(1)), mt = new THREE.CanvasTexture(puff(.4)), tinted = [];
  const sprite = (t, k, par) => { const p = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: false, toneMapped: false })); tinted.push([p.material, k]); par.add(p); return p; };
  for (let i = 0; i < 12; i++) { const p = sprite(st, .42, v); p.renderOrder = -9; anim.push(t => { const k = (t * .016 + i / 12) % 1; p.position.set(k * k * 13 + sin(i * 3 + k * 4) * .8, 15 + k * 13, 0); p.scale.setScalar(3.5 + k * 12); p.material.opacity = sin(PI * min(1, k * .95 + .06)) * .9; p.material.rotation = i + k; }); }

  // หมอกไหลเรี่ยพื้น
  for (let i = 0; i < 26; i++) { const near = i < 9, a0 = rr(0, TAU), r = near ? rr(4.6, 6.2) : rr(6.5, 14), s = near ? rr(3.4, 5) : rr(5, 9), p = sprite(mt, 1.12, g), ph = rr(0, 9); anim.push(t => { const a = a0 + t * .012 * (i % 2 ? 1 : -1); p.position.set(cos(a) * r, s * .19 + .06 * sin(t * .3 + ph), sin(a) * r); p.scale.set(s, s * .42, 1); p.userData.o = (near ? .34 : .6) * (.75 + .25 * sin(t * .23 + ph)); }); p.userData.mist = true; }

  // แววตาในความมืด: โผล่มาเป็นครั้งคราวแล้วหลบไป
  const eyeT = new THREE.CanvasTexture(paint(64, 32, x => { for (const X of [18, 46]) { const q = x.createRadialGradient(X, 16, 0, X, 16, 11); q.addColorStop(0, 'rgba(255,236,170,1)'); q.addColorStop(.25, 'rgba(240,180,70,.9)'); q.addColorStop(1, 'rgba(220,120,20,0)'); x.fillStyle = q; x.fillRect(0, 0, 64, 32); } }));
  for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + .3, r = rr(8.6, 11), y = rr(.8, 1.9), p = new THREE.Sprite(new THREE.SpriteMaterial({ map: eyeT, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending })); p.position.set(cos(a) * r, y, sin(a) * r); g.add(p); anim.push(t => { const c = (t + i * 5.3) % 19, k = max(0, min(1, c * 1.5) * min(1, (6 - c) * 1.5)), bl = Math.abs(c - 2.6) < .09 || Math.abs(c - 4.1) < .08 ? .08 : 1; p.scale.set(.34, .17 * bl, 1); p.material.opacity = k * (.4 + .6 * sky.night.value); p.visible = k > 0; }); }

  /* ---------- คอกไม้เก่า ---------- */
  const post = new Bag(); post.tube([v3(0, -.1, 0), v3(.015, .4, 0), v3(-.01, .84, .01)], .1, .078, 9, .15, .85); for (const y of [.3, .57]) post.tube([v3(0, y, -.06), v3(.02, y - .035, .7), v3(0, y + .02, 1.5)], .047, .04, 7, 0, .8); const pg = kind(post, null);
  for (let i = 0; i < 22; i++) { const a = i / 22 * TAU; put(pg(), cos(a) * 5, sin(a) * 5, rr(.95, 1.08), -a - .14); }

  // บ่อน้ำนิ่ง
  const pond = new THREE.Group(), w = mesh(new THREE.CircleGeometry(1.5, 40), M('#141d19', { roughness: .08, metalness: .25, envMapIntensity: .55 }), 0, .03, 0, pond, false); w.rotation.x = -PI / 2; w.scale.set(1.25, .85, 1);
  for (let i = 0; i < 15; i++) { const a = i / 15 * TAU, s = i % 3 === 1 ? horse() : stone(); s.position.set(cos(a) * 1.9, -.03, sin(a) * 1.35); s.scale.setScalar(i % 3 === 1 ? .8 : rr(.45, .8)); s.rotation.y = a * 5; pond.add(s); } put(pond, -3.7, -6.6, 1, .3);

  const wd = new Uint8Array(32 * 32 * 4); for (let i = 0; i < 1024; i++) { const X = i & 31, Y = i >> 5, k = ((X >> 4) + (Y >> 4)) & 1 ? sin((X & 15) / 16 * PI) : sin((Y & 15) / 16 * PI); wd.fill(k * 255, i * 4, i * 4 + 4); }
  const weave = new THREE.DataTexture(wd, 32, 32); weave.wrapS = weave.wrapT = THREE.RepeatWrapping; weave.generateMipmaps = true; weave.minFilter = THREE.LinearMipmapLinearFilter; weave.magFilter = THREE.LinearFilter; weave.needsUpdate = true;
  const A = new THREE.Vector3();
  return {
    sky, leaves: LM, smoke: st, weave,
    update(t, dt, cam, tgt) {
      const n = sky.night.value; wind.value = sky.t.value = t; for (const f of anim) f(t); scene.fog.color.lerpColors(FOG[0], FOG[1], n);
      for (const [m, k] of tinted) m.color.copy(scene.fog.color).multiplyScalar(k);
      for (const p of g.children) if (p.userData.mist) { const d = p.position.distanceTo(cam.position); p.material.opacity = p.userData.o * min(1, max(0, (d - 6.5) / 4)); p.visible = p.material.opacity > .01; }
      // ของที่บังกล้องจะหดหายไป
      const dx = cam.position.x - tgt.x, dz = cam.position.z - tgt.z, L = hypot(dx, dz) || 1;
      for (const o of hideable) {
        A.copy(o.position).sub(tgt); const al = (A.x * dx + A.z * dz) / L, off = Math.abs(A.x * dz - A.z * dx) / L;
        const want = al > 2.2 && off < 2.4 + max(0, al - 6) * .3 ? .001 : o.userData.s, s = o.scale.x + (want - o.scale.x) * min(1, dt * 7);
        o.scale.setScalar(s); o.visible = s > .02;
      }
    },
  };
}
