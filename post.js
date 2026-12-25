// เลนส์กล้อง: ภาพคมทั้งฉาก (ไม่เบลอตามระยะ) เกรดสี ขอบภาพมืด
import * as THREE from 'three';
export function createLens(R) {
  const opt = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }, full = new THREE.WebGLRenderTarget(4, 4, { ...opt, samples: 4 });
  const U = { tC: { value: full.texture }, night: { value: 0 }, uN: { value: 0 }, uW: { value: 0 }, uF: { value: 0 }, uL: { value: 0 }, uT: { value: 0 }, gl: { value: new THREE.Vector3(1, 1, 1) }, gh: { value: new THREE.Vector3(1, 1, 1) }, gx: { value: new THREE.Vector2(1, 1) } };
  const head = 'varying vec2 v; uniform sampler2D tC; uniform float night;';
  const vs = 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }', mk = f => new THREE.ShaderMaterial({ uniforms: U, vertexShader: vs, fragmentShader: head + f, depthTest: false, depthWrite: false });
  const out = mk(`uniform float uW,uF,uT,uL; uniform vec3 gl,gh; uniform vec2 gx; void main(){ vec2 v0=v, vv=v0+uW*vec2(sin(v0.y*19.+uT*1.5)+.5*sin(v0.y*41.-uT*2.1),cos(v0.x*15.+uT*1.2))*.0019; vec3 c=texture2D(tC,vv).rgb;
    vec2 q=(v-vec2(.5,.47))*vec2(.95,1.05); c*=1.-mix(.34,.62,max(night,uW))*smoothstep(.18,.72,dot(q,q)*1.9);
    // ผิวน้ำค่อย ๆ ท่วมเลนส์ขึ้นมาตอนดำ และลดลงตอนโผล่ (uL=1) / ใต้น้ำใช้ม่านน้ำจาง ๆ (uL=0)
    float wl=uF*1.24-.1+.013*sin(v.x*5.+uT*2.2)+.005*sin(v.x*13.-uT*3.1)+.0018*sin(v.x*41.+uT*5.), d=v.y-wl, m=mix(uF,smoothstep(.006,-.006,d),uL); c=mix(c,vec3(.035,.095,.105)*(.7+.6*v.y),m*mix(1.,mix(.8,1.,smoothstep(0.,-.3,d)),uL*(1.-smoothstep(.8,.97,uF)))); c+=vec3(.10,.15,.135)*uL*(exp(-d*d*60000.)+.35*exp(-abs(d)*38.)*step(d,0.))*step(.01,uF); gl_FragColor=vec4(c,1.); 
    #include <tonemapping_fragment>
    float l=dot(gl_FragColor.rgb,vec3(.25,.6,.15)); gl_FragColor.rgb=mix(vec3(l),gl_FragColor.rgb,1.02); gl_FragColor.rgb*=mix(mix(vec3(.96,1.,1.06),vec3(1.0,1.,1.0),smoothstep(.03,.5,l)),vec3(1.),night);
    { vec3 q=clamp(gl_FragColor.rgb,0.,1.); q=mix(q,pow(q,vec3(1.22))*1.32,(1.-night)*(1.-uW)); float g=dot(q,vec3(.25,.6,.15)); q=mix(vec3(g),q,gx.y)*mix(gl,gh,smoothstep(.03,.42,g))*gx.x; gl_FragColor.rgb=q; }
    #include <colorspace_fragment>
    gl_FragColor.rgb+=(fract(sin(dot(gl_FragCoord.xy+fract(uT*7.3)*91.,vec2(12.9898,78.233)))*43758.5453)-.5)*.020;
    }`);
  const sc = new THREE.Scene(), cm = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), out), sz = new THREE.Vector2(); quad.frustumCulled = false; sc.add(quad);
  const pass = (m, t) => { quad.material = m; R.setRenderTarget(t); R.render(sc, cm); };
  return { U, full, render(scene, cam, focus, night) { R.getDrawingBufferSize(sz); if (full.width !== sz.x || full.height !== sz.y) full.setSize(sz.x, sz.y);
    U.night.value = night;
    R.setRenderTarget(full); R.render(scene, cam); pass(out, null); } };
}
