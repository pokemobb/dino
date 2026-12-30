// ผิวสัตว์เลื้อยคลานละเอียด: เกล็ดซ้อนทีละแผ่น ร่อง สัน รอยย่น คำนวณครั้งเดียวเป็นลายต่อเนื่อง แล้ววางตามผิวจริง (ขยับตามกล้ามเนื้อ ไม่ไหล)
import * as THREE from 'three';
let TEX = null;
const N = 512, wrap = (v, n) => ((v % n) + n) % n;
function build() {
  if (TEX) return TEX; let sd = 77; const rn = () => (sd = sd * 16807 % 2147483647) / 2147483647, G = 16, C = [], H = new Float32Array(N * N), I = new Float32Array(N * N);
  for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) C.push([(i + (j % 2 ? .5 : 0) + (rn() - .5) * .34) / G, (j + .5 + (rn() - .5) * .28) / G, rn() ** 2.2 * .30, rn(), (rn() - .5) * .5]);
  const grid = (n) => { const a = new Float32Array(n * n).map(rn); return (x, y) => { x *= n; y *= n; const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, s = f * f * (3 - 2 * f), t = g * g * (3 - 2 * g), q = (u, v) => a[wrap(v, n) * n + wrap(u, n)]; return (q(i, j) * (1 - s) + q(i + 1, j) * s) * (1 - t) + (q(i, j + 1) * (1 - s) + q(i + 1, j + 1) * s) * t; }; }, n1 = grid(9), n2 = grid(40), n3 = grid(110), n4 = grid(5);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let u = x / N, v = y / N; const wu = u + (n1(u, v) - .5) * .022 + (n2(u, v) - .5) * .006, wv = v + (n1(v, u) - .5) * .022 + (n2(v, u) - .5) * .006; let a = 9, b = 9, m = null, mu = 0, mv = 0; const gj = Math.floor(wv * G), gi = Math.floor(wu * G);
    for (let q = -2; q <= 2; q++) for (let p = -2; p <= 2; p++) { const c = C[wrap(gj + q, G) * G + wrap(gi + p, G)]; let du = wu - c[0], dv = wv - c[1]; du -= Math.round(du); dv -= Math.round(dv); du *= G; dv *= G; const r = du + dv * c[4] * .5, s = dv - du * c[4] * .3, d = Math.hypot(r * .74, s * 1.14) - c[2]; if (d < a) { b = a; a = d; m = c; mu = r; mv = s; } else if (d < b) b = d; }
    const e = b - a, t = Math.min(1, e / .52), dome = 1 - (1 - t) ** 2.8, ramp = .60 + .46 * Math.max(-1, Math.min(1, mu * 1.25)), keel = .10 * Math.exp(-((mv / .10) ** 2)) * t, fine = (n2(u, v) - .5) * .10 + (n3(u, v) - .5) * .10, wr = Math.max(0, .5 - Math.abs(n1(u * 1, v * 2) - .5) * 9) * .12;
    H[y * N + x] = Math.max(0, dome * ramp + keel + fine * (.4 + .6 * t) - wr); I[y * N + x] = .62 * m[3] + .38 * n4(u, v);
  }
  const D = new Uint8Array(N * N * 4), K = 7.5; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const h = (p, q) => H[wrap(y + q, N) * N + wrap(x + p, N)], dx = (h(1, 0) - h(-1, 0)) * K * .5, dy = (h(0, 1) - h(0, -1)) * K * .5, l = 1 / Math.hypot(dx, dy, 1), i = (y * N + x) * 4; D[i] = 127.5 - dx * l * 127; D[i + 1] = 127.5 - dy * l * 127; D[i + 2] = 255 * Math.min(1, h(0, 0)); D[i + 3] = 255 * I[y * N + x]; }
  TEX = new THREE.DataTexture(D, N, N, THREE.RGBAFormat); TEX.wrapS = TEX.wrapT = THREE.RepeatWrapping; TEX.magFilter = THREE.LinearFilter; TEX.minFilter = THREE.LinearMipmapLinearFilter; TEX.generateMipmaps = true; TEX.anisotropy = 8; TEX.needsUpdate = true; return TEX;
}
// ลายเขา เล็บ กระดูก: เส้นใยยาวไม่เท่ากัน รอยขูด หลุมเล็ก
let BTX = null;
function buildBone() {
  if (BTX) return BTX; let sd = 431; const M = 256, rn = () => (sd = sd * 16807 % 2147483647) / 2147483647, g = (a, b) => { const t = new Float32Array(a * b).map(rn), s = f => f * f * (3 - 2 * f); return (x, y) => { x *= a; y *= b; const i = Math.floor(x), j = Math.floor(y), f = s(x - i), k = s(y - j), q = (u, v) => t[wrap(v, b) * a + wrap(u, a)]; return (q(i, j) * (1 - f) + q(i + 1, j) * f) * (1 - k) + (q(i, j + 1) * (1 - f) + q(i + 1, j + 1) * f) * k; }; }, a = g(4, 22), b = g(7, 60), c = g(11, 120), d = g(5, 5), e = g(48, 60), H = new Float32Array(M * M), D = new Uint8Array(M * M * 4);
  for (let y = 0; y < M; y++) for (let x = 0; x < M; x++) { const u = x / M, w = (d(u, y / M) - .5) * .05, v = y / M + w; H[y * M + x] = a(u, v) * .45 + b(u, v) * .33 + c(u, v) * .22; }
  for (let y = 0; y < M; y++) for (let x = 0; x < M; x++) { const h = (p, q) => H[wrap(y + q, M) * M + wrap(x + p, M)], dx = (h(1, 0) - h(-1, 0)) * 4, dy = (h(0, 1) - h(0, -1)) * 4, l = 1 / Math.hypot(dx, dy, 1), i = (y * M + x) * 4, u = x / M, v = y / M; D[i] = 127.5 - dx * l * 127; D[i + 1] = 127.5 - dy * l * 127; D[i + 2] = 255 * h(0, 0); D[i + 3] = 255 * Math.min(1, Math.max(0, .5 + (d(u, v) - .5) * 1.3 + (e(u, v) - .5) * .5)); }
  BTX = new THREE.DataTexture(D, M, M, THREE.RGBAFormat); BTX.wrapS = BTX.wrapT = THREE.RepeatWrapping; BTX.magFilter = THREE.LinearFilter; BTX.minFilter = THREE.LinearMipmapLinearFilter; BTX.generateMipmaps = true; BTX.anisotropy = 8; BTX.needsUpdate = true; return BTX;
}
export const DET = { big: 1.15, size: .56, fine: .235, pore: .22, mottle: .30, bump: .95, boneBump: .55, dark: .62, vary: .34, gloss: 1, frost: .10 };
export function scaleSkin(mat, { k = 1, fine = 0 } = {}) {
  const U = { tDet: { value: build() }, tBone: { value: buildBone() }, dA: { value: new THREE.Vector4() }, dB: { value: new THREE.Vector4() }, dC: { value: new THREE.Vector3() }, uBr: { value: 0 } }; mat.userData.det = U; mat.userData.breath = U.uBr; mat.userData.tune = () => { U.dA.value.set(1 / DET.size, 1 / DET.fine, DET.bump, DET.boneBump); U.dC.value.set(1 / DET.big, DET.pore, DET.mottle); U.dB.value.set(DET.dark, DET.vary, DET.gloss, DET.frost); }; mat.userData.tune();
  mat.onBeforeCompile = q => {
    Object.assign(q.uniforms, U);
    q.vertexShader = 'attribute float aSm, aMo; uniform float uBr; varying float vSm, vMo; varying vec3 vBp, vBn;\n' + q.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vSm = aSm; vMo = aMo; vBp = position * ' + k.toFixed(2) + '; vBn = normal;' + (fine ? '' : ' { float bz = position.z, bk = smoothstep(-1.15, -.45, bz) * (1. - smoothstep(.15, .75, bz)) * (1. - smoothstep(.42, .62, abs(position.x))) * smoothstep(.62, .85, position.y), th = smoothstep(.75, 1., bz) * (1. - smoothstep(1.3, 1.5, bz)) * smoothstep(0., .6, -normal.y) * (1. - smoothstep(.25, .4, abs(position.x))); transformed += (vec3(position.x * 1.5, (position.y - 1.3) * .7, 0.) * bk * .085 + vec3(0., -.018, 0.) * th) * uBr; }'));
    q.fragmentShader = `varying float vSm, vMo; float dTC, dWr; varying vec3 vBp, vBn; uniform sampler2D tDet, tBone; uniform vec4 dA, dB; uniform vec3 dC; vec4 dX, dY, dZ, dGr; vec3 dW; float dBone, dFlesh, dSkin, dMix, dS1, dS2, dBl; vec2 dPo; vec4 dAll;
      // อ่านเฉพาะด้านและขนาดเกล็ดที่มีน้ำหนักจริง ส่วนใหญ่เหลืออ่าน 1–2 ครั้งต่อจุดแทน 6
      vec4 dGet(vec2 p, vec2 gx, vec2 gy, float w){ if (w <= 0.) return vec4(.5, .5, .5, .5); vec4 a = vec4(0.), b = vec4(0.); if (dMix < 1.) a = textureGrad(tDet, p * dS1, gx * dS1, gy * dS1); if (dMix > 0.) b = textureGrad(tDet, p * dS2 + .37, gx * dS2, gy * dS2); return mix(a, b, dMix); }\n` + q.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        { vec3 c = diffuseColor.rgb; float mx = max(c.r, .002); dFlesh = (1. - smoothstep(.20, .34, c.g / mx)) * smoothstep(.10, .22, c.r); dBone = smoothstep(.62, .80, c.g / mx) * smoothstep(.10, .34, (c.r - c.b) / mx) * smoothstep(.02, .07, c.r); dTC = step(.05, abs(vSm)); dBone *= 1. - dTC; dFlesh = max(dFlesh, smoothstep(.12, .22, c.r) * (1. - smoothstep(.48, .64, c.g / mx)) * step(c.g, c.b) * step(1.2, vBp.z) * step(vBp.y, 1.15)) * (1. - dTC); dBone *= 1. - dFlesh; dSkin = (1. - dBone) * (1. - dFlesh * .96) * (1. - dTC);
          dW = pow(abs(normalize(vBn)), vec3(5.)); dW /= dW.x + dW.y + dW.z; dW = max(dW - .04, 0.); dW /= dW.x + dW.y + dW.z; vec3 qx = dFdx(vBp), qy = dFdy(vBp);
          // ตัวส่วนนอกและหลังเกล็ดใหญ่ หัว ท้อง คอ และด้านในข้อเกล็ดเล็ก
          float hd = smoothstep(1.35, 1.75, vBp.z), up = smoothstep(-.35, .45, normalize(vBn).y); vec4 mac = texture2D(tDet, vBp.zy * .35 + vBp.x * .21); // ไล่สามขนาด: หลัง คอบน ไหล่ เกล็ดใหญ่ → ข้างตัวกลาง → หน้า ท้อง ขาหนีบเล็ก
          float lv = clamp(.52 + 1.05 * hd + .85 * (1. - up) - .55 * smoothstep(.45, .95, normalize(vBn).y) + (mac.a - .5) * .9, 0., 2.); ${fine ? 'lv = 2.; hd = 1.;' : ''} float two = step(1., lv); dS1 = mix(dC.x, dA.x, two); dS2 = mix(dA.x, dA.y, two); dMix = smoothstep(.36, .64, lv - two);
          dX = dGet(-vBp.zy, -qx.zy, -qy.zy, dW.x * dSkin); dY = dGet(-vBp.zx, -qx.zx, -qy.zx, dW.y * dSkin); dZ = dGet(vBp.yx, qx.yx, qy.yx, dW.z * dSkin);
          // ใต้คอ อก ท้อง: แผ่นกว้างเรียงเป็นแถวขวางตัว
          dBl = smoothstep(.30, .62, -normalize(vBn).y) * (1. - smoothstep(.20, .34, abs(vBp.x))) * (1. - hd) * dSkin; if (dBl > 0.) { vec2 k = vec2(dC.x * .95, dC.x * .34); vec4 pl = textureGrad(tDet, -vBp.zx * k, -qx.zx * k, -qy.zx * k); pl.y = .5 + (pl.y - .5) * .4; dX = mix(dX, vec4(.5, .5, pl.ba), dBl * .85); dY = mix(dY, pl, dBl); dZ = mix(dZ, vec4(.5, .5, pl.ba), dBl * .85); }
          dAll = dX * dW.x + dY * dW.y + dZ * dW.z;
          { vec3 aw = dW; vec2 q0 = aw.x > aw.y && aw.x > aw.z ? vBp.zy : aw.y > aw.z ? vBp.zx : vBp.yx, g1 = aw.x > aw.y && aw.x > aw.z ? qx.zy : aw.y > aw.z ? qx.zx : qx.yx, g2 = aw.x > aw.y && aw.x > aw.z ? qy.zy : aw.y > aw.z ? qy.zx : qy.yx; vec4 po = textureGrad(tDet, q0.yx * 13., g1.yx * 13., g2.yx * 13.); dPo = vec2(po.b, po.a); }
          float h = dAll.b, id = dAll.a - .5, cr = smoothstep(.02, .50, h);
          vec3 sk = c * mix(1. - dB.x, 1.24, cr) * (1. + id * dB.y * 2.); sk = mix(sk, sk * vec3(1.16, .98, .86), smoothstep(.05, .45, id)); { // ด่างใหญ่ไม่เท่ากันทั้งตัว + คราบอุ่นในร่อง แบบลงสีทีละชั้น
            float m1 = texture2D(tBone, vBp.zy * .23 + vBp.x * .17).a, m2 = texture2D(tBone, vBp.xz * .61 + vBp.y * .4 + .3).a; float m = smoothstep(.22, .78, m1 * .62 + m2 * .38); sk *= mix(1. - dC.z, 1. + dC.z * .75, m); sk = mix(sk, sk * vec3(.88, .99, 1.16), dC.z * 1.5 * (1. - m)); sk = mix(sk, sk * vec3(1.22, 1.0, .84), dC.z * 1.4 * (1. - cr)); }
          sk *= mix(1. - dC.y * 1.6, 1. + dC.y * .5, smoothstep(.1, .8, dPo.x)); sk += vec3(.030, .029, .034) * smoothstep(.62, .98, h) * (1. - dFlesh);
          dGr = vec4(.5); if (dBone > 0.) dGr = textureGrad(tBone, vec2(vBp.z * .8 + vBp.y * .3, (vBp.x + vBp.y) * 1.3), vec2(qx.z * .8 + qx.y * .3, (qx.x + qx.y) * 1.3), vec2(qy.z * .8 + qy.y * .3, (qy.x + qy.y) * 1.3)); vec3 bn = c * mix(.52, 1.14, smoothstep(.28, .66, dGr.b)) * mix(vec3(.84, .80, .75), vec3(1.04), smoothstep(.2, .7, dGr.a));
          diffuseColor.rgb = mix(mix(c, sk, dSkin), bn, dBone);
          // ฟัน เล็บ: เรียบ ไม่มีลาย ไล่สีจากโคนถึงปลาย (ฟันมีคราบแค่โคน เล็บเข้มที่โคน)
          if (dTC > .5) { float tt = abs(vSm), cl = texture2D(tBone, vBp.zy * .5).a - .5; dWr = texture2D(tBone, vBp.xz * 2.3 + vBp.y).a; float sp = texture2D(tBone, vBp.zx * 6. + vBp.y * 3.).a; diffuseColor.rgb = vSm > 0. ? mix(vec3(.15, .085, .045), vec3(.50, .425, .305), smoothstep(.10, .62, tt + cl * .25)) * mix(.80, 1.08, dWr) : mix(vec3(.020, .016, .015), vec3(.20, .155, .105), smoothstep(.30, 1.1, tt + cl * .30)) * mix(.68, 1.18, dWr);
            // รอยสึกจุดเล็ก ๆ และปลายหม่นจากดิน (จาง ไม่เป็นเส้น)
            diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * .62 + vec3(.020, .017, .014), smoothstep(.55, .85, sp) * .55 * smoothstep(.25, .8, tt)); } diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.42, .47, .53), dB.w * dSkin * smoothstep(.55, .95, normalize(vBn).y) * smoothstep(.45, .9, h) * (.5 + mac.b)); }`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        { float h = dAll.b, id = dAll.a; float s = mix(.96, mix(.40, .66, id), smoothstep(.10, .62, h)) + (.5 - dPo.x) * dC.y * 1.2; float o = mix(.62, .38, smoothstep(.25, .75, dGr.b)); roughnessFactor = clamp(mix(mix(o, s, dSkin), .34, dFlesh * .8), .22, 1.); roughnessFactor = mix(.72, roughnessFactor, dB.z); if (dTC > .5) roughnessFactor = vSm > 0. ? mix(.62, .40, smoothstep(.1, .5, vSm)) + (dWr - .5) * .16 : mix(.50, .68, smoothstep(.4, 1., -vSm)) + (dWr - .5) * .22; float fw = length(fwidth(vBn)); roughnessFactor = clamp(roughnessFactor + min(.35, fw * .9), .22, 1.); }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { normal = normalize(mix(normal, nonPerturbedNormal, dTC * .92)); float k = dA.z * dSkin; vec3 e = -vViewPosition; vec2 a = (dX.xy * 2. - 1.), b = (dY.xy * 2. - 1.), c = (dZ.xy * 2. - 1.);
          // แปลงความเอียงของเกล็ดจากพิกัดตัวไปพิกัดภาพ ด้วยอนุพันธ์ของตำแหน่งจริง จึงถูกทุกท่า
          vec3 g = vec3(0., -a.y, -a.x) * dW.x + vec3(-b.y, 0., -b.x) * dW.y + vec3(c.y, c.x, 0.) * dW.z; g *= k / ${k.toFixed(2)}; g += vec3(1., 1., 0.) * (dGr.y * 2. - 1.) * -dA.w * dBone;
          vec3 px = dFdx(e), py = dFdy(e), bx = dFdx(vBp), by = dFdy(vBp); vec3 r1 = cross(py, normal), r2 = cross(normal, px); float dt = dot(px, r1); vec3 gr2 = (r1 * dot(g, bx) + r2 * dot(g, by)) / (abs(dt) + 1e-9) * sign(dt); gr2 *= min(1., 1.6 / (length(gr2) + 1e-6)); if (!(dot(gr2, gr2) < 4.)) gr2 = vec3(0.); normal = normalize(normal + gr2); }`);
  };
  mat.customProgramCacheKey = () => 'scaleSkin15' + k + fine; return mat;
}
// น้ำแข็งใส: มองทะลุตรงกลาง ขอบเข้มสะท้อนแสง ข้างในมีรอยร้าวกับฝ้าลึกหลายชั้น โคนขุ่นและทึบ (ไม่วาดฉากซ้ำแบบแก้วจริง จึงเบาพอสำหรับโทรศัพท์)
export const ICE = { clear: .30, crack: 1, haze: .55, depth: .16 };
export function clearIce(mat) {
  Object.assign(mat, { transparent: true, depthWrite: true, side: THREE.DoubleSide, forceSinglePass: false }); const U = { tDet: { value: build() }, tBone: { value: buildBone() }, iA: { value: new THREE.Vector4() } }; mat.userData.tune = () => U.iA.value.set(ICE.clear, ICE.crack, ICE.haze, ICE.depth); mat.userData.tune();
  mat.onBeforeCompile = q => {
    Object.assign(q.uniforms, U);
    q.vertexShader = 'varying float vRt; varying vec3 vBp, vBn;\n' + q.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vRt = uv.x; vBp = position; vBn = normal;');
    q.fragmentShader = `varying float vRt; varying vec3 vBp, vBn; uniform sampler2D tDet, tBone; uniform vec4 iA;
      vec2 iP(vec3 p){ return vec2(p.x * .83 + p.z * .56, p.y + p.x * .31 - p.z * .22); } vec2 iQ(vec3 p){ return vec2(p.z * .91 - p.y * .42, p.x * .77 + p.y * .64); }\n` + q.fragmentShader
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n float rk = smoothstep(.15, 1., vRt), fz = texture2D(tBone, iP(vBp) * 1.9).a; roughnessFactor = mix(mix(.04, .20, smoothstep(.45, .8, fz)), .75, rk);')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        { vec3 e = -vViewPosition, v = normalize(vViewPosition), px = dFdx(e), py = dFdy(e), bx = dFdx(vBp), by = dFdy(vBp), bn = normalize(vBn) * (gl_FrontFacing ? 1. : -1.); float nv = clamp(abs(dot(v, normal)), 0., 1.);
          // ทิศมองในพิกัดตัว แล้วหักเหเข้าเนื้อน้ำแข็ง
          vec3 vt = v - normal * dot(v, normal), r1 = cross(py, normal), r2 = cross(normal, px); float dt = dot(px, r1); vec3 tb = (bx * dot(vt, r1) + by * dot(vt, r2)) / (abs(dt) + 1e-9) * sign(dt); vec3 d = normalize(-tb * .76 - bn * sqrt(1. - .58 * (1. - nv * nv)));
          float ck = 0., hz = 0.; for (int i = 0; i < 3; i++) { float s = iA.w * (.12 + .44 * float(i)); vec3 p = vBp + d * s; float f = 1. - .27 * float(i); ck += f * (1. - smoothstep(.0, .16, texture2D(tDet, (i == 1 ? iQ(p) : iP(p)) * .42 + .21 * float(i)).b)); hz += f * smoothstep(.46, .82, texture2D(tBone, (i == 1 ? iP(p) : iQ(p)) * 1.35 + .4 * float(i)).a); }
          ck = min(ck * .75, 1.) * iA.y; hz = min(hz * .5, 1.) * iA.z; float fr = pow(1. - nv, 3.); 
          vec3 body = mix(vec3(.09, .36, .56), vec3(.48, .80, .94), .25 + .45 * fr); body = mix(body, vec3(.74, .92, 1.), clamp(ck * .75 + hz * .6, 0., 1.)); body = mix(body, vec3(.030, .050, .075), rk * .85);
          float a = iA.x + .50 * fr + .42 * ck + .34 * hz; a = mix(a, 1., smoothstep(.12, .75, vRt)); diffuseColor = vec4(body, clamp(a, 0., 1.)); totalEmissiveRadiance *= (.35 + 1.1 * ck + .5 * fr) * (1. - .85 * rk); }`)
      .replace('#include <opaque_fragment>', `{ float g = dot(reflectedLight.directSpecular + reflectedLight.indirectSpecular, vec3(.33)); diffuseColor.a = clamp(diffuseColor.a + g * .9, 0., 1.); }\n#include <opaque_fragment>`);
  };
  mat.customProgramCacheKey = () => 'clearIce2'; return mat;
}

