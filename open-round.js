// โลกกลม: ถึงสุดทะเลแล้ววนไปโผล่อีกฝั่ง หันทิศเดิม มีหมอกทะเล เมฆ หรือน้ำขุ่นบังรอยต่อ
import * as THREE from 'three';
import { seaR, nightAt, groundY } from './open-world.js?v=1798417644';
const { min, max, hypot, exp } = Math, sm = (a, b, x) => { x = min(1, max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };

export function createRound({ scene }) {
  const day = new THREE.Color('#b4c2ca'), night = new THREE.Color('#222d47'), c = new THREE.Color(), u = { uC: { value: new THREE.Color('#b4c2ca') }, uK: { value: 0 }, uT: { value: 0 }, uW: { value: 0 }, uY: { value: 6 }, uS: { value: 14 } };
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 26), new THREE.ShaderMaterial({ side: THREE.BackSide, transparent: true, depthWrite: false, uniforms: u,
    vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 d; uniform vec3 uC; uniform float uK,uT,uW,uY,uS;
      float h(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
      float n(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z); }
      void main(){ vec3 D=normalize(d), q=D*vec3(3.,5.,3.)+vec3(uT*.10,-uT*.05,uT*.07); float a=n(q)*.55+n(q*2.1+7.)*.3+n(q*4.3+3.)*.15;
        float k=clamp(uK*1.55-(1.-uK)*(1.-a)*.9,0.,1.); k*=smoothstep(-.1,mix(3.2,5.5,uW),uY+D.y*uS+(a-.5)*1.6); // ไล่จางลงหาผิวน้ำ ไม่ให้เห็นขอบตัด
        vec3 c=uC*(1.+(a-.5)*mix(.34,.12,uW)+.10*D.y*(1.-uW));
        
#ifdef TONE_MAPPING
 c=mix(c,toneMapping(c),uW);
#endif
 gl_FragColor=vec4(c,k); #include <colorspace_fragment>
      }`.replace('#include', '\n#include') })); m.renderOrder = 999; m.frustumCulled = false; m.visible = false; scene.add(m);
  let sN = 0, nS = 0; const me = { mesh: m, get k() { return u.uK.value; },
    // อีกฝั่งของแผนที่: จุดตรงข้าม ขยับเข้าด้านในเล็กน้อย
    across(x, z) { const r = hypot(x, z) || 1, a = -x / r, b = -z / r, R = seaR(a * 200, b * 200) - .6; return [a * R, b * R]; },
    tick(dt, t, p, cam, dist, high, wet, wetC) { const gap = seaR(p.x, p.z) - hypot(p.x, p.z), k = 1 - sm(1.2, 13 + 13 * high, gap); u.uK.value = scene.userData.mist = k; m.visible = k > .004; if (!m.visible) { sN = 0; return; } { const n = nightAt(p.x, p.z); nS = sN ? nS + (n - nS) * (1 - exp(-dt * 2)) : n; scene.userData.mistN = nS; }
      c.copy(day).lerp(night, nS); if (wet) { const n = nS; c.copy(wetC); c.r *= 1 - .90 * n; c.g *= 1 - .84 * n; c.b *= 1 - .74 * n; } sN = 1; u.uC.value.copy(c); u.uT.value = t; u.uW.value = wet ? 1 : 0; u.uY.value = cam.position.y - (wet ? groundY(p.x, p.z) - .5 : 0); u.uS.value = max(dist, cam.position.distanceTo(p)) + 7; m.position.copy(cam.position); m.scale.setScalar(max(dist, cam.position.distanceTo(p)) + 7); } };
  return me;
}
