// น้องไทรเซราทอปส์: ปั้นด้วยสมการระยะ (SDF) แบบเดียวกับ rex.js
// หน่วย: วัดจากภาพด้านข้าง 100px = 1, หันหน้าไปทาง +z, พื้นคือ y=0
import * as THREE from 'three';
import { baked } from './geo.js?v=1798168161';
import { skinTexture, tongueMaterial, tongueShape } from './rex.js?v=1798168161';

const { sqrt, min, max, exp, abs, sin, cos, PI } = Math;
const hypot = (a, b = 0, c = 0) => sqrt(a * a + b * b + c * c);
const clamp = (v, a, b) => min(max(v, a), b);
const sstep = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

/* ---------- กระดูก ---------- */
const TAIL = []; { const K = [[1.2, -1.04, .47], [1.03, -1.3, .355], [.86, -1.55, .265], [.715, -1.8, .19], [.61, -2.05, .13], [.555, -2.3, .075], [.56, -2.54, .02]], cr = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3), N = 14; for (let i = 0; i <= N; i++) { const u = i / N * 6, j = min(5, u | 0), t = u - j, g = k => K[clamp(k, 0, 6)]; TAIL.push([0, 1, 2].map(q => cr(g(j - 1)[q], g(j)[q], g(j + 1)[q], g(j + 2)[q], t))); } }
export const NT = TAIL.length - 1;
// เท้าละ 4 นิ้ว นิ้วละ 2 ข้อ
const TOES = []; for (const [s, L] of [[1, 'L'], [-1, 'R']]) for (const [b, z0, x0] of [['hand', .66, .55], ['foot', -.73, .58]]) for (let t = 0; t < 4; t++) { const a = (t - 1.5) * .62 + s * .12, at = (r, y) => [s * x0 + sin(a) * r * .8, y, z0 + cos(a) * r]; TOES.push({ foot: b + L, n: b + L + t, a, at }); }
export const TOE_ANGLE = Object.fromEntries(TOES.map(q => [q.n, q.a]));
const SPINE = [['spine1', -.5], ['spine2', -.27], ['spine3', -.05], ['spine4', .16], ['spine5', .33], ['chest', .48], ['neck1', .66], ['neck2', .81], ['neck3', .94]];
const BONES = [
  ['hips', null, [0, 1.25, -.75]], ...SPINE.map(([n, z], i) => [n, i ? SPINE[i - 1][0] : 'hips', [0, 1.33 + .05 * (z + .5), z]]), ['head', 'neck3', [0, 1.42, 1.06]],
  ['jaw', 'head', [0, 1.16, 1.36]], ['tongue1', 'jaw', [0, 1.05, 1.42]], ['tongue2', 'tongue1', [0, 1.0, 1.52]], ['tongue3', 'tongue2', [0, .95, 1.61]], ['throat', 'neck3', [0, 1.05, 1.02]],
  ['frill', 'head', [0, 1.72, 1.1]], ['frillT', 'frill', [0, 2.12, .84]], ['belly', 'spine3', [0, .9, -.1]],
  ...TAIL.slice(0, -1).map((q, i) => ['tail' + (i + 1), i ? 'tail' + i : 'hips', [0, q[0], q[1]]]),
  ...[[1, 'L'], [-1, 'R']].flatMap(([s, L]) => [
    ['frill' + L, 'frill', [s * .4, 1.72, .98]], ['brow' + L, 'head', [s * .27, 1.66, 1.45]], ['cheek' + L, 'head', [s * .33, 1.25, 1.33]], ['nose' + L, 'head', [s * .15, 1.3, 1.78]], ['rib' + L, 'spine4', [s * .4, 1.28, .02]],
    ['clav' + L, 'chest', [s * .36, 1.4, .42]], ['arm' + L, 'clav' + L, [s * .46, 1.1, .5]], ['fore' + L, 'arm' + L, [s * .54, .62, .5]], ['hand' + L, 'fore' + L, [s * .55, .2, .6]],
    ['haunch' + L, 'hips', [s * .36, 1.4, -.72]], ['thigh' + L, 'haunch' + L, [s * .46, 1.15, -.7]], ['shin' + L, 'thigh' + L, [s * .58, .62, -.62]], ['foot' + L, 'shin' + L, [s * .58, .2, -.76]]]),
  ...TOES.flatMap(q => [[q.n + 'a', q.foot, q.at(.12, .1)], [q.n + 'b', q.n + 'a', q.at(.2, .1)]]),
];
export const JOINTS = BONES.length;
const BI = Object.fromEntries(BONES.map((b, i) => [b[0], i])), LIMB = BONES.map(b => /^(arm|fore|hand|thigh|shin|foot)/.test(b[0])), SKINNY = BONES.map(b => /[LR]\d[ab]$/.test(b[0]));
// แกนลำตัวจากปลายหางถึงคอ: ใช้แบ่งน้ำหนักข้อต่อให้โค้งต่อเนื่อง
const AXIS = [...TAIL.slice(1).map((q, i) => ['tail' + (i + 1), q[0], q[1]]).reverse(), ['tail1', TAIL[0][0], TAIL[0][1]], ['hips', 1.25, -.75], ...SPINE.map(([n, z]) => [n, 1.33 + .05 * (z + .5), z]), ['neck3', 1.42, 1.06]];