// ลูกตาจริง: ม่านตาเป็นแผ่นเว้าจมหลังกระจกตาใส (หักเหตามมุมมอง) เส้นใยหลายชั้น ขอบเข้ม แสงตกด้านล่างม่านตา เรืองเฉพาะตอนชาร์จ
function irisTex() {
  const N = 1024, q = document.createElement('canvas'); q.width = q.height = N; const c = q.getContext('2d'), R = 490, O = N / 2, T = Math.PI * 2; let sd = 5077; const rn = () => (sd = sd * 16807 % 2147483647) / 2147483647, at = (a, r) => [O + Math.cos(a) * r, O + Math.sin(a) * r];
  const g = c.createRadialGradient(O, O, 0, O, O, R); [[0, '#6b6547'], [.20, '#77754f'], [.34, '#5d7a75'], [.52, '#35606d'], [.72, '#1d3f4e'], [.88, '#0d1f29'], [1, '#04080b']].forEach(([a, b]) => g.addColorStop(a, b)); c.fillStyle = g; c.fillRect(0, 0, N, N);
  // ความเข้มไม่เท่ากันรอบวง
  c.filter = 'blur(26px)'; for (let i = 0; i < 46; i++) { const [x, y] = at(rn() * T, R * (.25 + .65 * rn())); c.fillStyle = rn() > .5 ? `rgba(3,12,18,${.14 + .26 * rn()})` : `rgba(${120 + 50 * rn() | 0},${135 + 30 * rn() | 0},${96 + 50 * rn() | 0},${.05 + .13 * rn()})`; c.beginPath(); c.ellipse(x, y, 30 + 60 * rn(), 18 + 34 * rn(), rn() * T, 0, T); c.fill(); } c.filter = 'none';
  const fib = (n, r0, r1, w, col) => { for (let i = 0; i < n; i++) { let a = rn() * T, u = R * (r0 + .16 * rn()), e = R * (r1 - .22 * rn()), dr = (rn() - .5) * .05; c.strokeStyle = col(); c.lineWidth = w * (.5 + rn()); c.beginPath(); c.moveTo(...at(a, u)); while (u < e) { u += 16; dr += (rn() - .5) * .022; dr *= .86; a += dr * .5; c.lineTo(...at(a, u)); } c.stroke(); } };
  fib(700, .16, .98, 2.6, () => `rgba(4,14,20,${.10 + .22 * rn()})`); fib(520, .18, .86, 1.7, () => `rgba(${120 + 60 * rn() | 0},${150 + 40 * rn() | 0},${140 + 40 * rn() | 0},${.07 + .17 * rn()})`); fib(260, .14, .52, 1.6, () => `rgba(${176 + 40 * rn() | 0},${158 + 30 * rn() | 0},96,${.08 + .20 * rn()})`); fib(170, .30, .95, 1.1, () => `rgba(196,218,214,${.05 + .15 * rn()})`);
  // หลุมเข้มรูปหยดน้ำระหว่างเส้นใย
  for (let i = 0; i < 130; i++) { const a = rn() * T, r = R * (.34 + .5 * rn()), [x, y] = at(a, r), l = 9 + 24 * rn(), h = c.createRadialGradient(0, 0, 0, 0, 0, 1); h.addColorStop(0, `rgba(2,7,10,${.28 + .34 * rn()})`); h.addColorStop(1, 'rgba(2,7,10,0)'); c.save(); c.translate(x, y); c.rotate(a); c.scale(l, l * .30); c.fillStyle = h; c.fillRect(-1, -1, 2, 2); c.restore(); }
  // วงหยักรอบรูม่านตาแนวตั้งและเม็ดสี
  for (let i = 0; i < 420; i++) { const [x, y] = at(rn() * T, R * (.2 + .72 * rn())); c.fillStyle = rn() > .4 ? `rgba(8,16,18,${.2 + .4 * rn()})` : `rgba(190,176,120,${.10 + .22 * rn()})`; c.beginPath(); c.arc(x, y, .8 + 2 * rn(), 0, T); c.fill(); }
  const t = new THREE.CanvasTexture(q); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
export function eyeMat(R, pu) {
  const m = new THREE.MeshPhysicalMaterial({ color: '#fff', emissive: '#fff', emissiveIntensity: .1, roughness: .62, clearcoat: 1, clearcoatRoughness: .03, envMapIntensity: 2.1 }), U = { tI: { value: irisTex() }, tBone: { value: buildBone() }, pu, eR: { value: R }, dGl: { value: new THREE.Vector2(.13, .29) } }; m.userData.gl = U.dGl;
  m.onBeforeCompile = q => {
    Object.assign(q.uniforms, U);
    q.vertexShader = 'varying vec3 vO, vC, vAx, vAy; uniform float eR;\n' + q.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vO = position / eR; vC = (inverse(modelMatrix) * vec4(cameraPosition, 1.)).xyz / eR - vO; vAx = normalize(normalMatrix * vec3(0., 0., 1.)); vAy = normalize(normalMatrix * vec3(0., 1., 0.));');
    q.fragmentShader = `varying vec3 vO, vC, vAx, vAy; uniform sampler2D tI, tBone; uniform vec2 dGl; uniform float pu; vec3 eEm;\n` + q.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        { const float SA = .77; vec3 n = normalize(vO), v = normalize(vC), d = refract(-v, n, .746); float rr = length(n.xy) / SA; vec2 w = n.xy / SA;
          if (n.z > .3) { float s = max(0., n.z - .50) / max(-d.z, .12); w = (n + d * min(s, .75)).xy / SA; }
          float r = length(w); vec3 ir = texture2D(tI, .5 + w * .478).rgb;
          float ey = w.y / .84, eh = pu * pow(max(0., 1. - ey * ey), .72), wob = (texture2D(tBone, vec2(w.y * .7, .3)).a - .5) * .035 * step(.02, eh), dx = abs(w.x + wob * .4) - eh - wob * .5, pm = (1. - smoothstep(-.012, .030, dx)) * step(abs(ey), 1.);
          ir *= mix(1., 1.7, smoothstep(.20, .02, dx) * (1. - r)); ir *= mix(.62, .22, smoothstep(-.55, .60, w.y)) * (1. - .72 * smoothstep(.60, 1., r));
          vec4 b = texture2D(tBone, n.xy * vec2(.9, .5) + .2); vec3 sc = mix(vec3(.040, .022, .020), vec3(.095, .050, .040), b.a) * mix(.7, 1.15, b.b); float lim = smoothstep(.90, 1.05, max(rr, r * .96));
          diffuseColor.rgb = mix(mix(ir, vec3(.0012, .0016, .002), pm), sc, lim); eEm = ir * 2.6 * (1. - pm) * (1. - lim) * (.35 + 1.3 * smoothstep(.45, .0, dx)); }`)
      .replace('#include <emissivemap_fragment>', `totalEmissiveRadiance *= eEm; { // แววชื้น: เงาท้องฟ้าขอบคมหนึ่งดวงกับแสงสะท้อนจาง ๆ ด้านล่าง
        vec3 v = normalize(vViewPosition), n = normalize(vNormal), sx = cross(vAy, vAx), h = normalize(vAx + v * .16 - vAy * dGl.y + sx * dGl.x), h2 = normalize(vAx + v * .30 - vAy * .20 - sx * .22); float a = dot(n, h), b = dot(n, h2); totalEmissiveRadiance += vec3(3.4, 3.7, 3.9) * smoothstep(.9984, .9997, a + (texture2D(tBone, vO.xy * 3.).a - .5) * .0014) + vec3(.010, .014, .018) * smoothstep(.92, 1., a) + vec3(.022, .025, .028) * smoothstep(.975, .995, b); }`);
  };
  m.customProgramCacheKey = () => 'eye10'; return m;
}
