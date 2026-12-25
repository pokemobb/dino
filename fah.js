// น้องฟ้า: แร็ปเตอร์ตัวน้อย ปั้นด้วยวิธีเดียวกับน้องส้ม ใช้ผิวเกล็ดและลูกตาชุดเดียวกัน
// สร้างจากสคริปต์: ส่วนคณิต/แปลงผิว/ลูกตา ยกมาจาก rex.js
import * as THREE from 'three';
import { baked } from './geo.js?v=1798168161';
import { skinTexture, tongueMaterial, tongueShape } from './rex.js?v=1798168161';
const { hypot, min, max, exp, abs } = Math;
const clamp = (v, a, b) => min(max(v, a), b);
const sstep = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const prims = [], box = (t, c, r, k, n) => prims.push({ t, k, c, r, n }), ell = (t, c, r, k) => prims.push({ t, k, c, r }), cone = (t, a, ra, e, rb, k) => prims.push({ t, k, a, ra, e, rb });
/* ---------- ทรงตัว: หัวโต ตัวป้อมเอนไปข้างหน้า หางยาวงอน ---------- */
ell('b.hips', [0, .95, -.12], [.3, .35, .42], .1);
box('b.chest', [0, 1.14, .17], [.272, .3, .33], .12, 2.6);
ell('b.spine', [0, .95, .13], [.285, .3, .37], .12);
cone('b.neck', [0, 1.33, .22], .225, [0, 1.52, .27], .2, .14); cone('b.neck', [0, 1.52, .27], .2, [0, 1.74, .37], .195, .05);
const TAIL = [[0, .95, -.38, .25], [0, .96, -.72, .185], [0, 1.03, -1.08, .13], [0, 1.17, -1.42, .085], [0, 1.4, -1.74, .035]];
const TB = []; for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { const a = TAIL[i], b = TAIL[i + 1], q = t => a.map((v, k) => v + (b[k] - v) * t); TB.push([q(j / 2), q((j + 1) / 2)]); }
TB.forEach(([a, b], i) => cone('t.tail' + (i + 1), a.slice(0, 3), a[3], b.slice(0, 3), b[3], i ? .03 : .14));
for (const [s, L] of [[1, 'L'], [-1, 'R']]) {
  box('l.thigh' + L, [s * .25, .76, -.06], [.135, .285, .25], .06, 2.5);
  cone('l.shin' + L, [s * .262, .59, .05], .118, [s * .27, .34, -.17], .082, .08);
  cone('l.meta' + L, [s * .27, .34, -.17], .082, [s * .28, .13, -.03], .078, .05);
  ell('l.foot' + L, [s * .285, .075, .05], [.115, .08, .17], .05);
  for (const [dx, z] of [[-.045, .2], [.06, .185]]) ell('l.toe' + L, [s * (.285 + dx), .068, z], [.062, .066, .1], .025);
  cone('l.foot' + L, [s * .19, .1, .06], .042, [s * .17, .17, .13], .036, .03);        // นิ้วเล็บเคียว ยกขึ้น
  box('l.arm' + L, [s * .225, 1.27, .25], [.095, .11, .115], .06, 2.6); cone('l.arm' + L, [s * .225, 1.27, .28], .088, [s * .4, 1.175, .29], .066, .06);
  cone('l.fore' + L, [s * .4, 1.175, .29], .066, [s * .4, 1.13, .52], .05, .025);
  ell('l.hand' + L, [s * .4, 1.105, .56], [.052, .046, .056], .025);
  for (const [dx, dz] of [[-.045, .0], [0, .025], [.045, .0]]) cone('l.fin' + L + (dx < 0 ? 0 : dx ? 2 : 1), [s * (.4 + dx), 1.095, .59 + dz], .028, [s * (.4 + dx * 1.25), 1.01, .635 + dz], .022, .015);
}
box('h.head', [0, 1.95, .55], [.315, .265, .34], .09, 3); ell('h.head', [0, 1.88, .36], [.26, .23, .27], .12);
box('h.head', [0, 1.905, .84], [.25, .195, .4], .09, 3.4);
box('h.head', [0, 1.88, 1.1], [.2, .165, .27], .07, 3.4);
box('h.head', [0, 1.872, 1.25], [.165, .135, .135], .05, 3);
ell('j.jaw', [0, 1.68, .64], [.34, .17, .37], .08);
cone('j.jaw', [0, 1.59, .72], .21, [0, 1.53, 1.1], .155, .08); box('j.jaw', [0, 1.62, .88], [.225, .13, .36], .06, 3.2); box('j.jaw', [0, 1.555, 1.1], [.16, .105, .14], .05, 3); for (const s of [1, -1]) box('j.jaw', [s * .25, 1.69, .52], [.1, .11, .17], .06, 3);
for (const s of [1, -1]) {
  box('h.head', [s * .24, 1.8, .55], [.12, .13, .21], .07, 3);                          // แก้ม
  cone('h.head', [s * .272, 2.128, .6], .05, [s * .212, 2.105, .97], .036, .06); cone('h.head', [s * .272, 2.128, .6], .05, [s * .285, 1.99, .52], .05, .07); cone('h.head', [s * .15, 2.09, .9], .034, [s * .1, 2.03, 1.26], .03, .05);                      // เบ้าคิ้ว
  ell('h.head', [s * .085, 1.96, 1.29], [.055, .04, .05], .06);
}
const BONES = [['hips', null, [0, .95, -.12]], ['spine', 'hips', [0, 1, .04]], ['chest', 'spine', [0, 1.1, .16]], ['belly', 'spine', [0, .88, .24]], ['neck', 'chest', [0, 1.36, .24]], ['head', 'neck', [0, 1.68, .37]], ['jaw', 'head', [0, 1.758, .62]], ...TB.map(([a], i) => ['tail' + (i + 1), i ? 'tail' + i : 'hips', a.slice(0, 3)]),
  ...[[1, 'L'], [-1, 'R']].flatMap(([s, L]) => [['thigh' + L, 'hips', [s * .235, .9, -.06]], ['shin' + L, 'thigh' + L, [s * .262, .59, .05]], ['meta' + L, 'shin' + L, [s * .27, .34, -.17]], ['foot' + L, 'meta' + L, [s * .28, .11, -.01]], ['toe' + L, 'foot' + L, [s * .29, .065, .14]], ['arm' + L, 'chest', [s * .225, 1.27, .28]], ['fore' + L, 'arm' + L, [s * .4, 1.175, .29]], ['hand' + L, 'fore' + L, [s * .4, 1.133, .51]], ...[-.045, 0, .045].map((dx, i) => ['fin' + L + i, 'hand' + L, [s * (.4 + dx), 1.095, .59 + (i === 1 ? .025 : 0)]])])];