/* ---------- รูปทรง ---------- */
const prims = [], ell = (b, c, r, k) => prims.push({ b: BI[b], k, c, r }), cone = (b, a, ra, e, rb, k) => prims.push({ b: BI[b], k, a, ra, e, rb });
ell('spine3', [0, 1.38, -.2], [.69, .77, .98], .1);
ell('hips', [0, 1.26, -.76], [.58, .66, .62], .2);
ell('chest', [0, 1.33, .38], [.58, .67, .55], .2);
cone('neck1', [0, 1.36, .5], .58, [0, 1.36, 1.0], .43, .16);
for (let i = 0; i < TAIL.length - 1; i++) { const a = TAIL[i], b = TAIL[i + 1]; cone('tail' + (i + 1), [0, a[0], a[1]], a[2], [0, b[0], b[1]], b[2], i ? .015 : .16); }
for (const [s, L] of [[1, 'L'], [-1, 'R']]) {
  ell('arm' + L, [s * .5, 1.0, .5], [.25, .44, .33], .025);
  cone('fore' + L, [s * .54, .78, .5], .25, [s * .55, .3, .58], .2, .07);
  ell('hand' + L, [s * .55, .13, .66], [.2, .15, .2], .08);
  ell('thigh' + L, [s * .53, 1.02, -.68], [.26, .5, .4], .025);
  ell('shin' + L, [s * .61, .66, -.5], [.18, .17, .15], .14);
  cone('shin' + L, [s * .57, .72, -.66], .25, [s * .58, .3, -.78], .205, .08);
  ell('foot' + L, [s * .58, .13, -.73], [.21, .15, .22], .08);
}
for (const q of TOES) { const a = q.at(.08, .125), b = q.at(.19, .1); cone(q.n + 'a', a, .07, b, .08, .03); ell(q.n + 'b', q.at(.235, .095), [.077, .092, .085], .02); }
// หัว
ell('head', [0, 1.52, 1.2], [.43, .42, .42], .1);
ell('head', [0, 1.5, 1.5], [.31, .3, .35], .12);
cone('head', [0, 1.62, 1.42], .24, [0, 1.35, 1.78], .15, .12);
ell('head', [0, 1.24, 1.68], [.2, .16, .26], .1);
ell('head', [0, 1.22, 1.8], [.165, .19, .165], .05);           // จะงอยปาก
cone('head', [0, 1.17, 1.85], .125, [0, .955, 1.925], .024, .06);
ell('jaw', [0, 1.06, 1.3], [.35, .23, .38], .12);
ell('jaw', [0, 1.0, 1.5], [.25, .2, .27], .1);
ell('jaw', [0, .93, 1.63], [.155, .13, .2], .1);
for (const s of [1, -1]) {
  ell('head', [s * .355, 1.235, 1.31], [.14, .1, .15], .1);   // โหนกแก้ม
  ell('head', [s * .2, 1.3, 1.52], [.15, .14, .3], .1);
  ell('head', [s * .26, 1.6, 1.44], [.155, .16, .19], .08);    // เบ้าตา
  cone('head', [s * .235, 1.72, 1.42], .165, [s * .262, 1.83, 1.475], .155, .05);  // วงโคนเขา
}
const EYE = { c: [.255, 1.485, 1.5], r: [.115, .145, .12] };
const lipU = z => 1.17 - .3 * (z - 1.44), lipL = z => 1.17 - .74 * (z - 1.44);
const CAV = { c: [0, 1.05, 1.56], r: [.17, .14, .27] };

/* แผงคอ: จานโค้งรอบหัว มองจากหน้าเป็นวงกลม ตัดล่าง */
const FR = { c: [0, 1.81, .88], u: [.964, -.265], n: [.265, .964], a: .86, b: .77 };
const frill = (x, y, z) => { const dy = y - FR.c[1], dz = z - FR.c[2]; return [x, dy * FR.u[0] + dz * FR.u[1], dy * FR.n[0] + dz * FR.n[1]]; };
const frillAt = (x, u, w) => [x, FR.c[1] + u * FR.u[0] + w * FR.n[0], FR.c[2] + u * FR.u[1] + w * FR.n[1]];
const sag = (x, u) => -.05 * (x / FR.a) ** 2 + .02 * u;
const dFrill = (x, y, z) => {
  const [X, u, w0] = frill(x, y, z); if (w0 > .9 || w0 < -.6) return 1;
  const w = w0 - sag(X, u), th = Math.atan2(X / FR.a, u / FR.b), r = hypot(X / FR.a, u / FR.b) * (1 + .012 * cos(th * 20)), q = clamp(1 - r, 0, 1);
  const front = .045 + .34 * q ** 1.35 + .012 * exp(-((X / .05) ** 2)) * sstep(0, .2, u), back = -.045 + .1 * q;
  let d = smax((r - 1) * .72, max(w - front, back - w) * .8, .07);
  return smax(d, -.56 - u - .12 * (1 - abs(X) / .7), .08);
};
const dEll = (x, y, z, c, r) => { const px = x - c[0], py = y - c[1], pz = z - c[2], k0 = hypot(px / r[0], py / r[1], pz / r[2]), k1 = hypot(px / (r[0] * r[0]), py / (r[1] * r[1]), pz / (r[2] * r[2])); return k1 < 1e-6 ? -min(...r) : k0 * (k0 - 1) / k1; };
const dCone = (x, y, z, p) => { const { a, e } = p, bx = e[0] - a[0], by = e[1] - a[1], bz = e[2] - a[2], t = clamp(((x - a[0]) * bx + (y - a[1]) * by + (z - a[2]) * bz) / (bx * bx + by * by + bz * bz), 0, 1); return hypot(x - a[0] - bx * t, y - a[1] - by * t, z - a[2] - bz * t) - (p.ra + (p.rb - p.ra) * t); };
const dPrim = (x, y, z, p) => p.c ? dEll(x, y, z, p.c, p.r) : dCone(x, y, z, p);
const smin = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * .25; }, smax = (a, b, k) => -smin(-a, -b, k);

