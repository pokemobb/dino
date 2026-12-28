// น้องทีเร็กซ์: ปั้นด้วยสมการระยะ (SDF) แล้วแปลงเป็นผิวเดียวไร้รอยต่อ มีกระดูกให้ขยับ
// หน่วย: วัดจากภาพต้นแบบ 100px = 1, หันหน้าไปทาง +z, พื้นคือ y=0
import * as THREE from 'three';
import { baked } from './geo.js?v=1798475539';
const U = .17, UP = new Set(['neck2', 'head', 'jaw']);

const { hypot, min, max, exp, sqrt } = Math;
const clamp = (v, a, b) => min(max(v, a), b);
const sstep = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// หาง 10 ท่อน: [ชื่อ, ต้น, รัศมีต้น, ปลาย, รัศมีปลาย]
const TAIL = []; { const K = [[.785, -.5, .32], [.785, -.88, .23], [.905, -1.2, .155], [1.2, -1.535, .035]], mid = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t); [3, 3, 4].forEach((n, k) => { for (let i = 0; i < n; i++) { const a = mid(K[k], K[k + 1], i / n), b = mid(K[k], K[k + 1], (i + 1) / n); TAIL.push({ n: 'tail' + (k + 1) + ' bcd'[i].trim(), a: [0, a[0], a[1]], ra: a[2], e: [0, b[0], b[1]], rb: b[2], part: k, of: n }); } }); }
/* ---------- กระดูก: [ชื่อ, แม่, จุดหมุน] ---------- */
const BONES = [
  ['hips', null, [0, .8, -.1]],
  ['spine', 'hips', [0, .92, -.06]],
  ['chest', 'spine', [0, 1.08, .06]],
  ['neck', 'chest', [0, 1.44, .18]],
  ['neck2', 'neck', [0, 1.62, .2]],
  ['head', 'neck2', [0, 1.79, .24]],
  ['jaw', 'head', [0, 2.10, .46]],
  ...TAIL.map((q, i) => [q.n, i ? TAIL[i - 1].n : 'hips', q.a]),
  ['belly', 'hips', [0, .86, .2]],
  ['throat', 'neck', [0, 1.62, .42]],
  ['thighL', 'hips', [.32, .82, -.12]], ['shinL', 'thighL', [.37, .42, -.12]], ['footL', 'shinL', [.39, .15, -.14]],
  ['thighR', 'hips', [-.32, .82, -.12]], ['shinR', 'thighR', [-.37, .42, -.12]], ['footR', 'shinR', [-.39, .15, -.14]],
  ['armL', 'chest', [.29, 1.37, .27]], ['foreL', 'armL', [.43, 1.15, .17]],
  ['armR', 'chest', [-.29, 1.37, .27]], ['foreR', 'armR', [-.43, 1.15, .17]],
  ['handL', 'foreL', [.38, 1.11, .47]], ['handR', 'foreR', [-.38, 1.11, .47]],
  ['toeL', 'footL', [.42, .06, .15]], ['toeR', 'footR', [-.42, .06, .15]],
  // นิ้วแยกทีละนิ้ว
  ...[[1, 'L'], [-1, 'R']].flatMap(([s, L]) => [...[-1, 0, 1].map((t, i) => ['toe' + L + i, 'toe' + L, [s * .425 + t * .12, .062, .16 - Math.abs(t) * .03]]), ...[-1, 1].map((t, i) => ['fin' + L + i, 'hand' + L, [s * .375 + t * .036, 1.09, .55]])]),
];
const BI = Object.fromEntries(BONES.map((b, i) => [b[0], i]));

/* ---------- ชิ้นส่วนร่างกาย ---------- */
const prims = [];
const lf = (n, p) => UP.has(n) ? [p[0], p[1] + U, p[2]] : p, ell = (bone, c, r, k) => prims.push({ b: BI[bone], k, c: lf(bone, c), r });
const cone = (bone, a, ra, b, rb, k) => prims.push({ b: BI[bone], k, a: lf(bone, a), ra, e: lf(bone, b), rb });
ell('hips', [0, .745, -.09], [.385, .41, .44], .12);
ell('chest', [0, 1.19, .13], [.335, .37, .385], .14);
ell('spine', [0, .97, -.03], [.35, .37, .42], .16);
cone('neck', [0, 1.655, .29], .295, [0, 1.40, .21], .32, .09);
cone('neck2', [0, 1.72, .37], .255, [0, 1.485, .29], .295, .02);
TAIL.forEach((q, i) => cone(q.n, q.a, q.ra, q.e, q.rb, i ? .02 : .1));
for (const [s, L] of [[1, 'L'], [-1, 'R']]) {
  ell('thigh' + L, [s * .375, .665, -.17], [.235, .375, .30], .028);
  cone('shin' + L, [s * .4, .47, -.08], .185, [s * .4, .27, -.165], .15, .07);
  cone('foot' + L, [s * .4, .25, -.18], .145, [s * .41, .12, -.06], .13, .06);
  ell('foot' + L, [s * .42, .09, .03], [.185, .11, .22], .06);
  for (const t of [-1, 0, 1]) ell('toe' + L + (t + 1), [s * .425 + t * .12, .075, .2 - Math.abs(t) * .035], [.073, .075, .08], .025);
  cone('arm' + L, [s * .275, 1.36, .27], .118, [s * .43, 1.15, .17], .076, .045);
  ell('arm' + L, [s * .335, 1.29, .245], [.105, .13, .115], .05);
  cone('fore' + L, [s * .43, 1.15, .17], .076, [s * .38, 1.11, .47], .05, .02);
  ell('fore' + L, [s * .418, 1.145, .26], [.07, .07, .11], .03);
  ell('hand' + L, [s * .377, 1.10, .515], [.066, .046, .062], .02);
  for (const t of [-1, 1]) cone('fin' + L + (t + 1) / 2, [s * .375 + t * .036, 1.09, .55], .034, [s * .368 + t * .05, .985, .625], .019, .016);
}
// หัว: มองจากบนเป็นทรงอัลมอนด์ กว้างสุดตรงโหนกแก้ม
ell('head', [0, 2.06, .385], [.5, .48, .43], .06);
ell('head', [0, 2.31, .57], [.32, .25, .38], .1);
ell('head', [0, 2.3, .86], [.25, .255, .34], .1);
ell('head', [0, 2.2, 1.0], [.28, .265, .47], .12);
ell('head', [0, 2.03, .69], [.56, .27, .8], .1);
ell('head', [0, 2.16, 1.19], [.29, .24, .3], .1);
ell('jaw', [0, 1.77, .64], [.605, .335, .69], .06);
ell('jaw', [0, 1.64, .8], [.5, .22, .565], .06);
for (const s of [1, -1]) {
  ell('head', [s * .385, 1.95, .46], [.24, .22, .27], .1);
  ell('head', [s * .13, 2.12, .9], [.2, .21, .46], .12);
  ell('head', [s * .3, 2.34, .66], [.21, .29, .28], .06);
  ell('head', [s * .17, 2.28, 1.37], [.09, .06, .07], .1);
}
/* ---------- ปาก ---------- */
const lipU = z => 1.91 + .38 * (z - .95) ** 2;
const lipL = z => 1.96 - .585 * (z - .58);
const CAV = { c: [0, 1.79, .7], r: [.42, .24, .57] };
const EYE = { c: [.29, 2.26, .69], r: .27 };