const BI = Object.fromEntries(BONES.map((b, i) => [b[0], i]));
for (const p of prims) { const [t, b] = p.t.split('.'); p.t = t; p.b = BI[b]; }
const lipU = z => 1.72 + .35 * (z - .95) ** 2, HY = 1.758, HZ = .62, lipL = z => { const q = HZ + (z - HZ) / .9553; return HY + (lipU(q) - HY) * .9553 - (q - HZ) * .2955; };   // ขอบล่าง = ขอบบนที่หมุนลง .3 รอบข้อขากรรไกร
const CAV = { c: [0, 1.65, .82], r: [.185, .15, .36] }, EYE = { c: [.178, 1.99, .785], r: .16 };
const dEll = (x, y, z, c, r) => {
  const px = x - c[0], py = y - c[1], pz = z - c[2];
  const k0 = hypot(px / r[0], py / r[1], pz / r[2]);
  const k1 = hypot(px / (r[0] * r[0]), py / (r[1] * r[1]), pz / (r[2] * r[2]));
  return k1 < 1e-6 ? -min(r[0], r[1], r[2]) : k0 * (k0 - 1) / k1;
};
const dCone = (x, y, z, p) => {
  const { a, e } = p, bx = e[0] - a[0], by = e[1] - a[1], bz = e[2] - a[2];
  const t = clamp(((x - a[0]) * bx + (y - a[1]) * by + (z - a[2]) * bz) / (bx * bx + by * by + bz * bz), 0, 1);
  return hypot(x - a[0] - bx * t, y - a[1] - by * t, z - a[2] - bz * t) - (p.ra + (p.rb - p.ra) * t);
};
// กล่องขอบมน: ยิ่ง n มากยิ่งเหลี่ยม
const dBox = (x, y, z, { c, r, n }) => { const a = abs(x - c[0]) / r[0], b = abs(y - c[1]) / r[1], e = abs(z - c[2]) / r[2], k = (a ** n + b ** n + e ** n) ** (1 / n); if (k < .05) return -min(r[0], r[1], r[2]); const m = n - 1; return (k - 1) / hypot((a / k) ** m / r[0], (b / k) ** m / r[1], (e / k) ** m / r[2]); };
const dPrim = (x, y, z, p) => p.n ? dBox(x, y, z, p) : p.c ? dEll(x, y, z, p.c, p.r) : dCone(x, y, z, p);
const smin = (a, b, k) => { const h = max(k - Math.abs(a - b), 0) / k; return min(a, b) - h * h * k * .25; };
const smax = (a, b, k) => -smin(-a, -b, k);


function solid(x, y, z) { let d = 9; for (const p of prims) { const q = dPrim(x, y, z, p); if (q - d < p.k) d = smin(d, q, p.k); } return max(d, -y); }
function sdf(x, y, z) {
  let d = solid(x, y, z);
  if (y > 1.25 && z > .1) {
    const w = max(y - lipU(z), (lipL(z) - y) * .9, .6 - z), ax = abs(x);
    d = smax(d, -w, .03); d = smax(d, -dEll(x, y, z, CAV.c, CAV.r), .025);
    d = smax(d, -dEll(ax, y, z, [.275, 1.985, .85], [.15, .132, .152]), .03);
    d = smax(d, -dEll(ax, y, z, [.115, 1.95, 1.36], [.017, .024, .05]), .012);
  }
  return d;
}
const grad = (x, y, z, e = .008) => {
  const g = [sdf(x + e, y, z) - sdf(x - e, y, z), sdf(x, y + e, z) - sdf(x, y - e, z), sdf(x, y, z + e) - sdf(x, y, z - e)];
  const l = hypot(...g) || 1; return [g[0] / l, g[1] / l, g[2] / l, l / (2 * e)];
};

