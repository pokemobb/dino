// ดินนุ่ม: แผนที่ความยุบรอบคอก (R = ยุบลึก, G = ขอบดินที่ถูกดันขึ้น) ประทับโดยเท้า ตัว และหาง แล้วค่อย ๆ คืนตัว
import * as THREE from 'three';
const S = 8.6, H = S / 2;
// ลอนดินอบไว้ล่วงหน้า (ปูซ้ำทุก 10 ม.): RG = ความลาด
function lumps() {
  const N = 1024, h = new Float32Array(N * N);
  for (const [c, a] of [[20, .024], [48, .012], [120, .0045]]) { const r = Float32Array.from({ length: c * c }, Math.random), ix = [], fx = []; for (let i = 0; i < N; i++) { const u = i / N * c, k = Math.floor(u), f = u - k; ix.push(k); fx.push(f * f * (3 - 2 * f)); }
    for (let j = 0; j < N; j++) { const y0 = ix[j] * c, y1 = (ix[j] + 1) % c * c, v = fx[j]; for (let i = 0; i < N; i++) { const x0 = ix[i], x1 = (x0 + 1) % c, u = fx[i], p = r[y0 + x0], q = r[y1 + x0]; h[j * N + i] += a * ((p + (r[y0 + x1] - p) * u) * (1 - v) + (q + (r[y1 + x1] - q) * u) * v); } } }
  const d = new Uint8Array(N * N * 4), k = N / 20 * 2, m = N - 1; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const o = (j * N + i) * 4; d[o] = 127.5 + 127.5 * Math.max(-1, Math.min(1, (h[j * N + (i + 1 & m)] - h[j * N + (i - 1 & m)]) * k)); d[o + 1] = 127.5 + 127.5 * Math.max(-1, Math.min(1, (h[(j + 1 & m) * N + i] - h[(j - 1 & m) * N + i]) * k)); d[o + 3] = 255; }
  const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
export function createSoft(R) {
  const rt = new THREE.WebGLRenderTarget(1024, 1024, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false });
  const uniforms = { tU: { value: lumps() }, tG: { value: rt.texture }, uT: { value: [0, 1, 2].map(() => new THREE.Vector4(0, 0, 1, 0)) } };
  const glsl = `uniform sampler2D tG; vec2 dent(vec2 w){ vec2 e=step(abs(w),vec2(${(H - .06).toFixed(2)})); return texture2D(tG,w/${S.toFixed(2)}+.5).rg*e.x*e.y; }
    float sinkY(vec2 w){ vec2 d=dent(w); return d.g*.050*(1.-d.r)-d.r*.098; }`;
  // ของที่วางบนดินยุบตามไปด้วย
  const ride = m => { const old = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { old?.call(m, s, r); s.uniforms.tG = uniforms.tG; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + glsl).replace('#include <project_vertex>', '#include <project_vertex>\n{ mvPosition.xyz+=(viewMatrix*vec4(0.,sinkY(instanceMatrix[3].xz),0.,0.)).xyz; gl_Position=projectionMatrix*mvPosition; }'); }; return m; };
  // แม่พิมพ์เท้า: แดง = ร่อง เขียว = ขอบ
  const cv = document.createElement('canvas'); cv.width = 192; cv.height = 240; const x = cv.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 192, 240); x.globalCompositeOperation = 'lighter';
  const toe = (X, Y, a, L, w, g) => { x.save(); x.translate(X, Y); x.rotate(a); x.beginPath(); x.moveTo(-w - g, 14); x.quadraticCurveTo(-w * 1.35 - g, -L * .5, -w * .5 - g, -L * .84); x.quadraticCurveTo(0, -L * 1.16 - g, w * .5 + g, -L * .84); x.quadraticCurveTo(w * 1.35 + g, -L * .5, w + g, 14); x.closePath(); x.fill(); x.restore(); };
  const foot = g => { toe(96, 122, 0, 62, 17, g); toe(74, 126, -.42, 56, 16, g); toe(118, 126, .42, 56, 16, g); x.beginPath(); x.ellipse(96, 148, 41 + g, 42 + g, 0, 0, 7); x.fill(); };
  x.filter = 'blur(9px)'; x.fillStyle = 'rgb(0,210,0)'; foot(17); x.filter = 'blur(6px)'; x.fillStyle = 'rgb(150,0,0)'; foot(1); x.filter = 'blur(8px)'; x.fillStyle = 'rgb(105,0,0)'; foot(-7);
  const tf = new THREE.CanvasTexture(cv), cb = document.createElement('canvas'); cb.width = cb.height = 128; { const y = cb.getContext('2d'), im = y.createImageData(128, 128); for (let j = 0; j < 128; j++) for (let i = 0; i < 128; i++) { const r = Math.hypot(i - 63.5, j - 63.5) / 63.5, s = (a, b, v) => { const k = Math.min(1, Math.max(0, (v - a) / (b - a))); return k * k * (3 - 2 * k); }, o = (j * 128 + i) * 4; im.data[o] = 255 * (1 - s(.12, .74, r)); im.data[o + 1] = 190 * s(.45, .74, r) * (1 - s(.76, 1, r)); im.data[o + 3] = 255; } y.putImageData(im, 0, 0); } const tb = new THREE.CanvasTexture(cb);
  const sc = new THREE.Scene(), cam = new THREE.OrthographicCamera(-H, H, H, -H, -1, 1), pg = new THREE.PlaneGeometry(1, 1), pool = [];
  const stampM = () => new THREE.ShaderMaterial({ uniforms: { t: { value: tb }, k: { value: 0 } }, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 v; uniform sampler2D t; uniform float k; void main(){ vec3 c=texture2D(t,v).rgb*k; gl_FragColor=vec4(c.r,c.g,0.,1.); }', transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor });
  for (let i = 0; i < 18; i++) { const m = new THREE.Mesh(pg, stampM()); m.frustumCulled = false; m.renderOrder = 1; sc.add(m); pool.push(m); }
  const fade = new THREE.Mesh(new THREE.PlaneGeometry(S, S), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: .02, depthTest: false, depthWrite: false })); fade.renderOrder = 0; sc.add(fade);
  let n = 0, ft = 0; { const o = R.getRenderTarget(); R.setRenderTarget(rt); R.setClearColor(0, 1); R.clear(); R.setRenderTarget(o); R.setClearColor(0, 0); }
  return { uniforms, glsl, ride, rt,
    // k 0..1 แรงกด, yaw ทิศ, w กว้าง h ยาว
    press(px, pz, yaw, w, h, k, isFoot) { if (n >= pool.length || k < .02) return; const m = pool[n++]; m.position.set(px, pz, 0); m.rotation.z = -yaw; m.scale.set(w, h, 1); m.material.uniforms.k.value = Math.min(1, k); m.material.uniforms.t.value = isFoot ? tf : tb; },
    flush(dt) { ft += dt; fade.visible = ft > .5; if (fade.visible) ft = 0; for (let i = 0; i < pool.length; i++) pool[i].visible = i < n; if (n || fade.visible) { const o = R.getRenderTarget(), a = R.autoClear; R.autoClear = false; R.setRenderTarget(rt); R.render(sc, cam); R.setRenderTarget(o); R.autoClear = a; } n = 0; } };
}