const BO = prims.map(p => p.c ? [...p.c, max(...p.r)] : [...p.a.map((v, i) => (v + p.e[i]) / 2), hypot(p.a[0] - p.e[0], p.a[1] - p.e[1], p.a[2] - p.e[2]) / 2 + max(p.ra, p.rb)]);
function sdf(x, y, z) {
  let d = 9; for (let i = 0; i < prims.length; i++) { const p = prims[i], o = BO[i], g = d + p.k + o[3], X = x - o[0], Y = y - o[1], Z = z - o[2]; if (g > 0 && X * X + Y * Y + Z * Z > g * g * 1.3) continue; const q = dPrim(x, y, z, p); if (q - d < p.k) d = smin(d, q, p.k); }
  if (z > .2 && y > 1.1) d = smin(d, dFrill(x, y, z), .07);
  // ปุ่มเรียงตามสันหลัง
  if (y > (z > -1.2 ? 1.3 : .55) && z < .5 && abs(x) < .1) d -= .014 * exp(-((x / .035) ** 2)) * (.45 + .55 * cos(z * 42)) * sstep(.5, .3, z);
  if (y > .7 && z > 1.2) {
    const ax = abs(x); d = smax(d, -max(y - lipU(z), (lipL(z) - y) * .75, 1.45 - z), .03);
    d = smax(d, -dEll(x, y, z, CAV.c, CAV.r), .03);
    d = smax(d, -dEll(ax, y, z, [.315, 1.485, 1.565], [.115, .137, .115]), .035);
    d = smax(d, -dEll(ax, y, z, [.158, 1.295, 1.84], [.026, .042, .034]), .02);
  }
  return max(d, -y);
}
const grad = (x, y, z, e = .008) => { const g = [sdf(x + e, y, z) - sdf(x - e, y, z), sdf(x, y + e, z) - sdf(x, y - e, z), sdf(x, y, z + e) - sdf(x, y, z - e)], l = hypot(...g) || 1; return [g[0] / l, g[1] / l, g[2] / l, l / (2 * e)]; };

