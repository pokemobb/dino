// บึงด้านขวาของคอก: ก้นบึงลาดลง ผิวน้ำสะท้อนป่า ระลอกคลื่น หยดน้ำกระเซ็น
import * as THREE from 'three';
const { sin, cos, PI, exp, min, max, hypot, atan2, abs, random, pow } = Math, sm = (a, b, v) => { const k = min(1, max(0, (v - a) / (b - a))); return k * k * (3 - 2 * k); };
export const LK = { x: 11.46, z: -6.955, R: 6.3, wl: -.55 }; const LL = hypot(LK.x, LK.z); export const AX = { x: LK.x / LL, z: LK.z / LL };
const rim = a => LK.R * (1 + .07 * sin(3 * a + 1) + .05 * sin(5 * a + 2));
export const shoreQ = (x, z) => { const dx = x - LK.x, dz = z - LK.z; return hypot(dx, dz) / rim(atan2(dz, dx)); };
export const along = (x, z) => x * AX.x + z * AX.z;
// จุดบนแนวจากคอกเข้ากลางบึง q = 1 ที่ขอบน้ำ
export const lakePt = (q, da = 0) => { const a = atan2(-AX.z, -AX.x) + da, r = q * rim(a); return new THREE.Vector3(LK.x + cos(a) * r, 0, LK.z + sin(a) * r); };
const BED = [[0, -2.85], [.3, -2.5], [.55, -1.75], [.8, -1.0], [1, -.55], [1.25, -.2], [1.5, .06]];
const bed = q => { for (let i = 1; i < BED.length; i++) if (q < BED[i][0]) { const [a, y] = BED[i - 1], [b, w] = BED[i], k = (q - a) / (b - a), p = i > 1 ? (w - BED[i - 2][1]) / (b - BED[i - 2][0]) : 0, n = i < BED.length - 1 ? (BED[i + 1][1] - y) / (BED[i + 1][0] - a) : 0, h = b - a, k2 = k * k, k3 = k2 * k; return (2 * k3 - 3 * k2 + 1) * y + (k3 - 2 * k2 + k) * h * p + (3 * k2 - 2 * k3) * w + (k3 - k2) * h * n; } return .06; };
export const onPath = (x, z) => { const t = along(x, z), s = abs(x * AX.z - z * AX.x); return sm(4, 5.2, t) * (1 - sm(2.6, 3.9, s)) * (t < 13 ? 1 : 0); };
export const lakeGround = (x, z, h) => { const q = shoreQ(x, z), f = max(onPath(x, z), 1 - sm(1.5, 1.78, q)); return q < 1.5 ? bed(q) : h * (1 - f) + .06 * f; };
export const keepLake = (x, z) => { const t = along(x, z), s = abs(x * AX.z - z * AX.x); return shoreQ(x, z) < 1.34 || (s < 3.9 && t > 3.6 && t < 11.5); };
export const nearLake = (x, z) => { const q = shoreQ(x, z); return q < 1.36 || (q < 2 && along(x, z) > 4.3 && abs(x * AX.z - z * AX.x) < 3.9); };
// ระดับพื้นที่น้องยืน (0 = บนบก)
export const footY = (x, z) => { const q = shoreQ(x, z); return q < 1.5 ? bed(q) - .06 : 0; };

