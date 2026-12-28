// สีผิวและเกล็ด: ระบายสีตามตำแหน่งบนตัว (หลังเข้ม ท้องอ่อน ลายขวาง รอยพับเข้ม) + ลายเกล็ดละเอียดในตัววาดผิว
import * as THREE from 'three';
const { min, max, abs, sin, floor, pow, hypot, sqrt } = Math, clamp = (v, a = 0, b = 1) => min(max(v, a), b), mix = (a, b, t) => a + (b - a) * t, sm = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const PAL = {
  rex: { back: '#4a3f36', flank: '#7f6d5b', belly: '#a89b8a', leg: '#5f5145', mark: '#2a221d', face: '#695749', sf: .035, st: .55, tile: 0.3, bump: 0.0055, side: { x0: 545, y0: 411, k: 1, dir: 1, B: [92, 116, 764, 300], H: [700, 118, 154, 110], lip: [[774, 181.5], [787, 184.5], [797, 189.7], [806, 196.4], [815, 201.3], [826, 203.8], [837, 205.2], [856, 205.8]], jw: [[778, 22.9], [785, 21.8], [800, 18.2], [815, 13.7], [828, 10.8], [835, 7.9], [839, 4.4], [856, .9]] }, bone: '#cfa070', claw: '#5a3a2a', eye: '#c98a22', flesh: '#8f3f3a' },
  som: { back: '#643320', flank: '#a0603c', belly: '#d8c4aa', leg: '#6f4330', mark: '#38190f', face: '#925234', sf: .062, st: .8, tile: 0.19, bump: 0.0036 },
  tri: { back: '#454f3b', flank: '#737d62', belly: '#aeae96', leg: '#5a604b', mark: '#232d1e', face: '#6b745a', sf: .03, st: .5, tile: 0.31, bump: 0.0072, frill: '#8f4a35' },
  fah: { back: '#2f4454', flank: '#5f7d90', belly: '#b9c4c8', leg: '#35505f', mark: '#121f2b', face: '#54748a', sf: .085, st: .9, tile: 0.16, bump: 0.0036 },
  long: { back: '#4b514d', flank: '#79807a', belly: '#b0b1a8', leg: '#5d635e', mark: '#363b38', face: '#6b726c', sf: .03, st: .3, tile: 0.31, bump: 0.0072 },
};
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, LT = Float32Array.from({ length: 32768 }, rnd);
const noise = (x, y, z) => { const a = floor(x), b = floor(y), c = floor(z), f = v => v * v * (3 - 2 * v), u = f(x - a), v = f(y - b), w = f(z - c), g = (i, j, k) => LT[(a + i & 31) + ((b + j & 31) << 5) + ((c + k & 31) << 10)]; return mix(mix(mix(g(0, 0, 0), g(1, 0, 0), u), mix(g(0, 1, 0), g(1, 1, 0), u), v), mix(mix(g(0, 0, 1), g(1, 0, 1), u), mix(g(0, 1, 1), g(1, 1, 1), u), v), w); };
const at = (T, x, c) => { if (x <= T[0][0]) return T[0][c]; for (let i = 1; i < T.length; i++) if (x <= T[i][0]) return mix(T[i - 1][c], T[i][c], (x - T[i - 1][0]) / (T[i][0] - T[i - 1][0])); return T[T.length - 1][c]; };
export function paint(g, M, id) {
  const S = M.S, U = M.U, p = g.attributes.position, n = g.attributes.normal, N = p.count, ix = g.index?.array, C = {}, c = PAL[id], up = [...S.BODY].sort((a, b) => a[0] - b[0]), sk = S.SKULL && [...S.SKULL].sort((a, b) => a[0] - b[0]), jw = S.JAW && [...S.JAW].sort((a, b) => a[0] - b[0]), H = M.J.hips.p[1], hx = S.headX; for (const k in c) if (typeof c[k] === 'string') { const q = new THREE.Color(c[k]); C[k] = [q.r, q.g, q.b]; }
  // รอยพับลึกมืดกว่า สันนูนสว่างกว่า
  let cav = new Float32Array(N); if (ix) { const s = new Float32Array(N * 3), d = new Float32Array(N), add = (a, b) => { s[a * 3] += p.getX(b); s[a * 3 + 1] += p.getY(b); s[a * 3 + 2] += p.getZ(b); d[a]++; }; for (let i = 0; i < ix.length; i += 3) { add(ix[i], ix[i + 1]); add(ix[i + 1], ix[i + 2]); add(ix[i + 2], ix[i]); } for (let i = 0; i < N; i++) if (d[i]) cav[i] = ((s[i * 3] / d[i] - p.getX(i)) * n.getX(i) + (s[i * 3 + 1] / d[i] - p.getY(i)) * n.getY(i) + (s[i * 3 + 2] / d[i] - p.getZ(i)) * n.getZ(i)); for (let k = 0; k < 2; k++) { const q = new Float32Array(N), e = new Float32Array(N); for (let i = 0; i < ix.length; i += 3) for (let j = 0; j < 3; j++) { q[ix[i + j]] += cav[ix[i + (j + 1) % 3]]; e[ix[i + j]]++; } for (let i = 0; i < N; i++) cav[i] = e[i] ? cav[i] * .5 + q[i] / e[i] * .5 : 0; } let a = 0; for (let i = 0; i < N; i++) a += cav[i] ** 2; a = sqrt(a / N) || 1; for (let i = 0; i < N; i++) cav[i] = clamp(cav[i] / a / 2, -1, 1); }
  const col = new Float32Array(N * 3), legY = M.J.thighL.p[1] * .62;
  for (let i = 0; i < N; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), X = z / U * S.dir + S.x0, Y = S.y0 - y / U, ax = abs(x), s = 3 / H, n1 = noise(x * s + 9, y * s + 9, z * s + 40), n2 = noise(x * s * 4 + 3, y * s * 4, z * s * 4 + 40), n3 = noise(x * s * 14, y * s * 14, z * s * 14 + 60);
    const head = z > hx ? 0 : 0, hd = sm(0, .25, z - (hx - S.x0) * S.dir * U), tt = (T, B) => { const a = at(T, X, 1), b = at(B, X, 2); return (b - Y) / max(b - a, 1); }, t = hd > 0 && sk ? mix(tt(up, up), tt(sk, jw || sk), hd) : tt(up, up), ny = n.getY(i);
    const lg = sm(legY * 1.15, legY * .55, y) * (hd < .5 ? 1 : 0), bk = sm(.45, .92, t + (n1 - .5) * .35), be = sm(.42, .02, t + (n1 - .5) * .22) * sm(.35, -.5, ny) * (1 - lg);
    const o = [0, 1, 2].map(k => { let v = mix(C.flank[k], C.face[k], hd * .8); v = mix(v, C.back[k], bk * .9); v = mix(v, C.belly[k], be * .85); return mix(v, C.leg[k], lg * .85); });
    const w = sin(X * c.sf * 2 * 3.1416 * (S.quad ? .5 : 1) + (n1 - .5) * 13 + (n2 - .5) * 2.4 + t * 1.8), str = sm(.3, .95, w + (n2 - .5) * 1.5 + (n3 - .5) * .5) * sm(.28, .62, t) * (1 - hd * .75) * (1 - lg), blot = sm(.56, .74, n2) * (1 - be) * .45; let m = clamp(max(str, blot) * c.st);
    if (C.frill && hd > .5 && t > .72) { const f = sm(.72, 1, t) * sm(.42, .62, n2 * .6 + n1 * .4) * .7; for (let k = 0; k < 3; k++) o[k] = mix(o[k], C.frill[k], f); m *= 1 - f; }
    const q = (.86 + .28 * n3) * (1 - .38 * max(0, cav[i]) + .28 * max(0, -cav[i])); for (let k = 0; k < 3; k++) col[i * 3 + k] = clamp(mix(o[k], C.mark[k], m) * q);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
}
// จุดที่หนังย่นและกล้ามเนื้อพองตามข้อต่อ: [ชื่อ, x, y, รัศมี, ทิศของริ้ว, ความถี่ริ้ว] ในพิกัดภาพด้านข้าง
const ZONE = [['kneeB', 562, 287, 14, 8, 0.2], ['ankF', 545, 345, 9, 12, 0.27], ['groin', 603, 262, 15, 100, 0.19], ['ham', 508, 262, 22, 62, 0.17], ['throat', 724, 206, 15, 63, 0.22], ['nape', 722, 148, 14, 63, 0.2], ['neckS', 722, 176, 19, 63, 0.17], ['cheek', 786, 190, 8, 84, 0.3], ['gular', 754, 206, 11, 48, 0.26], ['tail1', 452, 232, 28, 98, 0.14], ['tail2', 350, 243, 30, 96, 0.15], ['toe', 567, 397, 7, 72, 0.3], ['elbow', 687, 243, 7, 4, 0.33], ['waist', 628, 214, 24, 97, 0.15], ['calf', 553, 306, 15, 0, 0], ['quad', 592, 236, 23, 0, 0], ['hamB', 532, 240, 21, 0, 0], ['masse', 766, 168, 10, 0, 0]];
export function flexer(M, R, m) {
  const A = m.userData.U?.uAm?.value; if (!A) return () => {}; const B = R.bones, ax = b => 2 * Math.atan2(b.quaternion.x, b.quaternion.w), ay = b => 2 * Math.atan2(b.quaternion.y, b.quaternion.w), I = Object.fromEntries(ZONE.map((z, i) => [z[0], i])), nk = M.names.filter(n => n.startsWith('neck')).concat('head'), tl = M.names.filter(n => n.startsWith('tail')), sum = (L, f) => L.reduce((a, n) => a + f(B[n]), 0);
  // ค่าบวก = หนังถูกบีบ เกิดริ้ว, ค่าลบ = หนังตึง รอยเดิมจางลง
  const put = (n, l, r, bl = 0, br = 0) => A[I[n]].set(clamp(l, -1, 2.4), clamp(r, -1, 2.4), clamp(bl, -3, 3.5), clamp(br, -3, 3.5));
  return () => {
    const s = c => { const k = ax(B['shin' + c]), h = ax(B['thigh' + c]), f = ax(B['foot' + c]), t = ax(B['toe' + c]); return { k, h, f, t, e: ax(B['farm' + c]) }; }, l = s('L'), r = s('R'), two = (n, f, g = () => 0) => put(n, f(l), f(r), g(l), g(r));
    two('kneeB', q => q.k * 3.4); two('ankF', q => -q.f * 3.2); two('groin', q => -q.h * 2.4); two('ham', q => q.h * 4.2); two('toe', q => -q.t * 2.6); two('elbow', q => -q.e * 5);
    two('calf', () => 0, q => q.f * 3 + .2); two('quad', () => 0, q => -q.k * 2.6 - q.h * 1.6); two('hamB', () => 0, q => q.k * 2.4 + q.h * 1.8);
    const nx = sum(nk, ax), ny = sum(nk, ay), j = ax(B.jaw), t1 = sum(tl.slice(0, 3), ay), t2 = sum(tl.slice(2, 6), ay), w = ay(B.spine) + ay(B.chest);
    put('throat', nx * 3.4 + ny * 1.6, nx * 3.4 - ny * 1.6); put('nape', -nx * 4 + ny, -nx * 4 - ny); put('neckS', ny * 3.4, -ny * 3.4); put('waist', w * 7, -w * 7); put('tail1', -t1 * 6, t1 * 6); put('tail2', -t2 * 6, t2 * 6);
    put('cheek', j * 1.5, j * 1.5, -j * 2.4, -j * 2.4); put('gular', j * 2.4, j * 2.4, j * 1.6, j * 1.6); put('masse', -j, -j, -j * 2, -j * 2);
  };
}
const glin = (n, T) => 'float ' + n + '(float x) { ' + T.slice(1).map((b, i) => { const a = T[i], f = v => v.toFixed(3); return `if (x < ${f(b[0])}) return mix(${f(a[1])}, ${f(b[1])}, clamp((x - ${f(a[0])}) / ${f(b[0] - a[0])}, 0., 1.));`; }).join(' ') + ' return ' + T[T.length - 1][1].toFixed(3) + '; }';
let TX; function scales() { if (TX) return TX; const n = 512, G = 20, d = new Uint8Array(n * n * 4), P = Array.from({ length: G * G }, () => [rnd() * .75 + .12, rnd() * .75 + .12, rnd()]); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = x / n * G, v = y / n * G, a = floor(u), b = floor(v); let d1 = 9, d2 = 9, id = 0; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const q = P[(a + i + G) % G + ((b + j + G) % G) * G], e = hypot(a + i + q[0] - u, b + j + q[1] - v); if (e < d1) { d2 = d1; d1 = e; id = q[2]; } else if (e < d2) d2 = e; } const h = sm(0, .32, d2 - d1) * (1 - .35 * d1), k = (x + y * n) * 4; d[k] = h * 255; d[k + 1] = id * 255; d[k + 3] = 255; } TX = new THREE.DataTexture(d, n, n); TX.wrapS = TX.wrapT = THREE.RepeatWrapping; TX.magFilter = THREE.LinearFilter; TX.minFilter = THREE.LinearMipmapLinearFilter; TX.generateMipmaps = true; TX.anisotropy = 4; TX.needsUpdate = true; return TX; }
const TL = new THREE.TextureLoader(), sideTex = (n, col, dir) => { const t = TL.load(dir ? new URL(dir + n.slice(3) + '.jpg', import.meta.url).href : './clay/' + n + '.jpg?v=' + Date.now()); if (col) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
// ทีเร็กซ์: แผ่นสีและร่องละเอียดที่วาดตามพิกัดด้านข้าง ใช้ทั้งสองข้าง
const NZ = ZONE.length;
function sideMat(id, dir) {
  const c = PAL[id], q = c.side, u = q.k / 100, m = new THREE.MeshStandardMaterial({ vertexColors: false, roughness: .66 }), U = { tSc: { value: scales() }, uSc: { value: new THREE.Vector2(1 / c.tile, c.bump) }, tBc: { value: sideTex(id + '-body-c', 1, dir) }, tBh: { value: sideTex(id + '-body-h', 0, dir) }, tHc: { value: sideTex(id + '-head-c', 1, dir) }, tHh: { value: sideTex(id + '-head-h', 0, dir) }, uM: { value: new THREE.Vector4(q.x0, q.y0, 1 / u, q.dir) }, uB: { value: new THREE.Vector4(...q.B) }, uH: { value: new THREE.Vector4(...q.H) }, uClay: { value: 0 }, uBp: { value: u * 2.4 }, uU: { value: u }, uZo: { value: ZONE.map(z => new THREE.Vector4(z[1], z[2], z[3], z[5])) }, uZd: { value: ZONE.map(z => new THREE.Vector2(-sin(z[4] * .0174533), Math.cos(z[4] * .0174533))) }, uAm: { value: ZONE.map(() => new THREE.Vector4()) } }; m.userData.U = U; m.userData.side = true;
  m.onBeforeCompile = s => { Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vRp, vRn; varying float vFt; uniform vec4 uM, uZo[${NZ}], uAm[${NZ}]; uniform float uU;`).replace('#include <begin_vertex>', `#include <begin_vertex>
vRp = position; vRn = normal; vFt = 0.; { vec2 q = vec2(position.z * uM.z * uM.w + uM.x, uM.y - position.y * uM.z); float sd = smoothstep(-.05, .05, position.x), bu = 0.; for (int i = 0; i < ${NZ}; i++) { vec2 d = (q - uZo[i].xy) / uZo[i].z; float e = dot(d, d); if (e > 5.) continue; e = exp(-e); vec2 a = mix(uAm[i].yw, uAm[i].xz, sd); vFt += e * (abs(a.x) + abs(a.y)); bu += e * a.y; } transformed += normal * bu * uU * smoothstep(.05, .5, abs(normal.x)); }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vRp, vRn; varying float vFt; uniform vec4 uZo[${NZ}], uAm[${NZ}]; uniform vec2 uZd[${NZ}]; uniform float uU; uniform sampler2D tSc, tBc, tBh, tHc, tHh; uniform vec2 uSc; uniform vec4 uM, uB, uH; uniform float uClay, uBp;
vec3 wSc() { vec3 w = pow(abs(normalize(vRn)), vec3(5.)); return w / (w.x + w.y + w.z); }
float sc(vec3 p, vec3 w) { p *= uSc.x; return texture2D(tSc, p.zy).r * w.x + texture2D(tSc, p.xz + .37).r * w.y + texture2D(tSc, p.xy + .71).r * w.z; }
vec2 pc(vec3 p) { return vec2(p.z * uM.z * uM.w + uM.x, uM.y - p.y * uM.z); } vec2 uvM(vec2 q, vec4 b) { vec2 t = (q - b.xy) / b.zw; return vec2(t.x, 1. - t.y); }
${glin('lipF', q.lip)} ${glin('jwF', q.jw)}
float wv(vec2 p) { return sin(p.x * .31 + sin(p.y * .23) * 1.7) + sin(p.y * .37 + p.x * .11) * .8; }
// x = ความสูงของริ้วและมัดกล้าม, y = ความตึง, z = ก้นร่อง
vec3 dyn(vec3 p) { vec2 q = pc(p); float sd = smoothstep(-.05, .05, p.x), w = wv(q); vec3 o = vec3(0.); for (int i = 0; i < ${NZ}; i++) { vec2 d = q - uZo[i].xy; float e = dot(d, d) / (uZo[i].z * uZo[i].z); if (e > 5.) continue; e = exp(-e); vec4 A = uAm[i]; float a = mix(A.y, A.x, sd), f = pow(1. - abs(sin((dot(d, uZd[i]) * uZo[i].w + w * .24) * 3.14159)), 2.6), k = max(a, 0.) * e; o.x += e * mix(A.w, A.z, sd) + k * (.25 - f); o.y += max(-a, 0.) * e; o.z += k * f; } return o; }
float hw(vec2 q) { return smoothstep(706., 722., q.x) * smoothstep(225., 218., q.y); }
float hH(vec3 p, float w) { vec2 q = pc(p); return mix(texture2D(tBh, uvM(q, uB)).r, texture2D(tHh, uvM(q, uH)).r, w); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
vec3 sw = wSc(); float s0 = sc(vRp, sw), sdw = smoothstep(.18, .5, abs(normalize(vRn).x)); vec2 pq = pc(vRp), pw = pq + (1. - sdw) * vec2(sin(vRp.x * 13. + vRp.z * 3.) * 4. + sin(vRp.x * 31. - vRp.z * 7.) * 1.6, 0.); float mb = (1. - sdw) * 3.6; float hd0 = hw(pq); vec3 mc = mix(texture2D(tBc, uvM(pw, uB), mb).rgb, texture2D(tHc, uvM(pq, uH), mb * .7).rgb, hd0); mc = mix(mc, vec3(.33, .3, .27), uClay); diffuseColor.rgb = diffuse * mc * mix(mix(.72, 1.08, s0), mix(.93, 1.03, s0), sdw * (1. - .5 * hd0));
vec3 dy0 = vFt > .02 ? dyn(vRp) : vec3(0.); diffuseColor.rgb *= 1. - .3 * min(dy0.z, 1.3);
float ld = pq.y - lipF(pq.x) - .5, jx = abs(vRp.x) / uU, jw0 = jwF(pq.x), mo = step(775., pq.x) * step(pq.x, 847.) * max(smoothstep(2.1, 1.5, abs(ld)) * step(790., pq.x) * step(.4, abs(normalize(vRn).y)), smoothstep(jw0 - 3., jw0 - 3.8, jx) * step(-10., ld) * step(ld, 6.) * step(pq.x, ld > 1.5 ? 834. : 843.));
vec3 mcol = mix(vec3(.05, .008, .008), vec3(.36, .13, .11), smoothstep(778., 826., pq.x) * (.55 + .45 * smoothstep(jw0 - 11., jw0 - 3., jx))); diffuseColor.rgb = mix(diffuseColor.rgb, mcol, mo * (1. - uClay));`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nfloat h0 = hH(vRp, hd0); roughnessFactor = mix(.82, .56, clamp((h0 - .35) * 3., 0., 1.));')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{ vec3 px = dFdx(vRp), py = dFdy(vRp), a = dFdx(-vViewPosition), b = dFdy(-vViewPosition); float fade = 1. - smoothstep(.2, .75, max(length(px), length(py)) * uSc.x * 20.); vec2 dH = vec2(sc(vRp + px, sw) - s0, sc(vRp + py, sw) - s0) * uSc.y * fade * mix(1., .22 * (1. - .4 * hd0), sdw) + vec2(hH(vRp + px, hd0) - h0, hH(vRp + py, hd0) - h0) * uBp * sdw * (1. - .7 * min(dy0.y, 1.)) * (1. - mo); if (vFt > .02) dH += vec2(dyn(vRp + px).x - dy0.x, dyn(vRp + py).x - dy0.x) * uU * sdw * (1. - mo); vec3 r1 = cross(b, normal), r2 = cross(normal, a); float det = dot(a, r1) * faceDirection; normal = normalize(abs(det) * normal - sign(det) * (dH.x * r1 + dH.y * r2)); }`); };
  return m;
}
export function skinMat(id, dir) {
  if (PAL[id].side) return sideMat(id, dir);
  const c = PAL[id], m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .74 });
  m.onBeforeCompile = s => { s.uniforms.tSc = { value: scales() }; s.uniforms.uSc = { value: new THREE.Vector2(1 / c.tile, c.bump) };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRp, vRn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRp = position; vRn = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vRp, vRn; uniform sampler2D tSc; uniform vec2 uSc; vec3 wSc() { vec3 w = pow(abs(normalize(vRn)), vec3(5.)); return w / (w.x + w.y + w.z); }
vec2 sc(vec3 p, vec3 w) { p *= uSc.x; return texture2D(tSc, p.zy).rg * w.x + texture2D(tSc, p.xz + .37).rg * w.y + texture2D(tSc, p.xy + .71).rg * w.z; }`)
      .replace('#include <color_fragment>', '#include <color_fragment>\nvec3 sw = wSc(); vec2 s0 = sc(vRp, sw); diffuseColor.rgb *= mix(.62, 1.13, s0.x) * mix(.88, 1.12, s0.y);')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(.92, .6, s0.x);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{ vec3 px = dFdx(vRp), py = dFdy(vRp), a = dFdx(-vViewPosition), b = dFdy(-vViewPosition); float fade = 1. - smoothstep(.2, .75, max(length(px), length(py)) * uSc.x * 20.); vec2 dH = vec2(sc(vRp + px, sw).x - s0.x, sc(vRp + py, sw).x - s0.x) * uSc.y * fade; vec3 r1 = cross(b, normal), r2 = cross(normal, a); float det = dot(a, r1) * faceDirection; normal = normalize(abs(det) * normal - sign(det) * (dH.x * r1 + dH.y * r2)); }`); };
  return m;
}