/* ---------- แปลงเป็นผิว (surface nets) ---------- */
function polygonize(h) {
  const lo = [-.72, -.06, -2.1], hi = [.72, 2.6, 1.6], B = 6;
  const n = lo.map((l, i) => Math.ceil((hi[i] - l) / h / B) * B + 1);
  lo[0] = -(n[0] - 1) / 2 * h;
  const [nx, ny, nz] = n, mid = (nx - 1) / 2, id = (i, j, k) => i + nx * (j + ny * k);
  const f = new Float32Array(nx * ny * nz).fill(1), R = h * B * .87 * 1.7;
  for (let k = 0; k < nz; k += B) for (let j = 0; j < ny; j += B) for (let i = 0; i <= mid; i += B) {
    const c = sdf(lo[0] + (i + B / 2) * h, lo[1] + (j + B / 2) * h, lo[2] + (k + B / 2) * h), near = Math.abs(c) < R;
    for (let kk = k; kk < min(k + B, nz); kk++) for (let jj = j; jj < min(j + B, ny); jj++) for (let ii = i; ii < min(i + B, nx); ii++)
      f[id(ii, jj, kk)] = near ? sdf(lo[0] + ii * h, lo[1] + jj * h, lo[2] + kk * h) : c;
  }
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = mid + 1; i < nx; i++) f[id(i, j, k)] = f[id(nx - 1 - i, j, k)];
  const vid = new Int32Array(f.length).fill(-1), pos = [], nor = [], idx = [];
  const E = []; for (let a = 0; a < 8; a++) for (const b of [1, 2, 4]) if (!(a & b)) E.push([a, a | b]);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const v = []; let m = 0;
    for (let a = 0; a < 8; a++) { v[a] = f[id(i + (a & 1), j + (a >> 1 & 1), k + (a >> 2))]; if (v[a] < 0) m++; }
    if (!m || m === 8) continue;
    let x = 0, y = 0, z = 0, c = 0;
    for (const [a, b] of E) if ((v[a] < 0) !== (v[b] < 0)) {
      const t = v[a] / (v[a] - v[b]);
      x += (a & 1) + t * ((b & 1) - (a & 1)); y += (a >> 1 & 1) + t * ((b >> 1 & 1) - (a >> 1 & 1)); z += (a >> 2) + t * ((b >> 2) - (a >> 2)); c++;
    }
    x = lo[0] + (i + x / c) * h; y = lo[1] + (j + y / c) * h; z = lo[2] + (k + z / c) * h;
    const g = grad(x, y, z), d = clamp(sdf(x, y, z) / max(g[3], .5), -h * .5, h * .5);
    x -= g[0] * d; y -= g[1] * d; z -= g[2] * d;
    const g2 = grad(x, y, z);
    vid[id(i, j, k)] = pos.length / 3; pos.push(x, y, z); nor.push(g2[0], g2[1], g2[2]);
  }
  const st = [1, nx, nx * ny];
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const o = id(i, j, k), s = f[o] < 0;
    for (let a = 0; a < 3; a++) {
      if (s === (f[o + st[a]] < 0)) continue;
      const u = st[(a + 1) % 3], w = st[(a + 2) % 3];
      const q = [vid[o - u - w], vid[o - w], vid[o], vid[o - u]];
      if (q.some(t => t < 0)) continue;
      s ? idx.push(q[0], q[1], q[2], q[0], q[2], q[3]) : idx.push(q[0], q[2], q[1], q[0], q[3], q[2]);
    }
  }
  return { pos, nor, idx };
}

