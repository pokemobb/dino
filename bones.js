// กระดูกของสัตว์ยักษ์ รุ่นสอง: ว่ายแบบสัตว์จริง — หัวแกว่งสวนหาง คลื่นโตไปทางหาง ว่ายเป็นชุดแล้วปล่อยลอย แรงสะบัดเป็นตัวสร้างความเร็ว
import * as THREE from 'three';
const { sin, cos, PI, exp, min, max, abs, pow, sqrt, asin } = Math, TAU = PI * 2, V3 = (...a) => new THREE.Vector3(...a), Y = V3(0, 1, 0), X = V3(1, 0, 0), Z = V3(0, 0, 1), q1 = new THREE.Quaternion(), v1 = V3(), v2 = V3(), v3 = V3(), v4 = V3(), v5 = V3(), v6 = V3();
const cl = (v, a, b) => max(a, min(b, v)), sm = (a, b, v) => { const k = cl((v - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
// ความไม่สม่ำเสมอแบบสิ่งมีชีวิต ไม่วนซ้ำให้จับได้
export const wob = (t, s = 0) => .42 * sin(t + s * 7.1) + .31 * sin(t * 1.618 + s * 3.7 + 1.3) + .27 * sin(t * .573 + s * 5.3 + 4.1);
export const spring = (o, k, to, w, z, dt) => { const v = o['v_' + k] || 0, x = o[k] ?? to, d = min(dt, .04), a = w * w * (to - x) - 2 * z * w * v; o['v_' + k] = v + a * d; return o[k] = x + o['v_' + k] * d; };
export class Spine {
  // a = [หัว, กลาง, หาง] ระยะแกว่งเทียบความยาวตัว: a0 + a1 s + a2 s²   wl ความยาวคลื่นเทียบตัว   f จังหวะต่อวินาที   burst ว่ายเป็นชุดแค่ไหน
  constructor(o) {
    Object.assign(this, { N: 48, zn: .17, len: .67, S: 30, wl: 1, a: [.03, -.05, .16], f: .3, lag: [16, 8], burst: .7, roll: .25, seed: 1, zr: 'p.z', tail: 0, vert: 0, hx: 0, hy: 0, ...o }); const n = this.N; this.P = Array.from({ length: n }, () => V3()); this.B = Array.from({ length: n }, () => new THREE.Quaternion()); this.Q = Array.from({ length: n }, () => new THREE.Quaternion()); this.QV = Array.from({ length: n }, () => new THREE.Vector4()); this.y = new Float32Array(n + 1); this.ph = this.t = 0; this.am = .3; this.on = false; this.beat = 0;
    this.u = { uSp: { value: this.P }, uSq: { value: this.QV }, uSS: { value: this.S } }; const L = (this.len / (n - 1)).toFixed(6) + '*uSS';
    this.at = `uniform vec3 uSp[${n}]; uniform vec4 uSq[${n}]; uniform float uSS; vec3 qr(vec4 q,vec3 v){ return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v); }`;
    this.w = `{ float zr=${this.zr}, s0=(${this.zn.toFixed(4)}-zr)/${this.len.toFixed(4)}, f=clamp(s0,0.,1.)*${(n - 1).toFixed(1)}; int i=int(min(f,${(n - 2).toFixed(1)})); float k=f-float(i),k2=k*k,k3=k2*k; vec4 qa=uSq[i],qb=uSq[i+1],q=normalize(mix(qa,qb,k)); vec3 a=uSp[i],b=uSp[i+1],ta=qr(qa,vec3(0.,0.,-${L})),tb=qr(qb,vec3(0.,0.,-${L})); vec3 c=(2.*k3-3.*k2+1.)*a+(k3-2.*k2+k)*ta+(3.*k2-2.*k3)*b+(k3-k2)*tb; float zz=p.z-zr+(s0<0.?zr-${this.zn.toFixed(4)}:s0>1.?zr-(${(this.zn - this.len).toFixed(4)}):0.); w.xyz=c+qr(q,vec3(p.xy,zz)*uSS); n=qr(q,n); }`;
  }
  reset() { this.on = false; }
  update(p, q, dt, thr = .6) {
    const n = this.N, S = this.S, Ln = this.len * S, seg = Ln / (n - 1); dt = min(dt, .05); this.t += dt; if (!this.on) { for (const b of this.B) b.copy(q); this.on = true; }
    // ชุดว่าย: สะบัดสองสามที แล้วเหยียดตัวลอยไป
    const g = sm(-.35, .25, wob(this.t * .55, this.seed)), want = thr * (1 - this.burst * (1 - g)); this.am += (want - this.am) * (1 - exp(-dt * (want > this.am ? 1.8 : .75))); this.beat = this.am;
    this.ph += dt * TAU * this.f * (.55 + .55 * this.am) * (1 + .12 * wob(this.t * .8, this.seed + 2)); const [a0, a1, a2] = this.a, A = Ln * (.12 + .88 * this.am) * (1 + .10 * wob(this.t * .4, this.seed + 5));
    for (let i = 0; i <= n; i++) { const s = i / (n - 1), a = this.ph - TAU * s / this.wl; this.y[i] = A * max(0, a0 + a1 * s + a2 * s * s) * sin(a); }
    this.B[0].copy(q); for (let i = 1; i < n; i++) { const s = i / (n - 1); this.B[i].slerp(this.B[i - 1], 1 - exp(-dt * (this.lag[0] + (this.lag[1] - this.lag[0]) * s) * (n / 24))); }
    for (let i = 0; i < n; i++) { const s = i / (n - 1), th = asin(cl((this.y[i] - this.y[i + 1]) / seg, -.85, .85)), hw = max(0, 1 - i / (n * .16)), fin = this.tail * this.am * sin(this.ph - TAU / this.wl - .9) * sm(.80, 1, s), e = this.hx * hw * hw + this.am * (.04 + .10 * s) * sin(this.ph * .5 - 3.2 * s) + .025 * wob(this.t * .5 - s * 1.5, this.seed + 8) * s; this.Q[i].copy(this.B[i]).multiply(q1.setFromAxisAngle(Y, th * (1 - this.vert) + this.hy * hw * hw + fin)).multiply(q1.setFromAxisAngle(X, e - th * this.vert)).multiply(q1.setFromAxisAngle(Z, -this.roll * th - .45 * fin)); if (i && this.Q[i].dot(this.Q[i - 1]) < 0) { const o = this.Q[i]; o.set(-o.x, -o.y, -o.z, -o.w); } }
    this.P[0].copy(p).add(v1.set(this.y[0] * (1 - this.vert), this.y[0] * this.vert, 0).applyQuaternion(q)); for (let i = 1; i < n; i++) { q1.copy(this.Q[i - 1]).slerp(this.Q[i], .5); this.P[i].copy(this.P[i - 1]).add(v1.set(0, 0, -seg).applyQuaternion(q1)); } for (let i = 0; i < n; i++) { const o = this.Q[i]; this.QV[i].set(o.x, o.y, o.z, o.w); }
  }
  head(x, y, z, out) { return out.set(x, y, z - this.zn).multiplyScalar(this.S).applyQuaternion(this.Q[0]).add(this.P[0]); }
}
// แขนหมึก: ทุกเส้นมี M ข้อ แต่ละข้อมีน้ำหนักและแรงเฉื่อยของตัวเอง น้ำพัดปลายแขนให้ตามหลังเสมอ
export class Arms {
  constructor(spec, M = 14, fr = null) { this.fr = fr || new THREE.Quaternion(); this.fi = this.fr.clone().invert(); const FE = new THREE.Matrix4().makeRotationFromQuaternion(this.fr).elements, FR = `mat3(${[0, 1, 2, 4, 5, 6, 8, 9, 10].map(i => FE[i].toFixed(4)).join(',')})`;
    this.M = M; this.A = spec.map(o => ({ ...o, D: Array.from({ length: M }, () => V3(o.e[0] * .3, o.e[1] * .3, 1).normalize()), W: Array.from({ length: M }, () => V3()) })); this.P = Array.from({ length: spec.length * M }, () => V3()); this.on = false;
    this.u = { uAr: { value: this.P } }; this.at = `uniform vec3 uAr[${spec.length * M}]; float ARMZ(float a){ float L[${spec.length}]=float[${spec.length}](${spec.map(o => o.len.toFixed(4)).join(',')}); return L[int(floor(a))-1]*min(1.,fract(a)/.98); }`;
    // จุดบนแขน: p.xy คือหน้าตัด u คือระยะตามแขน
    this.w = `if(aux.w>.5){ int b=(int(floor(aux.w))-1)*${M}; float h=min(1.,fract(aux.w)/.98)*${(M - 1).toFixed(1)}; int i=int(min(h,${(M - 2).toFixed(1)})); float k=h-float(i),k2=k*k,k3=k2*k; vec3 a=uAr[b+i],c=uAr[b+i+1],ta=i>0?(c-uAr[b+i-1])*.5:c-a,tb=i<${M - 2}?(uAr[b+i+2]-a)*.5:c-a; w.xyz=(2.*k3-3.*k2+1.)*a+(k3-2.*k2+k)*ta+(3.*k2-2.*k3)*c+(k3-k2)*tb; vec3 T=normalize((6.*k2-6.*k)*(a-c)+(3.*k2-4.*k+1.)*ta+(3.*k2-2.*k)*tb); float sc=length(K[0].xyz); mat3 FR=${FR}, Ri=transpose(mat3(K)*FR/sc); vec3 l=Ri*T; vec4 q=normalize(vec4(-l.y,l.x,0.,max(1.+l.z,.002))); vec3 o=p; o.z-=ARMZ(aux.w); o+=2.*cross(q.xyz,cross(q.xyz,o)+q.w*o); n+=2.*cross(q.xyz,cross(q.xyz,n)+q.w*n); w.xyz+=mat3(K)*(FR*o); n=FR*n; }`;
  }
  // pos,rot,S ของลำตัว; vel ความเร็วในโลก; open 0 = รวบ 1 = กางเต็ม; t เวลา
  update(pos, rot, S, vel, open, t, dt, ext = 1) {
    const M = this.M; dt = min(dt, .035); const rf = this.rf ||= new THREE.Quaternion(); rf.copy(rot).multiply(this.fr); q1.copy(rf).invert(); v5.copy(vel).applyQuaternion(q1);
    this.A.forEach((a, n) => { const seg = a.len * S / (M - 1) * (a.club ? ext : 1), str = a.club ? cl((ext - 1) / 1.2, 0, 1) : 0, ex = v1.set(a.e[0], a.e[1], 0).normalize(), tx = v2.set(-ex.y, ex.x, 0); let pr = v3.set(0, 0, 1), P = this.P[n * M].set(...a.o).multiplyScalar(S).applyQuaternion(rot).add(pos);
      let th = 0, si = 0; for (let k = 0; k < M; k++) { const u = k / (M - 1), D = a.D[k], W = a.W[k];
        // มุมที่กล้ามเนื้ออยากให้งอ: โคนกางออก กลางแขนโค้ง ปลายม้วน และมีคลื่นช้า ๆ วิ่งจากโคนไปปลายไม่พร้อมกันสักเส้น
        const w1 = wob(t * .55 - u * 2.6, n * 1.7), w2 = wob(t * .42 - u * 2.1, n * 2.3 + 9); if (a.club) { th += k ? (.10 * w1 + .02) * (1 - open * .3) : .16 + .22 * open; si += .10 * w2; th *= 1 - .35 * str; si *= 1 - .5 * str; } else { th += k === 0 ? .12 + .62 * open : u < .45 ? (.13 * open - .035 * (1 - open)) + .055 * w1 : (.03 - .20 * open * sm(.4, .8, u) + .10 * (1 - open) * sm(.6, 1, u)) + (.09 + .10 * u) * w1; si += (.05 + .10 * u) * w2; }
        v4.copy(ex).multiplyScalar(sin(th) * cos(si)).addScaledVector(tx, sin(si)); v4.z = cos(th) * cos(si); if (a.up) v4.y += a.up * (sm(.45, 1, u) - .35 * sm(0, .2, u) * sm(.6, .3, u));
        // น้ำต้าน: ยิ่งปลายยิ่งลู่ตามกระแสที่สวนตัว
        v4.addScaledVector(v5, -(.03 + .16 * u) * (1 - .35 * open)).normalize().applyQuaternion(rf); if (!this.on) D.copy(v4);
        const om = (5.2 - 3.4 * u) * (1 + 1.4 * str); v6.copy(v4).sub(D).multiplyScalar(om * om).addScaledVector(W, -2 * .78 * om); W.addScaledVector(v6, dt); D.addScaledVector(W, dt).normalize(); if (k) { const Q = this.P[n * M + k]; Q.copy(P).addScaledVector(a.D[k - 1], seg); P = Q; } } }); this.on = true;
  }
}
// พายสี่ใบ ใบละ 4 ข้อ (5 จุด): กดลงและไปหลังเร็ว ยกกลับช้า บิดใบหาน้ำ ข้อปลายตามหลังข้อโคน
export class Flippers {
  constructor(L, zr) { this.L = L; this.zr = zr; this.ph = 0; this.P = Array.from({ length: 20 }, () => V3()); this.Q = Array.from({ length: 20 }, () => new THREE.Quaternion()); this.QV = Array.from({ length: 20 }, () => new THREE.Vector4(0, 0, 0, 1)); this.u = { uFp: { value: this.P }, uFq: { value: this.QV } }; const g = v => `vec3(${v.map(x => x.toFixed(5)).join(',')})`; for (const o of L) { const h = Math.hypot(...o.d); o.dr = o.d.map(x => x / h * o.len); } this.at = ` uniform vec3 uFp[20]; uniform vec4 uFq[20]; const vec3 FO=${g(L[0].o)},FD=${g(L[0].dr)},HO=${g(L[1].o)},HD=${g(L[1].dr)};`; }
  // am แรงว่าย 0..1.3, turn เลี้ยว (+ ซ้าย): ใบด้านในโค้งพายเบาลง
  update(am, turn, t, dt) { this.ph += dt * (1.15 + .95 * am); this.push = 0; this.L.forEach((o, f) => { for (const s of [1, -1]) { const b = f * 10 + (s > 0 ? 0 : 5), E = (.34 + .66 * min(1.2, am)) * cl(1 - s * turn * 1.6, .4, 1.4), dr = v1.set(o.dr[0] * s, o.dr[1], o.dr[2]), ax = v2.copy(dr).normalize(), Q = v3; this.Q[b].identity(); this.P[b].set(o.o[0] * s, o.o[1], o.o[2]);
      for (let j = 0; j < 5; j++) { const a0 = this.ph - o.lag - [0, .30, .68, 1.12, 1.5][j], ph = a0 + .45 * sin(a0) + .10 * wob(t * .5, f * 3 + s), w = [.52, .20, .16, .12, .06][j], k = sin(ph), fl = w * E * (k > 0 ? o.up * k : o.dn * k) + (j ? 0 : .08), sw = w * E * -o.sw * sin(ph - .4) * 1.2, tw = (j ? .16 : .5) * E * -o.tw * cos(ph); const q = this.Q[b + j]; if (j) q.copy(this.Q[b + j - 1]); q.multiply(q1.setFromAxisAngle(Z, fl * s)).multiply(q1.setFromAxisAngle(Y, sw * s)).multiply(q1.setFromAxisAngle(ax, tw * s)); if (j < 4) this.P[b + j + 1].copy(this.P[b + j]).add(Q.copy(dr).multiplyScalar(.25).applyQuaternion(q)); this.QV[b + j].set(q.x, q.y, q.z, q.w); if (!j) this.push += max(0, -cos(ph)) * E * .25; } } }); }
  // จุดข้อในโลก ผ่านกระดูกสันหลังตรงโคนพาย
  world(i, sp, out) { const zr = this.zr[i < 10 ? 0 : 1], f = cl((sp.zn - zr) / sp.len * (sp.N - 1), 0, sp.N - 1.01), k = f | 0; return out.copy(this.P[i]).add(v5.set(0, 0, -zr)).multiplyScalar(sp.S).applyQuaternion(sp.Q[k]).add(v6.lerpVectors(sp.P[k], sp.P[k + 1], f - k)); }
}
// ครีบอกกับระยาง: ผูกจุดกับข้อสองข้อใกล้สุด  L = [{ p: จุดข้อท่าพัก }]  f(เส้น, ข้อ) → [ขึ้นลง, หน้าหลัง, ก้มเงย]
export class Limbs {
  constructor(L) { this.L = L; let b = 0; for (const o of L) { o.b = b; b += o.p.length; o.r = o.p.map(p => V3(...p)); } this.n = b; this.R = L.flatMap(o => o.r); this.P = this.R.map(p => p.clone()); this.Q = this.R.map(() => new THREE.Quaternion()); this.QV = this.R.map(() => new THREE.Vector4(0, 0, 0, 1)); this.u = { uLr: { value: this.R }, uLp: { value: this.P }, uLq: { value: this.QV } };
    this.at = ` uniform vec3 uLr[${b}],uLp[${b}]; uniform vec4 uLq[${b}];`; this.d = `if(aux.y>.5){ int id=int(aux.y+.5)-1, b=0, m=0; ${L.map((o, i) => `if(id==${i}){ b=${o.b}; m=${o.p.length - 1}; }`).join(' ')} float h=clamp(aux.z,0.,.9999)*float(m); int i=b+int(h); float k=fract(h); k=k*k*(3.-2.*k); vec3 q=p; p=mix(uLp[i]+qr(uLq[i],q-uLr[i]),uLp[i+1]+qr(uLq[i+1],q-uLr[i+1]),k); n=normalize(mix(qr(uLq[i],n),qr(uLq[i+1],n),k)); }`; }
  update(f) { this.L.forEach((o, c) => { for (let j = 0; j < o.r.length; j++) { const k = o.b + j, q = this.Q[k], [z, y, x] = f(c, j); if (j) q.copy(this.Q[k - 1]); else { q.identity(); this.P[k].copy(o.r[0]); } q.multiply(q1.setFromAxisAngle(Z, z)).multiply(q1.setFromAxisAngle(Y, y)).multiply(q1.setFromAxisAngle(X, x)); this.QV[k].set(q.x, q.y, q.z, q.w); if (j < o.r.length - 1) this.P[k + 1].copy(this.P[k]).add(v1.subVectors(o.r[j + 1], o.r[j]).applyQuaternion(q)); } }); }
  world(k, zr, sp, out) { const f = cl((sp.zn - zr) / sp.len * (sp.N - 1), 0, sp.N - 1.01), i = f | 0; return out.copy(this.P[k]).add(v5.set(0, 0, -zr)).multiplyScalar(sp.S).applyQuaternion(sp.Q[i]).add(v6.lerpVectors(sp.P[i], sp.P[i + 1], f - i)); }
}