function polygonize(h) {
  const lo = [-1, -.06, -2.64], hi = [1, 2.72, 2.02], B = 6, n = lo.map((l, i) => Math.ceil((hi[i] - l) / h / B) * B + 1); lo[0] = -(n[0] - 1) / 2 * h;
  const [nx, ny, nz] = n, mid = (nx - 1) / 2, id = (i, j, k) => i + nx * (j + ny * k), f = new Float32Array(nx * ny * nz).fill(1), R = h * B * .87 * 1.9;
  for (let k = 0; k < nz; k += B) for (let j = 0; j < ny; j += B) for (let i = 0; i <= mid; i += B) {
    const c = sdf(lo[0] + (i + B / 2) * h, lo[1] + (j + B / 2) * h, lo[2] + (k + B / 2) * h), near = abs(c) < R;
    for (let kk = k; kk < min(k + B, nz); kk++) for (let jj = j; jj < min(j + B, ny); jj++) for (let ii = i; ii < min(i + B, nx); ii++) f[id(ii, jj, kk)] = near ? sdf(lo[0] + ii * h, lo[1] + jj * h, lo[2] + kk * h) : c;
  }
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = mid + 1; i < nx; i++) f[id(i, j, k)] = f[id(nx - 1 - i, j, k)];
  const vid = new Int32Array(f.length).fill(-1), pos = [], nor = [], idx = [], E = []; for (let a = 0; a < 8; a++) for (const b of [1, 2, 4]) if (!(a & b)) E.push([a, a | b]);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const v = []; let m = 0; for (let a = 0; a < 8; a++) { v[a] = f[id(i + (a & 1), j + (a >> 1 & 1), k + (a >> 2))]; if (v[a] < 0) m++; } if (!m || m === 8) continue;
    let x = 0, y = 0, z = 0, c = 0; for (const [a, b] of E) if ((v[a] < 0) !== (v[b] < 0)) { const t = v[a] / (v[a] - v[b]); x += (a & 1) + t * ((b & 1) - (a & 1)); y += (a >> 1 & 1) + t * ((b >> 1 & 1) - (a >> 1 & 1)); z += (a >> 2) + t * ((b >> 2) - (a >> 2)); c++; }
    x = lo[0] + (i + x / c) * h; y = lo[1] + (j + y / c) * h; z = lo[2] + (k + z / c) * h;
    const g = grad(x, y, z), d = clamp(sdf(x, y, z) / max(g[3], .5), -h * .5, h * .5); x -= g[0] * d; y -= g[1] * d; z -= g[2] * d;
    const g2 = grad(x, y, z); vid[id(i, j, k)] = pos.length / 3; pos.push(x, y, z); nor.push(g2[0], g2[1], g2[2]);
  }
  const st = [1, nx, nx * ny];
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const o = id(i, j, k), s = f[o] < 0; for (let a = 0; a < 3; a++) { if (s === (f[o + st[a]] < 0)) continue; const u = st[(a + 1) % 3], w = st[(a + 2) % 3], q = [vid[o - u - w], vid[o - w], vid[o], vid[o - u]]; if (q.some(t => t < 0)) continue; s ? idx.push(q[0], q[1], q[2], q[0], q[2], q[3]) : idx.push(q[0], q[2], q[1], q[0], q[3], q[2]); } }
  return { pos, nor, idx };
}
const CORE = BONES.map((b, i) => /^(hips|spine|chest|neck|tail)/.test(b[0]) ? i : -1).filter(i => i >= 0), AXS = []; { let q = 0; for (let i = 0; i < AXIS.length - 1; i++) { const a = AXIS[i].slice(1), e = AXIS[i + 1].slice(1), d = [e[0] - a[0], e[1] - a[1]], l = hypot(...d); const tail = AXIS[i][1] !== undefined && i < NT; AXS.push({ b: BI[i < NT ? 'tail' + (NT - i) : i === NT ? 'hips' : AXIS[i][0]], a, d, l, l2: l * l, s: q, m: q + l / 2 }); q += l; } }
const cache = {};
function buildGeometry(h) {
  if (cache[h] ||= baked('tri' + h)) return cache[h];
  const { pos, nor, idx } = polygonize(h), N = pos.length / 3, si = new Uint16Array(N * 4), sw = new Float32Array(N * 4), part = new Float32Array(N * 4);
  for (let v = 0; v < N; v++) {
    const x = pos[v * 3], y = pos[v * 3 + 1], z = pos[v * 3 + 2], w = new Float32Array(BONES.length), ds = prims.map(p => dPrim(x, y, z, p)), fd = z > .2 && y > 1.1 ? dFrill(x, y, z) : 9, m = min(fd, ...ds);
    ds.forEach((d, i) => { const b = prims[i].b, q = exp(-(d - m) / (SKINNY[b] ? .018 : .05)); if (q > w[b]) w[b] = q; }); const fq = exp(-(fd - m) / .04); let ax = 0; for (const b of CORE) { ax = max(ax, w[b]); w[b] = 0; } if (fq > .3) ax *= 1 - fq;
    const hd = max(w[BI.head] + w[BI.jaw], fq), j = sstep(-.03, .07, (lipU(z) + lipL(z)) / 2 - y) * sstep(1.18, 1.5, z); w[BI.jaw] = hd * j; let H = hd * (1 - j);
    const S1 = x > 0 ? 'L' : 'R', X = abs(x), near = (c, r) => exp(-((X - c[0]) ** 2 + (y - c[1]) ** 2 + (z - c[2]) ** 2) / (r * r)), take = (n, q) => { w[BI[n]] += q; };
    // แผงคอ: โคน บน ซ้าย ขวา
    if (fd < .2) { const [a, u] = frill(x, y, z), rr = hypot(a / FR.a, u / FR.b), k = sstep(.45, .85, rr) * exp(-max(0, fd) / .04), c = clamp(u / FR.b / max(rr, .01), -1, 1), t = sstep(.45, .95, c), f = H * exp(-max(0, fd) / .04) * sstep(.25, .5, rr); H -= f; take('frill', f * (1 - k)); take('frillT', f * k * t); take('frill' + S1, f * k * (1 - t) * sstep(0, .25, X)); take('frill', f * k * (1 - t) * (1 - sstep(0, .25, X))); }
    for (const [n, c, r, a] of [['brow', [.28, 1.69, 1.5], .1, .8], ['cheek', [.36, 1.24, 1.34], .13, .8], ['nose', [.17, 1.3, 1.83], .07, .8]]) { const q = H * a * near(c, r); H -= q; take(n + S1, q); } w[BI.head] = H;
    // ลำตัว คอ หาง: ไล่น้ำหนักตามแกน ข้อละสองกระดูกที่ติดกัน
    { let T = 0, sT = 0, dm = 9; const L = AXS.map(g => { const t = clamp(((y - g.a[0]) * g.d[0] + (z - g.a[1]) * g.d[1]) / g.l2, 0, 1), d = hypot(x, y - g.a[0] - g.d[0] * t, z - g.a[1] - g.d[1] * t); dm = min(dm, d); return [d, g.s + t * g.l]; }); for (const [d, q] of L) { const e = exp(-(d - dm) / .03); T += e; sT += e * q; } const sv = sT / T; let k = 0; while (k < AXS.length - 1 && sv > AXS[k + 1].m) k++; const g = AXS[k], h = AXS[min(k + 1, AXS.length - 1)], t = h === g ? 0 : clamp((sv - g.m) / (h.m - g.m), 0, 1);
      const th = .75 * exp(-((y - 1.02) ** 2 + (z - 1.02) ** 2) / .03) * sstep(.45, .1, X), be = .8 * sstep(.6, .15, hypot(x, y - .75, z + .1)), ri = .55 * near([.62, 1.28, .0], .34), cl = .7 * near([.5, 1.3, .46], .27), ha = .7 * near([.48, 1.3, -.7], .28), q = 1 / max(1, th + be + ri + cl + ha + .1); let left = ax; for (const [n, v] of [['throat', th], ['belly', be], ['rib' + S1, ri], ['clav' + S1, cl], ['haunch' + S1, ha]]) { take(n, ax * v * q); left -= ax * v * q; } w[g.b] += left * (1 - t); w[h.b] += left * t; }
    // เก็บ 4 ข้อที่แรงสุด ลบด้วยอันดับ 5 เพื่อไม่ให้ผิวสะดุด
    const top = [...w].map((q, i) => [q, i]).sort((a, b) => b[0] - a[0]).slice(0, 5), cutw = top[4][0] * .98; top.length = 4; const S = top.reduce((a, t) => a + t[0] - cutw, 0); top.forEach(([q, i], t) => { si[v * 4 + t] = i; sw[v * 4 + t] = (q - cutw) / S; });
    let limb = 0, all = 0; w.forEach((q, i) => { all += q; if (LIMB[i]) limb += q; }); part[v * 4] = limb / all; part[v * 4 + 1] = hd / all; part[v * 4 + 3] = sstep(.06, 0, fd) * sstep(1.12, 1.3, y);
    let oc = 0; for (const [d, k] of [[.05, 3.2], [.13, 1.7], [.28, .85]]) oc += k * max(0, d - sdf(x + nor[v * 3] * d, y + nor[v * 3 + 1] * d, z + nor[v * 3 + 2] * d)); part[v * 4 + 2] = clamp(1 - oc, 0, 1);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); g.setAttribute('aPart', new THREE.BufferAttribute(part, 4)); g.setIndex(idx); return cache[h] = g;
}