const dEll = (x, y, z, c, r) => {
  const px = x - c[0], py = y - c[1], pz = z - c[2];
  const k0 = hypot(px / r[0], py / r[1], pz / r[2]);
  const k1 = hypot(px / (r[0] * r[0]), py / (r[1] * r[1]), pz / (r[2] * r[2]));
  return k1 < 1e-6 ? -min(r[0], r[1], r[2]) : k0 * (k0 - 1) / k1;
};
const dCone = (x, y, z, p) => {
  const { a, e } = p, bx = e[0] - a[0], by = e[1] - a[1], bz = e[2] - a[2];
  const t = clamp(((x - a[0]) * bx + (y - a[1]) * by + (z - a[2]) * bz) / (bx * bx + by * by + bz * bz), 0, 1);
  return hypot(x - a[0] - bx * t, y - a[1] - by * t, z - a[2] - bz * t) - (p.ra + (p.rb - p.ra) * t);
};
const dPrim = (x, y, z, p) => p.c ? dEll(x, y, z, p.c, p.r) : dCone(x, y, z, p);
const smin = (a, b, k) => { const h = max(k - Math.abs(a - b), 0) / k; return min(a, b) - h * h * k * .25; };
const smax = (a, b, k) => -smin(-a, -b, k);

function solid(x, y, z) {               // ยังไม่เจาะปาก
  let d = 9;
  for (const p of prims) { const q = dPrim(x, y, z, p); if (q - d < p.k) d = smin(d, q, p.k); }
  return max(d, -y);
}
function sdf(x, y, z) {
  let d = solid(x, y, z); y -= U;
  if (y > 1.4 && z > .1) {
    const w = max((y - lipU(z)), (lipL(z) - y) * .87, .6 - z);
    d = smax(d, -w, .035);
    d = smax(d, -dEll(x, y, z, CAV.c, CAV.r), .03);
    const ax = Math.abs(x);
    d = smax(d, -dEll(ax, y, z, [.47, 2.26, .77], [.25, .235, .24]), .035);
    d = smax(d, -dEll(ax, y, z, [.19, 2.245, 1.42], [.022, .036, .07]), .015);
  }
  return d;
}
const grad = (x, y, z, e = .008) => {
  const g = [sdf(x + e, y, z) - sdf(x - e, y, z), sdf(x, y + e, z) - sdf(x, y - e, z), sdf(x, y, z + e) - sdf(x, y, z - e)];
  const l = hypot(...g) || 1; return [g[0] / l, g[1] / l, g[2] / l, l / (2 * e)];
};

/* ---------- แปลงเป็นผิว (surface nets) ---------- */
function polygonize(h) {
  const lo = [-.8, -.06, -1.68], hi = [.8, 3.02, 1.68], B = 6;
  const n = lo.map((l, i) => Math.ceil((hi[i] - l) / h / B) * B + 1);
  lo[0] = -(n[0] - 1) / 2 * h;
  const [nx, ny, nz] = n, mid = (nx - 1) / 2, id = (i, j, k) => i + nx * (j + ny * k);
  const f = new Float32Array(nx * ny * nz).fill(1), R = h * B * .87 * 1.7;
  for (let k = 0; k < nz; k += B) for (let j = 0; j < ny; j += B) for (let i = 0; i <= mid; i += B) {
    const c = sdf(lo[0] + (i + B / 2) * h, lo[1] + (j + B / 2) * h, lo[2] + (k + B / 2) * h), near = Math.abs(c) < R;
    for (let kk = k; kk < min(k + B, nz); kk++) for (let jj = j; jj < min(j + B, ny); jj++) for (let ii = i; ii < min(i + B, nx); ii++)
      f[id(ii, jj, kk)] = near ? sdf(lo[0] + ii * h, lo[1] + jj * h, lo[2] + kk * h) : c;
  }
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = mid + 1; i < nx; i++) f[id(i, j, k)] = f[id(nx - 1 - i, j, k)];
  const vid = new Int32Array(f.length).fill(-1), pos = [], nor = [], idx = [];
  const E = []; for (let a = 0; a < 8; a++) for (const b of [1, 2, 4]) if (!(a & b)) E.push([a, a | b]);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const v = []; let m = 0;
    for (let a = 0; a < 8; a++) { v[a] = f[id(i + (a & 1), j + (a >> 1 & 1), k + (a >> 2))]; if (v[a] < 0) m++; }
    if (!m || m === 8) continue;
    let x = 0, y = 0, z = 0, c = 0;
    for (const [a, b] of E) if ((v[a] < 0) !== (v[b] < 0)) {
      const t = v[a] / (v[a] - v[b]);
      x += (a & 1) + t * ((b & 1) - (a & 1)); y += (a >> 1 & 1) + t * ((b >> 1 & 1) - (a >> 1 & 1)); z += (a >> 2) + t * ((b >> 2) - (a >> 2)); c++;
    }
    x = lo[0] + (i + x / c) * h; y = lo[1] + (j + y / c) * h; z = lo[2] + (k + z / c) * h;
    const g = grad(x, y, z), d = clamp(sdf(x, y, z) / max(g[3], .5), -h * .5, h * .5);
    x -= g[0] * d; y -= g[1] * d; z -= g[2] * d;
    const g2 = grad(x, y, z);
    vid[id(i, j, k)] = pos.length / 3; pos.push(x, y, z); nor.push(g2[0], g2[1], g2[2]);
  }
  const st = [1, nx, nx * ny];
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const o = id(i, j, k), s = f[o] < 0;
    for (let a = 0; a < 3; a++) {
      if (s === (f[o + st[a]] < 0)) continue;
      const u = st[(a + 1) % 3], w = st[(a + 2) % 3];
      const q = [vid[o - u - w], vid[o - w], vid[o], vid[o - u]];
      if (q.some(t => t < 0)) continue;
      s ? idx.push(q[0], q[1], q[2], q[0], q[2], q[3]) : idx.push(q[0], q[2], q[1], q[0], q[3], q[2]);
    }
  }
  return { pos, nor, idx };
}

const geoCache = {};
// ลายผิววาดจากพิกัดของรูปทรงเดิม: คำนวณพิกัดนั้นคืนจากตำแหน่งจริง
const pattern = g => {
  const O = { arm: [.34, 1.2, .16], fore: [.42, 1, .33], hand: [.33, .985, .57], fin: [.33, .97, .6] }, W = { arm: [.29, 1.37, .27], fore: [.43, 1.15, .17], hand: [.38, 1.11, .47], fin: [.375, 1.09, .55] }, dl = BONES.map(b => { const m = /^(arm|fore|hand|fin)/.exec(b[0]); return m && [0, 1, 2].map(c => O[m[1]][c] - W[m[1]][c]); });
  const o = Float32Array.from(g.attributes.position.array), si = g.attributes.skinIndex.array, sw = g.attributes.skinWeight.array;
  for (let v = 0, N = o.length / 3; v < N; v++) { const y = o[v * 3 + 1], z = o[v * 3 + 2], sg = Math.sign(o[v * 3]) || 1; let a = 0, dx = 0, dy = 0, dz = 0; for (let k = v * 4; k < v * 4 + 4; k++) { const d = dl[si[k]], q = sw[k]; if (d && q) { a += q; dx += q * d[0]; dy += q * d[1]; dz += q * d[2]; } }
    o[v * 3] += dx * sg; o[v * 3 + 1] = y + dy - U * sstep(.78, 1.42, y) * sstep(-.75, -.2, z) * (1 - a); o[v * 3 + 2] = z + dz; }
  g.setAttribute('pos0', new THREE.BufferAttribute(o, 3)); return g; };