export function eyeMaterial(uni) {
  const m = new THREE.MeshStandardMaterial({ roughness: .2, envMapIntensity: .3 });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, uni);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vD,vE;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvD=normalize(position); vE=(inverse(modelViewMatrix)*vec4(0.,0.,0.,1.)).xyz-position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vD,vE; uniform vec3 uGaze,uSkin,uMood; uniform vec4 uIris; uniform float uLid,uPupil; float wetK;
      float eh(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
      float en(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(eh(i),eh(i+vec2(1.,0.)),f.x),mix(eh(i+vec2(0.,1.)),eh(i+vec2(1.,1.)),f.x),f.y);}
      // ลายวงรอบม่านตา ไม่มีรอยต่อ
      float ring(float an,float n,float r){return en(vec2(cos(an),sin(an))*n+vec2(r,r*.7));}
      // หนังเปลือกตา: เกล็ดละเอียดกับรอยพับบาง ๆ
      vec3 lidSkin(vec3 d,float v,float h){vec2 p=vec2(h*13.,v*17.);vec2 i=floor(p),f=fract(p);float a=9.,b=9.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(float(x),float(y)),o=vec2(eh(i+g),eh(i+g+7.3))*.8+.1;float q=length(g+o-f);if(q<a){b=a;a=q;}else b=min(b,q);}
        float cell=smoothstep(.0,.22,b-a),fold=smoothstep(.0,.35,abs(fract(v*2.6+h*h*.3+en(vec2(h*4.,v*3.))*.25)-.5)*2.);return uSkin*(.5+.34*cell+.2*fold)*(.86+.28*en(p*.4));}`)
      .replace('#include <color_fragment>', `
      vec3 d=normalize(vD), g=normalize(uGaze), V=normalize(vE); float a0=acos(clamp(dot(d,g),-1.,1.));
      // กระจกตาหักเหแสง: ม่านตาอยู่ลึกลงไปจากผิว
      vec3 dd=normalize(d-V*.17*(1.-smoothstep(.5,1.05,a0))+g*.17*(1.-smoothstep(.5,1.05,a0))); float a=acos(clamp(dot(dd,g),-1.,1.));
      vec3 e1=normalize(cross(vec3(0.,1.,0.),g)),e2=cross(g,e1); float an=atan(dot(dd,e2),dot(dd,e1));
      float R=.96,P=uPupil+.012*(ring(an,5.,1.)-.5), t=clamp((a-P)/(R-P),0.,1.);
      vec3 scl=mix(vec3(.40,.29,.19),vec3(.15,.07,.045),smoothstep(.92,1.32,a0)); float vein=smoothstep(.80,.97,1.-abs(en(vec2(an*5.,a0*3.)+en(vec2(an*11.,a0*9.))*1.3)*2.-1.)); scl=mix(scl,vec3(.42,.12,.08),vein*.38);
      float f1=ring(an,26.,a*1.3),f2=ring(an,60.,a*2.1+4.),f3=ring(an,11.,a*3.+9.); float fib=f1*.5+f2*.32+f3*.18;
      vec3 iris=mix(vec3(.86,.50,.10),vec3(.50,.20,.035),smoothstep(.05,.8,t)); iris=mix(iris,vec3(.46,.38,.10),.45*smoothstep(.5,.75,f3)*smoothstep(.2,.7,t));
      iris=mix(iris,uIris.rgb*mix(1.25,.5,smoothstep(.05,.8,t)),uIris.a);
      iris*=.38+1.15*fib; iris+=mix(vec3(.42,.26,.06),uIris.rgb*.45,uIris.a)*smoothstep(.10,.0,abs(t-.26-.09*(f3-.5)))*fib; iris*=1.-.55*smoothstep(.62,.80,f1)*smoothstep(.3,.5,t);
      iris*=1.-.93*smoothstep(.62,1.,t); iris*=smoothstep(-.02,.14,t)*.6+.4;
      // แสงลอดกระจกตาไปสว่างฝั่งตรงข้าม
      float lowr=smoothstep(.25,-.5,dot(dd,e2)); iris*=.42+.72*lowr; iris=mix(vec3(dot(iris,vec3(.3,.6,.1))),iris,.9);
      vec3 c=mix(iris,scl,smoothstep(R-.03,R+.07,a)); c=mix(vec3(.006,.005,.005),c,smoothstep(P-.02,P+.025,a));
      float hx=dot(d,normalize(cross(vec3(0.,1.,0.),g)));
      float lid=d.y-.16*d.z+uMood.x*(d.z-uMood.z*d.x)*.42+uMood.y*hx*hx*.75+max(0.,-uMood.x)*.2+.10*hx*hx-uLid, lowL=-.36-(uLid+.28)*3.5+.16*hx*hx, lo=lowL-(lid+uLid);
      // เงาเปลือกตาทาบลงบนลูกตา + ขอบตามืดรอบ
      c*=mix(1.,.16,smoothstep(-.52,-.03,lid)); c*=mix(1.,.5,smoothstep(-.16,-.01,lo)); c*=1.-.62*smoothstep(.95,1.4,a0); c*=mix(1.,.34,smoothstep(.18,.8,d.y)); c*=mix(1.,.62,smoothstep(.45,.95,-d.y));
      // ประกายแสงสะท้อนจากฟ้า ขยับตามมุมมอง ไม่ติดกับลูกตา
      vec3 rf=reflect(-V,d); float open=smoothstep(-.015,-.07,lid)*smoothstep(-.01,-.05,lo); float sky=smoothstep(.945,.985,dot(rf,normalize(vec3(.42,.74,.60)))+.018*(en(rf.xy*14.)-.5)), sk2=smoothstep(.0,1.,rf.y)*.055, sm=smoothstep(.982,.992,dot(rf,normalize(vec3(-.5,.12,.8))));
      float brk=.35+.65*smoothstep(.3,.62,en(rf.xy*17.+3.)); c+=(vec3(.78,.82,.74)*sky*brk+vec3(.4,.46,.4)*sm*.22+vec3(.45,.55,.46)*sk2)*open*step(a0,1.35);
      // น้ำหล่อตาที่ขอบล่าง
      c+=vec3(.55,.5,.44)*smoothstep(.028,.0,abs(lo+.035))*(.35+.65*smoothstep(.2,.7,en(vec2(hx*6.,2.))))*.5;
      float up=smoothstep(-.03,-.008,lid), dn=smoothstep(-.03,-.008,lo); wetK=max(up,dn);
      vec3 rim=vec3(.075,.028,.016); c=mix(c,rim,wetK); float tU=smoothstep(.012,.075,lid), tD=smoothstep(.012,.065,lo);
      vec3 sk=lidSkin(d,lid+uLid*.6,hx); c=mix(c,sk*(.62+.5*smoothstep(.02,.2,lid)),tU); c=mix(c,sk*(.6+.4*smoothstep(.02,.2,lo)),tD);
      diffuseColor.rgb=c;`).replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n{ float ed=1.-smoothstep(.75,1.15,acos(clamp(dot(normalize(vD),normalize(uGaze)),-1.,1.))); reflectedLight.directSpecular*=.02+.12*ed; reflectedLight.indirectSpecular*=.12+.35*ed; }').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.62,max(smoothstep(.0,.05,lid),smoothstep(.0,.05,lo))); roughnessFactor=mix(roughnessFactor,.24,wetK*(1.-max(smoothstep(.0,.05,lid),smoothstep(.0,.05,lo))));');
  };
  return m;
}


function build(h) {
  const { pos, nor, idx } = polygonize(h), N = pos.length / 3, part = new Float32Array(N * 3), si = new Uint16Array(N * 4), sw = new Float32Array(N * 4);
  for (let v = 0; v < N; v++) {
    const [x, y, z] = [pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]], w = { b: 0, t: 0, l: 0, h: 0, j: 0 }; let m = 9; const ds = prims.map(p => { const d = dPrim(x, y, z, p); if (d < m) m = d; return d; });
    ds.forEach((d, i) => { const q = exp(-(d - m) / .04), t = prims[i].t; if (q > w[t]) w[t] = q; }); const all = w.b + w.t + w.l + w.h + w.j;
    const g = new Float32Array(BONES.length); ds.forEach((d, i) => { const q = exp(-(d - m) / .05), b = prims[i].b; if (q > g[b]) g[b] = q; });
    { let n = 0; ds.forEach((d, i) => { if (d < ds[n]) n = i; }); const f = b => /^(fore|hand|fin)/.test(BONES[b][0]), far = f(prims[n].b); BONES.forEach((_, b) => { if (far ? !f(b) && !/^arm/.test(BONES[b][0]) : f(b)) g[b] *= far ? 0 : /^arm/.test(BONES[prims[n].b][0]) ? 1 : 0; }); }
    { const hj = g[BI.head] + g[BI.jaw], k = sstep(-.012, .03, (lipU(z) + lipL(z)) / 2 - y) * sstep(.42, .72, z); g[BI.jaw] = hj * k; g[BI.head] = hj * (1 - k); }
    { const k = .85 * sstep(.46, .1, hypot(x, y - .86, z - .42)); for (const f of ['hips', 'spine', 'chest']) { g[BI.belly] += g[BI[f]] * k; g[BI[f]] *= 1 - k; } }
    { const top = [...g].map((q, i) => [q, i]).sort((a, b) => b[0] - a[0]).slice(0, 4), S = top.reduce((a, t) => a + t[0], 0); top.forEach(([q, i], t) => { si[v * 4 + t] = i; sw[v * 4 + t] = q / S; }); }
    let oc = 0; for (const [d, k] of [[.05, 3], [.13, 1.6], [.28, .8]]) oc += k * max(0, d - sdf(x + nor[v * 3] * d, y + nor[v * 3 + 1] * d, z + nor[v * 3 + 2] * d));
    part[v * 3] = w.l / all; part[v * 3 + 1] = (w.h + w.j) / all; part[v * 3 + 2] = clamp(1 - oc, 0, 1);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); g.setAttribute('aPart', new THREE.BufferAttribute(part, 3)); g.setIndex(idx); return g;
}
function skin(cols) {
  const mat = new THREE.MeshStandardMaterial({ roughness: .72 });
  mat.onBeforeCompile = s => {
    for (const k in cols) s.uniforms['u_' + k] = { value: cols[k] }; s.uniforms.uT = { value: skinTexture() };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aPart; varying vec3 vR,vRN,vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvR=position; vRN=normal; vP=aPart;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vR,vRN,vP; uniform sampler2D uT; uniform vec3 u_base,u_dark,u_cream,u_mouth;
      vec4 tri(vec3 q,vec3 w){return texture2D(uT,q.zy)*w.x+texture2D(uT,q.xz)*w.y+texture2D(uT,q.xy)*w.z;}
      float ss(float a,float b,float v){return smoothstep(a,b,v);}
      float lU(float z){return 1.72+.35*(z-.95)*(z-.95);} float lL(float z){float q=.62+(z-.62)/.9553; return 1.758+(lU(q)-1.758)*.9553-(q-.62)*.2955;}
      float skinH(vec3 p,vec3 w,float big,float soft){ return (mix(tri(p*2.16,w).r*.55,tri(p*1.+.37,w).r*1.25,big)+.12*tri(p*5.8,w).r)*soft; }`)
      .replace('#include <color_fragment>', `
      vec3 p=vR,n=normalize(vRN); float ax=abs(p.x),limb=vP.x,head=vP.y;
      vec3 tw=pow(abs(n),vec3(5.)); tw/=tw.x+tw.y+tw.z; vec4 t1=tri(p*2.16,tw),t2=tri(p*1.+.37,tw),t3=tri(p*.33+.11,tw);
      float big=max(ss(.3,.8,n.y)*(1.-limb),head*ss(1.8,1.95,p.y))*.85; vec4 cell=mix(t1,t2,big); float ed=(t1.g-.5)*.03+(t3.b-.5)*.05;
      vec3 col=u_base*mix(.78,1.2,t3.b)*mix(.8,1.18,cell.g); col=mix(col,mix(u_base,u_cream,.3)*.8,ss(.5,.8,t3.b)*.26); col=mix(col,mix(u_base,u_dark,.45),ss(.45,1.,n.y)*.55*(1.-limb));
      // ลายหลังและหาง: แถบสอบลงข้างตัว
      float sp=p.z+.22*(1.-ss(-.2,.6,n.y)); float bd=abs(fract(sp*3.7+.12)-.5)*2.; float wd=mix(-.12,.62,ss(-.15,.95,n.y));
      float st=1.-ss(wd-.05,wd+.05,bd+ed*2.2); st*=(1.-ss(.25,.5,limb))*(1.-ss(.25,.5,head))*(1.-ss(.42,.5,p.z));
      st=max(st,ss(-1.48,-1.56,p.z+ed));
      // ลายหน้าผาก: แฉกแหลมลงกลางจมูก + แถบข้างหางตา
      float tz=clamp((p.z-.35)/.78,0.,1.); float hw=.2*(1.-tz)+.012; st=max(st,(1.-ss(hw,hw+.02,ax+ed*.6))*ss(.25,.5,n.y)*ss(.4,.7,head)*(1.-ss(1.08,1.12,p.z)));
      vec2 q2=(vec2(p.z,p.y)-vec2(.36,2.0+.25*(.36-p.z)))/vec2(.2,.05); st=max(st,(1.-ss(.8,1.1,length(q2)+ed*3.))*ss(.3,.38,ax));
      // ลายขา
      float lb=abs(fract(p.y*6.5+.3)-.5)*2.; st=max(st,(1.-ss(.2,.3,lb+ed*2.))*ss(.55,.8,limb)*ss(.2,.7,n.x*sign(p.x))*ss(.42,.5,p.y)*(1.-ss(.82,.9,p.y))*step(p.z,.24)*.85);
      col=mix(col,u_dark*mix(.75,1.3,cell.g),clamp(st,0.,1.)*mix(.72,.95,cell.g));
      // ท้อง คอหน้า ใต้หาง คาง สีครีม
      float bl=ss(.4,.52,dot(n,normalize(vec3(0.,-.62,.78)))+ed*1.5)*(1.-ss(.3,.5,head)); bl=max(bl,ss(.35,.5,-n.y+ed)*step(p.z,-.2)*(1.-ss(.3,.5,head))); bl*=1.-ss(.3,.5,limb);
      float lipd=abs(p.y-lL(p.z)); float jw=(1.-ss(1.68,1.74,p.y+ed*.6-.12*ss(.7,1.2,p.z)))*ss(.3,.6,head)*ss(.15,.45,p.z+ed); jw=max(jw,(1.-ss(1.73,1.79,p.y+ed*.5))*ss(.62,.8,p.z)*ss(.5,.7,head));
      float seg=abs(fract((p.z<-.1?p.z:p.y+ax*ax*.6)*7.)-.5); vec3 cr=u_cream*mix(.84,1.08,t3.b)*mix(.9,1.06,t1.g); col=mix(col,cr*(1.-.3*ss(.43,.49,seg)),bl); col=mix(col,cr,jw);
      // วงอ่อนรอบตา
      float er=length((vec3(ax,p.yz)-vec3(.255,1.985,.83))/vec3(.205,.195,.205)); col=mix(col,mix(u_base,u_cream,.55),(1.-ss(.86,1.08,er+ed*2.))*ss(.5,.7,head)*.75);
      // ในปาก
      vec3 cq=(p-vec3(0.,1.65,.82))/vec3(.185,.15,.36); float cav=1.-ss(1.02,1.07,length(cq)); float uy=lU(p.z),ud=abs(p.y-uy);
      cav=max(cav,max(ss(.6,.85,n.y)*(1.-ss(.025,.05,lipd)),ss(.6,.85,-n.y)*(1.-ss(.025,.05,ud))*(1.-ss(1.02,1.3,length((p.xz-vec2(0.,.82))/vec2(.185,.36)))))*step(.6,p.z)); cav=max(cav,ss(.012,.0,p.y-uy)*ss(-.012,.0,p.y-lL(p.z))*ss(.63,.69,p.z)); cav*=step(1.3,p.y)*ss(.05,.2,head+step(.57,p.z)*step(1.5,p.y));
      col=mix(col,mix(u_mouth*.22,u_mouth,ss(.45,1.,p.z))*mix(.8,1.15,t3.b),cav);
      col=mix(col,vec3(.03,.02,.02),1.-ss(.03,.045,length((vec3(ax,p.yz)-vec3(.115,1.95,1.36))*vec3(1.4,1.1,.55))));
      float gr=1.-ss(.05,.5,cell.r); col*=1.-.26*gr*(1.-cav); col*=mix(.86,1.1,tri(p*5.8,tw).b); { float dust=tri(p*1.7+3.,tw).g*.6+t1.b*.4; vec3 gy=vec3(dot(col,vec3(.3,.5,.2))); col=mix(col,gy*vec3(1.04,1.,.93),.24*ss(.3,.75,dust)*(1.-cav)*(1.-.6*max(bl,jw))); col*=mix(1.,.93+.16*dust,1.-cav); } float arm=limb*ss(.8,.86,p.y)+(1.-limb)*(1.-head)*ss(.16,.26,ax)*ss(.75,.9,p.y)*(1.-ss(1.25,1.4,p.y))*ss(.02,.14,p.z); col*=mix(vec3(.36,.32,.32),vec3(1.),mix(ss(0.,.9,vP.z),1.,.72*clamp(arm,0.,1.)));
      float soft=mix(1.,.45,max(bl,jw))*(1.-cav);
      diffuseColor.rgb=col;`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(mix(.72,.94,gr)+.16*(t3.b-.5),.44,cav);')
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n{ float mt=mix(.55,1.,cav); reflectedLight.directSpecular*=mt; reflectedLight.indirectSpecular*=mt; }')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { vec3 px=dFdx(vR),py=dFdy(vR); float h0=skinH(p,tw,big,soft); vec2 dH=(vec2(skinH(p+px,tw,big,soft),skinH(p+py,tw,big,soft))-h0)*.0092;
        vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx); float det=dot(sx,r1)*faceDirection; normal=normalize(abs(det)*normal-sign(det)*(dH.x*r1+dH.y*r2)); }`);
  };
  return mat;
}
let GEO;
export const FAH = { blue: { base: '#647f8a', dark: '#22343f', cream: '#dccfae', eye: '#d98a1e' }, mint: { base: '#6fa28a', dark: '#234a42', cream: '#e2d8b6', eye: '#c9771c' }, plum: { base: '#8a7698', dark: '#3b2a4b', cream: '#e0cfbd', eye: '#d79a2a' } };
export function createFah({ detail = .02, look = 'blue' } = {}) {
  const C = FAH[look], cols = { base: new THREE.Color(C.base), dark: new THREE.Color(C.dark), cream: new THREE.Color(C.cream), mouth: new THREE.Color('#9a5450') }, group = new THREE.Group();
  const bones = {}, rest = {}; for (const [n, par, p] of BONES) { const b = bones[n] = new THREE.Bone(), q = par ? rest[par] : [0, 0, 0]; b.name = n; rest[n] = p; b.position.set(p[0] - q[0], p[1] - q[1], p[2] - q[2]); (par ? bones[par] : group).add(b); } group.updateMatrixWorld(true);
  const mesh = new THREE.SkinnedMesh(GEO ||= baked('fah' + detail) || build(detail), skin(cols)); mesh.frustumCulled = false; mesh.castShadow = mesh.receiveShadow = true; group.add(mesh); mesh.bind(new THREE.Skeleton(BONES.map(b => bones[b[0]])));
  const put = (m, x, y, z, b) => { const o = rest[b]; m.position.set(x - o[0], y - o[1], z - o[2]); m.castShadow = true; bones[b].add(m); return m; }, up = [], low = [];
  const ivory = new THREE.MeshStandardMaterial({ color: '#eadcb8', roughness: .35 }), horn = new THREE.MeshStandardMaterial({ color: '#4b4a4c', roughness: .4 });
  const spike = (r, h, bend = 0) => { const g = new THREE.LatheGeometry([[0, -.25], [.8, -.2], [1, 0], [.88, .3], [.64, .62], [.36, .88], [.12, .985], [0, 1]].map(([a, b]) => new THREE.Vector2(a * r, b * h)), 14), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = max(0, p.getY(i) / h); p.setZ(i, p.getZ(i) + bend * k * k); } g.computeVertexNormals(); return g; };
  // ฟันซี่เล็ก
  const T = spike(.0165, .034), F = spike(.02, .048), tooth = (hi, a, fang) => { const lip = hi ? lipU : lipL; let r = .9, x, y, z; for (; r > .05; r -= .005) { x = Math.sin(a) * r * .8; z = .72 + Math.cos(a) * r; y = lip(z); if (z < 1.6 && solid(x, y + (hi ? .03 : -.03), z) < -.035) break; } if (z < .74) return; const m = put(new THREE.Mesh(fang ? F : T, ivory), x, y + (hi ? .01 : -.01), z, hi ? 'head' : 'jaw'); if (hi) m.rotation.x = Math.PI; (hi ? up : low).push(m); };
  for (const i of [-1, 1]) { for (const a of [.09, .27, .45, .62, .78, .94, 1.1]) tooth(true, i * a, a === .27); for (const a of [.12, .32, .52, .72, .92]) tooth(false, i * a, false); }
  let spineM; const PI = Math.PI, spine = new THREE.ConeGeometry(1, 1, 10, 1); spine.translate(0, .45, 0);
  // เล็บมน + เล็บเคียว
  const toe = spike(.042, .1, -.02), sick = spike(.036, .15, .07), fing = spike(.021, .062, -.012);
  for (const [s, L] of [[1, 'L'], [-1, 'R']]) {
    for (const [dx, z] of [[-.045, .275], [.06, .26]]) { const m = put(new THREE.Mesh(toe, horn), s * (.285 + dx), .06, z, 'toe' + L); m.rotation.x = Math.PI / 2 + .12; }
    { const m = put(new THREE.Mesh(sick, horn), s * .168, .185, .135, 'foot' + L); m.rotation.x = .35; }
    for (const [dx, dz] of [[-.045, 0], [0, .025], [.045, 0]]) { const m = put(new THREE.Mesh(fing, horn), s * (.4 + dx * 1.25), 1, .639 + dz, 'fin' + L + (dx < 0 ? 0 : dx ? 2 : 1)); m.rotation.x = Math.PI - .35; }
  }
  // หนามเล็กตามสันหลัง ไล่จากต้นคอถึงปลายหาง
  { const mat = spineM = new THREE.MeshStandardMaterial({ color: cols.dark.clone().lerp(cols.base, .25), roughness: .7 }), n = 18; for (const y of [1.34, 1.45, 1.56]) { let z = -.4; while (z < .3 && solid(0, y, z) > 0) z += .004; const m = new THREE.Mesh(spine, mat); m.scale.set(.02, .05, .045); m.rotation.x = -1.15; put(m, 0, y, z + .008, 'neck'); } for (let i = 0; i < n; i++) { const t = i / (n - 1), z = -.02 - 1.56 * t; let y = 1.95; while (y > .5 && solid(0, y, z) > 0) y -= .004; let b = 0, bd = 9; prims.forEach(p => { if (p.t === 'l' || p.t === 'h' || p.t === 'j') return; const d = dPrim(0, y, z, p); if (d < bd) { bd = d; b = p.b; } }); const dy = (() => { let q = 1.95; while (q > .5 && solid(0, q, z - .03) > 0) q -= .004; return Math.atan2(y - q, .03); })(), h = .035 + .06 * Math.sin(PI * min(1, .12 + t * .95)) ** .8, m = new THREE.Mesh(spine, mat); m.scale.set(.022, h, .05); m.rotation.x = -.45 - dy * .9; put(m, 0, y - .008, z, BONES[b][0]); } }
  const tongue = put(new THREE.Mesh(tongueShape(.3, .3), tongueMaterial()), 0, 1.555, .87, 'jaw'); tongue.scale.set(.13, .05, .24); tongue.rotation.x = .3;
  const eyes = [1, -1].map(s => { const c = new THREE.Color(C.eye), uni = { uGaze: { value: new THREE.Vector3(s * .5, .02, .86) }, uLid: { value: .8 }, uPupil: { value: .56 }, uMood: { value: new THREE.Vector3(0, 0, s) }, uSkin: { value: cols.base.clone() }, uIris: { value: new THREE.Vector4(c.r, c.g, c.b, .55) } }; const e = put(new THREE.Mesh(new THREE.SphereGeometry(EYE.r, 56, 40), eyeMaterial(uni)), s * EYE.c[0], EYE.c[1], EYE.c[2], 'head'); e.castShadow = false; return { mesh: e, uni, s }; });
    // จุดผิวตัวอย่างไว้เช็กว่าไม่จมพื้น
  const P = mesh.geometry.attributes.position, pts = []; { const seen = new Set(); for (let i = 0; i < P.count; i++) { const k = [P.getX(i), P.getY(i), P.getZ(i)].map(q => Math.round(q / .13)).join(); if (!seen.has(k)) { seen.add(k); pts.push(i); } } }
  // เปลี่ยนสี: base ตัว, dark ลาย, cream ท้อง, eye ตา
  const dye = ({ base, dark, cream, eye }) => { cols.base.set(base); cols.dark.set(dark); cols.cream.set(cream); spineM.color.copy(cols.dark).lerp(cols.base, .25); for (const e of eyes) { e.uni.uSkin.value.copy(cols.base); const c = new THREE.Color(eye || C.eye); e.uni.uIris.value.set(c.r, c.g, c.b, 1); } };
  return { group, mesh, bones, rest, eyes, dye, tongue, pts, up, low,
    look(x, y) { for (const e of eyes) e.uni.uGaze.value.set(e.s * .5 + x, .02 + y, .86); }, mood(t, s) { for (const e of eyes) { e.uni.uMood.value.x = t; e.uni.uMood.value.y = s; } }, lid(o) { for (const e of eyes) e.uni.uLid.value = -.3 + o * 1.32; }, pupil(v) { for (const e of eyes) e.uni.uPupil.value = v; } };
}