/* ---------- ผิว ---------- */
export const TRI_COLORS = { base: '#706639', dark: '#52502e', spot: '#97793e', face: '#a98c50', horn: '#a58c68', cream: '#b9a06c', age: '#4b4526', mouth: '#74473f' };
function skinMaterial(cols) {
  const mat = new THREE.MeshStandardMaterial({ roughness: .8 }), grin = mat.userData.grin = { value: 0 }, blush = mat.userData.blush = { value: 0 }, pat = mat.userData.pat = { value: 0 };
  mat.onBeforeCompile = s => {
    for (const k in cols) s.uniforms['u_' + k] = { value: cols[k] }; s.uniforms.uT = { value: skinTexture() }; s.uniforms.uGrin = grin; s.uniforms.uBlush = blush; s.uniforms.uPat = pat;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aPart; uniform float uGrin; varying vec3 vR,vRN; varying vec4 vP;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      vR=position; vRN=normal; vP=aPart; { vec2 q=(position.zy-vec2(1.42,1.18))/vec2(.16,.1); float k=smoothstep(.1,.25,abs(position.x)); vec2 c=(position.zy-vec2(1.34,1.3))/vec2(.16,.1); float m=exp(-dot(q,q))*k,h=exp(-dot(c,c))*k; transformed.y+=uGrin*(.06*m+.025*h); transformed.z-=uGrin*.03*m; transformed.x+=sign(position.x)*max(uGrin,0.)*(.010*h+.012*m); }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vR,vRN; varying vec4 vP; uniform sampler2D uT; uniform float uBlush,uPat; uniform vec3 ${Object.keys(cols).map(k => 'u_' + k).join(',')};
      float ss(float a,float b,float v){return smoothstep(a,b,v);}
      vec4 tri(vec3 q,vec3 w){return texture2D(uT,q.zy)*w.x+texture2D(uT,q.xz)*w.y+texture2D(uT,q.xy)*w.z;}
      float ridge(float v){float k=abs(fract(v)-.5)*2.;return 1.-ss(0.,.42,k);}
      // ความสูงผิวชุดเดียวกับน้องส้มซ่า: ขนาดเกล็ดและความลึกเท่ากันทุกค่า
      float skinH(vec3 p,vec3 w,float big,float soft,float wr,float wn){
        float a=tri(p*2.7,w).r*.55, b=tri(p*1.25+.37,w).r*1.25; float n=tri(p*.55,w).b;
        float k=abs(fract(p.y*8.5+p.z*2.+n*2.4)-.5)*2.; float f=abs(fract(p.y*21.+p.z*7.+n*4.)-.5)*2.;
        float k2=abs(fract(p.z*8.5-p.y*2.+n*2.4)-.5)*2.; float f2=abs(fract(p.z*21.-p.y*7.+n*4.)-.5)*2.;
        return mix(a,b+a*.25,big)*soft-wr*(1.6*(1.-smoothstep(0.,.34,k))+.6*(1.-smoothstep(0.,.4,f)))-wn*(1.6*(1.-smoothstep(0.,.34,k2))+.6*(1.-smoothstep(0.,.4,f2))); }`)
      .replace('#include <color_fragment>', `
      vec3 p=vR,n=normalize(vRN); float ax=abs(p.x),limb=vP.x,head=vP.y,fr=vP.w; vec3 tw=pow(abs(n),vec3(5.)); tw/=tw.x+tw.y+tw.z;
      vec4 t1=tri(p*2.7,tw),t2=tri(p*1.25+.37,tw),t3=tri(p*.33+.11,tw),t4=tri(p*.9+.6,tw); float big=max(ss(.35,.8,n.y)*(1.-limb),max(head*ss(1.5,1.75,p.y),fr))*.85; vec4 cell=mix(t1,t2,big); float edge=(t1.g-.5)*.035+(t3.b-.5)*.05;
      vec3 col=u_base*mix(.78,1.2,t3.b)*mix(.82,1.16,cell.g); col=mix(col,u_age,ss(.5,.8,t3.b)*.28); col=mix(col,u_dark*mix(.75,1.3,cell.g),ss(.3,1.,n.y)*.45*(1.-fr));
      // จุดด่างสีเหลือง ลงสีทีละเกล็ด
      float sp=ss(.68,.8,cell.g*.72+t4.b*.42)*(1.-.35*limb); float sw2=sin(p.z*15.+1.1*sin(p.y*5.+t3.b*4.)+t3.b*4.); float stp=ss(.35,.62,sw2+(cell.g-.5)*.5)*ss(-.35,.25,n.y+.5*ss(.7,1.2,p.y))*(1.-.5*limb)*(1.-.75*head); sp=uPat<.5?sp:uPat<1.5?stp:0.; col=mix(col,u_spot,sp*(uPat<.5?.75:.82));
      // แผงคอ: ลายรัศมีเหลืองสลับเขียว
      vec2 fq=vec2(ax,p.y-1.81); float fa=atan(fq.x,fq.y),rr=length(fq/vec2(.86,.77)); float ray=.5+.5*cos(fa*7.+t3.b*3.); col=mix(col,u_spot*.95,fr*(.05+.5*ray*ss(.42,.68,t3.b))*(1.-ss(.8,.97,rr))*step(0.,n.z+.3));
      // หน้า คาง ท้อง สีน้ำตาลทอง
      float face=head*(1.-fr)*max(ss(1.33,1.22,p.y+.12*(t3.b-.5)-.25*(1.62-p.z)*0.),ss(1.5,.9,length(vec3(ax-.29,p.y-1.42,(p.z-1.5)*.8)/vec3(.19,.26,.24)))*ss(.1,.2,ax));
      face*=1.-.75*ss(1.62,1.72,p.z)*ss(1.12,1.22,p.y)*(1.-ss(.15,.05,p.y-1.05)); col=mix(col,u_face*mix(.72,1.12,t3.b)*mix(.85,1.1,t1.g),clamp(face,0.,1.)*.92);
      // ท้องและใต้หางเป็นแผ่นครีมเรียงกันแบบน้องส้มซ่า
      float bel=(1.-ss(-.62,-.5,n.y+edge*1.5))*(1.-ss(.4,.5,limb))*(1.-ss(.1,.35,head)); bel=max(bel,(1.-ss(.27,.33,ax+edge*1.6))*ss(.72,.8,p.z)*ss(1.25,1.15,p.y)*(1.-ss(.1,.35,head)));
      float seg=abs(fract(p.z*6.2)-.5); vec3 cr=u_cream*mix(.78,1.1,t3.b)*mix(.86,1.08,t1.g)*(1.-.45*ss(.40,.5,seg)); col=mix(col,cr,bel); float under=bel;
      float knob=ss(.07,.03,ax)*ss(.3,.8,n.y)*(1.-head)*ss(.1,.8,cos(p.z*42.)); col=mix(col,u_spot,knob*.7);
      // จะงอยปาก
      float bk=ss(-.006,.006,p.z-1.755-(p.y-1.1)*.33-ax*.12)*step(1.17-.3*(p.z-1.44)-(p.z-1.8)*2.,p.y)*step(p.y,1.45)*step(.5,head); float bl=1.-ss(.0,.014,abs(p.z-1.755-(p.y-1.1)*.33-ax*.12)); bk*=step(p.y,1.4-ax*.9);
      float st=texture2D(uT,vec2(atan(p.x,p.z-1.7)*1.6,p.y*.35)).b; col=mix(col,u_horn*mix(.62,1.15,st),bk); col*=1.-.55*bl*step(.5,head)*step(1.05,p.y)*step(p.y,1.4-ax*.9)*step(1.7,p.z);
      // ในปาก รูจมูก
      vec3 cq=(p-vec3(0.,1.05,1.56))/vec3(.17,.14,.27); float cav=1.-ss(1.03,1.09,length(cq)); float lu=1.17-.3*(p.z-1.44),ll=1.17-.74*(p.z-1.44);
      cav=max(cav,step(1.45,p.z)*step(.5,head)*max(ss(.5,.8,-n.y)*(1.-ss(.02,.05,abs(p.y-lu)))*step(.05,.24-ax),ss(.3,.6,n.y)*(1.-ss(.02,.05,abs(p.y-ll)))*ss(.115,.09,ax+.25*(p.z-1.6)))); { vec3 ms=mix(u_mouth*vec3(.2,.14,.14),u_mouth,ss(1.34,1.72,p.z)); ms*=mix(.72,1.22,t3.b)*mix(.86,1.12,t1.b); float rid=abs(fract(p.z*17.+ax*ax*22.)-.5)*2.; ms*=1.-.32*ss(.55,1.,rid)*ss(.25,.7,-n.y); col=mix(col,ms,cav); }
      col=mix(col,vec3(.012,.009,.006),1.-ss(.6,1.1,length((vec3(ax,p.yz)-vec3(.158,1.295,1.84))/vec3(.04,.045,.045))));
      col=mix(col,vec3(.62,.13,.07),uBlush*.55*(1.-ss(.3,1.,length((vec3(ax,p.yz)-vec3(.4,1.29,1.42))/vec3(.2,.13,.2)))));
      float inM=cav,dry=1.-cav; float groove=1.-ss(.05,.5,cell.r); col*=1.-.24*groove*(1.-inM)*(1.-bk); col*=mix(.86,1.1,tri(p*7.3,tw).b);
      float jw=clamp(face,0.,1.)*ss(1.3,1.1,p.y); float soft=mix(1.,.45,max(bel,jw))*dry*(1.-bk);
      // รอยย่นที่ทุกข้อ: ศอก เข่า ข้อเท้า คอ โคนหาง
      float wr=limb*max(.55*ss(.46,.56,p.y)*(1.-ss(.66,.78,p.y)),.6*ss(.18,.23,p.y)*(1.-ss(.3,.38,p.y))); wr=max(wr,.3*limb*ss(.95,1.05,p.y)*(1.-ss(1.2,1.35,p.y))); wr*=dry;
      float wn=(1.-limb)*(1.-head)*(1.-fr)*(.9*ss(.5,.68,p.z)+.35*ss(-1.0,-1.15,p.z)*(1.-ss(-1.35,-1.6,p.z)*0.-ss(1.35,1.6,-p.z))); wn=max(wn,0.)*(1.-.6*bel);
      col*=mix(vec3(.3,.25,.17),vec3(1.),ss(0.,.95,vP.z));
      float dust=tri(p*2.1+3.,tw).g*.6+t1.b*.4; vec3 gy=vec3(dot(col,vec3(.35,.5,.15))); col=mix(col,mix(col,gy*vec3(1.2,1.,.74),.36*(1.-.6*max(bel,jw))),dry*ss(.3,.75,dust)); col*=mix(1.,.93+.16*dust,dry);
      float seam=bl*.6*step(1.7,p.z)*step(.5,head)*step(1.05,p.y); diffuseColor.rgb=col;`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(mix(.72,.94,groove)+.16*(t3.b-.5),.44,inM); roughnessFactor=mix(roughnessFactor,.6,bk);')
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n{ float mt=mix(.55,1.,inM); reflectedLight.directSpecular*=mt; reflectedLight.indirectSpecular*=mt; }')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n{ float frs=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.); totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.85,.6)*(.07*frs+.025)*(1.-inM); }')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { vec3 px=dFdx(vR),py=dFdy(vR); float h0=skinH(p,tw,big,soft,wr,wn); vec2 dH=vec2(skinH(p+px,tw,big,soft,wr,wn),skinH(p+py,tw,big,soft,wr,wn))-h0-vec2(dFdx(seam),dFdy(seam))*.6; dH*=.0078;
        vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx); float det=dot(sx,r1)*faceDirection; normal=normalize(abs(det)*normal-sign(det)*(dH.x*r1+dH.y*r2)); }`);
  };
  return mat;
}
/* เขา/เล็บ: ผิวมีเสี้ยนตามยาว */
function hornMaterial(cols) {
  const m = new THREE.MeshStandardMaterial({ roughness: .58 });
  m.onBeforeCompile = s => {
    s.uniforms.u_horn = { value: cols.horn }; s.uniforms.uT = { value: skinTexture() };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aH; varying vec2 vH;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvH=aH;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vH; uniform vec3 u_horn; uniform sampler2D uT;\nfloat hh(vec2 v){return texture2D(uT,vec2(v.x*1.,v.y*.10)).b*.6+texture2D(uT,vec2(v.x*3.,v.y*.22+.4)).b*.4;}')
      .replace('#include <color_fragment>', 'float hs=hh(vH); diffuseColor.rgb=u_horn*mix(.72,1.14,smoothstep(.25,.75,hs))*mix(.5,1.,smoothstep(-.02,.12,vH.y))*mix(.95,1.12,vH.y);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{ vec2 dH=vec2(dFdx(hs),dFdy(hs))*.012*(1.-vH.y*.7); vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx); float det=dot(sx,r1)*faceDirection; normal=normalize(abs(det)*normal-sign(det)*(dH.x*r1+dH.y*r2)); }');
  };
  return m;
}
// เขาโค้งตามเส้นเบซิเยร์ a→b→c รัศมีโคน r ปลายมน
function hornGeo(a, b, c, r, pw = .8, NS = 40, NR = 28) {
  const cv = new THREE.QuadraticBezierCurve3(...[a, b, c].map(v => new THREE.Vector3(...v))), F = cv.computeFrenetFrames(NS), pos = [], h = [], idx = [];
  for (let i = 0; i <= NS; i++) { const t = i / NS, q = cv.getPoint(t), R = r * (1 - t) ** pw * (1 - .1 * t) + .012 * Math.sqrt(max(0, 1 - t ** 14)) * sstep(0, .3, t); for (let k = 0; k <= NR; k++) { const g = k / NR * 2 * PI, s = R * (1 + .025 * cos(g * 5) * (1 - t)); pos.push(q.x + (F.normals[i].x * cos(g) + F.binormals[i].x * sin(g)) * s, q.y + (F.normals[i].y * cos(g) + F.binormals[i].y * sin(g)) * s, q.z + (F.normals[i].z * cos(g) + F.binormals[i].z * sin(g)) * s); h.push(k / NR, t); if (i && k) { const A = (i - 1) * (NR + 1) + k - 1, B = i * (NR + 1) + k - 1; idx.push(A, A + 1, B, B, A + 1, B + 1); } } }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute('aH', new THREE.Float32BufferAttribute(h, 2)); G.setIndex(idx); G.computeVertexNormals(); return G;
}
/* ตา: ตาขาวเห็นรอบ ม่านตาน้ำตาลส้ม รูม่านตาใหญ่ มีประกายสองจุด */
function eyeMaterial(uni) {
  const m = new THREE.MeshStandardMaterial({ roughness: .12, envMapIntensity: .5 });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, uni);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vD;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvD=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vD; uniform vec3 uGaze,uMood,u_face,u_iris; uniform float uLid,uPupil,uSide; uniform sampler2D uT; float lk;')
      .replace('#include <color_fragment>', `
      vec3 d=normalize(vD),g=normalize(uGaze),e1=normalize(cross(vec3(0.,1.,0.),g)),e2=cross(g,e1); float a=acos(clamp(dot(d,g),-1.,1.)),an=atan(dot(d,e2),dot(d,e1)); vec2 q=vec2(dot(d,e1),dot(d,e2));
      float R=.86,P=uPupil; float fib=texture2D(uT,vec2(an*.9,a*.12)).b; float t=clamp((a-P)/(R-P),0.,1.);
      vec3 iris=u_iris*mix(.45,1.5,fib)*mix(1.25,.42,smoothstep(.35,1.,t))*(.45+.95*smoothstep(.45,-.6,q.y)); vec3 scl=vec3(.66,.61,.54)*(1.-.55*smoothstep(1.0,1.5,a));
      vec3 c=mix(iris,scl,smoothstep(R-.03,R+.03,a)); c*=1.-.75*(1.-smoothstep(.0,.07,abs(a-R))); c=mix(vec3(.004),c,smoothstep(P-.03,P+.03,a));
      c+=vec3(1.)*(1.-smoothstep(.15,.19,length((q-vec2(-.26,.36))*vec2(1.,.85))))+vec3(.55)*(1.-smoothstep(.05,.08,length(q-vec2(.24,-.3))));
      float hx=dot(d,e1), lid=d.y+uMood.x*hx*uSide*.4+.16*hx*hx-uLid, lo=-.86+max(0.,.35-uLid)*.42+(1.-smoothstep(-.8,-.35,uLid))*.27+uMood.y*.4+.2*hx*hx-d.y; c*=mix(1.,.35,smoothstep(-.35,-.02,lid));
      lk=max(smoothstep(-.012,.012,lid),smoothstep(-.012,.012,lo)); vec3 sk=u_face*mix(.55,.95,texture2D(uT,vec2(hx*.8,d.y*.9)).r)*mix(.35,1.,smoothstep(.0,.1,max(lid,lo))); float shut=1.-smoothstep(-.8,-.35,uLid), sw=1.-smoothstep(.85,1.,abs(hx)), fo=0.; for(int i=1;i<4;i++){ float f=lo+.17*float(i)+.05*float(i)*hx*hx; fo+=(1.-smoothstep(.0,.03,abs(f)))*(.42-.09*float(i)); }
      sk*=mix(1.,(.62+.2*smoothstep(-.5,.6,d.y))*(1.-fo*sw)*mix(1.,.1,(1.-smoothstep(.018,.06,abs(lo)))*mix(.5,1.,sw)),shut); diffuseColor.rgb=mix(c,sk,lk);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.8,lk);');
  };
  return m;
}

/* ---------- ประกอบร่าง ---------- */
export function createTri({ detail = .022, colors } = {}) {
  const group = new THREE.Group(), bones = {}, rest = {}, cols = Object.fromEntries(Object.entries({ ...TRI_COLORS, ...colors }).map(([k, v]) => [k, new THREE.Color(v)]));
  for (const [n, par, p] of BONES) { const b = bones[n] = new THREE.Bone(); b.name = n; rest[n] = p; const q = par ? rest[par] : [0, 0, 0]; b.position.set(p[0] - q[0], p[1] - q[1], p[2] - q[2]); (par ? bones[par] : group).add(b); }
  group.updateMatrixWorld(true);
  const mesh = new THREE.SkinnedMesh(buildGeometry(detail), skinMaterial(cols)); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; group.add(mesh); mesh.bind(new THREE.Skeleton(BONES.map(b => bones[b[0]])));
  const horn = hornMaterial(cols), fix = (bone, g, m = horn) => { const o = new THREE.Mesh(g, m), r = rest[bone]; o.position.set(-r[0], -r[1], -r[2]); o.castShadow = o.receiveShadow = true; bones[bone].add(o); return o; };
  for (const s of [1, -1]) fix('head', hornGeo([s * .25, 1.77, 1.45], [s * .34, 2.0, 1.74], [s * .47, 2.42, 1.86], .13, .72));
  fix('head', hornGeo([0, 1.38, 1.8], [0, 1.5, 1.93], [0, 1.67, 1.95], .1, .72));
  // หนามรอบแผงคอ 15 อัน ขยับตามแผงคอ
  const skinned = (g, wt, m) => { const n = g.attributes.position.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), p = g.attributes.position; for (let i = 0; i < n; i++) wt(p.getX(i), p.getY(i), p.getZ(i)).forEach(([b, q], k) => { si[i * 4 + k] = BI[b]; sw[i * 4 + k] = q; }); g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); const o = new THREE.SkinnedMesh(g, m); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; group.add(o); o.bind(mesh.skeleton, mesh.bindMatrix); return o; };
  [0, 21, 42, 60, 78, 95, 112, 128].forEach((deg, i) => { for (const s of i ? [1, -1] : [1]) { const t = deg * PI / 180, X = s * sin(t), U = cos(t), at = k => frillAt(X * FR.a * k, U * FR.b * k, sag(X * FR.a, U * FR.b)), a = at(.955), c = at(1.135 - .002 * i), b = at(1.05), q = sstep(.45, .95, U); skinned(hornGeo(a, b, c, .088 - .003 * i, .62, 14, 20), () => [['frillT', q], ['frill' + (s > 0 ? 'L' : 'R'), 1 - q]], horn); } });
  // เล็บเท้า ติดข้อปลายนิ้ว
  const ng = new THREE.SphereGeometry(1, 20, 14); ng.setAttribute('aH', new THREE.Float32BufferAttribute([...Array(ng.attributes.position.count)].flatMap((_, i) => [ng.attributes.uv.getX(i), .25 + .5 * ng.attributes.uv.getY(i)]), 2));
  for (const q of TOES) { const o = fix(q.n + 'b', ng), r = rest[q.n + 'b'], c = q.at(.272, .083); o.position.set(c[0] - r[0], c[1] - r[1], c[2] - r[2]); o.rotation.y = q.a; o.scale.set(.074, .082, .062); }
  // ลิ้นสามข้อ
  const tg = tongueShape(.35, .25); tg.scale(.085, .035, .17); tg.rotateX(.58); tg.translate(0, .975, 1.55); const tongue = skinned(tg, (x, y, z) => { const a = sstep(1.44, 1.54, z), b = sstep(1.55, 1.65, z); return [['tongue1', 1 - a], ['tongue2', a * (1 - b)], ['tongue3', a * b]]; }, tongueMaterial());
  const eyes = [1, -1].map(s => { const uni = { uGaze: { value: new THREE.Vector3(s * .6, .02, .8) }, uMood: { value: new THREE.Vector3() }, uLid: { value: 1 }, uPupil: { value: .55 }, uSide: { value: s }, u_face: { value: cols.face }, u_iris: { value: new THREE.Color('#7d4a1a') }, uT: { value: skinTexture() } }, o = fix('head', new THREE.SphereGeometry(1, 48, 36), eyeMaterial(uni)), r = rest.head; o.position.set(s * EYE.c[0] - r[0], EYE.c[1] - r[1], EYE.c[2] - r[2]); o.scale.set(...EYE.r); o.castShadow = false; return { mesh: o, uni, s }; });
  const restPos = Object.fromEntries(Object.entries(bones).map(([k, b]) => [k, b.position.clone()]));
  return { group, bones, mesh, eyes, tongue, rest, restPos, cols,
    // เปลี่ยนสี: ตัว ลาย ท้อง ตา (ส่วนที่เหลือคิดจากสีตัวกับสีลาย) pat 0 จุด 1 ทาง 2 เรียบ
    dye({ base, spot, cream, eye, pat = 0 }) { const D = base === TRI_COLORS.base && spot === TRI_COLORS.spot; cols.base.set(base); cols.spot.set(spot); cols.cream.set(cream); if (D) { for (const k of ['dark', 'face', 'age']) cols[k].set(TRI_COLORS[k]); } else { cols.dark.set(base).multiplyScalar(.6); cols.age.set(base).multiplyScalar(.48); cols.face.set(spot).lerp(new THREE.Color(base), .3).lerp(new THREE.Color(cream), .25); } for (const e of eyes) e.uni.u_iris.value.set(eye); mesh.material.userData.pat.value = pat; },
    resetPose() { for (const k in bones) { bones[k].rotation.set(0, 0, 0); bones[k].position.copy(restPos[k]); bones[k].scale.setScalar(1); } },
    jaw(open) { bones.jaw.rotation.x = -.5 * (1 - open); }, blush(v) { mesh.material.userData.blush.value = v; }, grin(v) { mesh.material.userData.grin.value = v; },
    lid(open, wink = 0) { for (const e of eyes) e.uni.uLid.value = -.9 + (e.s > 0 ? open * (1 - wink) : open) * 1.75; }, look(x, y) { for (const e of eyes) e.uni.uGaze.value.set(e.s * .6 + x, .02 + y, .8); }, mood(t, sm) { for (const e of eyes) { e.uni.uMood.value.x = t; e.uni.uMood.value.y = sm; } }, pupil(v) { for (const e of eyes) e.uni.uPupil.value = v; } };
}
