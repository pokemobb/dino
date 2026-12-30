// แดนล่า: ระหว่างสู้บอสมีเส้นเขตบนพื้น เดินชนแล้วหยุด ต้องดันต่อถึงจะออกได้ ออกแล้วยังมีเวลากลับเข้ามาก่อนบอสเลิกสู้
import * as THREE from 'three';
import { groundY } from './open-world.js?v=1798638468';
const { min, max, hypot, sin, cos, exp, PI, ceil } = Math, TAU = PI * 2, PUSH = 1.5, BACK = 10, RL = 84, RX = 36;
export const EDGE = { on: false, out: false, gone: false, x: 0, z: 0, R: 0 };
export function createBorder({ scene, P, lead, lands, foes, ARENA, toast, snd, buzz }) {
  const n = 180, H = 5.5, g = new THREE.BufferGeometry(), pos = new Float32Array((n + 1) * 6), uv = new Float32Array((n + 1) * 4), I = [];
  for (let i = 0; i <= n; i++) { uv.set([i / n, 0, i / n, 1], i * 4); if (i) { const a = i * 2 - 2; I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(I);
  const u = { uP: { value: new THREE.Vector3() }, uT: { value: 0 }, uK: { value: 0 }, uH: { value: 0 }, uL: { value: 1 } };
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: 2, transparent: true, depthWrite: false, uniforms: u, vertexShader: 'varying vec2 v; varying vec3 w; void main(){ v=uv; w=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec2 v; varying vec3 w; uniform vec3 uP; uniform float uT,uK,uH,uL; float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      void main(){ float d=distance(w.xz,uP.xz), a=v.x*uL, s=n(vec2(a*.35,v.y*2.2-uT*.35))*.6+n(vec2(a*1.1+4.,v.y*5.-uT*.8))*.4; float near=smoothstep(26.,5.,d), up=pow(1.-v.y,2.2), base=smoothstep(.07,.0,v.y);
        float al=uK*(near*(up*smoothstep(.25,.8,s)*.50+base*.55)+base*.16*smoothstep(75.,20.,d)); vec3 c=mix(vec3(.86,.30,.14),vec3(1.,.62,.34),base*.6+uH*.4); gl_FragColor=vec4(c,al*(1.+.5*uH)); #include <colorspace_fragment>
      }`.replace('#include', '\n#include') })); m.frustumCulled = false; m.visible = false; m.renderOrder = 7; m.userData.world = 1; scene.add(m);
  const el = document.createElement('div'); el.id = 'edge'; el.hidden = true; el.innerHTML = '<b></b><i><u></u></i>'; document.body.append(el); const tx = el.firstChild, bar = el.querySelector('u'); let last = '';
  const say = (t, k) => { el.hidden = !t; if (!t) { last = ''; return; } if (t !== last) { last = t; tx.textContent = t; } bar.style.transform = `scaleX(${max(0, min(1, k)).toFixed(3)})`; };
  let push = 0, touch = 0, left = 0, key = '', hot = 0;
  const lay = () => { for (let i = 0; i <= n; i++) { const a = i / n * TAU, x = EDGE.x + sin(a) * EDGE.R, z = EDGE.z + cos(a) * EDGE.R, y = max(groundY(x, z), 0); pos.set([x, y - .1, z, x, y + H, z], i * 6); } g.attributes.position.needsUpdate = true; u.uL.value = TAU * EDGE.R; };
  const off = () => { EDGE.on = EDGE.out = EDGE.gone = false; key = ''; push = touch = 0; say(''); };
  return { EDGE,
    // กันไม่ให้หลุดเขตโดยไม่ตั้งใจ: คืนตำแหน่งใหม่ที่อยู่ในเขต
    hold(p, x, z, dt, want) { if (!EDGE.on || EDGE.out) return [x, z]; const dx = x - EDGE.x, dz = z - EDGE.z, r = hypot(dx, dz); if (r <= EDGE.R - .4) return [x, z];
      const wasOut = hypot(p.x - EDGE.x, p.z - EDGE.z) > EDGE.R + 3; if (wasOut) { EDGE.out = true; left = BACK; return [x, z]; }
      if (!touch) { snd.play(snd.has?.('charge') ? 'charge' : 'thud', { gain: .2, rate: 1.3 }); buzz?.(18); } touch = .35; if (want > .3) push += dt;
      if (push >= PUSH) { EDGE.out = true; left = BACK; push = 0; return [x, z]; } const k = (EDGE.R - .4) / r; return [EDGE.x + dx * k, EDGE.z + dz * k]; },
    tick(dt, T) { const L = lands.in, rex = !L && foes.bossA?.f?.alive, on = L ? !!foes.mons?.fighting : !!rex, id = L ? L.k : 'rex';
      if (!on) { if (EDGE.on) off(); } else { if (!EDGE.on || key !== id) { if (EDGE.on) off(); EDGE.on = true; key = id; EDGE.x = L ? L.x : ARENA.x; EDGE.z = L ? L.z : ARENA.z; EDGE.R = L ? RL : RX; lay(); }
        const p = P(lead()), r = hypot(p.x - EDGE.x, p.z - EDGE.z); touch = max(0, touch - dt); if (!touch) push = max(0, push - dt * 2);
        if (EDGE.out) { if (r < EDGE.R - 1.5) { EDGE.out = false; say(''); toast('กลับเข้าแดนล่าแล้ว', 1.6); } else if (!EDGE.gone) { left -= dt; if (left <= 0) { EDGE.gone = true; say(''); toast(L ? 'บอสเลิกไล่แล้ว พลังจะค่อย ๆ ฟื้น' : 'บอสกลับไปเฝ้าลาน', 3); } else say(`กลับเข้าแดนล่าใน ${ceil(left)} วินาที`, left / BACK); } }
        else say(touch ? 'ขอบแดนล่า เดินดันต่อเพื่อถอยออก' : '', push / PUSH); }
      u.uK.value += ((EDGE.on ? 1 : 0) - u.uK.value) * (1 - exp(-dt * 3)); hot += ((touch || EDGE.out ? 1 : 0) - hot) * (1 - exp(-dt * 6)); u.uH.value = hot; m.visible = u.uK.value > .01; if (m.visible) { u.uT.value = T; u.uP.value.copy(P(lead())); } } };
}
