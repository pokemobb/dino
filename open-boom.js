// แรงระเบิดของปืนเกราะ: พื้นแตกเป็นรอยเรืองแสง คลื่นกระแทก หินกระเด็น ฝุ่น โดมพลังงาน
// แรงของแต่ละปืนไม่เท่ากัน ปืนยิงรัวเบา ปืนนัดเดียวหนัก สะเทือนที่พื้นกับเศษหิน กล้องถูกผลักครั้งเดียว ไม่สั่น
import * as THREE from 'three';
import { groundY, U } from './open-world.js?v=1798603110';
import { createBurst } from './open-burst.js?v=1798603110';
const { sin, cos, min, max, hypot, random, PI } = Math, TAU = PI * 2, V3 = THREE.Vector3, R = (a = 0, b = 1) => a + (b - a) * random();
// pw แรงกระแทก, r ขนาด, n เส้นแสง, cr รัศมีพื้นแตก, rk หิน, sl แผ่นหินแตก, snd เสียงระเบิด, ps แรงผลักกล้อง
export const BOOM = {
  plasma: { pw: .9, r: 2.47, n: 56, cr: 2.3, rk: 8, sl: 6, ps: .34, snd: 'boom_energy' }, volt: { pw: .55, r: 1.81, n: 34, cr: 1.8, rk: 5, sl: 2, ps: .2, snd: 'boom_zap' }, torp: { pw: 1, r: 2.80, n: 30, cr: 2.6, rk: 11, sl: 7, ps: .42, snd: 'boom_fire' }, laser: { pw: .25, r: 0.91, n: 9, rk: 1 },
  slug: { pw: 1.1, r: 2.15, n: 40, cr: 2.8, rk: 14, sl: 9, ps: .5, snd: 'boom_rail' }, ember: { pw: .12, r: 0.82, n: 5, rk: 1 }, grav: { pw: 1.2, r: 3.46, n: 70, cr: 3.2, rk: 14, sl: 12, lift: .5, ps: .46, snd: 'boom_grav' }, shell: { pw: .8, r: 2.31, n: 16, cr: 2.1, rk: 8, sl: 4, ps: .3, snd: 'boom_fire' },
  sonar: { pw: .6, r: 2.64, n: 26, rk: 6, sl: 2, ps: .16, snd: 'boom_wave' }, saw: { pw: .4, r: 1.15, n: 12, cr: 1.3, rk: 6, sl: 2, ps: .16, snd: 'boom_metal' }, spear: { pw: .8, r: 1.98, n: 24, cr: 2, rk: 9, sl: 6, ps: .36, snd: 'boom_steam' }, jelly: { pw: .35, r: 1.57, n: 26, cr: 1.2, rk: 3, ps: .1, snd: 'boom_zap' },
  // โหมดคลั่ง
  nova: { pw: 1.2, r: 4.6, n: 72, cr: 3, rk: 15, sl: 9, ps: .26, snd: 'boom_energy' }, trc: { pw: .2, r: 1.7, n: 8, rk: 1 }, rail: { pw: 1.25, r: 4, n: 64, cr: 3, rk: 16, sl: 10, ps: .34, snd: 'boom_rail' },
  end: { pw: 1.5, r: 4.12, n: 90, cr: 3.8, rk: 20, sl: 12, ps: .55, snd: 'boom_fire' } };