const buildGeometry = h => geoCache[h] ||= pattern(baked('rexb' + h) || makeGeometry(h));
function makeGeometry(h) {
  const { pos, nor, idx } = polygonize(h), N = pos.length / 3;
  const si = new Uint16Array(N * 4), sw = new Float32Array(N * 4), part = new Float32Array(N * 3);
  for (let v = 0; v < N; v++) {
    const x = pos[v * 3], y = pos[v * 3 + 1], z = pos[v * 3 + 2];
    const ds = prims.map(p => dPrim(x, y, z, p)), m = min(...ds), w = new Float32Array(BONES.length);
    ds.forEach((d, i) => { const b = prims[i].b, q = exp(-(d - m) / .045); if (q > w[b]) w[b] = q; });
    // ขากรรไกร: แบ่งตามแนวปากให้เนียนตรงมุมปาก
    const hd = w[BI.head] + w[BI.jaw];
    const j = sstep(-.02, .13, lipU(z) + (lipL(z) - lipU(z)) * .5 - y + U) * sstep(.36, .66, z);
    w[BI.jaw] = hd * j; w[BI.head] = hd * (1 - j);
    // พุงกับเหนียงคอ: เนื้อนิ่มที่ขยับได้เองบนผิวลำตัว
    const soft = (to, from, cx, cy, cz, R, k) => { const q = k * sstep(R, R * .25, hypot(x - cx, y - cy, z - cz)); for (const f of from) { w[BI[to]] += w[BI[f]] * q; w[BI[f]] *= 1 - q; } };
    soft('belly', ['hips', 'spine', 'chest'], 0, .90, .42, .54, .85); soft('throat', ['neck', 'neck2', 'chest'], 0, 1.59, .52, .36, .8);
    const top = [...w].map((q, i) => [q, i]).sort((a, b) => b[0] - a[0]).slice(0, 4), S = top.reduce((a, t) => a + t[0], 0);
    top.forEach(([q, i], t) => { si[v * 4 + t] = i; sw[v * 4 + t] = q / S; });
    let limb = 0, all = 0; w.forEach((q, i) => { all += q; if (i >= BI.thighL) limb += q; });
    part[v * 3] = limb / all; part[v * 3 + 1] = hd / all;
    let oc = 0; for (const [d, k] of [[.05, 3.2], [.13, 1.7], [.28, .85]]) oc += k * max(0, d - sdf(x + nor[v * 3] * d, y + nor[v * 3 + 1] * d, z + nor[v * 3 + 2] * d)); part[v * 3 + 2] = clamp(1 - oc, 0, 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4));
  g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
  g.setAttribute('aPart', new THREE.BufferAttribute(part, 3));
  g.setIndex(idx);
  return g;
}

/* ---------- เท็กซ์เจอร์หนัง: R=ความนูนเกล็ด G=ค่าสุ่มรายเกล็ด B=ด่างละเอียด ---------- */
let skinTex;
export function skinTexture() {
  if (skinTex) return skinTex;
  const N = 512, C = 24, px = new Uint8Array(N * N * 4); let sd = 11; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const P = Array.from({ length: C * C }, (_, i) => [(i % C) + ((i / C | 0) % 2 ? .5 : 0) + (rnd() - .5) * .62, (i / C | 0) + (rnd() - .5) * .62 + .5, rnd(), .75 + rnd() * .5]);
  const L = [8, 16, 32, 64, 128].map(n => ({ n, v: Float32Array.from({ length: n * n }, rnd) }));
  const noise = (u, v) => { let s = 0, a = .5; for (const { n, v: g } of L) { const x = u * n, y = v * n, i = x | 0, j = y | 0, f = x - i, h = y - j, e = f * f * (3 - 2 * f), k = h * h * (3 - 2 * h), q = (I, J) => g[(I % n) + n * (J % n)]; s += a * ((q(i, j) * (1 - e) + q(i + 1, j) * e) * (1 - k) + (q(i, j + 1) * (1 - e) + q(i + 1, j + 1) * e) * k); a *= .5; } return s; };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = x / N * C, v = y / N * C, i = Math.floor(u), j = Math.floor(v); let a = 9, b = 9, id = 0;
    for (let J = -2; J <= 2; J++) for (let I = -2; I <= 2; I++) { const c = P[((i + I + C) % C) + C * ((j + J + C) % C)], bi = i + I, bj = j + J, mx = c[0] - ((i + I + C) % C) + bi, my = c[1] - ((j + J + C) % C) + bj, d = hypot(mx - u, my - v) / c[3]; if (d < a) { b = a; a = d; id = c[2]; } else if (d < b) b = d; }
    const n = noise(x / N, y / N), g = sstep(.0, .3, b - a), dome = g * (.62 + .38 * (1 - min(1, a * a * 1.6))), o = (y * N + x) * 4;
    px[o] = 255 * clamp(dome * .9 + (n - .5) * .3, 0, 1); px[o + 1] = 255 * id; px[o + 2] = 255 * clamp((n - .5) * 2.2 + .5, 0, 1); px[o + 3] = 255;
  }
  const t = skinTex = new THREE.DataTexture(px, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.needsUpdate = true; return t;
}

/* ---------- ลาย: วัดจากภาพด้านข้างโดยตรง [px,py ปลายแหลม, px,py สันหลัง, กว้างปลาย, กว้างสัน] ---------- */
const Z = px => (750 - px) / 100, Y = py => (1206 - py) / 100;
const STRIPES = [
  [716, 976, 747, 950, .015, .1], [714, 988, 762, 990, .01, .125], [714, 1008, 762, 1026, .01, .1],
  [724, 1046, 755, 1034, .015, .035], [722, 1058, 756, 1046, .02, .045],
  [722, 1072, 748, 1050, .03, .06], [738, 1087, 768, 1052, .045, .1], [760, 1090, 790, 1062, .055, .1],
  [778, 1096, 806, 1074, .05, .085], [803, 1105, 814, 1086, .035, .07],
  [818, 1112, 823, 1090, .04, .065], [835, 1112, 839, 1094, .04, .06], [852, 1110, 855, 1092, .035, .055],
  [866, 1106, 866, 1088, .03, .045], [879, 1100, 876, 1084, .025, .035], [890, 1095, 886, 1078, .02, .03],
  [641, 968, 643, 945, .025, .085],
  [761, 1098, 763, 1098, .035, .035], [781, 1103, 783, 1103, .025, .025], [708, 1003, 710, 1004, .03, .03],
  [700, 1001, 701, 1001, .018, .018], [713, 994, 713, 995, .012, .012], [626, 965, 627, 965, .028, .028], [625, 978, 625, 979, .014, .014],
];

