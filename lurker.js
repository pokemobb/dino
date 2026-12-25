// พี่ตัวใหญ่ก้มช้อนน้ำกิน: น้องส้มครึ่งตัวบนขยายใหญ่ มองเงยขึ้นไปจากใต้น้ำ
// ใช้ตัว สี และผิวเดียวกับน้องส้ม วาดด้วยกล้องอีกตัวลงภาพ แล้วแปะที่ผิวน้ำให้พลิ้วตามคลื่น
import * as THREE from 'three';
import { createRex } from './rex.js?v=1798223344';
const W = 768, H = 540, SX = 13, SY = SX * H / W, WL = 409;   // WL = แนวผิวน้ำในภาพ (พิกเซลจากบน)
// มุมที่เลือกจากหน้า big.html (องศา), BIG = ขยายกี่เท่า
export const VIEW = { az: 81, el: -44, d: 8.2, at: [0, 1.55, .3] }, BIG = 3.9;
const CHIN = [0, -.42, .7], CX = -.24;   // ปลายคาง และตำแหน่งซ้ายขวาในภาพ
// จังหวะช้อนน้ำ: [วินาที, ความสูงคางเหนือน้ำ, ก้ม (1 = ก้มสุด), อ้าปาก, ยื่นไปข้างหน้า]
const DIP = [[0, .75, .5, .25, 0], [.6, .65, .75, 1, 0], [1, -.6, 1.05, 1, 0], [1.4, -.55, 1.15, .72, .3], [1.75, .1, .95, .42, .25], [2.35, 1.15, -.1, .34, 0], [2.6, 1.3, -.3, .6, 0], [2.78, 1.26, -.24, .1, 0], [2.98, 1.24, -.22, .46, 0], [3.15, 1.18, -.16, .08, 0], [3.7, .75, .5, .25, 0]];
export const DRINK = 3.7;
const ease = q => q * q * (3 - 2 * q), at = (d, o) => { let i = 0; while (i < DIP.length - 2 && d > DIP[i + 1][0]) i++; const a = DIP[i], b = DIP[i + 1], q = ease(Math.min(1, Math.max(0, (d - a[0]) / (b[0] - a[0])))); for (let k = 0; k < 4; k++) o[k] = a[k + 1] + (b[k + 1] - a[k + 1]) * q; return o; };
// เหลือครึ่งตัวบน ขอบค่อย ๆ จาง
export function halfBody(x, full = { value: 0 }) {
  for (const o of [x.mesh, x.fin]) { const m = o.material, old = m.onBeforeCompile, key = m.customProgramCacheKey(); m.side = THREE.DoubleSide;
    m.onBeforeCompile = function (s, r) { old?.call(this, s, r); s.uniforms.uFull = full; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vHalf;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvHalf=position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vHalf; uniform float uFull;').replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n{ float c=min(vHalf.y+.25*vHalf.z-.6,(vHalf.z+.8)*.9)+uFull*3.; if(c<.2*fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))) discard; }'); }; m.customProgramCacheKey = () => key + 'half'; m.needsUpdate = true; }
  for (const k in x.bones) if (/^toe/.test(k)) x.bones[k].children.forEach(c => { if (c.isMesh) c.visible = false; });
}
export function createLurker(under, TOP, R, env) {
  const x = createRex({ detail: .026 }), B = x.bones, sc = new THREE.Scene(), g = x.group, T = { value: 0 }, FULL = { value: 0 }; halfBody(x, FULL); sc.environment = env; sc.add(g);
  g.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = false; o.frustumCulled = false; if (o.material.isMeshStandardMaterial) o.material.envMapIntensity = .5; } });
  // แสงฟ้าจากบน + แสงสะท้อนพลิ้วจากผิวน้ำขึ้นไปใต้คาง
  const sun = new THREE.DirectionalLight('#fff2dc', 1.7), glow = new THREE.DirectionalLight('#d3eee6', 1.4); sun.position.set(3, 7, 3); glow.position.set(6, -5, 3); sc.add(sun, glow, new THREE.HemisphereLight('#dff6ee', '#4d9a8c', .8));
  const wet = new THREE.MeshStandardMaterial({ color: '#cfeee6', roughness: .08, emissive: '#5fa89a', emissiveIntensity: .45, transparent: true, opacity: .82 });
  const pool = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 14), wet); pool.position.set(0, -.2, .42); pool.rotation.x = .3; pool.frustumCulled = false; B.jaw.add(pool);
  const ND = 110, drops = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), wet, ND), D = Array.from({ length: ND }, () => ({ t: 9, p: new THREE.Vector3(), v: new THREE.Vector3(), r: 0 })), dm = new THREE.Object3D(); drops.frustumCulled = false; sc.add(drops); let dn = 0, da = 0;
  // กล้องตามมุมที่เลือก: ความสูงภาพ = SY หน่วยในฉาก ย่อด้วย BIG
  const th = SY / BIG / 2 / VIEW.d, oc = new THREE.PerspectiveCamera(2 * Math.atan(th) * 180 / Math.PI, W / H, .5, 40), a0 = VIEW.az * Math.PI / 180, e0 = VIEW.el * Math.PI / 180;
  oc.position.set(Math.sin(a0) * Math.cos(e0), Math.sin(e0), Math.cos(a0) * Math.cos(e0)).multiplyScalar(VIEW.d).add(new THREE.Vector3(...VIEW.at)); oc.lookAt(...VIEW.at); oc.updateMatrixWorld(true);
  const right = new THREE.Vector3().setFromMatrixColumn(oc.matrixWorld, 0), up = new THREE.Vector3().setFromMatrixColumn(oc.matrixWorld, 1), WY = 1 - 2 * WL / H;
  const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, samples: 4 }), cc = new THREE.Color();
  const U = { b: { value: rt.texture }, t: T, k: { value: 0 }, off: { value: 0 }, sip: { value: 9 }, tx: { value: .3 } };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(SX, SY), new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide,
    vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec2 u; uniform sampler2D b; uniform float t,k,off,sip,tx;
    void main(){ float y=u.y-${(1 - WL / H).toFixed(4)}; vec2 q=u; q.x-=off;
      float far=smoothstep(.1,.85,y), amp=.0009+.0016*far; q.x+=amp*(sin(u.y*46.+t*2.1)+.6*sin(u.y*91.-t*3.3)); q.y+=amp*.6*sin(u.x*38.+t*1.7);
      vec4 s=vec4(0.); for(int i=0;i<5;i++){ float g=float(i)*1.2566+.4; s+=texture2D(b,q+vec2(cos(g),1.4*sin(g))*(.0003+.0010*far),.6*far); } s/=5.; s*=step(0.,q.x)*step(q.x,1.)*step(0.,q.y);
      float edge=smoothstep(1.,.93,u.x)*smoothstep(1.,.9,u.y), al=smoothstep(.05,.8,s.a)*k*.98*edge*smoothstep(-.215,-.045,y+.018*sin(u.x*31.+t*1.3)+.012*sin(u.x*67.-t*1.9));
      #ifdef ONLYDEPTH
      if(al<.5) discard;
      #endif
      vec3 body=s.rgb/max(s.a,.05); float lu=dot(body,vec3(.3,.6,.1)); body=mix(vec3(lu),body,.9)*vec3(.80,.84,.80); body=mix(body,vec3(.05,.19,.175),.14+.2*far+.4*smoothstep(0.,-.16,y));
      vec2 e=vec2((u.x-off-tx)*13.,y*41.); float d=length(e), w=0.; for(int i=0;i<3;i++){ float g=sip-float(i)*.34; if(g>0.) w+=exp(-pow((d-.45-g*2.)*3.4,2.))*exp(-g*1.15); } w*=k*smoothstep(1.,.9,u.x)*smoothstep(0.,.05,u.x);
      float gl=.14*k*exp(-abs(y)*70.)*smoothstep(4.6,.2,abs(e.x-1.4))*(.6+.4*sin(e.x*9.+t*3.));
      vec3 col=mix(body,vec3(.62,.95,.82),clamp(w*.34+gl,0.,1.)); al=max(al,clamp(w*.4+gl,0.,.7)); if(al<.012) discard;
      gl_FragColor=vec4(col,al);
      #include <colorspace_fragment>
    }` }));
  m.renderOrder = 5; m.visible = false; m.frustumCulled = false; under.g.add(m);
  // ชั้นความลึก เฉพาะตัวพี่ใหญ่ เลนส์จะได้ไม่เบลอฟัน และไม่กวนสาหร่ายข้างหน้า
  const dmt = m.material.clone(); dmt.uniforms = U; dmt.defines = { ONLYDEPTH: 1 }; dmt.colorWrite = false; dmt.depthWrite = dmt.depthTest = true; dmt.depthFunc = THREE.AlwaysDepth; const mz = new THREE.Mesh(m.geometry, dmt); mz.renderOrder = 6; mz.frustumCulled = false; m.add(mz);
  const V = new THREE.Vector3(), gb = new THREE.Vector3(), chin = () => B.jaw.localToWorld(V.fromArray(CHIN));
  let bx0 = 0, bx1 = 0;
  // ty = ความสูงคางเหนือน้ำในฉาก, n = ก้ม, ja = อ้าปาก, fw = ยื่นหน้า
  const pose = (ty, n, ja, fw, t, blink = 0, gulp = 0) => { const br = Math.sin(t * 1.2);
    B.spine.rotation.x = .12 * n; B.chest.rotation.x = .15 * n + .014 * br; B.neck.rotation.x = .3 * n; B.head.rotation.set(.22 * n, .03 * Math.sin(t * .6), 0); B.armL.rotation.x = B.armR.rotation.x = .05 * br + .15 * n; B.throat.scale.setScalar(1 + .22 * gulp); x.jaw(ja); x.lid(1 - blink); x.pupil(.42); x.look(.0, -.16 * Math.max(0, n));
    // เลื่อนทั้งตัวขนานกับจอ ให้คางอยู่ตรงความสูงที่ต้องการพอดี
    g.position.set(0, 0, 0); g.updateMatrixWorld(true); chin(); const dep = V.clone().sub(oc.position).dot(gb.set(0, 0, -1).transformDirection(oc.matrixWorld)); V.project(oc); const wy = WY + ty / SY * 2;
    g.position.copy(up).multiplyScalar((wy - V.y) * dep * th).addScaledVector(right, bx0 - fw / BIG + ((bx1 - V.x) * .75 - .15 * (1.05 - n)) * dep * th * W / H); g.updateMatrixWorld(true); return [V.x, dep]; };
  { let [vx, dep] = pose(-.55, 1.05, 1, 0, 0); bx1 = vx; bx0 = (CX - vx) * dep * th * W / H; }
  // กลับตัวแบบน้องส้ม: หัวนำ ตัวตาม หางกวาดผ่านหน้าจอ แล้วเดินส่ายหางออกไปทางขวา
  const TAILS = ['tail1', 'tail1b', 'tail1c', 'tail2', 'tail2b', 'tail2c', 'tail3', 'tail3b', 'tail3c', 'tail3d'], TURN = 2.5, STAY = 1.5, seg = (v, a, b) => ease(Math.min(1, Math.max(0, (v - a) / (b - a)))), hipV = new THREE.Vector3();
  const limbs = (ph, a) => { for (const [s, q] of [['L', 0], ['R', Math.PI]]) { const c = Math.sin(ph + q); B['thigh' + s].rotation.x = -.42 * c * a; B['shin' + s].rotation.x = .5 * Math.max(0, Math.cos(ph + q)) * a; } };
  const stride = (ph, a) => { B.hips.rotation.set(0, .07 * Math.sin(ph) * a, .05 * Math.sin(ph) * a); limbs(ph, a); return .035 * Math.abs(Math.cos(ph)) * a; };
  const tail = (t, wag, bend) => TAILS.forEach((n, i) => B[n].rotation.set(-.015 * wag + (.012 + .006 * i) * wag * Math.sin(t * 9.5 - i * .55 + .9), (.045 + .016 * i) * wag * Math.sin(t * 9.5 - i * .55) + bend * (.05 + .012 * i), 0));
  const away = (v, t) => { const th0 = seg(v, .25, TURN), lead = seg(v, 0, TURN - .55) - th0, lag = th0 - seg(v, .55, TURN + .5), wk = Math.max(0, v - TURN - STAY), ph = v * 5.4, a = Math.max(seg(v, .2, .6) * (1 - seg(v, TURN - .3, TURN + .1)), seg(wk, 0, .4));
    FULL.value = seg(v, .1, .5); const bob = stride(ph, a); g.rotation.set(0, -Math.PI * th0, -.07 * Math.sin(Math.PI * th0)); B.spine.rotation.y = -.35 * lead; B.chest.rotation.y = -.4 * lead; B.neck.rotation.y = -.35 * lead; B.head.rotation.y = -.45 * lead; tail(t, seg(v, .5, 1.6), 1.6 * lag);
    // ยกตัวให้โคนหางพ้นน้ำตอนหันหลัง
    g.updateMatrixWorld(true); const hv = B.tail2.getWorldPosition(hipV), dep = V.copy(hv).sub(oc.position).dot(gb.set(0, 0, -1).transformDirection(oc.matrixWorld)); hv.project(oc); const want = WY + 1.75 / SY * 2;
    g.position.addScaledVector(up, (want - hv.y) * dep * th * th0 + bob).addScaledVector(right, 1.5 * wk * wk / (1 + .9 * wk) - .2 * th0); g.updateMatrixWorld(true); };
  const me = { k: 0, ar: 99, lv: 99, was: false,
    // กลับบ้าน
    leave() { if (me.lv > 90) me.lv = 0; }, on: false, lift: 1, u: 1, d: 9, tip: new THREE.Vector3(), sip: 9, m, x, sc, oc, g, rt, pose,
    dye(c) { x.dye(c); },
    drink() { me.d = 0; },
    draw() { const a = R.getRenderTarget(), al = R.getClearAlpha(), ac = R.autoClear; R.getClearColor(cc); R.setClearColor(0, 0); R.autoClear = true; R.setRenderTarget(rt); R.render(sc, oc); R.setRenderTarget(a); R.setClearColor(cc, al); R.autoClear = ac; },
    // หยดน้ำ: ไหลจากปลายคางและข้างปากตอนยกหัว จนถึงผิวน้ำ
    rain(dt, flow) { da += dt * flow; while (da > 1) { da--; const o = D[dn++ % ND], q = Math.random(); o.p.set((Math.random() - .35) * .8, -.2 - .2 * q, .2 + .62 * q); B.jaw.localToWorld(o.p); o.v.set(0, -.05, (Math.random() - .5) * .14); o.t = 0; o.r = .009 + .012 * Math.random(); }
      D.forEach((o, i) => { let on = o.t < 2; if (on) { o.t += dt; o.v.y -= 3.2 * dt; o.p.addScaledVector(o.v, dt); on = V.copy(o.p).project(oc).y > WY; if (!on) o.t = 9; } dm.position.copy(o.p); dm.scale.set(o.r, o.r * (1 + Math.min(4, -o.v.y * 2.6)), o.r).multiplyScalar(on ? 1 : 0); dm.updateMatrix(); drops.setMatrixAt(i, dm.matrix); }); drops.instanceMatrix.needsUpdate = true; },
    update(yaw, t, dt) {
      if (me.on && !me.was) { me.ar = 0; me.lv = 99; FULL.value = 0; } me.was = me.on; me.ar += dt; me.lv += dt; if (me.lv > 7.4 && me.lv < 90) { me.on = me.was = false; me.k = 0; me.lv = 99; }
      me.k += ((me.on ? 1 : 0) - me.k) * (1 - Math.exp(-dt * (me.on ? 4 : 1.6))); me.sip += dt; me.d += dt; m.visible = me.k > .01; me.u += (me.lift - me.u) * (1 - Math.exp(-dt * 2.2));
      T.value = t;
      if (m.visible) { const d = me.d, on = d < DRINK, u = me.u, c4 = me.c; if (on) at(d, c4); const e = on ? Math.min(1, d / .5, (DRINK - d) / .5) : 0, w = ease(Math.max(0, e)), z = (i, v) => v + (c4[i] - v) * w, bl = Math.exp(-(((((t + 1.3) % 4.7) - .2) / .07) ** 2));
        glow.intensity = 1.5 + .45 * Math.sin(t * 2.1) + .25 * Math.sin(t * 3.7 + 1);
        const gulp = on ? Math.exp(-(((d - 2.85) / .1) ** 2)) + Math.exp(-(((d - 3.2) / .1) ** 2)) : 0;
        g.rotation.set(0, 0, 0); for (const n of ['hips', 'spine', 'chest', 'neck']) B[n].rotation.set(0, 0, 0); const lv = me.lv < 90 ? me.lv : 0, inn = 1 - seg(me.ar, 0, 2.6); limbs(0, 0); tail(t, .25, 0);
        pose(z(0, .75 + .6 * u), z(1, .55 - .65 * u), z(2, .25 + .04 * Math.sin(t * 1.2)), z(3, 0), t, Math.min(.95, bl + .45 * gulp), gulp);
        if (inn > 0) { const b = stride(me.ar * 5.2, Math.min(1, inn * 4)); g.position.addScaledVector(right, 2.3 * inn).addScaledVector(up, b); g.updateMatrixWorld(true); }
        if (lv) away(lv, t);
        const full = on ? Math.min(1, Math.max(0, (d - 1.05) / .4)) * Math.min(1, Math.max(0, (3.05 - d) / .55)) : 0; pool.visible = full > .02; pool.scale.set(.42 * (.6 + .4 * full), .1 * full + .001, .36 * (.6 + .4 * full));
        me.rain(dt, on && d > 1.6 && d < 3.1 ? (d < 2.3 ? 75 : 22) : 0); U.tx.value = .5 + chin().project(oc).x / 2; me.draw(); }
      U.sip.value = me.sip; U.k.value = Math.min(1, me.k * 1.15); U.off.value = 0;
      const rx = Math.cos(yaw), rz = -Math.sin(yaw), bx = -Math.sin(yaw), bz = -Math.cos(yaw), sx = 1.7; m.position.set(bx * 2.6 + rx * sx, TOP + SY / 2 - SY * (1 - WL / H), bz * 2.6 + rz * sx); m.rotation.y = yaw;
      const o = (U.tx.value - .5 + U.off.value) * SX; me.tip.set(m.position.x + rx * o, TOP, m.position.z + rz * o); under.shade(me.tip, me.k * (1 - .999 * seg(me.lv < 90 ? me.lv : 0, TURN + STAY, TURN + STAY + 2)) * seg(me.ar, 0, 2), me.sip);
    }, c: [0, 0, 0, 0] };
  return me;
}
