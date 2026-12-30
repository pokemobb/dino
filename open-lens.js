// เลนส์กล้อง: ฉากไกลนุ่มตามระยะ และขอบภาพเบลอตามความเร็ว ตัวละครคมชัดเสมอ
// วิธี: วาดฉากลงภาพพักรอบเดียว ระหว่างนั้นจดความไกลไว้ในช่องโปร่งใสของภาพ (0 = ตัวละคร, .2 = ใกล้, ยิ่งมากยิ่งไกล) แล้วประกอบออกจอครั้งเดียว
// ไม่คัดลอกภาพกลางคัน การ์ดจอมือถือจึงไม่ต้องอ่านภาพกลับมาวาดต่อ
import * as THREE from 'three';
const { min, max, exp } = Math;
export function createLens({ R, scene, cam }) {
  const G = new THREE.PlaneGeometry(2, 2), quad = new THREE.Mesh(G), S = new THREE.Scene(), C = new THREE.Camera(), sz = new THREE.Vector2(); quad.frustumCulled = false; S.add(quad); S.matrixWorldAutoUpdate = false;
  const V = 'uniform float uZ; varying vec2 q; void main(){ q=uv; gl_Position=vec4(position.xy,uZ,1.); }', T = (o = {}) => new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false, generateMipmaps: false, ...o }), F = T({ depthBuffer: true, stencilBuffer: true, samples: 4 }), a = T(), b = T();
  /* ให้สีกับแสงในภาพพักเหมือนวาดลงจอจริง */ F.isXRRenderTarget = true; F.texture.colorSpace = THREE.SRGBColorSpace; F.texture.internalFormat = 'RGBA8'; F.full = 1;
  const mk = (fs, u, o = {}) => new THREE.ShaderMaterial({ vertexShader: V, fragmentShader: 'varying vec2 q; ' + fs, uniforms: { uZ: { value: 0 }, t: { value: null }, d: { value: new THREE.Vector2() }, ...u }, depthTest: false, depthWrite: false, toneMapped: false, ...o });
  const down = mk('uniform sampler2D t; uniform vec2 d; void main(){ gl_FragColor=vec4((texture2D(t,q+d).rgb+texture2D(t,q-d).rgb+texture2D(t,q+vec2(d.x,-d.y)).rgb+texture2D(t,q+vec2(-d.x,d.y)).rgb)*.25,1.); }', {});
  const soft = mk('uniform sampler2D t; uniform vec2 d; void main(){ vec3 c=texture2D(t,q).rgb*.227; c+=(texture2D(t,q+d*1.385).rgb+texture2D(t,q-d*1.385).rgb)*.316; c+=(texture2D(t,q+d*3.231).rgb+texture2D(t,q-d*3.231).rgb)*.0703; gl_FragColor=vec4(c,1.); }', {});
  const out = mk(`uniform sampler2D t,s; uniform float k; uniform vec2 c; void main(){ vec4 p=texture2D(s,q); float f=clamp((p.a-.2)/.8,0.,1.), n=smoothstep(0.,.2,p.a); vec3 o=p.rgb; if(f>.01) o=mix(o,texture2D(t,q).rgb,f);
    vec2 v=q-c; float m=smoothstep(.26,.66,length(v*vec2(1.25,1.05)))*k*n; if(m>.01){ vec3 e=vec3(0.); for(int i=0;i<8;i++) e+=texture2D(t,q-v*(float(i)/7.)*.17*k).rgb; o=mix(o,e*.125,min(m*1.15,.92)); } gl_FragColor=vec4(o,1.); }`, { s: { value: null }, k: { value: 0 }, c: { value: new THREE.Vector2(.5, .52) } });
  // แผ่นจดความไกล: เขียนเฉพาะช่องโปร่งใส วาดท้ายสุดในรอบเดียวกับฉาก
  const A = { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.ZeroFactor }, tag = new THREE.Group(), note = (v, o, i) => { const m = new THREE.Mesh(G, mk('uniform float v; void main(){ gl_FragColor=vec4(0.,0.,0.,v); }', { v: { value: v } }, { ...A, ...o })); m.frustumCulled = false; m.renderOrder = 9000 + i; m.castShadow = m.receiveShadow = false; tag.add(m); return m; };
  const st = (fn, o = {}) => ({ stencilWrite: true, stencilRef: 1, stencilFunc: fn, ...o }), NE = THREE.NotEqualStencilFunc; note(.2, st(NE), 0); note(0, st(THREE.EqualStencilFunc), 1); const far = [[1, .39], [1.7, .58], [3, .76]].map(([k, v], i) => [k, note(v, st(NE, { depthTest: true }), 2 + i)]); tag.visible = false; scene.add(tag);
  const pass = (m, to) => { quad.material = m; R.setRenderTarget(to); R.render(S, C); };
  // ประทับตัวละคร: ผิวที่มีกระดูกทุกตัว และเกราะหรือปืนที่ติดกับกระดูก
  const f0 = new THREE.Color(), done = new WeakSet(); let sT = 0, fast = 0, W = 0, H = 0;
  const mark = m => { for (const x of Array.isArray(m) ? m : [m]) if (x && !done.has(x)) { done.add(x); if (x.transparent && x.blending === THREE.AdditiveBlending) continue; x.stencilWrite = true; x.stencilRef = 1; x.stencilFunc = THREE.AlwaysStencilFunc; x.stencilZPass = THREE.ReplaceStencilOp; } };
  const scan = () => scene.traverseVisible(o => { if (!o.isSkinnedMesh) return; mark(o.material); o.skeleton.bones[0]?.traverse(c => { if (c.isMesh) mark(c.material); }); });
  const me = { on: true, get fast() { return fast; },
    // วาดหนึ่งภาพ: v = ความเร็วตัวนำ, near = ระยะที่เริ่มนุ่ม (เมตร), 0 = ไม่เบลอฉากไกล
    render(dt, v = 0, near = 0) {
      const w = max(0, min(1, (v - 4.2) / 9)); fast += (w - fast) * (1 - exp(-dt * (w > fast ? 4 : 6))); const rk = me.on && fast > .03 ? fast : 0;
      if (!me.on || !near && !rk) { R.render(scene, cam); return; }
      if ((sT -= dt) < 0) { sT = 1; scan(); }
      R.getDrawingBufferSize(sz); if (W !== sz.x || H !== sz.y) { W = sz.x; H = sz.y; F.setSize(W, H); a.setSize(max(2, W >> 2), max(2, H >> 2)); b.setSize(max(2, W >> 2), max(2, H >> 2)); }
      const n = cam.near, f = cam.far; for (const [k, m] of far) { m.visible = !!near; if (near) m.material.uniforms.uZ.value = (f + n) / (f - n) - 2 * f * n / ((f - n) * near * k); }
      const sh = R.shadowMap.autoUpdate; tag.visible = true;
      try {
        /* three แปลงสีหมอกให้เฉพาะตอนวาดลงจอ วาดลงภาพพักต้องแปลงเอง ไม่งั้นฉากไกลมืดลง */ const fc = scene.fog?.color; if (fc) { f0.copy(fc); fc.convertLinearToSRGB(); } R.setRenderTarget(F); try { R.render(scene, cam); } finally { fc?.copy(f0); } tag.visible = false; R.shadowMap.autoUpdate = false;
        down.uniforms.t.value = F.texture; down.uniforms.d.value.set(1 / W, 1 / H); pass(down, a);
        const s = soft.uniforms; s.t.value = a.texture; s.d.value.set(4 / W, 0); pass(soft, b); s.t.value = b.texture; s.d.value.set(0, 4 / H); pass(soft, a);
        const u = out.uniforms; u.t.value = a.texture; u.s.value = F.texture; u.k.value = rk; pass(out, null);
      } finally { tag.visible = false; R.setRenderTarget(null); R.shadowMap.autoUpdate = sh; }
    } };
  return me;
}