// ลิ้นเปียก: ปุ่มเล็ก ๆ ร่องกลาง ขอบซีด โคนมืด (aT = พิกัดหน่วยของลิ้น x ข้าง z หน้า)
export function tongueMaterial() {
  const m = new THREE.MeshStandardMaterial({ roughness: .4 });
  m.onBeforeCompile = s => {
    s.uniforms.uT = { value: skinTexture() };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aT; varying vec3 vT;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvT=aT;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vT; uniform sampler2D uT;
      float tgH(vec3 v){ vec2 q=v.xz*vec2(.8,1.15); return texture2D(uT,q*1.6).r*.5+texture2D(uT,q*3.3+.3).r*.35-1.5*exp(-v.x*v.x*120.)*smoothstep(-1.,-.2,v.z)*(1.-smoothstep(.35,.9,v.z))*step(0.,v.y); }`)
      .replace('#include <color_fragment>', `float tn=texture2D(uT,vT.xz*.42+.2).b,tp=texture2D(uT,vT.xz*vec2(.8,1.15)*1.6).g,tgv=exp(-vT.x*vT.x*70.)*smoothstep(-1.,-.2,vT.z)*(1.-smoothstep(.35,.9,vT.z))*step(0.,vT.y);
      vec3 tc=mix(vec3(.17,.052,.045),vec3(.262,.098,.082),smoothstep(.25,.8,tn)); tc*=mix(.86,1.1,tp); tc=mix(tc,vec3(.28,.165,.13),.24*smoothstep(.45,.75,tn)*(1.-smoothstep(.45,.8,abs(vT.x)))*step(0.,vT.y)); tc=mix(tc,vec3(.29,.12,.105),.45*smoothstep(.6,.95,abs(vT.x))); tc*=1.-.42*tgv; tc*=mix(.16,1.,smoothstep(-.85,.25,vT.z)); tc*=mix(.6,1.,smoothstep(-.6,.2,vT.y)); diffuseColor.rgb=tc;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.4,.6,tp);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { float h0=tgH(vT); vec2 dH=(vec2(tgH(vT+dFdx(vT)),tgH(vT+dFdy(vT)))-h0)*.0034; vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx); float det=dot(sx,r1)*faceDirection; normal=normalize(abs(det)*normal-sign(det)*(dH.x*r1+dH.y*r2)); }`);
  };
  return m;
}
// ลิ้นแบน ปลายสอบมน ขอบยกนิด ๆ
export function tongueShape(tip = .3, curl = .22) {
  const g = new THREE.SphereGeometry(1, 48, 32), p = g.attributes.position; g.setAttribute('aT', new THREE.BufferAttribute(p.array.slice(), 3));
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = Math.max(z, 0); p.setXYZ(i, x * (1 - tip * k * k) * (1 + .03 * Math.sin(z * 9 + x * 2)), (y > 0 ? y * .62 : y * .8) - .32 * Math.exp(-x * x * 60) * Math.max(y, 0) + curl * x * x - .1 * k * k, z); }
  g.computeVertexNormals(); return g;
}
export function makeSkinMaterial(colors = {}) {
  const c = { base: '#b8642a', dark: '#542113', cream: '#cfae7c', mouth: '#7a4a43', ...colors };
  const mat = new THREE.MeshStandardMaterial({ roughness: .7, metalness: 0 });
  // ช่องสีผิวใช้ค่าเดิมตลอด เปลี่ยนสีได้ทันทีโดยไม่ต้องสร้างผิวใหม่ (age = คราบสีไม่สม่ำเสมอ)
  const cols = mat.userData.cols = Object.fromEntries(Object.entries(c).map(([k, v]) => [k, new THREE.Color(v)])); cols.age = new THREE.Color().setRGB(.36, .27, .13);
  mat.onBeforeCompile = s => {
    for (const k in cols) s.uniforms['u_' + k] = { value: cols[k] };
    s.uniforms.uDirt = mat.userData.dirt; s.uniforms.uGrin = mat.userData.grin; s.uniforms.uBlush = mat.userData.blush; s.uniforms.uT = { value: skinTexture() };
    s.uniforms.uS = { value: STRIPES.map(q => new THREE.Vector4(Z(q[0]), Y(q[1]), Z(q[2]), Y(q[3]))) };
    s.uniforms.uW = { value: STRIPES.map(q => new THREE.Vector2(q[4], q[5])) };
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute vec3 aPart; attribute vec3 pos0; uniform float uGrin; varying vec3 vR; varying vec3 vRN; varying vec3 vP;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      vR = pos0; vRN = normal; vP = aPart;
      // มุมปากยกขึ้น (ยิ้ม) หรือตกลง (ซึม) พร้อมแก้มป่องตาม
      { float ax=abs(pos0.x), sd=sign(pos0.x), k=smoothstep(.16,.42,ax)*aPart.y; vec2 q=(pos0.zy-vec2(.66,1.95))/vec2(.25,.15), c=(pos0.zy-vec2(.56,2.03))/vec2(.17,.12);
        float m=exp(-dot(q,q))*k, h=exp(-dot(c,c))*k; transformed.y+=uGrin*.105*m; transformed.z-=uGrin*.035*m; transformed.x+=sd*max(uGrin,0.)*(.030*h+.012*m); }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vR; varying vec3 vRN; varying vec3 vP; uniform sampler2D uT;
      vec4 tri(vec3 q,vec3 w){return texture2D(uT,q.zy)*w.x+texture2D(uT,q.xz)*w.y+texture2D(uT,q.xy)*w.z;}
      // ความสูงผิว: เกล็ดเล็กทั้งตัว เกล็ดใหญ่ที่หัว/สันหลัง รอยย่นตามคอและข้อ
      float skinH(vec3 p,vec3 w,float big,float soft,float wr){
        float a=tri(p*2.7,w).r*.55, b=tri(p*1.25+.37,w).r*1.25; float n=tri(p*.55,w).b;
        float k=abs(fract(p.y*8.5+p.z*2.+n*2.4)-.5)*2.; float f=abs(fract(p.y*21.+p.z*7.+n*4.)-.5)*2.;
        return mix(a,b+a*.25,big)*soft-wr*(1.6*(1.-smoothstep(0.,.34,k))+.6*(1.-smoothstep(0.,.4,f))); }
      uniform vec3 u_base,u_dark,u_cream,u_mouth,u_age;
      uniform float uDirt; uniform float uBlush; uniform vec4 uS[${STRIPES.length}]; uniform vec2 uW[${STRIPES.length}];
      float ss(float a,float b,float v){return smoothstep(a,b,v);}
      float dots(vec2 p,vec2 c,vec2 r){return 1.-ss(.8,1.1,length((p-c)/r));}`)
      .replace('#include <color_fragment>', `
      vec3 p=vR; vec3 n=normalize(vRN); float ax=abs(p.x), limb=vP.x, head=vP.y;
      vec3 tw=pow(abs(n),vec3(5.)); tw/=tw.x+tw.y+tw.z;
      vec4 t1=tri(p*2.7,tw), t2=tri(p*1.25+.37,tw), t3=tri(p*.33+.11,tw);
      float big=max(ss(.35,.8,n.y)*(1.-limb)*(1.-ss(.2,.7,head)*.0), head*ss(1.98,2.3,p.y)); big*=.85;
      float soft=1.;
      vec4 cell=mix(t1,t2,big);
      float edge=(t1.g-.5)*.035+(t3.b-.5)*.05;
      vec3 col=u_base*mix(.78,1.2,t3.b)*mix(.82,1.16,cell.g);
      col=mix(col,u_age,ss(.5,.8,t3.b)*.28);
      col=mix(col,col*vec3(.66,.6,.58),ss(.3,1.,n.y)*.6);
      // ลายหลัง
      float st=0.;
      for(int i=0;i<${STRIPES.length};i++){
        vec2 a=uS[i].xy,b=uS[i].zw-a,q=p.zy-a; float t=clamp(dot(q,b)/max(dot(b,b),1e-5),0.,1.);
        float d=length(q-b*t)-mix(uW[i].x,uW[i].y,t)+edge; st=max(st,1.-ss(-.022,.018,d));
      }
      st=max(st,(1.-ss(.045,.06,ax+.02*sin(p.z*40.)))*ss(.3,.5,n.y)*(1.-ss(.0,.1,p.z)));
      st*=1.-ss(.45,.6,limb);
      // ลายบนหัวระหว่างตา (ไม่มีคิ้ว สีหน้าแสดงด้วยเปลือกตากับปาก)
      float cy=fract((p.z+.03)*2.7); float hw=.045+.16*ss(0.,.75,cy)*(1.-ss(.86,1.,cy));
      hw=mix(hw,max(0.,.62*(1.16-p.z)),ss(.98,1.,p.z)); float up=ss(2.3,2.34,p.y)*ss(.05,.1,p.z)*ss(.15,.35,n.y);
      st=max(st,(1.-ss(hw,hw+.012,ax))*up);
      // จุดที่ต้นขา
      if(limb>.4){ vec2 q=vec2(p.z,p.y);
        float o=max(dots(q,vec2(.17,.62),vec2(.032,.022)),dots(q,vec2(.19,.55),vec2(.032,.022)));
        o=max(o,max(dots(q,vec2(.12,.5),vec2(.032,.022)),dots(q,vec2(.1,.57),vec2(.03,.02))));
        o=max(o,max(dots(q,vec2(.05,.52),vec2(.03,.02)),dots(q,vec2(.16,.68),vec2(.03,.018))));
        st=max(st,o*.9*ss(.3,.34,ax)); }
      col=mix(col,u_dark*mix(.75,1.3,cell.g),clamp(st,0.,1.)*mix(.68,.92,cell.g));
      // ท้องและใต้หางสีครีม
      float wB=mix(.27,.37,ss(1.35,.6,p.y));
      float belly=(1.-ss(wB-.02,wB+.04,ax+edge*1.6))*ss(.14,.16,p.z-.25*ss(.5,.9,p.y))*(1.-ss(1.62,1.66,p.y));
      float under=(1.-ss(-.5,-.46,n.y+.0*p.z))*(1.-ss(.2,.3,p.z))*(1.-ss(.1,.3,head));
      float bel=max(belly,under)*(1.-ss(.4,.5,limb))*(1.-ss(.75,.85,head)*step(1.5,p.y)*0.);
      float ly=p.y+ax*ax*.55*step(0.,p.z); float seg=abs(fract((p.z>-.1?ly:p.z)*6.2)-.5);
      vec3 cr=u_cream*mix(.78,1.1,t3.b)*mix(.86,1.08,t1.g)*(1.-.45*ss(.44,.49,seg)); 
      col=mix(col,cr,bel);
      // คางครีม
      float jaw=(1.-ss(.95,1.06,edge*1.5+length((p.zy-vec2(.86,1.68))/vec2(.5,.285))))*step(1.4,p.y);
      jaw=max(jaw,step(.8,p.z)*step(p.y,1.88)*step(1.35,p.y));
      jaw*=ss(.3,.5,head); col=mix(col,u_cream*mix(.72,1.06,t3.b)*mix(.86,1.08,t1.g),jaw);
      float lipd=abs(p.y-(1.96-.585*(p.z-.58))); col=mix(col,u_base*.8,(1.-ss(.012,.024,lipd))*step(.62,p.z)*step(1.4,p.y)*.8);
      // ในปาก
      vec3 cq=(p-vec3(0.,1.79,.7))/vec3(.42,.24,.57); float cav=1.-ss(1.02,1.06,length(cq));
      float cut2=max(ss(.6,.85,n.y)*(1.-ss(.03,.06,lipd)), ss(.6,.85,-n.y)*(1.-ss(.03,.06,abs(p.y-(1.91+.38*(p.z-.95)*(p.z-.95))))))*step(.6,p.z);
      cav=max(cav,cut2);
      // เนื้อในปาก: ลึกแล้วมืด มีสีไม่สม่ำเสมอ เพดานเป็นสัน เหงือกซีดใกล้ฟัน
      { vec3 ms=mix(u_mouth*vec3(.24,.17,.17),u_mouth,ss(.35,1.05,p.z)); ms*=mix(.72,1.22,t3.b)*mix(.86,1.12,t1.b); float rid=abs(fract(p.z*8.+ax*ax*5.)-.5)*2.; ms*=1.-.34*ss(.55,1.,rid)*ss(.25,.7,-n.y); ms=mix(ms,vec3(.27,.15,.125)*mix(.75,1.15,t1.g),.55*(1.-ss(.02,.1,min(lipd,abs(p.y-(1.91+.38*(p.z-.95)*(p.z-.95))))))*ss(.7,1.,p.z)); col=mix(col,ms,cav*step(1.4,p.y)); }
      // ฝ่าเท้าครีม
      col=mix(col,u_cream,step(.5,limb)*ss(.6,.85,-n.y)*(1.-ss(.03,.06,p.y)));
      // รูจมูก โคนเล็บ ปลายนิ้ว
      col=mix(col,vec3(.05,.01,.008),1.-ss(.036,.052,length((vec3(ax,p.yz)-vec3(.19,2.245,1.42))*vec3(1.6,1.05,.55))));
      float cut=ss(.2,.215,p.z-.0*ax)*(1.-ss(.17,.19,p.y));
      col=mix(col,u_dark*.42,cut*step(.5,limb));
      col=mix(col,u_dark*.4,(1.-ss(.87,.88,p.y))*step(.56,p.z)*step(.7,p.y)*step(.5,limb));
      col=mix(col,vec3(.9,.16,.1),uBlush*.6*(1.-ss(.3,1.,length((vec3(ax,p.yz)-vec3(.42,2.03,1.))/vec3(.2,.13,.3)))));
      float mud=sin(p.x*7.+1.3*sin(p.y*5.))*sin(p.y*6.+1.7*sin(p.z*4.))*sin(p.z*6.5+p.x*3.);
      col=mix(col,vec3(.16,.085,.04),ss(.62-uDirt*.5,.66-uDirt*.5,abs(mud)+.12*(1.-p.y*.5))*step(.01,uDirt)*.85*(1.-cav));
      // ร่องเกล็ดเข้ม + เงาในซอกตัว
      float inM=cav*step(1.4,p.y); float groove=1.-ss(.05,.5,cell.r); col*=1.-.24*groove*(1.-inM); col*=mix(.86,1.1,tri(p*7.3,tw).b);
      soft=mix(1.,.45,max(bel,jaw))*(1.-inM);
      float wr=ss(1.2,1.34,p.y)*(1.-ss(1.62,1.78,p.y))*(1.-head*.4)*.9; wr=max(wr,limb*ss(.3,.42,p.y)*(1.-ss(.5,.62,p.y))*.8); wr=max(wr,limb*step(.8,p.y)*step(.1,p.z)*ss(.95,1.,p.y)*(1.-ss(1.06,1.14,p.y))*.8); wr*=1.-bel*.75; wr*=1.-inM;
      float ao=vP.z; col*=mix(vec3(.3,.2,.17),vec3(1.),ss(0.,.95,ao));
      // ฝุ่นแห้งบาง ๆ บนยอดเกล็ด + สีไม่สม่ำเสมอ ให้ผิวด้านแบบหนังจริง
      float dust=tri(p*2.1+3.,tw).g*.6+t1.b*.4; vec3 gy=vec3(dot(col,vec3(.35,.5,.15))); col=mix(col,mix(col,gy*vec3(1.2,1.,.74),.36*(1.-.6*max(bel,jaw))),(1.-inM)*ss(.3,.75,dust)); col*=mix(1.,.93+.16*dust,1.-inM);
      float seam=(bel*.9)*ss(.4,.5,seg);
      diffuseColor.rgb=col;`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(mix(.72,.94,groove)+.16*(t3.b-.5),.46,inM);')
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n{ float mt=mix(.55,1.,inM); reflectedLight.directSpecular*=mt; reflectedLight.indirectSpecular*=mt; }')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n{ float fr=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.); totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.72,.5)*(.07*fr+.025)*(1.-inM); }')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { vec3 px=dFdx(vR),py=dFdy(vR); float h0=skinH(p,tw,big,soft,wr)-seam*2.;
        vec2 dH=vec2(skinH(p+px,tw,big,soft,wr),skinH(p+py,tw,big,soft,wr))-h0-seam*2.; dH*=.0078;
        vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx); float det=dot(sx,r1)*faceDirection;
        normal=normalize(abs(det)*normal-sign(det)*(dH.x*r1+dH.y*r2)); }`);
  };
  mat.userData.dirt = { value: 0 }; mat.userData.grin = { value: .5 }; mat.userData.blush = { value: 0 };
  return mat;
}

function eyeMaterial(uni) {
  const m = new THREE.MeshStandardMaterial({ roughness: .2, envMapIntensity: .3 });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, uni);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vD,vE;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvD=normalize(position); vE=(inverse(modelViewMatrix)*vec4(0.,0.,0.,1.)).xyz-position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vD,vE; uniform vec3 uGaze,uSkin,uMood; uniform vec4 uIris; uniform float uLid,uPupil; float wetK;
      float eh(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
      float en(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(eh(i),eh(i+vec2(1.,0.)),f.x),mix(eh(i+vec2(0.,1.)),eh(i+vec2(1.,1.)),f.x),f.y);}
      // ลายวงรอบม่านตา ไม่มีรอยต่อ
      float ring(float an,float n,float r){return en(vec2(cos(an),sin(an))*n+vec2(r,r*.7));}
      // หนังเปลือกตา: เกล็ดละเอียดกับรอยพับบาง ๆ
      vec3 lidSkin(vec3 d,float v,float h){vec2 p=vec2(h*13.,v*17.);vec2 i=floor(p),f=fract(p);float a=9.,b=9.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(float(x),float(y)),o=vec2(eh(i+g),eh(i+g+7.3))*.8+.1;float q=length(g+o-f);if(q<a){b=a;a=q;}else b=min(b,q);}
        float cell=smoothstep(.0,.22,b-a),fold=smoothstep(.0,.35,abs(fract(v*2.6+h*h*.3+en(vec2(h*4.,v*3.))*.25)-.5)*2.);return uSkin*(.5+.34*cell+.2*fold)*(.86+.28*en(p*.4));}`)
      .replace('#include <color_fragment>', `
      vec3 d=normalize(vD), g=normalize(uGaze), V=normalize(vE); float a0=acos(clamp(dot(d,g),-1.,1.));
      // กระจกตาหักเหแสง: ม่านตาอยู่ลึกลงไปจากผิว
      vec3 dd=normalize(d-V*.17*(1.-smoothstep(.5,1.05,a0))+g*.17*(1.-smoothstep(.5,1.05,a0))); float a=acos(clamp(dot(dd,g),-1.,1.));
      vec3 e1=normalize(cross(vec3(0.,1.,0.),g)),e2=cross(g,e1); float an=atan(dot(dd,e2),dot(dd,e1));
      float R=.96,P=uPupil+.012*(ring(an,5.,1.)-.5), t=clamp((a-P)/(R-P),0.,1.);
      vec3 scl=mix(vec3(.40,.29,.19),vec3(.15,.07,.045),smoothstep(.92,1.32,a0)); float vein=smoothstep(.80,.97,1.-abs(en(vec2(an*5.,a0*3.)+en(vec2(an*11.,a0*9.))*1.3)*2.-1.)); scl=mix(scl,vec3(.42,.12,.08),vein*.38);
      float f1=ring(an,26.,a*1.3),f2=ring(an,60.,a*2.1+4.),f3=ring(an,11.,a*3.+9.); float fib=f1*.5+f2*.32+f3*.18;
      vec3 iris=mix(vec3(.86,.50,.10),vec3(.50,.20,.035),smoothstep(.05,.8,t)); iris=mix(iris,vec3(.46,.38,.10),.45*smoothstep(.5,.75,f3)*smoothstep(.2,.7,t));
      iris=mix(iris,uIris.rgb*mix(1.25,.5,smoothstep(.05,.8,t)),uIris.a);
      iris*=.38+1.15*fib; iris+=mix(vec3(.42,.26,.06),uIris.rgb*.45,uIris.a)*smoothstep(.10,.0,abs(t-.26-.09*(f3-.5)))*fib; iris*=1.-.55*smoothstep(.62,.80,f1)*smoothstep(.3,.5,t);
      iris*=1.-.93*smoothstep(.62,1.,t); iris*=smoothstep(-.02,.14,t)*.6+.4;
      // แสงลอดกระจกตาไปสว่างฝั่งตรงข้าม
      float lowr=smoothstep(.25,-.5,dot(dd,e2)); iris*=.42+.72*lowr; iris=mix(vec3(dot(iris,vec3(.3,.6,.1))),iris,.9);
      vec3 c=mix(iris,scl,smoothstep(R-.03,R+.07,a)); c=mix(vec3(.006,.005,.005),c,smoothstep(P-.02,P+.025,a));
      float hx=dot(d,normalize(cross(vec3(0.,1.,0.),g)));
      float lid=d.y-.16*d.z+uMood.x*(d.z-uMood.z*d.x)*.42+uMood.y*hx*hx*.75+max(0.,-uMood.x)*.2+.10*hx*hx-uLid, lowL=-.36-(uLid+.28)*3.5+.16*hx*hx, lo=lowL-(lid+uLid);
      // เงาเปลือกตาทาบลงบนลูกตา + ขอบตามืดรอบ
      c*=mix(1.,.16,smoothstep(-.52,-.03,lid)); c*=mix(1.,.5,smoothstep(-.16,-.01,lo)); c*=1.-.62*smoothstep(.95,1.4,a0); c*=mix(1.,.34,smoothstep(.18,.8,d.y)); c*=mix(1.,.62,smoothstep(.45,.95,-d.y));
      // ประกายแสงสะท้อนจากฟ้า ขยับตามมุมมอง ไม่ติดกับลูกตา
      vec3 rf=reflect(-V,d); float open=smoothstep(-.015,-.07,lid)*smoothstep(-.01,-.05,lo); float sky=smoothstep(.945,.985,dot(rf,normalize(vec3(.42,.74,.60)))+.018*(en(rf.xy*14.)-.5)), sk2=smoothstep(.0,1.,rf.y)*.055, sm=smoothstep(.982,.992,dot(rf,normalize(vec3(-.5,.12,.8))));
      float brk=.35+.65*smoothstep(.3,.62,en(rf.xy*17.+3.)); c+=(vec3(.78,.82,.74)*sky*brk+vec3(.4,.46,.4)*sm*.22+vec3(.45,.55,.46)*sk2)*open*step(a0,1.35);
      // น้ำหล่อตาที่ขอบล่าง
      c+=vec3(.55,.5,.44)*smoothstep(.028,.0,abs(lo+.035))*(.35+.65*smoothstep(.2,.7,en(vec2(hx*6.,2.))))*.5;
      float up=smoothstep(-.03,-.008,lid), dn=smoothstep(-.03,-.008,lo); wetK=max(up,dn);
      vec3 rim=vec3(.075,.028,.016); c=mix(c,rim,wetK); float tU=smoothstep(.012,.075,lid), tD=smoothstep(.012,.065,lo);
      vec3 sk=lidSkin(d,lid+uLid*.6,hx); c=mix(c,sk*(.62+.5*smoothstep(.02,.2,lid)),tU); c=mix(c,sk*(.6+.4*smoothstep(.02,.2,lo)),tD);
      diffuseColor.rgb=c;`).replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n{ float ed=1.-smoothstep(.75,1.15,acos(clamp(dot(normalize(vD),normalize(uGaze)),-1.,1.))); reflectedLight.directSpecular*=.02+.12*ed; reflectedLight.indirectSpecular*=.12+.35*ed; }').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.62,max(smoothstep(.0,.05,lid),smoothstep(.0,.05,lo))); roughnessFactor=mix(roughnessFactor,.24,wetK*(1.-max(smoothstep(.0,.05,lid),smoothstep(.0,.05,lo))));');
  };
  return m;
}

