// ผิวน้ำ: คลื่นและลายแสงใต้น้ำคำนวณครั้งเดียวตอนโหลด แล้วเลื่อนซ้อนกันตอนเล่น เบากว่าคำนวณทุกจุดทุกเฟรม
// แนวคิด (ไม่ได้คัดลอกโค้ด): Clearwater โดย Aurélien, MIT, github.com/Aureliengmz/clearwater
import * as THREE from 'three';
const N = 256, { sin, cos, sqrt, floor, min, max, PI } = Math, TAU = PI * 2;
export function waterMaps() {
  let sd = 7; const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
  // คลื่นหลายทิศ ยาวไปสั้น ต่อขอบสนิท เด่นไปทางลมทิศเดียว
  const W = []; for (let i = 0; i < 46; i++) { const k = 1.6 + 26 * (i / 46) ** 1.6, a = .7 + (rnd() + rnd() + rnd() - 1.5) * 1.5, x = Math.round(cos(a) * k), z = Math.round(sin(a) * k), m = sqrt(x * x + z * z); if (m) W.push([x, z, m ** -1.55, rnd() * TAU]); }
  const SX = new Float32Array(N * N), SZ = new Float32Array(N * N), H = new Float32Array(N * N), tx = new Float32Array(N), tz = new Float32Array(N), cx = new Float32Array(N), cz = new Float32Array(N);
  for (const [x, z, A, p] of W) { for (let i = 0; i < N; i++) { const a = TAU * x * i / N + p, b = TAU * z * i / N; tx[i] = sin(a); cx[i] = cos(a); tz[i] = sin(b); cz[i] = cos(b); } for (let j = 0, o = 0; j < N; j++) for (let i = 0; i < N; i++, o++) { const s = tx[i] * cz[j] + cx[i] * tz[j], c = cx[i] * cz[j] - tx[i] * tz[j]; H[o] += A * s; SX[o] += A * x * c; SZ[o] += A * z * c; } }
  let v = 0, hv = 0; for (let o = 0; o < N * N; o++) { v += SX[o] ** 2 + SZ[o] ** 2; hv += H[o] ** 2; } const q = 1 / sqrt(v / (N * N)), hq = 1 / sqrt(hv / (N * N));
  const tex = d => { const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; }, b8 = x => max(0, min(255, Math.round(x)));
  const D = new Uint8Array(N * N * 4); for (let o = 0; o < N * N; o++) { const x = SX[o] * q, z = SZ[o] * q; D[o * 4] = b8(127.5 + x * 42); D[o * 4 + 1] = b8(127.5 + z * 42); D[o * 4 + 2] = b8(127.5 + H[o] * hq * 42); D[o * 4 + 3] = b8((x * x + z * z) * 28); }
  // ลายแสง: ยิงแสงผ่านผิวคลื่นลงพื้น จุดที่แสงมารวมกันจะสว่างเป็นเส้น แดง เขียว น้ำเงินหักเหไม่เท่ากันนิดหนึ่ง
  const C = [0, 1, 2].map(() => new Float32Array(N * N)), M = 2, bi = (A, x, z) => { const i = floor(x), j = floor(z), f = x - i, g = z - j, i1 = (i + 1) & 255, j1 = (j + 1) & 255; return (A[(j & 255) * N + (i & 255)] * (1 - f) + A[(j & 255) * N + i1] * f) * (1 - g) + (A[j1 * N + (i & 255)] * (1 - f) + A[j1 * N + i1] * f) * g; };
  for (let j = 0; j < N * M; j++) for (let i = 0; i < N * M; i++) { const x = i / M, z = j / M, sx = bi(SX, x, z) * q, sz = bi(SZ, x, z) * q; for (let c = 0; c < 3; c++) { const k = 4.6 + .22 * c, X = x - sx * k + N, Z = z - sz * k + N, a = floor(X), b = floor(Z), f = X - a, g = Z - b, A = C[c]; A[(b & 255) * N + (a & 255)] += (1 - f) * (1 - g); A[(b & 255) * N + ((a + 1) & 255)] += f * (1 - g); A[((b + 1) & 255) * N + (a & 255)] += (1 - f) * g; A[((b + 1) & 255) * N + ((a + 1) & 255)] += f * g; } }
  const E = new Uint8Array(N * N * 4); for (let o = 0; o < N * N; o++) { for (let c = 0; c < 3; c++) E[o * 4 + c] = b8(C[c][o] / (M * M) * 51); E[o * 4 + 3] = 255; }
  return { wave: tex(D), caus: tex(E) };
}
// ค่าเฉลี่ย 1 สว่างสุดราว 5
export const CAUSTIC = 'vec3 cauT(sampler2D t, vec2 p, float T){ vec3 a=texture2D(t,p/5.3+vec2(.021,.013)*T).rgb*5., b=texture2D(t,mat2(.74,.67,-.67,.74)*p/4.1-vec2(.017,.024)*T).rgb*5.; return min(a,b)*1.45; }';
// พื้นใต้น้ำ: ริ้วทรายกับกรวดเปลือกหอย คำนวณความสูงครั้งเดียวแล้วเก็บเป็นลาย (แดงเขียว = ความชัน น้ำเงิน = สูงต่ำหรือสี อัลฟา = เม็ดหยาบหรือขอบกรวด)
export function seabed() {
  const S = 512, m = S - 1; let sd = 11; const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
  const pack = (H, fz, B, A) => { const D = new Uint8Array(S * S * 4), b8 = x => max(0, min(255, Math.round(x))); for (let j = 0, o = 0; j < S; j++) for (let i = 0; i < S; i++, o++) { const x = (H[j * S + ((i + 1) & m)] - H[j * S + ((i - 1) & m)]) * fz, z = (H[((j + 1) & m) * S + i] - H[((j - 1) & m) * S + i]) * fz; D[o * 4] = b8(127.5 + x * 127); D[o * 4 + 1] = b8(127.5 + z * 127); D[o * 4 + 2] = b8(B[o] * 255); D[o * 4 + 3] = b8(A[o] * 255); } const t = new THREE.DataTexture(D, S, S, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t; };
  // คลื่นช้าต่อขอบสนิท ใช้บิดแนวริ้วและทำให้ริ้วแตกแขนง
  const low = (n, k) => { const L = Array.from({ length: n }, () => [Math.round((rnd() - .5) * 2 * k), Math.round((rnd() - .5) * 2 * k), rnd() * TAU]), F = new Float32Array(S * S); for (const [x, z, p] of L) for (let j = 0, o = 0; j < S; j++) for (let i = 0; i < S; i++, o++) F[o] += sin(TAU * (x * i + z * j) / S + p); const q = 1 / sqrt(n / 2); for (let o = 0; o < F.length; o++) F[o] *= q; return F; };
  const w1 = low(7, 3), w2 = low(9, 7), w3 = low(6, 3), am = low(7, 4), H = new Float32Array(S * S), B = new Float32Array(S * S), G = new Float32Array(S * S);
  for (let j = 0, o = 0; j < S; j++) for (let i = 0; i < S; i++, o++) { const u = i / S, v = j / S, wp = .85 * w1[o] + .34 * w2[o], pr = p => { const s = sin(p), c = 1 - sqrt(s * s + .012); return c + .10 * sin(2 * p + .6); }, t = max(0, min(1, .5 + 1.6 * w3[o])); let h = (2 * pr(TAU * (u + 6 * v) + wp * 1.25)) * (1 - t) + (2 * pr(TAU * (u + 7 * v) + wp * 1.25)) * t; h *= .5 * max(.25, min(1, .72 + .30 * am[o])); H[o] = h; B[o] = max(0, min(1, h)); const g = rnd(); G[o] = g < .035 ? .1 : g > .975 ? 1 : .5 + (g - .5) * .35; H[o] += (g - .5) * .035; }
  // กรวดกับเศษเปลือกหอย: วางเม็ดรี ๆ ทับกันจากเล็กไปใหญ่
  const P = new Float32Array(S * S), C = new Float32Array(S * S), A = new Float32Array(S * S); for (let q = 0; q < 1500; q++) { const f = q / 1500, r = 2.2 + 13 * f ** 7 + 3 * rnd(), e = .55 + .45 * rnd(), an = rnd() * PI, x0 = rnd() * S, z0 = rnd() * S, ca = cos(an), sa = sin(an), tone = rnd() < .12 ? .92 : .22 + .45 * rnd(), n = Math.ceil(r / e) + 1; for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) { const x = (i * ca + j * sa) / r * e, z = (-i * sa + j * ca) / r / e, d = x * x + z * z + .10 * sin(5 * Math.atan2(z, x) + q); if (d > 1) continue; const o = ((floor(z0) + j) & m) * S + ((floor(x0) + i) & m), h = r * .11 * sqrt(1 - d * .96); if (h < P[o] - .15) continue; P[o] = h; C[o] = tone * (.86 + .14 * (1 - d)) * (.94 + .12 * rnd()); A[o] = min(1, (1 - d) * 4); } }
  for (let o = 0; o < S * S; o++) if (!A[o]) { C[o] = .4; }
  return { bed: pack(H, 3.4, B, G), grit: pack(P, .62, C, A) };
}
// ให้ค่า ความชันรวม (xy) ความสูงริ้ว (z) เม็ดทราย (w) / กรวดแยกต่างหาก   p = เมตร
export const SEABED = 'vec4 bedT(sampler2D t, vec2 p, float k){ vec4 a=texture2D(t,p/3.6), b=texture2D(t,mat2(.88,.47,-.47,.88)*p/5.7+.37); vec2 sa=(a.xy*2.-1.), sb=mat2(.88,-.47,.47,.88)*(b.xy*2.-1.)*.75; return vec4(mix(sa,sb,k),mix(a.z,b.z,k),a.w); }';
