// จุดสังเกตชิ้นส่วน: ลำแสงอ่อนพุ่งพ้นยอดไม้ให้เห็นจากไกล วงแสงกะพริบที่ตัวชิ้น เข้าใกล้แล้วสว่างขึ้นพร้อมเสียงติ๊งถี่ขึ้น
import * as THREE from 'three';
import { SETS } from './open-gear.js?v=1798611674';
import { inCave, ZONES as LAND, SEAS } from './open-world.js?v=1798604091';
const { min, max, sin, hypot, exp, PI } = Math, sm = (a, b, x) => { x = min(1, max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };

export function createBeacon({ scene, find, P, lead, play, snd }) {
  const WARM = new THREE.Color('#ffe6b0'), MAX = 4, root = new THREE.Group(), pool = []; scene.add(root);
  const beamG = new THREE.CylinderGeometry(1, 1, 1, 28, 1, true).translate(0, .5, 0), quad = new THREE.PlaneGeometry(1, 1);
  const base = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, toneMapped: false };
  for (let i = 0; i < MAX; i++) { const u = { uC: { value: new THREE.Color() }, uA: { value: 0 }, uT: { value: 0 }, uH: { value: 30 } };
    const b = new THREE.Mesh(beamG, new THREE.ShaderMaterial({ ...base, side: THREE.DoubleSide, uniforms: u, vertexShader: 'varying float y; varying vec3 n,v,vq; void main(){ y=position.y; vec4 q=modelViewMatrix*vec4(position,1.); n=normalize(mat3(modelViewMatrix)*vec3(normal.x,0.,normal.z)); v=normalize(-q.xyz); vq=q.xyz; gl_Position=projectionMatrix*q; }',
      fragmentShader: 'varying float y; varying vec3 n,v,vq; uniform vec3 uC; uniform float uA,uT,uH; void main(){ float e=pow(abs(dot(normalize(n),normalize(vec3(v.x,0.,v.z)))),2.2), w=.72+.28*sin(y*uH*.55-uT*3.2); float a=e*w*smoothstep(0.,.03,y)*pow(1.-y,.75)*uA*smoothstep(6.,20.,length(vq)); a=min(a,1.); gl_FragColor=vec4(mix(uC,vec3(1.),.35*e*e)*a*1.25,a*.6);\n#include <colorspace_fragment>\n}' }));
    const h = new THREE.Mesh(quad, new THREE.ShaderMaterial({ ...base, depthTest: false, uniforms: { uC: u.uC, uA: { value: 0 }, uN: { value: 0 }, uT: u.uT }, vertexShader: 'varying vec2 p; void main(){ p=position.xy*2.; vec4 q=modelViewMatrix*vec4(0.,0.,0.,1.); float s=length(modelMatrix[0].xyz); q.xy+=position.xy*s; gl_Position=projectionMatrix*q; }',
      fragmentShader: 'varying vec2 p; uniform vec3 uC; uniform float uA,uN,uT; void main(){ float r=length(p), f=fract(uT*.55), g=exp(-r*r*7.)*.75+exp(-r*r*60.)*.9, ring=exp(-pow((r-f*.92)*16.,2.))*(1.-f)*.7, st=(exp(-abs(p.x)*34.)*exp(-abs(p.y)*3.6)+exp(-abs(p.y)*34.)*exp(-abs(p.x)*3.6))*.55; float far=1.-uN; /* ใกล้แล้วกลางวงโล่ง เห็นตัวไอเทม เหลือวงบางล้อมรอบ */ float rim=exp(-pow((r-.80)*30.,2.))*.30+ring*.35*smoothstep(.5,.72,r); float a=mix((g*.55+ring*.7+st*.6),rim,uN)*uA*smoothstep(1.,.85,r); gl_FragColor=vec4(mix(uC,vec3(1.),exp(-r*r*22.)*.5*far)*a*1.15,min(1.,a*.5));\n#include <colorspace_fragment>\n}' }));
    const g = new THREE.Mesh(beamG, b.material.clone()); g.material.depthTest = false; for (const k of ['uC', 'uT', 'uH']) g.material.uniforms[k] = u[k]; g.material.uniforms.uA = { value: 0 }; g.frustumCulled = false; g.renderOrder = 8; b.add(g); const gA = g.material.uniforms.uA;
    b.frustumCulled = h.frustumCulled = false; b.renderOrder = 9; h.renderOrder = 10; b.visible = h.visible = false; root.add(b, h); pool.push({ b, h, u, gA, a: 0, f: null }); }
  let pT = 0, sT = 0, list = []; const zc = Object.fromEntries([...LAND, ...SEAS].map(z => [z.k, new THREE.Color(SETS[z.k].c)]));
  return { root, pool, tick(dt, t, wet, off) {
    const p = P(lead());
    if ((sT -= dt) < 0) { sT = .3; list = find.finds.filter(f => !find.done(f)).map(f => { const w = find.where(f); return { f, w, d: hypot(w.x - p.x, w.z - p.z) }; }).filter(q => q.d < (q.f.zone === find.zone ? 170 : 70)).sort((a, b) => a.d - b.d).slice(0, MAX); for (const s of pool) if (s.f && !list.some(q => q.f === s.f)) s.f = null; for (const q of list) if (!pool.some(s => s.f === q.f)) { const s = pool.find(s => !s.f); if (s) { s.f = q.f; s.a = 0; } } }
    let near = null, nd = 1e9; const lead1 = list.find(q => !find.done(q.f))?.f;
    for (const s of pool) { const on = s.f && !find.done(s.f) && !off; s.a += ((on ? 1 : 0) - s.a) * (1 - exp(-dt * 4)); s.b.visible = s.h.visible = s.a > .01; if (!s.b.visible) continue; if (s.f && !find.done(s.f)) s.w = find.where(s.f); const w = s.w; if (!w) continue; const d = hypot(w.x - p.x, w.z - p.z), d3 = d + Math.abs(w.y - p.y) * .4, close = sm(16, 3, d3), blink = .62 + .38 * sin(t * (2.6 + 3 * close)), cave = inCave(w.x, w.z) > .1, H = cave ? 4.5 : 38;
      if (on && d3 < nd) { nd = d3; near = w; } if (s.f) s.u.uC.value.copy(zc[s.f.zone]).lerp(WARM, .75); s.u.uT.value = t; s.u.uH.value = H; s.b.position.set(w.x, w.y - .3, w.z); const r = .20 + .009 * min(80, d); s.b.scale.set(r, H, r); s.bm = (s.bm || 0) + ((s.f && s.f === lead1 ? 1 : 0) - (s.bm || 0)) * (1 - exp(-dt * 3)); s.b.visible = s.b.visible && s.bm > .02; s.u.uA.value = s.bm * s.a * (.022 + .05 * sm(8, 50, d)) * (.7 + .3 * blink) * (1 - .5 * close) * (wet ? .8 : 1); s.gA.value = s.u.uA.value * .30;
      s.h.position.set(w.x, w.y + .35, w.z); const nr = sm(24, 11, d3); s.h.material.uniforms.uN.value = nr; s.h.scale.setScalar(((1.2 + .8 * blink + .03 * min(80, d)) * (1 - nr) + (2.0 + .08 * blink) * nr) * (.7 + .3 * s.bm * (1 - nr) + .3 * nr)); s.h.material.uniforms.uA.value = s.a * (d < 26 ? 1 : max(.6, 1 - (d - 26) / 60)) * (.35 + .75 * blink); }
    // เสียงบอกระยะ: ยิ่งใกล้ยิ่งถี่
    if (near && nd < 17) { if ((pT -= dt) < 0) { pT = .45 + nd * .085; snd.play('ping', { gain: .10 + .13 * (1 - nd / 17), rate: 1.75 - nd * .03 }); play.puff({ x: near.x, y: near.y + .4, z: near.z }, 2, { c: '#fff3c4', up: 1.6, sp: 1.1, s: .06, L: .7, o: .6, r: .95 }); } } else pT = min(pT, .2);
  } };
}