/* ---------- ครีบหลัง: แผ่นหนังมีก้านครีบ ไล่จากต้นคอถึงปลายหาง ขยับตามกระดูกชุดเดียวกับตัว ---------- */
let finGeo;
function buildFin() {
  if (finGeo) return finGeo;
  // แนวกลางตัว [y, z, ทิศออกไปทางหลัง y, z] แล้วยิงหาผิวจริง
  const K = [[1.67, .28, .12, -1], [1.53, .23, .2, -1], [1.35, .15, .36, -1], [1.17, .02, .68, -.9], [1.02, -.16, 1, -.6], [.87, -.36, 1, -.3], [.785, -.55, 1, -.06], [.785, -.88, 1, .16], [.905, -1.2, .86, .5], [1.05, -1.365, .75, .66], [1.2, -1.535, .75, .66]];
  const cr = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t), at = t => { const i = min(K.length - 2, t | 0), f = t - i, q = j => K[clamp(j, 0, K.length - 1)]; return [0, 1, 2, 3].map(c => cr(q(i - 1)[c], q(i)[c], q(i + 1)[c], q(i + 2)[c], f)); };
  let P = Array.from({ length: 161 }, (_, i) => { const [y, z, a, b] = at(i / 160 * (K.length - 1)), l = hypot(a, b), oy = a / l, oz = b / l; let r = 0; while (r < .8 && solid(0, y + oy * r, z + oz * r) < 0) r += .004; return [y + oy * r, z + oz * r]; });
  for (let n = 0; n < 14; n++) P = P.map((p, i) => i && i < P.length - 1 ? [0, 1].map(c => (P[i - 1][c] + p[c] * 2 + P[i + 1][c]) / 4) : p);
  const L = [0]; for (let i = 1; i < P.length; i++) L[i] = L[i - 1] + hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); const len = L[L.length - 1];
  const NS = 260, NV = 9, RAY = 21, pos = [], base = [], fin = [], uv = [], si = [], sw = [], idx = []; let j = 0;
  const on = s => { while (j < L.length - 2 && L[j + 1] < s) j++; const f = (s - L[j]) / (L[j + 1] - L[j]); return [0, 1].map(c => P[j][c] + (P[j + 1][c] - P[j][c]) * f); };
  for (let i = 0; i <= NS; i++) {
    const u = i / NS, [y, z] = on(u * len), [y2, z2] = P[min(P.length - 1, j + 2)], [y1, z1] = P[max(0, j - 1)], tl = hypot(y2 - y1, z2 - z1), ty = (y2 - y1) / tl, tz = (z2 - z1) / tl, oy = -tz, oz = ty;   // แนวสันหลัง กับทิศตั้งฉากออกจากตัว
    const env = sstep(-.03, .27, u) * sstep(0, .05, u) * (1 - .78 * sstep(.36, .82, u)) * (1 - sstep(.88, 1, u)), ph = u * RAY, f = ph - Math.floor(ph), ray = exp(-((min(f, 1 - f) / .13) ** 2)), web = Math.sin(Math.PI * f), h = .42 * env * (1 - .32 * web ** .8) + .004;
    const w = new Float32Array(BONES.length), ds = prims.map(p => dPrim(0, y, z, p)), m = min(...ds); ds.forEach((d, k) => { const b = prims[k].b, q = exp(-(d - m) / .045); if (q > w[b]) w[b] = q; });
    const top = [...w].map((q, k) => [q, k]).sort((a, b) => b[0] - a[0]).slice(0, 4), S = top.reduce((a, t) => a + t[0], 0);
    for (const sd of [1, -1]) for (let v = 0; v <= NV; v++) {
      const q = v / NV, r = -.035 + (h + .035) * q, sweep = .34 * h * q * q, th = v === NV ? 0 : (.034 * (1 - q) ** 1.3 + .005 + .011 * ray * (1 - q * .75)) * (.35 + .65 * min(1, env * 2.5));
      pos.push(sd * th, y + oy * r + ty * sweep, z + oz * r + tz * sweep); base.push(sd * th * .6, y - oy * .03, z - oz * .03); fin.push(u, q, ray); uv.push((z + oz * r) * 2.7, (y + oy * r) * 2.7); for (const [a, k] of top) { si.push(k); sw.push(a / S); }
    }
    if (i) { const W = 2 * (NV + 1), a = (i - 1) * W, b = i * W; for (let v = 0; v < NV; v++) for (const [o, flip] of [[0, 0], [NV + 1, 1]]) { const A = a + o + v, B = b + o + v, C = B + 1, D = A + 1; flip ? idx.push(A, B, C, A, C, D) : idx.push(A, C, B, A, D, C); } }
  }
  const g = finGeo = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aBase', new THREE.Float32BufferAttribute(base, 3)); g.setAttribute('aFin', new THREE.Float32BufferAttribute(fin, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