let dkT = 0;
export function createBoom({ scene, fx, play, snd, isUnder }) {
  const B$ = createBurst({ scene });
  const root = new THREE.Group(); root.name = 'boom'; scene.add(root);
  // รอยแตกบนพื้น แนบตามเนินจริง
  const N = 12, DEC = Array.from({ length: 9 }, () => { const g = new THREE.PlaneGeometry(2, 2, N, N).rotateX(-PI / 2), m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { uC: { value: new THREE.Color() }, uA: { value: 0 }, uS: { value: 0 } }, vertexShader: 'varying vec2 u; void main(){ u=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec2 u; uniform vec3 uC; uniform float uA,uS;
    vec2 h(vec2 p){ p+=uS; return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5453); }
    float edge(vec2 x){ vec2 n=floor(x),f=fract(x),mr,mg; float d=8.; for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ vec2 g=vec2(i,j),r=g+h(n+g)-f; float q=dot(r,r); if(q<d){d=q;mr=r;mg=g;} } d=8.; for(int j=-2;j<=2;j++)for(int i=-2;i<=2;i++){ vec2 g=mg+vec2(i,j),r=g+h(n+g)-f; if(dot(mr-r,mr-r)>.00001) d=min(d,dot(.5*(mr+r),normalize(r-mr))); } return d; }
    void main(){ float r=length(u); if(r>1.) discard; float a=atan(u.y,u.x), jag=.72+.2*sin(a*3.+uS)+.12*sin(a*7.+uS*2.); vec2 q=u*(3.2-r*.9)+sin(u.yx*7.+uS)*.05; float e=edge(q), w=.085*(1.-r*.8)+.012, grow=smoothstep(0.,.10,uA)*jag, inn=1.-smoothstep(grow*.7,grow,r), cr=(1.-smoothstep(w*.45,w,e))*inn, halo=exp(-e*13.)*inn;
      float life=1.-smoothstep(2.6,4.6,uA), hot=exp(-uA*1.15), fl=exp(-uA*13.); vec3 c=uC*(halo*.55*hot+pow(max(0.,1.-r),2.)*fl*1.6)+mix(uC,vec3(1.),.55*hot)*cr*hot*1.7; float dark=max(cr*.82,(1.-smoothstep(.05,.62,r))*.42)*life; gl_FragColor=vec4(c*life,dark);
      #include <colorspace_fragment>
    }` })); m.visible = false; m.frustumCulled = false; m.renderOrder = 2; m.t = 9; root.add(m); return m; }); let di = 0;
  const crack = (x, z, r, c) => { const m = DEC[di = (di + 1) % DEC.length], P = m.geometry.attributes.position; for (let j = 0, k = 0; j <= N; j++) for (let i = 0; i <= N; i++, k++) { const X = x + (i / N * 2 - 1) * r, Z = z + (j / N * 2 - 1) * r; P.setXYZ(k, X, groundY(X, Z) + .05, Z); } P.needsUpdate = true; m.t = 0; m.visible = true; m.material.uniforms.uC.value.set(c); m.material.uniforms.uS.value = R(0, 40); };
  // โดมพลังงานขยาย
  const sg = new THREE.SphereGeometry(1, 32, 20), DOM = Array.from({ length: 8 }, () => { const m = new THREE.Mesh(sg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uC: { value: new THREE.Color() }, uK: { value: 0 } }, vertexShader: 'varying vec3 n,v; void main(){ vec4 q=modelViewMatrix*vec4(position,1.); n=normalMatrix*normal; v=-q.xyz; gl_Position=projectionMatrix*q; }', fragmentShader: 'varying vec3 n,v; uniform vec3 uC; uniform float uK; void main(){ float f=abs(dot(normalize(n),normalize(v))), q=1.-uK; gl_FragColor=vec4(mix(uC,vec3(1.),.35*q)*(pow(1.-f,1.7)*smoothstep(0.,.30,f)*.95*q*q*q+pow(f,4.)*1.5*pow(q,6.)),1.);\n#include <colorspace_fragment>\n}' })); m.visible = false; m.renderOrder = 8; m.t = 9; root.add(m); return m; }); let oi = 0;
  const dome = (p, r, c, L = .42) => { const m = DOM[oi = (oi + 1) % DOM.length]; m.position.copy(p); m.r = r; m.L = L; m.t = 0; m.material.uniforms.uC.value.set(c); m.visible = true; };
  const g = new V3(); let last = 0, lit = 0, tr = 0, T = 0, pend = [];
  return {
    // p จุดปะทะ  s จุดที่เราอยู่  soft = เพื่อนยิง (ไม่สั่นกล้อง ไม่แตกพื้น)
    burst: B$,
    at(k, p, c, s, soft, ally) { const B = BOOM[k]; if (!B) return; const sea = isUnder() || p.y < -.3, gy = groundY(p.x, p.z), low = p.y - gy < 3.4, D = hypot(p.x - s.x, p.z - s.z), near = min(1, 14 / (D + 4)), q = soft ? .4 : 1, r = min(B.r, max(.5, D * .42)) * (soft ? .55 : 1), n = B.n * q | 0, fire = !sea && (k === 'torp' || k === 'shell' || k === 'ember' || k === 'end' || k === 'nova'), gold = '#ffb866', e = new V3(p.x, max(p.y, gy + .25), p.z), later = (t, f) => pend.push([t, f]);
      // ลูกระเบิดของแต่ละปืน
      if (k === 'plasma') { B$.ball(e, c, r * 1.15, n); B$.shell(e, r * 1.8, c, .28); B$.sparks(e, 14 * q | 0, gold, 7); }
      else if (k === 'volt') { B$.ball(e, c, r, n, { L: .24, w: .045 }); for (let i = 0; i < 9 * q; i++) { const a = R(0, TAU); let x = e.x, y = e.y, z = e.z; for (let j = 0; j < 4; j++) { const X = x + cos(a) * R(.2, .6) * r + R(-.25, .25), Y = max(gy + .08, y - R(-.1, .5)), Z = z + sin(a) * R(.2, .6) * r + R(-.25, .25); B$.beam({ x, y, z }, { x: X, y: Y, z: Z }, c, .035, .16 + j * .03); x = X; y = Y; z = Z; } } }
      // ดาวหางระเบิดซ้อน: แสงวาบ ลูกไฟ โดมสองชั้น สะเก็ดสองสี แล้วแตกซ้ำข้าง ๆ
      else if (k === 'nova') { B$.ball(e, c, r * 1.15, n, { L: .42, flare: 1.4 }); B$.glow(e, r * 1.2, '#fff0d8', .13, .9); B$.shell(e, r * 2.3, c, .36); B$.shell(e, r * 1.4, '#fff1d8', .22); fire && B$.fire(e, r * .8, 7); B$.sparks(e, 26, gold, 11, { up: 5, L: .9, g: 10 }); B$.sparks(e, 16, c, 8, { up: 3, L: .7 }); for (const a of [R(0, TAU), R(0, TAU)]) later(R(.07, .16), () => { const o = { x: e.x + cos(a) * r * .6, y: e.y + R(-.3, .9), z: e.z + sin(a) * r * .6 }; fire && B$.fire(o, r * .45, 3); B$.shell(o, r * .9, c, .22); }); }
      else if (k === 'trc') { B$.glow(e, r * .8, c, .09); B$.sparks(e, 6, gold, 8, { up: 2, L: .4, w: .024 }); if (T - tr > .26) { tr = T; B$.ball(e, c, r * 1.25, 16, { L: .22 }); B$.shell(e, r * 2, c, .2); snd.play('boom_metal', { gain: .2, rate: R(.8, 1) }); } }
      // ปืนราง: แทงทะลุ มีลำแสงพุ่งออกหลังเป้าและสายฟ้าแตกแขนง
      else if (k === 'rail') { const d = g.set(p.x - s.x, 0, p.z - s.z).normalize(), dx = d.x, dz = d.z; B$.ball(e, c, r, n, { L: .32, flare: 1.8 }); B$.shell(e, r * 2.6, '#ffffff', .2); B$.shell(e, r * 1.8, c, .34); B$.beam(e, { x: e.x + dx * 9, y: e.y + .6, z: e.z + dz * 9 }, c, .22, .28); B$.sparks(e, 30, c, 13, { d: new V3(dx, .2, dz), up: 3, L: .7 }); for (let i = 0; i < 6; i++) { const a = R(0, TAU); let x = e.x, y = e.y, z = e.z; for (let j = 0; j < 3; j++) { const X = x + cos(a) * R(.3, .8) * r + R(-.3, .3), Y = max(gy + .1, y + R(-.5, .6)), Z = z + sin(a) * R(.3, .8) * r + R(-.3, .3); B$.beam({ x, y, z }, { x: X, y: Y, z: Z }, c, .04, .16 + j * .04); x = X; y = Y; z = Z; } } }
      else if (k === 'laser') { B$.ball(e, c, r, n, { L: .18, flare: 1.3 }); B$.sparks(e, 5 * q | 0, c, 6, { L: .45 }); }
      else if (k === 'slug') { B$.ball(e, c, r, n, { L: .3, flare: 1.6 }); B$.shell(e, r * 2.2, '#ffffff', .22); if (!sea && low && !soft) B$.column({ x: p.x, y: gy, z: p.z }, 2.3, 9, '#9b9080'); B$.sparks(e, 18 * q | 0, gold, 8, { up: 5, L: 1 }); }
      else if (k === 'ember') { B$.glow(e, .55 * q, '#ff9a3a', .12); fire && B$.fire(e, .55 * q, 1); B$.sparks(e, 5 * q | 0, '#ffb35a', 5, { L: .5 }); }
      else if (k === 'grav') { B$.suck(e, c, r * 1.7, n * .6 | 0); B$.glow(e, r * .7, c, .34, .8); const f = () => { B$.ball(e, c, r * 1.1, n, { L: .42 }); B$.shell(e, r * 2.1, c, .4); B$.light(p.x, p.z, r * 3.6, c, 1.8, .4); }; soft ? f() : later(.28, f); }
      else if (k === 'sonar') { B$.ball(e, c, r * .8, n, { L: .4, w: .03 }); for (let i = 0; i < 3; i++) B$.pf(3, e.x, e.y, e.z, { L: .38 + i * .08, s0: r * .2, s1: r * (1.2 + i * .55), c, o: .8, wait: i * .08 }); }
      else if (k === 'saw') { const d = g.set(p.x - s.x, 0, p.z - s.z).normalize().negate(); B$.glow(e, r, '#ffd9a0', .13); B$.sparks(e, 30 * q | 0, '#ffc070', 9, { d, up: 5, L: .75, w: .026 }); B$.sparks(e, 12 * q | 0, c, 6); }
      else if (k === 'spear') { B$.ball(e, '#fff0d8', r * .8, n, { L: .26 }); B$.smoke(e, r * 1.1, 8 * q | 0, '#eef3f4', { o: .7, v: 1.5, L: 1.3, up: .9 }); if (!sea && !soft) B$.column(e, 1.9, 5, '#f2f6f7'); }
      else if (k === 'jelly') { B$.ball(e, c, r, n, { L: .4, w: .03, flare: .6 }); B$.shell(e, r * 1.3, c, .36); for (let i = 0; i < 5 * q; i++) { const a = R(0, TAU); B$.beam(e, { x: e.x + cos(a) * r, y: max(gy + .1, e.y + R(-.8, .8)), z: e.z + sin(a) * r }, '#ffffff', .022, .2); } }
      else { B$.glow(e, r * 1.35, sea ? c : gold, .16, .8); B$.pf(2, e.x, e.y, e.z, { L: .2, s0: r * 1.4, s1: r * 2, c: gold, o: .9 }); if (k === 'end') B$.ball(e, c, r * 1.1, n, { L: .5 }); fire && B$.fire(e, r * (k === 'shell' ? .95 : 1.05), (k === 'end' ? 10 : k === 'torp' ? 8 : 5) * q | 0); B$.sparks(e, (k === 'shell' ? 12 : 26) * q | 0, '#ffb35a', 8, { up: 5, L: 1.1 }); if (k !== 'end') B$.shell(e, r * 1.9, '#fff2dc', .24, .7); }
      if (k !== 'grav' && (k !== 'ember' && k !== 'laser' && k !== 'trc' || T - lit > .14)) { lit = T; if (low) B$.light(p.x, p.z, r * 3.2 + 1, fire ? '#ffa04a' : c, fire ? 2 : 1.6, .22 + r * .10); }
      if (soft) return; g.set(p.x, gy, p.z);
      if (sea) { play.puff(p, 8 + B.pw * 8 | 0, { c: '#dff6ff', sp: 2.6, up: 2.2, s: .2, L: 1.1, g: .5, o: .6 }); fx.wave(p, c, 2 + B.pw * 3); }
      // พื้น: คลื่นกระแทกวิ่งออก หินกับแผ่นพื้นแตกกระเด็น ฝุ่นคลุ้งแล้วจาง
      else if (low) { const f = () => { g.set(p.x, gy, p.z); fx.quake(g, B.pw * near); if (B.pw > .5) fx.wave(g, '#fff1dc', 2.4 + B.pw * 3); fx.rocks(g, B.rk, B.pw, B.lift || 0); if (B.sl) B$.slabs(g, B.sl, B.pw, B.lift || 0); if (B.pw > .3) B$.smoke({ x: g.x, y: gy, z: g.z }, .7 + B.pw * .75, 3 + B.pw * 5 | 0, k === 'spear' ? '#dfe3e2' : '#a89c88', { o: .62, up: .25, v: 1.7, L: 1.8 }); if (B.cr && T - last > .24) { last = T; crack(g.x, g.z, B.cr, fire ? '#ff8a2a' : c); } if (B.pw > .7) fx.rocks({ x: s.x, y: s.y, z: s.z }, 6, .32, 0, 3.4); }; k === 'grav' ? later(.28, f) : f(); }
      if (B.ps && !ally) fx.punch(B.ps * (.45 + .55 * near)); if (B.snd) snd.play(B.snd, { gain: (ally ? .3 : .62) * min(1, .35 + B.pw * .6) * (.4 + .6 * near), rate: R(.93, 1.07) }); if (B.pw > .7 && near > .3 && snd.duck && !ally) { /* เสียงรอบข้างวูบลงแวบเดียว แรงระเบิดจึงเด่น */ clearTimeout(dkT); snd.duck(true); dkT = setTimeout(() => snd.duck(false), 260); } if (B.pw > .7 && !ally) fx.buzz(B.pw > .95 ? [45, 25, 30] : 28); },
    crack, dome,
    clear() { B$.clear(); for (const m of [...DEC, ...DOM]) { m.t = 9; m.visible = false; } pend = []; },
    tick(dt, p) { T += dt; B$.tick(dt, p); for (const m of DEC) if (m.visible) { m.t += dt; m.material.uniforms.uA.value = m.t; if (m.t > 4.6) m.visible = false; } for (const m of DOM) if (m.visible) { m.t += dt; const k = m.t / m.L; if (k >= 1) { m.visible = false; continue; } m.material.uniforms.uK.value = k; m.scale.setScalar(m.r * (.15 + .85 * (1 - (1 - k) ** 3))); } if (pend.length) pend = pend.filter(q => (q[0] -= dt) > 0 || (q[1](), 0)); } };
}
