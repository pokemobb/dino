// บ้านของน้อง: ถ้ำหินมอสเกาะ (ที่นอน) กับกองหญ้าแห้ง (ที่วางอาหาร)
import * as THREE from 'three';
const { sin, cos, PI, min, max, abs, pow } = Math, TAU = PI * 2;
export const CAVE = { x: -3.18, z: -7.6, yaw: .397, k: 1.45 }, FEED = { x: -.2, z: 1.45, r: .72, h: .44 };
const cf = cos(CAVE.yaw), sf = sin(CAVE.yaw);
export const toCave = (x, z) => { const a = x - CAVE.x, b = z - CAVE.z; return [(a * cf - b * sf) / CAVE.k, (a * sf + b * cf) / CAVE.k]; };          // [ข้าง, ลึก(+ = ปากถ้ำ)]
export const fromCave = (lx, lz) => new THREE.Vector3(CAVE.x + (lx * cf + lz * sf) * CAVE.k, 0, CAVE.z + (lz * cf - lx * sf) * CAVE.k);
export const keep = (x, z) => { const [a, b] = toCave(x, z); return abs(a) < 4.95 && b > -5.7 && b < 4.7; };
export const inside = (x, z) => { const [a, b] = toCave(x, z); return abs(a) < 2.2 && b < 2.7 && b > -2.9; };
// ทางวิ่งวนรอบถ้ำ (หน่วยถ้ำ) เก็บเป็นจุดถี่ ๆ
const LP = new THREE.CatmullRomCurve3([[0, 5.6], [2.6, 4.7], [3.95, 2.7], [4.1, -.2], [3.5, -3.5], [1.4, -4.75], [-1.4, -4.75], [-3.5, -3.5], [-4.1, -.2], [-3.95, 2.7], [-2.6, 4.7]].map(q => fromCave(q[0], q[1])), true, 'centripetal').getSpacedPoints(160).slice(0, 160);
export const loopLen = LP.reduce((q, p, i) => q + p.distanceTo(LP[(i + 1) % 160]), 0);
export const loopNear = (x, z) => { let b = 0, d = 1e9; LP.forEach((p, i) => { const q = (p.x - x) ** 2 + (p.z - z) ** 2; if (q < d) { d = q; b = i; } }); return b; };
export const loopAt = (x, z, dir, m) => LP[((loopNear(x, z) + Math.round(dir * m / loopLen * 160)) % 160 + 160) % 160];
// อยู่ข้างหรือหลังถ้ำ: จุดที่ต้องผ่านเพื่ออ้อมกลับมาด้านหน้า
export const around = (x, z) => { const [a, b] = toCave(x, z), s = a < 0 ? -1 : 1; if (inside(x, z) || b > 2.4 || abs(a) > 6 || b < -6) return []; return [[3.5, -3.5], [4.1, -.2], [3.95, 2.9]].filter(q => q[1] > b + .4).map(q => fromCave(s * q[0], q[1])); };

const hash = (x, y, z) => { const s = sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
const noise = (x, y, z) => { const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), f = v => v * v * (3 - 2 * v), u = f(x - X), v = f(y - Y), w = f(z - Z), L = (a, b, t) => a + (b - a) * t; return L(L(L(hash(X, Y, Z), hash(X + 1, Y, Z), u), L(hash(X, Y + 1, Z), hash(X + 1, Y + 1, Z), u), v), L(L(hash(X, Y, Z + 1), hash(X + 1, Y, Z + 1), u), L(hash(X, Y + 1, Z + 1), hash(X + 1, Y + 1, Z + 1), u), v), w); };
const crag = (x, y, z) => { let s = 0, a = .55, f = .75; for (let i = 0; i < 5; i++) { const n = noise(x * f + i * 9, y * f * 1.25, z * f - i * 5); s += a * (i < 1 ? n * 2 - 1 : 1 - 2 * pow(abs(n * 2 - 1), .8)); a *= .5; f *= 2.05; } const st = y * 2.1 + noise(x * .7, y * .4, z * .7) * 2.4, k = st - Math.floor(st); return s + .16 * (min(k * 5, 1) - k); };