function finMaterials(cols) {
  const fold = { value: 1 }, bend = s => { s.uniforms.uFold = fold; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aBase; attribute vec3 aFin; uniform float uFold; varying vec3 vF; varying vec3 vR;').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed=mix(aBase,position,uFold); vF=aFin; vR=position;'); };
  const mat = new THREE.MeshStandardMaterial({ roughness: .74, bumpMap: skinTexture(), bumpScale: 1.6 }), depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); depth.onBeforeCompile = bend;
  mat.onBeforeCompile = s => {
    bend(s); for (const k of ['base', 'dark', 'cream']) s.uniforms['u_' + k] = { value: cols[k] }; s.uniforms.uT = { value: skinTexture() };
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uT; uniform vec3 u_base,u_dark,u_cream; varying vec3 vF; varying vec3 vR; float fTh;')
      .replace('#include <color_fragment>', `
      vec4 a=texture2D(uT,vR.zy*2.7), b=texture2D(uT,vR.zy*.33+.11); float v=vF.y, ray=vF.z;
      vec3 web=mix(u_base*1.05,u_base*.55+u_dark*.75,smoothstep(.15,.85,v+(b.b-.5)*.35)); web=mix(web,mix(u_base,u_cream,.55)*1.05,.4*(1.-ray)*smoothstep(.1,.4,v)*(1.-smoothstep(.45,.85,v)));
      vec3 c=mix(web,u_dark*1.15,ray*.62*smoothstep(.02,.3,v)); c=mix(c,u_dark*.7,smoothstep(.86,1.,v)*.7);
      c*=mix(.76,1.18,b.b)*mix(.8,1.14,a.g); c*=1.-.24*(1.-smoothstep(.05,.5,a.r)); c*=mix(.5,1.,smoothstep(.06,.4,v)); fTh=(1.-ray)*smoothstep(.2,.7,v);
      diffuseColor.rgb=c;`)
      // แสงลอดแผ่นหนังบาง ๆ
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n{ float fr=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.); totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.8,.6)*fTh*(.10+.10*fr); }');
  };
  return { mat, depth, fold };
}

