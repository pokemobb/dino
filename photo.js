// ลายผิวและพืชจากภาพถ่ายจริง (Poly Haven, CC0): หิน พื้นป่า เปลือกไม้ ใบไม้ เฟิร์น หน้าวัว คล้า
import * as THREE from 'three';
const { sin, cos, PI, min, max } = Math, TAU = PI * 2;
export const PH = { geo: {} };
const img = async n => { const im = new Image(); im.src = new URL(`./tex/${n}.webp`, import.meta.url).href; await im.decode(); return im; };
const cvs = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })]; };
const tex = (c, rep, flip = true) => { const t = new THREE.CanvasTexture(c); t.flipY = flip; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
// ปรับสีทีละจุด (Safari ไม่มี ctx.filter)
const grade = (im, size, sat, gain, con = 1, tint = [1, 1, 1]) => { const [c, x] = cvs(size); x.drawImage(im, 0, 0, size, size); const d = x.getImageData(0, 0, size, size), a = d.data; for (let i = 0; i < a.length; i += 4) { const l = a[i] * .3 + a[i + 1] * .59 + a[i + 2] * .11; for (let k = 0; k < 3; k++) a[i + k] = ((l + (a[i + k] - l) * sat - 128) * con + 128) * gain * tint[k]; } x.putImageData(d, 0, 0); return c; };
// รวมสีกับช่องโปร่งใส ขยายสีขอบใบออกไปกันขอบดำ
const cut = (rgb, al, size, fn) => { const [c, x] = cvs(size), [m, y] = cvs(size); x.drawImage(rgb, 0, 0, size, size); y.drawImage(al, 0, 0, size, size); const d = x.getImageData(0, 0, size, size), a = d.data, b = y.getImageData(0, 0, size, size).data; for (let i = 0; i < a.length; i += 4) { a[i + 3] = b[i] < 90 ? 0 : b[i] > 170 ? 255 : (b[i] - 90) * 3.2; if (fn) fn(a, i); } x.putImageData(d, 0, 0); return c; };
let sd = 77; const R = (a, b) => (sd = sd * 16807 % 2147483647, a + (b - a) * sd / 2147483647);
export async function loadPhoto() {
  const N = ['rock', 'moss', 'ground', 'bark', 'twig', 'twig_a', 'leaf', 'leaf_a', 'fern', 'fern_a', 'anth', 'anth_a', 'cal', 'cal_a'], I = {}, [, buf] = await Promise.all([Promise.all(N.map(async n => { I[n] = await img('p_' + n); })), fetch(new URL('./tex/plants.bin', import.meta.url)).then(r => r.arrayBuffer())]);
  PH.rockC = grade(I.rock, 1024, .16, 1.02, 1.35, [.98, 1, 1.02]); PH.pitC = grade(I.moss, 1024, .35, .82, 1.25); PH.greenC = grade(I.ground, 1024, .6, .56, 1.35, [.80, 1, .72]);
  PH.rock = tex(PH.rockC, 1); PH.ground = tex(grade(I.ground, 1024, .9, .8, 1.15, [.82, 1, .72]), 1); PH.bark = tex(grade(I.bark, 1024, .55, .92, 1.6, [.94, 1, 1.02]), 1);
  PH.fern = tex(cut(I.fern, I.fern_a, 1024), 0, false); PH.anth = tex(cut(I.anth, I.anth_a, 1024), 0, false); PH.cal = tex(cut(I.cal, I.cal_a, 1024), 0, false);
  const twig = cut(I.twig, I.twig_a, 1024), lf = cut(I.leaf, I.leaf_a, 1024, (a, i) => { const y = max(0, a[i] - a[i + 1] * .82); a[i] = (a[i] - y * .9) * .74; a[i + 1] *= .84; a[i + 2] = a[i + 2] * .9 + 8; }), fr = cut(I.fern, I.fern_a, 1024);
  // กิ่งใบรีจริง: เอากิ่งจากภาพมาแตกแขนง โคนอยู่ล่างกลาง
  const one = (x, X, Y, a, h, dk) => { const w = h * 310 / 645; x.save(); x.translate(X, Y); x.rotate(a); x.drawImage(twig, 572, 40, 310, 645, -w * .49, -h, w, h); if (dk) { x.globalCompositeOperation = 'source-atop'; } x.restore(); };
  PH.branch = () => { const [c, x] = cvs(512); x.strokeStyle = '#4a4630'; x.lineCap = 'round'; x.lineWidth = 6; x.beginPath(); x.moveTo(256, 510); x.quadraticCurveTo(268, 330, 254, 170); x.stroke(); for (const [Y, s, h] of [[440, 1, 200], [410, -1, 215], [345, 1, 230], [310, -1, 230], [250, 1, 215], [215, -1, 200], [190, 0, 200]]) one(x, 258, Y, s * R(.8, 1.1) + R(-.08, .08), h); return c; };
  // ช่อใบใหญ่มันจากภาพ
  const CL = [[17, 20, 132, 392, 97], [168, 20, 178, 384, 283], [369, 30, 126, 342, 424], [529, 48, 136, 324, 611], [710, 20, 126, 404, 771], [17, 644, 170, 354, 92], [221, 590, 142, 410, 321], [432, 617, 144, 390, 505]];
  PH.bough = () => { const [c, x] = cvs(512); x.strokeStyle = '#4b432f'; x.lineCap = 'round'; const put = (X, Y, a, h) => { const q = CL[R(0, 7.99) | 0], w = h * q[2] / q[3]; x.save(); x.translate(X, Y); x.rotate(a); x.drawImage(lf, q[0], q[1], q[2], q[3], -w * (q[4] - q[0]) / q[2], -h, w, h); x.restore(); }; const lim = (X, Y, a, L, w) => { const ex = X + sin(a) * L, ey = Y - cos(a) * L; x.lineWidth = w; x.beginPath(); x.moveTo(X, Y); x.lineTo(ex, ey); x.stroke(); return [ex, ey]; };
    const E = []; lim(256, 510, 0, 300, 7); for (const [Y, s, L] of [[430, 1, 120], [400, -1, 130], [330, 1, 130], [300, -1, 125], [240, 1, 80], [225, -1, 80], [215, 0, 60]]) E.push([256, Y, s * R(.85, 1.15), L]); for (const [X, Y, a, L] of E) { const [ex, ey] = lim(X, Y, a, L, 4); for (let i = 0; i < 9; i++) { const k = i / 8; put(X + (ex - X) * (.35 + .65 * k), Y + (ey - Y) * (.35 + .65 * k), a + (i % 2 ? 1 : -1) * R(.5, 1.5) * (1.1 - k * .7), R(78, 108)); } put(ex, ey, a, 100); } return c; };
  PH.frond = () => { const [c, x] = cvs(192, 640); x.drawImage(fr, 316, 20, 152, 765, 4, 0, 184, 640); return c; };
  PH.leafCanvas = { twig, lf, fr };
  // โมเดลพืช
  const h = new DataView(buf), n = h.getUint32(0, true), H = []; let o = 4; for (let i = 0; i < n; i++, o += 8) H.push([h.getUint32(o, true), h.getUint32(o + 4, true)]);
  const G = H.map(([nv, ni]) => { const f = new Float32Array(buf, o, nv * 5); o += nv * 20; const ix = new Uint32Array(buf, o, ni); o += ni * 4; const P = new Float32Array(nv * 3), U = new Float32Array(nv * 2), C = new Float32Array(nv * 3); let top = 0; for (let i = 0; i < nv; i++) top = max(top, f[i * 5 + 1]); for (let i = 0; i < nv; i++) { P.set(f.subarray(i * 5, i * 5 + 3), i * 3); U.set(f.subarray(i * 5 + 3, i * 5 + 5), i * 2); const r = Math.hypot(P[i * 3], P[i * 3 + 2]), q = min(1, .34 + .75 * max(P[i * 3 + 1] / top, r * 1.5)); C.fill(q, i * 3, i * 3 + 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setIndex(new THREE.BufferAttribute(ix.slice(), 1)); g.computeVertexNormals();
    // ปกติชี้ขึ้นฟ้าบ้าง แสงบนใบจึงนุ่ม ไม่กระพริบ
    const N = g.attributes.normal; for (let i = 0; i < nv; i++) { let a = N.getX(i), b = N.getY(i), c = N.getZ(i); if (b < 0) { a = -a; b = -b; c = -c; } b += .35; const l = Math.hypot(a, b, c); N.setXYZ(i, a / l, b / l, c / l); } return g; });
  PH.geo = { fern: G.slice(0, 3), anth: G.slice(3, 6), cal: G.slice(6, 9) };
}