export function createLake({ g, put, sky, M, TX, horse, stone, tuft, PLANT, fernA, TREES, rnd, groundH }) {
  const rr = (a, b) => a + (b - a) * rnd(), grp = new THREE.Group(); g.add(grp);
  const nA = 96, nR = 26, pos = [], dep = [], ix = []; for (let j = 0; j <= nR; j++) for (let i = 0; i <= nA; i++) { const a = i / nA * 2 * PI, q = j / nR * 1.06, r = q * rim(a); pos.push(cos(a) * r, 0, sin(a) * r); dep.push(LK.wl - bed(q)); if (i && j) { const o = j * (nA + 1) + i; ix.push(o, o - 1, o - nA - 1, o - 1, o - nA - 2, o - nA - 1); } }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('aD', new THREE.Float32BufferAttribute(dep, 1)); geo.setIndex(ix);
  const U = { t: sky.t, night: sky.night, f0: sky.f0, f1: sky.f1, uR: { value: Array.from({ length: 10 }, () => new THREE.Vector4(0, 0, -99, 0)) }, uB: { value: new THREE.Vector4(0, 0, 1, 0) } };
  const water = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: 'attribute float aD; varying vec3 w; varying float d; void main(){ d=aD; vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }',
    fragmentShader: `varying vec3 w; varying float d; uniform float t,night; uniform vec3 f0,f1; uniform vec4 uR[10],uB;
      float h(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
      float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y);}
      float wv(vec2 p){ return vn(p*1.3+vec2(t*.22,-t*.13))*.55+vn(p*3.1-vec2(t*.31,t*.21))*.3+vn(p*7.3+vec2(-t*.5,t*.4))*.12; }
      void main(){ vec2 p=w.xz; float e=.03; float a=wv(p); vec2 g=vec2(wv(p+vec2(e,0.))-a,wv(p+vec2(0.,e))-a)/e*.055;
        for(int i=0;i<10;i++){ float s=t-uR[i].z; if(s<0.||s>5.)continue; vec2 r=p-uR[i].xy; float l=length(r)+1e-4, q=l-s*1.05; g+=r/l*cos(q*15.)*exp(-q*q*5.)*exp(-s*.95)*uR[i].w*.5; }
        vec3 n=normalize(vec3(-g.x,1.,-g.y)), v=normalize(cameraPosition-w), R=reflect(-v,n); R.y=abs(R.y); float fr=.025+.975*pow(1.-max(dot(n,v),0.),5.);
        vec3 f=mix(f0,f1,night); float tr=vn(vec2(atan(R.z,R.x)*11.,R.y*1.5))*.6+vn(vec2(atan(R.z,R.x)*31.,R.y*3.))*.4;
        vec3 env=mix(f*(.16+.5*tr),f*1.15,smoothstep(.12,.55,R.y)); env=mix(env,mix(vec3(.62,.72,.64),f1*1.6,night),smoothstep(.45,.95,R.y+.25*(tr-.5))*.75);
        float sp=max(dot(R,normalize(vec3(-4.2,9.,2.6))),0.); env+=vec3(1.,.92,.72)*(pow(sp,700.)*9.+pow(sp,60.)*.35)*(1.-night*.8);
        float dp=max(d,0.); vec3 body=mix(vec3(.105,.125,.062),vec3(.012,.040,.032),1.-exp(-dp*1.5))*mix(1.,.25,night); body*=.8+.4*vn(p*.8+3.);
        env*=1.25; float al=(1.-exp(-dp*2.1))*.9, edge=smoothstep(0.,.05,d); vec2 b=p-uB.xy; float bl=length(b)/uB.z; float fo=uB.w*smoothstep(.75,1.,bl+.18*(vn(p*9.+t)-.5))*(1.-smoothstep(1.,1.3,bl));
        { float gl=vn(vec2(dot(p,vec2(.855,-.519))*3.2+t*.25,dot(p,vec2(.519,.855))*.7-t*.1)); env+=vec3(.42,.56,.50)*(.35+.65*smoothstep(.35,.75,gl))*(1.-smoothstep(.0,.5,R.y)*.4)*mix(.62,.10,night); } fr=max(fr,.16*edge); vec3 c=mix(body,env,fr); c+=vec3(.34,.38,.30)*smoothstep(.0,.02,d)*(1.-smoothstep(.02,.085+.03*vn(p*6.+t*.6),d))*.5*(1.-night*.7); c+=vec3(.30,.34,.28)*fo*.5*(1.-night*.7); gl_FragColor=vec4(c,max(al,max(fr,fo*.45))*edge);
        #include <colorspace_fragment>
      }` })); water.position.set(LK.x, LK.wl, LK.z); water.renderOrder = 3; grp.add(water);
  // ริมน้ำ: หิน กก หญ้าถอดปล้อง เฟิร์น เว้นทางลงด้านคอก
  const pen = atan2(-AX.z, -AX.x), spot = (o, a, q, s, dy = 0) => { const r = q * rim(a), x = LK.x + cos(a) * r, z = LK.z + sin(a) * r; o.position.set(x, groundH(x, z) + dy, z); o.scale.setScalar(s); o.rotation.y = rr(0, 6.28); o.userData.s = s; g.add(o); put.list.push(o); };
  const gap = a => abs(atan2(sin(a - pen), cos(a - pen)));
  for (let i = 0; i < 46; i++) { const a = i / 46 * 2 * PI + rr(-.05, .05); if (gap(a) < .62) continue; const k = i % 5; if (k < 2) spot(stone(), a, rr(.93, 1.08), rr(.35, 1.1)); else if (k === 2) spot(horse(), a, rr(.9, 1.03), rr(.7, 1.15)); else if (k === 3) spot(PLANT[i % 5](), a, rr(1.1, 1.25), rr(.55, .95)); else spot(fernA(), a, rr(1.14, 1.3), rr(.7, 1.05)); if (i % 3 === 0) spot(tuft[i % 2](), a + .06, rr(1.05, 1.16), rr(.6, 1.1)); }
  for (const s of [1, -1]) { spot(stone(), pen + s * .66, 1.05, .8); spot(stone(), pen + s * .74, .97, .6); spot(horse(), pen + s * .7, .94, .75); }
  for (let i = 0; i < 15; i++) { const a = i / 15 * 2 * PI + rr(-.12, .12); if (gap(a) < .75) continue; const r = rim(a) * rr(1.5, 2.15), o = put(TREES[[0, 2, 3, 1, 7, 6, 4][i % 7]](), LK.x + cos(a) * r, LK.z + sin(a) * r, rr(.9, 1.2)); o.userData.big = 1; }
  // ใบบัว
  { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), G = x.createRadialGradient(64, 64, 4, 64, 64, 62); G.addColorStop(0, '#8fa04c'); G.addColorStop(.5, '#4d7034'); G.addColorStop(1, '#2f4a22'); x.fillStyle = G; x.beginPath(); x.moveTo(64, 64); x.arc(64, 64, 61, .16, 6.12); x.closePath(); x.fill(); x.strokeStyle = 'rgba(190,205,130,.4)'; x.lineWidth = 1.4; for (let i = 0; i < 18; i++) { const a = .3 + i * .33; x.beginPath(); x.moveTo(64, 64); x.lineTo(64 + cos(a) * 58, 64 + sin(a) * 58); x.stroke(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const pg = new THREE.PlaneGeometry(1, 1, 6, 6); pg.rotateX(-PI / 2); const p = pg.attributes.position; for (let i = 0; i < p.count; i++) { const r = hypot(p.getX(i), p.getZ(i)); p.setY(i, .09 * r * r); } pg.computeVertexNormals();
    const L = []; for (const [ca, cq, n] of [[pen + 1.5, .72, 11], [pen + 2.6, .78, 9], [pen - 1.7, .7, 10], [pen + 3.6, .62, 6]]) for (let i = 0; i < n; i++) { const r = rim(ca) * cq; L.push([LK.x + cos(ca) * r + rr(-.95, .95), LK.z + sin(ca) * r + rr(-.95, .95), rr(.32, .72)]); }
    const im = new THREE.InstancedMesh(pg, M('#ffffff', { map: t, alphaTest: .5, side: THREE.DoubleSide, roughness: .45 }), L.length), O = new THREE.Object3D(); L.forEach(([x, z, s], i) => { O.position.set(x, LK.wl + .012, z); O.rotation.y = rr(0, 6.28); O.scale.setScalar(s); O.updateMatrix(); im.setMatrixAt(i, O.matrix); }); im.receiveShadow = true; im.frustumCulled = false; im.renderOrder = 4; grp.add(im); }
  // ใบไม้ยักษ์ลอยน้ำ: ขอบงอนขึ้น มีก้าน
  const raft = new THREE.Group(); { const c = document.createElement('canvas'); c.width = 256; c.height = 512; const x = c.getContext('2d'), G = x.createLinearGradient(0, 0, 256, 0); G.addColorStop(0, '#4f7a22'); G.addColorStop(.5, '#86a83a'); G.addColorStop(1, '#456f20'); x.fillStyle = G; x.fillRect(0, 0, 256, 512);
    for (let i = 0; i < 500; i++) { x.fillStyle = random() < .5 ? 'rgba(30,54,12,.10)' : 'rgba(190,205,110,.09)'; x.beginPath(); x.ellipse(random() * 256, random() * 512, 3 + random() * 16, 2 + random() * 9, random() * 3, 0, 7); x.fill(); }
    for (const [o, col] of [[1.6, 'rgba(24,44,10,.55)'], [0, 'rgba(196,212,120,.8)']]) { x.strokeStyle = col; x.lineWidth = 6; x.beginPath(); x.moveTo(128 + o, 0); x.lineTo(128 + o, 512); x.stroke(); x.lineWidth = 2; for (let i = 0; i < 13; i++) for (const s of [1, -1]) { const y = 505 - i * 38; x.beginPath(); x.moveTo(128, y + o); x.quadraticCurveTo(128 + s * 60, y - 22 + o, 128 + s * 126, y - 74 + o); x.stroke(); } }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 6; const L = 3.9, q = new THREE.PlaneGeometry(1, 1, 16, 34), p = q.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) * 2, v = p.getY(i) + .5, w = 1.22 * pow(sin(PI * pow(v, .82)), .72) + .015, e = abs(u); p.setXYZ(i, u * w, .02 + .2 * pow(e, 4) * min(1, w) + .34 * pow(v, 7) + .12 * pow(1 - v, 6) + .02 * sin(v * 26 + e * 3) * e, (.5 - v) * -L); } q.computeVertexNormals();
    const m = new THREE.Mesh(q, M('#ffffff', { map: t, side: THREE.DoubleSide, roughness: .5 })); m.castShadow = m.receiveShadow = true; raft.add(m); const st = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0, .1, -L / 2 + .1), new THREE.Vector3(.05, .12, -L / 2 - .25), new THREE.Vector3(.16, .26, -L / 2 - .5)]), 10, .035, 7), M('#6f8f34', { roughness: .6 })); raft.add(st); raft.renderOrder = 4; g.add(raft); }
  // หยดน้ำ
  const nD = 90, dm = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 7, 6), M('#cfe6de', { roughness: .08, transparent: true, opacity: .75, envMapIntensity: 1.4 }), nD), D = Array.from({ length: nD }, () => ({ t: 9, p: new THREE.Vector3(0, -9, 0), v: new THREE.Vector3(), s: 0, f: 0 })), O = new THREE.Object3D(); dm.frustumCulled = false; dm.renderOrder = 5; g.add(dm); let di = 0, ri = 0, now = 0, live = true;
  const api = { water, U, raft, ripple(x, z, a = 1) { U.uR.value[ri++ % 10].set(x, z, now, a); },
    drop(x, y, z, vx, vy, vz, s, floor = LK.wl) { const d = D[di++ % nD]; d.t = 0; d.p.set(x, y, z); d.v.set(vx, vy, vz); d.s = s; d.f = floor; live = true; },
    splash(x, z, k = 1) { for (let i = 0; i < 34 * k; i++) { const a = random() * 6.28, v = (.6 + random() * 1.5) * k; api.drop(x + cos(a) * .4, LK.wl + .02, z + sin(a) * .4, cos(a) * v, 1.6 + random() * 2.6 * k, sin(a) * v, .012 + random() * .032); } api.ripple(x, z, 1.3 * k); setTimeout(() => api.ripple(x, z, .9 * k), 260); setTimeout(() => api.ripple(x, z, .6 * k), 560); },
    update(t, dt) { now = t; if (!live) return; live = false; D.forEach((d, i) => { d.t += dt; if (d.t < 2.5 && d.s > 0) { live = true; d.v.y -= 9 * dt; d.p.addScaledVector(d.v, dt); if (d.p.y < d.f) { if (shoreQ(d.p.x, d.p.z) < 1 && random() < .12) api.ripple(d.p.x, d.p.z, .22); d.s = 0; } } O.position.copy(d.p); O.scale.set(d.s, d.s * (1 + min(1, d.v.length() * .12)), d.s).addScalar(1e-5); O.updateMatrix(); dm.setMatrixAt(i, O.matrix); }); dm.instanceMatrix.needsUpdate = true; } };
  return api;
}