/* ---------- ประกอบร่าง ---------- */
const GEO = {};   // รูปทรงที่ปั้นแล้ว ใช้ร่วมกันได้
export function createRex({ detail = .022, colors } = {}) {
  const group = new THREE.Group(), bones = {}, rest = {};
  for (const [n, par, p] of BONES) {
    const b = bones[n] = new THREE.Bone(); b.name = n; rest[n] = p;
    const q = par ? rest[par] : [0, 0, 0]; b.position.set(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
    (par ? bones[par] : group).add(b);
  }
  group.updateMatrixWorld(true);
  const mesh = new THREE.SkinnedMesh(GEO[detail] ||= buildGeometry(detail), makeSkinMaterial(colors));
  mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false;
  group.add(mesh); mesh.bind(new THREE.Skeleton(BONES.map(b => bones[b[0]])));
  const fm = finMaterials(mesh.material.userData.cols), fin = new THREE.SkinnedMesh(buildFin(), fm.mat); fin.customDepthMaterial = fm.depth; fin.castShadow = fin.receiveShadow = true; fin.frustumCulled = false; group.add(fin); fin.bind(mesh.skeleton, mesh.bindMatrix);

  const attach = (bone, m, x, y, z) => { const r = rest[bone]; if (UP.has(bone)) y += U; m.position.set(x - r[0], y - r[1], z - r[2]); m.castShadow = true; bones[bone].add(m); return m; };
  const ivory = new THREE.MeshStandardMaterial({ color: '#e2cda0', roughness: .32 }), horn = new THREE.MeshStandardMaterial({ color: '#8d7758', roughness: .42 });
  // ฟัน/เล็บ: กรวยปลายมน
  const spike = (r, h) => new THREE.LatheGeometry([[.0, -.25], [.8, -.2], [1, 0], [.86, .3], [.58, .62], [.28, .88], [0, 1]].map(([a, b]) => new THREE.Vector2(a * r, b * h)), 12);
  const T = [spike(.031, .082), spike(.025, .055)];
  const lowTeeth = [], upTeeth = [];
  const tooth = (bone, up, ang, big) => {
    const sx = Math.sin(ang), cz = Math.cos(ang), lip = up ? lipU : lipL;
    let r = 1.2, y = 0, x = 0, z = 0;
    for (; r > .1; r -= .006) { x = sx * r; z = .7 + cz * r; y = lip(z); if (z < 1.7 && solid(x, y + U + (up ? .03 : -.03), z) < -.06) break; }
    if (z < .68) return;
    const m = new THREE.Mesh(T[big ? 0 : 1], ivory);
    (up ? upTeeth : lowTeeth).push(m);
    attach(bone, m, x, y + (up ? .012 : -.012), z);
    m.rotation.set(up ? Math.PI : 0, 0, 0); m.rotation.z += (up ? 1 : -1) * sx * .12;
  };
  for (let i = -14; i <= 14; i++) { tooth('head', true, i * .135, i % 2 === 0); tooth('jaw', false, i * .135, i % 2 !== 0); }
  const claw = spike(.068, .155);
  for (const [s, L] of [[1, 'L'], [-1, 'R']]) for (const t of [-1, 0, 1]) {
    const m = attach('toe' + L + (t + 1), new THREE.Mesh(claw, horn), s * .425 + t * .125, .066, .235 - Math.abs(t) * .035);
    m.rotation.set(Math.PI / 2 + .14, 0, -t * .22); m.scale.set(1, 1, .92);
  }
  // ลิ้น
  const tg = tongueShape(.3, .3), tp = tg.attributes.position;
  for (let i = 0; i < tp.count; i++) { const x = tp.getX(i), y = tp.getY(i), z = tp.getZ(i); tp.setY(i, y + .3 * z * z * (z > 0 ? 1 : 0)); }
  tg.computeVertexNormals();
  const tongue = attach('jaw', new THREE.Mesh(tg, tongueMaterial()), 0, 1.7, .8);
  tongue.scale.set(.25, .085, .36); tongue.rotation.x = .38;
  // ตา
  const eyes = [1, -1].map(s => {
    const uni = { uGaze: { value: new THREE.Vector3(s * .48, .02, .87) }, uLid: { value: 1.2 }, uPupil: { value: .42 }, uMood: { value: new THREE.Vector3(0, 0, s) }, uSkin: { value: new THREE.Color(colors?.base || '#a85a28') }, uIris: { value: new THREE.Vector4(0, 0, 0, 0) } };
    const e = attach('head', new THREE.Mesh(new THREE.SphereGeometry(EYE.r, 56, 40), eyeMaterial(uni)), s * EYE.c[0], EYE.c[1], EYE.c[2]);
    e.castShadow = false; return { mesh: e, uni, s };
  });
  const restPos = Object.fromEntries(Object.entries(bones).map(([k, b]) => [k, b.position.clone()]));
  return {
    group, bones, mesh, eyes, tongue, rest, restPos, tail: TAIL,
    resetPose() { for (const k in bones) { bones[k].rotation.set(0, 0, 0); bones[k].position.copy(restPos[k]); bones[k].scale.setScalar(1); } },
    fin, fold: fm.fold,   // ครีบ: 1 = กางปกติ, 0 = แนบตัว
    // เปลี่ยนสีน้อง: base ตัว, dark ลาย, cream ท้อง, eye ตา (ไม่ใส่ eye = ตาสีทองเดิม)
    dye({ base = '#b8642a', dark = '#542113', cream = '#cfae7c', eye } = {}) {
      const c = mesh.material.userData.cols, own = base === '#b8642a'; c.base.set(base); c.dark.set(dark); c.cream.set(cream); if (own) c.age.setRGB(.36, .27, .13); else c.age.copy(c.base).lerp(c.cream, .3).multiplyScalar(.8);
      for (const e of eyes) { if (own) e.uni.uSkin.value.set('#a85a28'); else e.uni.uSkin.value.copy(c.base); const q = new THREE.Color(eye || '#000'); e.uni.uIris.value.set(q.r, q.g, q.b, eye ? 1 : 0); }
    },
    dirt(v) { mesh.material.userData.dirt.value = v; },
    // tilt: + โกรธ, - เศร้า; smile: ตายิ้มโค้ง ^
    mood(tilt, smile) { for (const e of eyes) { e.uni.uMood.value.x = tilt; e.uni.uMood.value.y = smile; } },
    grin(v) { mesh.material.userData.grin.value = v; },
    blush(v) { mesh.material.userData.blush.value = v; },
    jaw(open, shut = 0) { bones.jaw.rotation.x = -.34 * (1 - open) - .16 * shut; const q = (.25 + .75 * clamp(open * 2, 0, 1)) * (1 - shut) + .01; for (const m of upTeeth) m.scale.y = 1.01 - shut; for (const m of lowTeeth) m.scale.y = q; },
    look(x, y) { for (const e of eyes) e.uni.uGaze.value.set(e.s * .48 + x, .02 + y, .87); },
    lid(open, wink = 0, bl = 0, br = 0) { for (const e of eyes) e.uni.uLid.value = -.28 + open * (e.s > 0 ? 1 - wink : 1) * (1 - (e.s > 0 ? bl : br)) * 1.3; },
    pupil(v) { for (const e of eyes) e.uni.uPupil.value = v; },  // 0 หลับ, 1 ลืม
  };
}
