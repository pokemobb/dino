// ลายผิวและพืชจากภาพถ่ายจริง (Poly Haven, CC0): หิน พื้นป่า เปลือกไม้ ใบไม้ เฟิร์น หน้าวัว คล้า
import * as THREE from 'three';
const { sin, cos, PI, min, max, abs: abs1 } = Math, TAU = PI * 2;
export const PH = { geo: {} };
const img = async n => { const im = new Image(); const ld = new Promise((ok, no) => { im.onload = ok; im.onerror = no; }); im.src = new URL(`./tex/${n}.webp`, import.meta.url).href; /* บางเครื่องพักการถอดรหัสรูปไว้ตอนหน้าไม่ได้อยู่ข้างหน้า รอไม่เกินครึ่งวินาทีหลังไฟล์มาครบ */ await Promise.race([im.decode(), ld.then(() => new Promise(r => setTimeout(r, 500)))]); return im; };
const cvs = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })]; };
const tex = (c, rep, flip = true) => { const t = new THREE.CanvasTexture(c); t.flipY = flip; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
// ปรับสีทีละจุด (Safari ไม่มี ctx.filter)
const grade = (im, size, sat, gain, con = 1, tint = [1, 1, 1]) => { const [c, x] = cvs(size); x.drawImage(im, 0, 0, size, size); const d = x.getImageData(0, 0, size, size), a = d.data; for (let i = 0; i < a.length; i += 4) { const l = a[i] * .3 + a[i + 1] * .59 + a[i + 2] * .11; for (let k = 0; k < 3; k++) a[i + k] = ((l + (a[i + k] - l) * sat - 128) * con + 128) * gain * tint[k]; } x.putImageData(d, 0, 0); return c; };
// รวมสีกับช่องโปร่งใส ขยายสีขอบใบออกไปกันขอบดำ
const cut = (rgb, al, size, fn) => { const [c, x] = cvs(size), [m, y] = cvs(size); x.drawImage(rgb, 0, 0, size, size); y.drawImage(al, 0, 0, size, size); const d = x.getImageData(0, 0, size, size), a = d.data, b = y.getImageData(0, 0, size, size).data; for (let i = 0; i < a.length; i += 4) { a[i + 3] = b[i] < 90 ? 0 : b[i] > 170 ? 255 : (b[i] - 90) * 3.2; if (fn) fn(a, i); } x.putImageData(d, 0, 0); return c; };
let sd = 77; const R = (a, b) => (sd = sd * 16807 % 2147483647, a + (b - a) * sd / 2147483647);
export async function loadPhoto() {
  const N = ['rock', 'moss', 'ground', 'bark', 'fern', 'fern_a'], I = {}, [, buf] = await Promise.all([Promise.all(N.map(async n => { I[n] = await img('p_' + n); })), fetch(new URL('./tex/plants.bin', import.meta.url)).then(r => r.arrayBuffer())]);
  PH.rockC = grade(I.rock, 1024, .16, 1.02, 1.35, [.98, 1, 1.02]); PH.pitC = grade(I.moss, 1024, .35, .82, 1.25); PH.greenC = grade(I.ground, 1024, .46, .50, 1.35, [.88, 1, .78]);
  PH.rock = tex(PH.rockC, 1); PH.ground = tex(grade(I.ground, 1024, .62, .72, 1.2, [.92, 1, .80]), 1); PH.bark = tex(grade(I.bark, 1024, .55, .92, 1.6, [.94, 1, 1.02]), 1);
  PH.fern = tex(cut(I.fern, I.fern_a, 1024), 0, false); PH.anth = PH.cal = PH.fern;
  const fr = cut(I.fern, I.fern_a, 1024);
  // ก้านเฟิร์นจริงจากภาพถ่ายเป็นชิ้นต้นแบบ ย้อมเป็นใบสน ใบปรง และเฟิร์นหลายระดับแสง
  const F0 = (() => { const [c, x] = cvs(192, 640); x.drawImage(fr, 316, 20, 152, 765, 4, 0, 184, 640); return c; })();
  const dye = (g, sat, t) => { const [c, x] = cvs(192, 640); x.drawImage(F0, 0, 0); const d = x.getImageData(0, 0, 192, 640), a = d.data; for (let i = 0; i < a.length; i += 4) { const l = a[i] * .3 + a[i + 1] * .59 + a[i + 2] * .11, r = min(a[i], a[i + 1] * .92); a[i] = (l + (r - l) * sat) * g * t[0]; a[i + 1] = (l + (a[i + 1] - l) * sat) * g * t[1]; a[i + 2] = (l + (a[i + 2] - l) * sat) * g * t[2]; } x.putImageData(d, 0, 0); return c; };
  // วาดก้านโค้งตามน้ำหนัก: หั่นเป็นปล้องแล้วเลี้ยวทีละนิด
  const bend = PH.bend = (x, im, X, Y, a, h, w, curl = 0, n = 16) => { const s = h / n; for (let i = 0; i < n; i++) { const a2 = a + curl * (i / n) ** 1.3; x.save(); x.translate(X, Y); x.rotate(a2); x.drawImage(im, 0, 640 * (1 - (i + 1) / n), 192, 640 / n + 1, -w / 2, -s - .6, w, s + 1.6); x.restore(); X += sin(a2) * s; Y -= cos(a2) * s; } return [X, Y]; };
  const SC = [.62, .84, 1.08].map(g => dye(g, .84, [.84, 1.0, .84])), AR = [.66, .92, 1.22].map(g => dye(g, .60, [.90, 1.0, .82])), CY = [1.15, 1.6].map(g => dye(g, .72, [.88, 1, .86])), FE = [1.2, 1.6, 2.0].map(g => dye(g, .85, [.92, 1, .8]));
  // กิ่งสนใบแบนแบบเมตาเซคัวยา: แขนงเรียงสองข้างก้าน ห้อยปลายเล็กน้อย
  PH.branch = () => { const [c, x] = cvs(512); x.strokeStyle = '#4a3f30'; x.lineCap = 'round'; x.lineWidth = 7; x.beginPath(); x.moveTo(256, 511); x.quadraticCurveTo(266, 300, 256, 90); x.stroke(); for (let i = 0; i < 24; i++) { const v = i / 23, s = i % 2 ? 1 : -1, h = (215 - 120 * v) * R(.85, 1.1); bend(x, SC[R(0, 2.99) | 0], 259, 470 - 385 * v, s * R(.85, 1.12), h, h * R(.17, .21), s * R(.15, .45), 10); } bend(x, SC[2], 256, 120, .04, 112, 24, .1, 8); return c; };
  // กิ่งอะราอูคาเรีย: แขนงกลมหนาแน่นเหมือนเชือก ชูปลายขึ้น
  PH.bough = () => { const [c, x] = cvs(512); x.strokeStyle = '#43392c'; x.lineCap = 'round'; x.lineWidth = 9; x.beginPath(); x.moveTo(256, 511); x.lineTo(256, 190); x.stroke(); for (let k = 0; k < 3; k++) for (let i = 0; i < 17; i++) { const v = i / 16, s = i % 2 ? 1 : -1, Y = 455 - 280 * v + R(-10, 10), h = (235 - 95 * v) * R(.75, 1.08), a = s * (1.25 - .85 * v) * R(.7, 1.1); bend(x, AR[k], 256, Y, a, h, h * R(.15, .19), -s * R(.1, .5), 9); } bend(x, AR[2], 256, 210, 0, 200, 34, 0, 9); return c; };
  PH.frond = () => dye(1, .82, [.92, 1, .84]); PH.cycad = () => { const [c, x] = cvs(192, 640); x.save(); x.scale(.72, 1); x.drawImage(CY[1], 37, 0); x.restore(); return c; };
  // กอพืชคลุมดิน 16 ช่อง: เฟิร์นแผ่ เฟิร์นพุ่ม หญ้าถอดปล้อง ปรงอ่อน
  PH.plants = () => { const [c, x] = cvs(2048); for (let q = 0; q < 16; q++) { const k = q % 4, r = q >> 2, X = k * 512 + 256, Y = r * 512 + 508; x.save(); x.beginPath(); x.rect(k * 512 + 2, r * 512 + 2, 508, 508); x.clip();
    if (k === 2) { for (let i = 0; i < 22; i++) { const a = R(-.42, .42), h = R(230, 470), n = 11, L = R(.55, 1), g = `rgb(${104 * L | 0},${142 * L | 0},${82 * L | 0})`; x.strokeStyle = g; x.lineCap = 'round'; for (let j = 0; j < n; j++) { const v = j / n, px = X + R(-2, 2) + sin(a) * h * v + (i - 11) * 3, py = Y - cos(a) * h * v; x.lineWidth = 7 - 5 * v; x.beginPath(); x.moveTo(px, py); x.lineTo(px + sin(a) * h / n, py - cos(a) * h / n); x.stroke(); if (j > 1) for (const s of [-1, -.6, .6, 1]) { const w = 62 * (1.05 - v) * L; x.lineWidth = 2.2; x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + s * w * .7, py - 2, px + s * w, py - 26 * (1.2 - abs1(s) * .5)); x.stroke(); } } } }
    else if (k === 3) for (let i = 0; i < 26; i++) { const u = (i * .618 % 1) * 2 - 1, L = i < 13 ? 0 : 1; bend(x, CY[L], X + u * 12, Y - 20, u * 1.45, R(300, 430) * (1 - .15 * u * u), 62, u * R(.2, .7)); }
    else for (let i = 0; i < (k ? 34 : 20); i++) { const u = (i * .618 % 1) * 2 - 1, n = k ? 34 : 20, h = (k ? R(210, 380) : R(330, 470)) * (1 - .22 * abs1(u)); bend(x, FE[min(2, i / n * 3 | 0)], X + u * (k ? 60 : 18), Y - 4, u * (k ? 1.05 : 1.3), h, h * R(.2, .27), u * R(.3, .9) + R(-.1, .1)); }
    x.restore(); } return c; };
  // โมเดลพืช
  const h = new DataView(buf), n = h.getUint32(0, true), H = []; let o = 4; for (let i = 0; i < n; i++, o += 8) H.push([h.getUint32(o, true), h.getUint32(o + 4, true)]);
  const G = H.map(([nv, ni]) => { const f = new Float32Array(buf, o, nv * 5); o += nv * 20; const ix = new Uint32Array(buf, o, ni); o += ni * 4; const P = new Float32Array(nv * 3), U = new Float32Array(nv * 2), C = new Float32Array(nv * 3); let top = 0; for (let i = 0; i < nv; i++) top = max(top, f[i * 5 + 1]); for (let i = 0; i < nv; i++) { P.set(f.subarray(i * 5, i * 5 + 3), i * 3); U.set(f.subarray(i * 5 + 3, i * 5 + 5), i * 2); const r = Math.hypot(P[i * 3], P[i * 3 + 2]), q = min(1, .34 + .75 * max(P[i * 3 + 1] / top, r * 1.5)); C.fill(q, i * 3, i * 3 + 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setIndex(new THREE.BufferAttribute(ix.slice(), 1)); g.computeVertexNormals();
    // ปกติชี้ขึ้นฟ้าบ้าง แสงบนใบจึงนุ่ม ไม่กระพริบ
    const N = g.attributes.normal; for (let i = 0; i < nv; i++) { let a = N.getX(i), b = N.getY(i), c = N.getZ(i); if (b < 0) { a = -a; b = -b; c = -c; } b += .35; const l = Math.hypot(a, b, c); N.setXYZ(i, a / l, b / l, c / l); } return g; });
  const mix = (g, s, y) => { const q = g.clone().scale(s, s * y, s); return q; };
  PH.geo = { fern: G.slice(0, 3), anth: [mix(G[0], .75, 1.35), mix(G[2], .8, 1.2), mix(G[1], .8, 1.3)], cal: [mix(G[1], .62, .8), mix(G[0], .6, .75), mix(G[2], .55, .8)] };
}
