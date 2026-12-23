// เลนส์กล้อง: เบลอฉากหลังตามระยะ เกรดสี ขอบภาพมืด
import * as THREE from 'three';
export function createLens(R) {
  const opt = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }, full = new THREE.WebGLRenderTarget(4, 4, { ...opt, samples: 4 }), half = new THREE.WebGLRenderTarget(4, 4, { ...opt, depthBuffer: false }), half2 = half.clone();
  full.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
  const U = { tC: { value: full.texture }, tD: { value: full.depthTexture }, tB: { value: half2.texture }, tH: { value: half.texture }, px: { value: new THREE.Vector2() }, nf: { value: new THREE.Vector2(.1, 120) }, foc: { value: 9 }, asp: { value: .5 }, night: { value: 0 }, R0: { value: .013 }, uN: { value: 0 }, uW: { value: 0 }, uF: { value: 0 }, uT: { value: 0 } };
  const head = `varying vec2 v; uniform sampler2D tC,tD,tB,tH; uniform vec2 px,nf; uniform float foc,asp,night,R0;
    float dist(vec2 u){ float z=texture2D(tD,u).r*2.-1.; return 2.*nf.x*nf.y/(nf.y+nf.x-z*(nf.y-nf.x)); }
    uniform float uN; float coc(vec2 u){ float d=dist(u); return clamp((d-foc-2.5-2.5*uN)/(7.+16.*uN),0.,1.)+.75*clamp((foc-3.4-d)/3.,0.,1.); }`;
  const vs = 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }', mk = f => new THREE.ShaderMaterial({ uniforms: U, vertexShader: vs, fragmentShader: head + f, depthTest: false, depthWrite: false });
  // รอบแรกย่อครึ่ง เก็บความเบลอไว้ที่ช่องอัลฟา
  const down = mk('void main(){ gl_FragColor=vec4(min(texture2D(tC,v).rgb,vec3(6.)),clamp(coc(v),0.,1.)); }');
  const blur = mk(`void main(){ vec4 c=texture2D(tH,v); float r=c.a, w=1.; vec3 s=c.rgb; for(int i=1;i<20;i++){ float f=float(i),q=sqrt(f/20.),a=f*2.39996; vec2 o=vec2(cos(a),sin(a)*asp)*q*R0; vec4 t=texture2D(tH,v+o*max(r,.35)); float k=smoothstep(q*.6-.12,q*.6+.12,t.a)*(.35+min(dot(t.rgb,vec3(.4)),2.)); s+=t.rgb*k; w+=k; } gl_FragColor=vec4(s/w,r); }`);
  const out = mk(`uniform float uW,uF,uT; void main(){ vec2 v0=v, vv=v0+uW*vec2(sin(v0.y*19.+uT*1.5)+.5*sin(v0.y*41.-uT*2.1),cos(v0.x*15.+uT*1.2))*.0019; vec3 a=texture2D(tC,vv).rgb; vec4 b=texture2D(tB,vv); float k=smoothstep(.04,.42,coc(vv)); vec3 c=mix(a,b.rgb,k);
    vec2 q=(v-vec2(.5,.47))*vec2(.95,1.05); c*=1.-.62*smoothstep(.18,.72,dot(q,q)*1.9);
    c=mix(c,vec3(.045,.17,.155)*(.7+.6*v.y),uF); gl_FragColor=vec4(c,1.); 
    #include <tonemapping_fragment>
    float l=dot(gl_FragColor.rgb,vec3(.25,.6,.15)); gl_FragColor.rgb=mix(vec3(l),gl_FragColor.rgb,1.14); gl_FragColor.rgb*=mix(mix(vec3(.95,1.02,1.0),vec3(1.05,1.,.93),smoothstep(.03,.5,l)),vec3(1.),night);
    #include <colorspace_fragment>
    }`);
  const sc = new THREE.Scene(), cm = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), out), sz = new THREE.Vector2(); quad.frustumCulled = false; sc.add(quad);
  const pass = (m, t) => { quad.material = m; R.setRenderTarget(t); R.render(sc, cm); };
  return { U, render(scene, cam, focus, night, soft = 1) { R.getDrawingBufferSize(sz); if (full.width !== sz.x || full.height !== sz.y) { full.setSize(sz.x, sz.y); half.setSize(sz.x >> 1, sz.y >> 1); half2.setSize(sz.x >> 1, sz.y >> 1); }
    U.foc.value = focus; U.asp.value = sz.x / sz.y; U.night.value = night; U.nf.value.set(cam.near, cam.far); U.R0.value = .026 * soft;
    R.setRenderTarget(full); R.render(scene, cam); pass(down, half); pass(blur, half2); pass(out, null); } };
}