export function createHome({ g, hideable, TX, M, cutRock, stoneM, tuft, PLANT, vine, rnd }) {
  const rr = (a, b) => a + (b - a) * rnd(), cave = new THREE.Group();
  // แผ่นเดียวพับจากผิวนอก วนปากถ้ำ เข้าไปเป็นผนังใน [ลึก, ครึ่งกว้าง, สูง, ในถ้ำ]
  const P = [[-3.7, .25, .5, 0], [-3.4, 1.4, 1.7, 0], [-2.6, 2.3, 3.0, 0], [-1.2, 2.75, 3.75, 0], [.3, 2.75, 3.95, 0], [1.3, 2.6, 3.85, 0], [1.9, 2.4, 3.65, 0], [2.12, 2.12, 3.4, .1], [1.95, 1.88, 3.2, .3], [1.2, 1.78, 3.1, .6], [-.4, 1.8, 3.05, .8], [-1.8, 1.6, 2.7, 1], [-2.5, 1.0, 1.9, 1], [-2.75, .1, .5, 1]];
  const cv = new THREE.CatmullRomCurve3(P.map(p => new THREE.Vector3(p[0], p[1], p[2])), false, 'centripetal'), nu = 110, nv = 170, pos = [], ins = [], ix = [];
  for (let j = 0; j <= nv; j++) { const q = cv.getPoint(j / nv), f = j / nv * (P.length - 1), i0 = min(P.length - 2, f | 0), inn = P[i0][3] + (P[i0 + 1][3] - P[i0][3]) * (f - i0);
    for (let i = 0; i <= nu; i++) { const a = i / nu * PI, c = cos(a), s = sin(a); pos.push(Math.sign(c) * pow(abs(c), .8) * q.y, pow(s, .78) * q.z - .12, q.x); ins.push(inn); if (i && j) { const o = j * (nu + 1) + i; ix.push(o, o - 1, o - nu - 1, o - 1, o - nu - 2, o - nu - 1); } } }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(ix); geo.computeVertexNormals();
  { const p = geo.attributes.position, n = geo.attributes.normal, col = []; const k = p.count >> 1; let flip = 0; for (let i = 0; i < p.count / 3; i++) flip += n.getX(i) * p.getX(i) + n.getY(i); if (flip < 0) { geo.index.array.reverse(); geo.computeVertexNormals(); }
    const b = p.clone(); for (let i = 0; i < p.count; i++) { const x = b.getX(i), y = b.getY(i), z = b.getZ(i), q = ins[i], d = crag(x + 3, y, z + 7) * (.42 - .26 * q) - .1 * q + (q < .02 ? .60 * crag(x * .42 + 9, y * .42, z * .42 + 2) * min(1, y / .5) : 0); p.setXYZ(i, x + n.getX(i) * d, max(-.15, y + n.getY(i) * d), z + n.getZ(i) * d); const deep = q > .05 ? 1 - .8 * min(1, max(0, (2.1 - z) / 3.4)) : 1, cre = min(1, max(.35, .82 + d * 1.1)), v = deep * cre * (.62 + .38 * min(1, y / .8)); col.push(v, v, v); }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.computeVertexNormals(); }
  const m = M('#ffffff', { vertexColors: true, side: THREE.DoubleSide, roughness: .86, envMapIntensity: .5 });
  m.onBeforeCompile = s => { Object.assign(s.uniforms, { tA: { value: TX.stone0 }, tB: { value: TX.stone1 }, tM: { value: TX.mossy } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP,vN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position; vN=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vP,vN; uniform sampler2D tA,tB,tM; float gH; vec3 tri(sampler2D t,float k,vec3 w){ return texture2D(t,vP.zy*k).rgb*w.x+texture2D(t,vP.xz*k).rgb*w.y+texture2D(t,vP.xy*k).rgb*w.z; }`)
      .replace('#include <map_fragment>', `
      vec3 w=pow(abs(normalize(vN)),vec3(4.)); w/=w.x+w.y+w.z; vec3 a=tri(tA,.42,w), a2=tri(tA,1.37,w.yzx*.0+w), b=tri(tB,.5,w), mo=tri(tM,.5,w);
      float big=sin(vP.x*1.3+sin(vP.y*1.9))*sin(vP.z*1.1+vP.y*.7), h=dot(a,vec3(.33))*.6+dot(a2,vec3(.33))*.4; vec3 c=mix(a*.65+a2*.35,b*1.15,smoothstep(.1,.7,big)*.55)*vec3(.74,.71,.62);
      float up=normalize(vN).y, mh=dot(mo,vec3(.33))*1.6, k=smoothstep(.24,.54,up*.62+mh*.5+.2*big+.2*smoothstep(.9,.0,vP.y)-(1.-smoothstep(.2,.75,vColor.r))*.5); c=mix(c,mo*vec3(.88,1.,.72),k);
      c*=mix(1.,.6,smoothstep(.55,.95,sin(vP.x*7.+sin(vP.y*1.5)*2.+vP.z*3.))*(1.-k)*.6); gH=mix(h,mh,k); diffuseColor.rgb*=c;`)
      .replace('#include <fog_fragment>', '{ float f=(1.-exp(-fogDensity*fogDensity*vFogDepth*vFogDepth))*mix(.25,1.,smoothstep(.15,.7,vColor.r)); gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,f); }')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition); vec2 dh=clamp(vec2(dFdx(gH),dFdy(gH))*.10,-.05,.05); vec3 r1=cross(sy,normal),r2=cross(normal,sx); float dt=dot(sx,r1); vec3 gr=sign(dt)*(dh.x*r1+dh.y*r2); normal=normalize(abs(dt)*normal-gr); }`); };
  const shell = new THREE.Mesh(geo, m); shell.castShadow = shell.receiveShadow = true; cave.add(shell);
  // ก้อนหินร่วงรอบปากถ้ำ มอส เฟิร์น เถาวัลย์ห้อย
  const cuts = [cutRock(.7), cutRock(.55), cutRock(.85)]; for (const [x, z, s] of [[2.35, 2.2, .62], [2.9, 1.5, .8], [2.05, 2.75, .3], [-2.4, 2.15, .55], [-2.95, 1.3, .85], [-2.0, 2.7, .26], [-2.75, 2.6, .34], [2.75, 2.85, .24], [3.2, -.4, .7], [-3.2, -.6, .75]]) { const o = new THREE.Mesh(cuts[(rnd() * 3) | 0], stoneM[0]); o.position.set(x, s * .2, z); o.scale.setScalar(s); o.rotation.set(rr(-.2, .2), rr(0, TAU), rr(-.2, .2)); o.castShadow = o.receiveShadow = true; cave.add(o); }
  const stick = (o, x, y, z, s) => { o.position.set(x, y, z); o.scale.setScalar(s); o.rotation.y = rr(0, TAU); cave.add(o); }, top = (x, z) => { let best = 0, d0 = 9; const p = geo.attributes.position; for (let i = 0; i < p.count * .5; i++) { const d = Math.hypot(p.getX(i) - x, p.getZ(i) - z); if (d < d0) { d0 = d; best = p.getY(i); } } return best; };
  for (let i = 0; i < 16; i++) { const x = rr(-2, 2), z = rr(-1.6, 1.7), y = top(x, z); stick(tuft[i % 2](), x, y - .1, z, rr(.5, .95)); if (i % 2) stick(PLANT[[0, 3, 2, 4][(i >> 1) % 4]](), x + .2, y - .08, z, rr(.35, .75)); }
  for (const [x, z, s, k] of [[2.6, 2.5, .8, 0], [-2.6, 2.45, .85, 0], [3.1, 2.2, .9, 2], [-3.2, 2.0, .95, 1], [1.95, 2.95, .4, 3], [-1.95, 2.9, .4, 3]]) stick(PLANT[k](), x, -.02, z, s);
  for (const [x, L] of [[-1.55, 1.7], [-1.15, .9], [-.5, .5], [.75, .55], [1.3, 1.15], [1.65, 2]]) { const y = top(x, 1.85); cave.add(vine([new THREE.Vector3(x, y + .1, 1.7), new THREE.Vector3(x * 1.01, y - .05, 2.3), new THREE.Vector3(x + rr(-.1, .1), y - L * .55, 2.36), new THREE.Vector3(x + rr(-.12, .12), y - L, 2.32)], .018, 11)()); }
  cave.position.set(CAVE.x, 0, CAVE.z); cave.rotation.y = CAVE.yaw; cave.scale.setScalar(CAVE.k); cave.userData.s = CAVE.k; cave.userData.big = 1; cave.userData.cave = 1; g.add(cave); hideable.push(cave);

  // กองหญ้า: เส้นหญ้าโค้งซ้อนกันเป็นกองจริง
  const pile = new THREE.Group(), dome = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 12, 0, TAU, 0, PI / 2), M('#3a3118', { roughness: 1 })); dome.scale.set(FEED.r * .92, FEED.h * .8, FEED.r * .92); dome.receiveShadow = true; pile.add(dome);
  const bl = new THREE.PlaneGeometry(.022, .62, 1, 6), bp = bl.attributes.position; for (let i = 0; i < bp.count; i++) { const v = bp.getY(i) / .62; bp.setXYZ(i, bp.getX(i) * (1 - .75 * abs(v + .1)), bp.getY(i), -v * v * .34 + .02 * sin(v * 9)); } bl.computeVertexNormals();
  const N = 1500, im = new THREE.InstancedMesh(bl, M('#ffffff', { side: THREE.DoubleSide, roughness: .8 }), N), O = new THREE.Object3D(), n = new THREE.Vector3(), t = new THREE.Vector3(), b = new THREE.Vector3(), mt = new THREE.Matrix4(), C = new THREE.Color(), tones = ['#a8904c', '#8d7a3c', '#c2ab66', '#6f7434', '#59652c', '#7d6a35'];
  for (let i = 0; i < N; i++) { const loose = i > N * .84, a = rr(0, TAU), q = loose ? rr(.85, 1.5) : Math.sqrt(rnd()), r = q * FEED.r, y = loose ? .02 : FEED.h * pow(max(0, 1 - q * q), .7) + rr(-.05, .05); n.set(cos(a) * q * .8, loose ? 6 : 1.05 - q * .4, sin(a) * q * .8).normalize(); t.set(rr(-1, 1), rr(-.15, .3), rr(-1, 1)); t.addScaledVector(n, -t.dot(n)).normalize().addScaledVector(n, loose ? 0 : rr(-.1, .3)).normalize(); b.crossVectors(t, n).normalize(); n.crossVectors(b, t); mt.makeBasis(b, t, n); O.quaternion.setFromRotationMatrix(mt); O.position.set(cos(a) * r, max(.015, y), sin(a) * r); O.scale.setScalar(rr(.55, 1.15)); O.updateMatrix(); im.setMatrixAt(i, O.matrix); im.setColorAt(i, C.set(tones[(rnd() * 6) | 0]).multiplyScalar(rr(.5, 1.05) * (loose ? .8 : .55 + .55 * y / FEED.h))); }
  im.castShadow = im.receiveShadow = true; im.frustumCulled = false; pile.add(im); pile.position.set(FEED.x, .075, FEED.z); g.add(pile);
  return { cave, pile };
}
