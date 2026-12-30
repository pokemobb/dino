// เลนส์กล้อง: ฉากไกลนุ่มตามระยะ และขอบภาพเบลอตามความเร็ว ตัวละครคมชัดเสมอ
// วิธี: ถ่ายภาพที่วาดเสร็จลงภาพเล็ก เบลอ แล้ววาดทับเฉพาะส่วนที่ไกลกว่าระยะที่กำหนด (ใช้ค่าความลึกของจอเอง ไม่ต้องวาดฉากซ้ำ)
// ตัวละครทุกตัวประทับเลข 1 ไว้บนจอ ภาพเบลอจึงข้ามไป
import * as THREE from 'three';
const { min, max, exp, abs } = Math;
export function createLens({ R, scene, cam }) {
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), S = new THREE.Scene(), C = new THREE.Camera(), sz = new THREE.Vector2(), O0 = new THREE.Vector2(); quad.frustumCulled = false; S.add(quad); S.matrixWorldAutoUpdate = false;
  const V = 'uniform float uZ; varying vec2 q; void main(){ q=uv; gl_Position=vec4(position.xy,uZ,1.); }', T = () => new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false, generateMipmaps: false }), a = T(), b = T(); let F = null;
  const mk = (fs, u, o = {}) => new THREE.ShaderMaterial({ vertexShader: V, fragmentShader: 'varying vec2 q; ' + fs, uniforms: { uZ: { value: 0 }, t: { value: null }, d: { value: new THREE.Vector2() }, ...u }, depthTest: false, depthWrite: false, toneMapped: false, ...o });
  const down = mk('uniform sampler2D t; uniform vec2 d; void main(){ gl_FragColor=vec4((texture2D(t,q+d).rgb+texture2D(t,q-d).rgb+texture2D(t,q+vec2(d.x,-d.y)).rgb+texture2D(t,q+vec2(-d.x,d.y)).rgb)*.25,1.); }', {});
  const soft = mk('uniform sampler2D t; uniform vec2 d; void main(){ vec3 c=texture2D(t,q).rgb*.227; c+=(texture2D(t,q+d*1.385).rgb+texture2D(t,q-d*1.385).rgb)*.316; c+=(texture2D(t,q+d*3.231).rgb+texture2D(t,q-d*3.231).rgb)*.0703; gl_FragColor=vec4(c,1.); }', {});
  const st = { transparent: true, stencilWrite: true, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc };
  const far = mk('uniform sampler2D t; uniform float k; void main(){ gl_FragColor=vec4(texture2D(t,q).rgb,k); }', { k: { value: 0 } }, { ...st, depthTest: true });
  const rush = mk('uniform sampler2D t; uniform float k; uniform vec2 c; void main(){ vec2 v=q-c, e=v*vec2(1.25,1.05); float m=smoothstep(.26,.66,length(e))*k; if(m<.01) discard; vec3 s=vec3(0.); for(int i=0;i<8;i++) s+=texture2D(t,q-v*(float(i)/7.)*.17*k).rgb; gl_FragColor=vec4(s*.125,min(m*1.15,.92)); }', { k: { value: 0 }, c: { value: new THREE.Vector2(.5, .52) } }, st);
  const pass = (m, to) => { quad.material = m; R.setRenderTarget(to); R.render(S, C); };
  // ประทับตัวละคร: ผิวที่มีกระดูกทุกตัว และเกราะหรือปืนที่ติดกับกระดูก
  const done = new WeakSet(); let sT = 0, fast = 0;
  const mark = m => { for (const x of Array.isArray(m) ? m : [m]) if (x && !done.has(x)) { done.add(x); if (x.transparent && x.blending === THREE.AdditiveBlending) continue; x.stencilWrite = true; x.stencilRef = 1; x.stencilFunc = THREE.AlwaysStencilFunc; x.stencilZPass = THREE.ReplaceStencilOp; } };
  const scan = () => scene.traverseVisible(o => { if (!o.isSkinnedMesh) return; mark(o.material); o.skeleton.bones[0]?.traverse(c => { if (c.isMesh) mark(c.material); }); });
  const me = { on: true, get fast() { return fast; }, mark,
    // v = ความเร็วตัวนำ, near = ระยะที่เริ่มนุ่ม (เมตร), 0 = ไม่เบลอฉากไกล
    draw(dt, v = 0, near = 30) {
      if (!me.on) return; const w = max(0, min(1, (v - 4.2) / 9)); fast += (w - fast) * (1 - exp(-dt * (w > fast ? 4 : 6)));
      if ((sT -= dt) < 0) { sT = 1; scan(); } const rk = fast > .03 ? fast : 0; if (!near && !rk) return;
      R.getDrawingBufferSize(sz); const W = sz.x, H = sz.y; if (!F || F.image.width !== W || F.image.height !== H) { F?.dispose(); F = new THREE.FramebufferTexture(W, H); F.minFilter = F.magFilter = THREE.LinearFilter; a.setSize(max(2, W >> 2), max(2, H >> 2)); b.setSize(max(2, W >> 2), max(2, H >> 2)); }
      const ac = R.autoClear, sh = R.shadowMap.autoUpdate; R.autoClear = false; R.shadowMap.autoUpdate = false;
      try {
        R.copyFramebufferToTexture(O0, F); down.uniforms.t.value = F; down.uniforms.d.value.set(1 / W, 1 / H); pass(down, a);
        const s = soft.uniforms; s.t.value = a.texture; s.d.value.set(4 / W, 0); pass(soft, b); s.t.value = b.texture; s.d.value.set(0, 4 / H); pass(soft, a);
        R.setRenderTarget(null); const n = cam.near, f = cam.far, z = D => (f + n) / (f - n) - 2 * f * n / ((f - n) * D), u = far.uniforms; u.t.value = a.texture;
        if (near) for (const [D, k] of [[near, .24], [near * 1.7, .32], [near * 3, .42]]) { u.uZ.value = z(D); u.k.value = k; far.uniformsNeedUpdate = true; pass(far, null); }
        if (rk) { rush.uniforms.t.value = a.texture; rush.uniforms.k.value = rk; pass(rush, null); }
      } finally { R.setRenderTarget(null); R.autoClear = ac; R.shadowMap.autoUpdate = sh; }
    } };
  return me;
}
