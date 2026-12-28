// ฝูงปลาแบบสมจริง: ลำตัวมีเกล็ด เหงือก ตา ครีบมีก้าน สะบัดตัวว่าย และแตกฝูงหลบเมื่อน้องเข้าใกล้
import * as THREE from 'three';
import { groundY } from './open-world.js?v=1798469809';
const { sin, cos, PI, min, max, hypot, atan2, exp } = Math, TAU = PI * 2;
const PRO = [[0, .010], [.03, .034], [.08, .058], [.16, .083], [.27, .103], [.4, .112], [.54, .102], [.68, .078], [.82, .05], [.93, .037], [1, .04]];
const prof = s => { let i = 0; while (i < PRO.length - 2 && s > PRO[i + 1][0]) i++; const [a, p] = PRO[i], [b, q] = PRO[i + 1], m0 = i ? (q - PRO[i - 1][1]) / (b - PRO[i - 1][0]) : (q - p) / (b - a), m1 = i < PRO.length - 2 ? (PRO[i + 2][1] - p) / (PRO[i + 2][0] - a) : (q - p) / (b - a), t = (s - a) / (b - a), h = b - a, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * p + (t3 - 2 * t2 + t) * h * m0 + (3 * t2 - 2 * t3) * q + (t3 - t2) * h * m1; };
// deep = ตัวสูงแค่ไหน, fork = หางแฉกแค่ไหน, dor = ครีบหลังยาวแค่ไหน
function geo({ deep, wide, fork, dor }) {
  const V = [], A = [], I = [], zS = s => .5 - s * .8, H = s => prof(s) * deep * (s > .85 ? 1 / Math.sqrt(deep) : 1), W = s => prof(s) * wide * (1 - .55 * max(0, s - .55) / .45), cy = s => -.012 * deep * sin(PI * min(1, s * 1.2));
  const put = (x, y, z, s, h, part, a) => (V.push(x, y, z), A.push(s, h, part, a), V.length / 3 - 1);
  const NS = 30, NR = 18; for (let i = 0; i <= NS; i++) { const s = (i / NS) ** 1.15; for (let j = 0; j < NR; j++) { const a = j / NR * TAU, c = cos(a), n = sin(a); put(Math.sign(c) * Math.abs(c) ** .9 * W(s), cy(s) + n * H(s), zS(s), s, n, 0, Math.asin(n)); } }
  for (let i = 0; i < NS; i++) for (let j = 0; j < NR; j++) { const a = i * NR + j, b = i * NR + (j + 1) % NR, c = a + NR, d = b + NR; I.push(a, b, c, b, d, c); }
  { const n = put(0, cy(0), .503, 0, 0, 0, 0); for (let j = 0; j < NR; j++) I.push(n, (j + 1) % NR, j); }
  const sheet = (nu, nv, f) => { const o = V.length / 3; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const u = i / nu, v = j / nv, q = f(u, v); put(q[0], q[1], q[2], .5 - q[2], v, 1, u); } for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = o + i * (nv + 1) + j, b = a + nv + 1; I.push(a, b, a + 1, b, b + 1, a + 1); } };
  // u = ก้านครีบ, v = จากโคนไปปลาย
  sheet(16, 5, (u, v) => { const w = u * 2 - 1, L = .085 + fork * Math.abs(w) ** 1.4; return [0, w * (.036 + v * (.1 + .03 * fork / .12) * (1 - .12 * v)), -.275 - v * L]; });
  sheet(12, 4, (u, v) => { const s = .36 + u * dor, k = sin(PI * min(1, u * .8 + .16)) ** .7 * (1 - .45 * u); return [0, cy(s) + H(s) * .93 + v * .085 * k * Math.sqrt(deep), zS(s) - v * .05]; });
  sheet(8, 3, (u, v) => { const s = .67 + u * .13, k = 1 - .6 * u; return [0, cy(s) - H(s) * .92 - v * .06 * k, zS(s) - v * .045]; });
  for (const q of [1, -1]) { sheet(6, 3, (u, v) => { const s = .28 + v * .13, k = (u - .5) * (.03 + .05 * v); return [q * (W(.28) * .93 + v * .045), cy(.3) - H(.3) * .35 + k - v * .02, zS(s) - u * .02]; }); sheet(5, 3, (u, v) => { const s = .46 + u * .05; return [q * (.012 + v * .02), cy(s) - H(s) * .9 - v * .042 * (1 - .4 * u), zS(s) - v * .04]; });
    const o = V.length / 3, s = .115, ex = W(s) * .86, ey = cy(s) + H(s) * .24, ez = zS(s), r = .0165 + .004 * (deep - 1); for (let i = 0; i <= 5; i++) for (let j = 0; j < 14; j++) { const t = i / 5, a = j / 14 * TAU; put(q * (ex + .009 * Math.sqrt(1 - t * t)), ey + r * t * sin(a), ez + r * t * cos(a), t, 0, 2, a); } for (let i = 0; i < 5; i++) for (let j = 0; j < 14; j++) { const a = o + i * 14 + j, b = o + i * 14 + (j + 1) % 14; I.push(a, a + 14, b, b, a + 14, b + 14); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.setAttribute('aS', new THREE.Float32BufferAttribute(A, 4)); g.setIndex(I); g.computeVertexNormals();
  const n = g.attributes.normal, p = g.attributes.position; for (let i = 0; i < n.count; i++) if (A[i * 4 + 2] !== 1 && n.getX(i) * p.getX(i) < 0) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i)); return g;
}
// หลัง, ข้างตัว, ท้อง, ครีบ, แถบ, ลาย 0 จุด 1 บั้ง 2 ลายหลังแบบปลาทู
const KIND = {
  trout: { s: { deep: .98, wide: .6, fork: .05, dor: .15 }, c: ['#4c5236', '#9a9a7c', '#d8d3bd', '#8a7f5c', '#a8705f'], p: 0, L: .62 },
  perch: { s: { deep: 1.38, wide: .66, fork: .06, dor: .32 }, c: ['#3f4a30', '#8d8a58', '#d9d2b4', '#9a5a38', '#7f8450'], p: 1, L: .5 },
  carp: { s: { deep: 1.28, wide: .8, fork: .075, dor: .3 }, c: ['#4a3f2a', '#94794a', '#cbb98e', '#6f5538', '#94794a'], p: 3, L: .74 },
  mackerel: { s: { deep: .84, wide: .62, fork: .12, dor: .13 }, c: ['#23424e', '#93a9ae', '#dfe5e2', '#5c6e72', '#93a9ae'], p: 2, L: .56 },
  bream: { s: { deep: 1.62, wide: .58, fork: .1, dor: .36 }, c: ['#5d6468', '#a7afb0', '#e3e4de', '#7c8486', '#a7afb0'], p: 3, L: .52 },
  snapper: { s: { deep: 1.42, wide: .68, fork: .085, dor: .36 }, c: ['#6e2f2a', '#a8635a', '#dcc3b6', '#8f4038', '#a8635a'], p: 3, L: .6 },
};
export function createFish({ parent, U, DN, P }) {
  const mat = K => { const m = new THREE.MeshStandardMaterial({ roughness: .36, metalness: .12, envMapIntensity: .75, side: 2 }); m.onBeforeCompile = s => { s.uniforms.uT = U.uT; K.c.forEach((c, i) => s.uniforms['c' + i] = { value: new THREE.Color(c) }); s.uniforms.uK = { value: K.p };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aS; attribute vec3 aF; varying vec4 vF; varying vec3 vO; varying float vR;').replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
  float fs=clamp(.5-position.z,0.,1.), fa=(.010+.085*fs*fs)*aF.y, fp=aF.x-fs*5.4; objectNormal.z+=objectNormal.x*(-fa*5.4*cos(fp)+.17*fs*aF.y*sin(fp));`).replace('#include <begin_vertex>', '#include <begin_vertex>\n vF=aS; vO=position; vR=aF.z; transformed.x+=fa*sin(fp);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec4 vF; varying vec3 vO; varying float vR; uniform vec3 c0,c1,c2,c3,c4; uniform float uK; float gFin,gSc;
float fh(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453); }
float fn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(fh(i),fh(i+vec2(1,0)),f.x),mix(fh(i+vec2(0,1)),fh(i+vec2(1,1)),f.x),f.y); }`)
    .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
  { float k=1.-smoothstep(1.1,2.4,vViewPosition.z), b=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))); if(b<k*1.02) discard; }`)
    .replace('#include <color_fragment>', `#include <color_fragment>
  { float s=vF.x,h=vF.y; vec3 c; gFin=0.; gSc=0.;
    if(vF.z>1.5){ c=mix(vec3(.006),mix(vec3(.42,.36,.2),vec3(.6,.58,.5),smoothstep(.55,.9,s)),smoothstep(.5,.58,s)); c*=1.-.75*smoothstep(.86,1.,s); gFin=2.; }
    else if(vF.z>.5){ float r=abs(fract(vF.w*13.)-.5)*2.; c=c3*mix(.62,1.15,smoothstep(.1,.7,r))*mix(1.1,.8,h); gFin=1.; }
    else { float n=fn(vec2(s*17.+vR*9.,h*5.)); c=mix(c2,c1,smoothstep(-.78,-.12,h+.18*(n-.5))); c=mix(c,c4,exp(-pow((h-.08)*4.5,2.))*.55*smoothstep(.2,.35,s)); c=mix(c,c0,smoothstep(.12,.72,h+.22*(n-.5)));
      if(uK<.5){ vec2 q=vec2(s*30.,vF.w*7.); vec2 i=floor(q); vec2 o=vec2(fh(i+vR),fh(i+7.3+vR))*.6+.2; float d=length(fract(q)-o); c=mix(c,c*.22,(1.-smoothstep(.13,.24,d))*step(.35,fh(i+3.1))*smoothstep(-.15,.25,h)*step(.12,s)); }
      else if(uK<1.5){ float b=smoothstep(.1,.75,sin(s*40.+1.4*n)); c=mix(c,c0*.42,b*smoothstep(-.55,.25,h)*smoothstep(.22,.32,s)*(1.-smoothstep(.84,.95,s))*.75); }
      else if(uK<2.5){ float b=smoothstep(-.1,.5,sin(s*70.+5.*fn(vec2(s*12.,h*4.))+h*3.)); c=mix(c,c0*.25,b*smoothstep(.12,.4,h)*step(.17,s)*.85); }
      // เกล็ดซ้อนแบบกระเบื้อง
      vec2 g=vec2(s*46.,vF.w*8.6); float row=floor(g.y); g.x+=.5*mod(row,2.); vec2 f=fract(g)-.5; float e=length(vec2(f.x+.22,f.y*.92)); float body=smoothstep(.235,.26,s)*(1.-smoothstep(.93,1.,s)); float far=1.-smoothstep(3.,9.,vViewPosition.z);
      gSc=body*far; c*=mix(1.,mix(1.12,.58,smoothstep(.36,.62,e)),gSc); c*=mix(1.,.86+.3*fh(vec2(floor(g.x),row)),body);
      // ฝาเหงือก ปาก เส้นข้างตัว
      float gl=s-.232+.05*h*h; c*=1.-.6*(1.-smoothstep(.0,.0065,abs(gl)))*smoothstep(.95,.6,abs(h)); float mo=abs(h+.22+s*3.4); c*=1.-.7*(1.-smoothstep(.03,.11,mo))*(1.-smoothstep(.055,.075,s));
      float ll=abs(h-.16-.22*(1.-s)); c*=1.-.28*(1.-smoothstep(.015,.05,ll))*body; c*=.9+.2*n; }
    diffuseColor.rgb=c*(.86+.28*vR); }`)
    .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor=gFin>1.5?.08:gFin>.5?.6:roughnessFactor+.12*gSc;')
    .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n if(gFin>.5&&gFin<1.5) totalEmissiveRadiance+=diffuseColor.rgb*.16;'); }; m.customProgramCacheKey = () => 'openfish'; return m; };
  const N = 15, rr = (a, b) => a + (b - a) * Math.random(), O = new THREE.Object3D(); O.rotation.order = 'YXZ';
  const S = [['trout', 72, -20], ['perch', 63, -25], ['carp', 74, -33], ['mackerel', 0, 146], ['bream', -32, 147], ['snapper', 32, 147]].map(([k, x, z], n) => { const K = KIND[k], g = geo(K.s), aF = new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3), m = new THREE.InstancedMesh(g, mat(K), N); aF.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aF', aF); m.frustumCulled = false; parent.add(m);
    const F = Array.from({ length: N }, (_, i) => ({ a: rr(-.75, .75), r: rr(-1.5, 1.5), y: rr(-.9, .9), z: K.L * rr(.72, 1.25), ph: rr(0, TAU), w: rr(.7, 1.3), o: new THREE.Vector3(), v: new THREE.Vector3(), p: null, yaw: 0, pt: 0, sp: .6, rnd: Math.random() })); return { m, aF, F, x, z, a: n * 2.1, dir: n & 1 ? -1 : 1, n }; });
  return { S, tick(dt, T) { const L = DN.map(d => P(d)); for (const s of S) { const near = hypot(s.x - L[0].x, s.z - L[0].z) < 46; s.m.visible = near; if (!near) continue; s.a += s.dir * dt * (.15 + .05 * sin(T * .23 + s.n));
    for (let i = 0; i < N; i++) { const f = s.F[i], a = s.a + f.a + .1 * sin(T * .31 * f.w + f.ph), R1 = 5.4 + f.r + .7 * sin(T * .27 + f.ph) + 1.1 * sin(T * .11 + s.n); let x = s.x + cos(a) * R1, z = s.z + sin(a) * R1; const h = groundY(x, z); let y = min(-.8, max(h + .55, -3 - .5 * s.n % 2 + f.y + .25 * sin(T * .4 * f.w + f.ph)));
      // หลบน้องแล้วค่อยกลับเข้าฝูง
      if (!f.p) f.p = new THREE.Vector3(x, y, z); for (const q of L) { const ex = f.p.x - q.x, ey = f.p.y - q.y - .7, ez = f.p.z - q.z, d = hypot(ex, ey, ez) || .1; if (d < 2.7) { const k = (2.7 - d) / d * 16 * dt; f.v.x += ex * k; f.v.y += ey * k * .6; f.v.z += ez * k; } }
      f.v.addScaledVector(f.o, -dt * 1.5).multiplyScalar(exp(-dt * 1.9)); f.o.addScaledVector(f.v, dt); x += f.o.x; y += f.o.y; z += f.o.z; const g = groundY(x, z); y = min(-.6, max(g + .35, y)); const vx = x - f.p.x, vy = y - f.p.y, vz = z - f.p.z, v = hypot(vx, vz) / max(dt, .004); f.p.set(x, y, z);
      if (v > .08) { let q = atan2(vx, vz) - f.yaw; q -= TAU * Math.round(q / TAU); f.yaw += q * (1 - exp(-dt * 7)); f.pt += (max(-.5, min(.5, -atan2(vy, hypot(vx, vz)))) - f.pt) * (1 - exp(-dt * 4)); f.bk = (f.bk || 0) + (max(-.5, min(.5, -q * 1.2)) - (f.bk || 0)) * (1 - exp(-dt * 5)); }
      f.sp += (min(v, 5) - f.sp) * (1 - exp(-dt * 5)); f.ph2 = (f.ph2 ?? f.ph) + dt * (4.2 + 4.6 * f.sp) * f.w; O.position.copy(f.p); O.rotation.set(f.pt, f.yaw, f.bk || 0); O.scale.setScalar(g > -1.3 ? .001 : f.z); O.updateMatrix(); s.m.setMatrixAt(i, O.matrix); s.aF.setXYZ(i, f.ph2, min(1.35, .5 + .32 * f.sp), f.rnd); }
    s.m.instanceMatrix.needsUpdate = true; s.aF.needsUpdate = true; } } };
}
