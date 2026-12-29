// ไอพ่นคู่ใต้น้ำ: ปีกพับหาย แล้วเครื่องยนต์ใหญ่สองลำกางออกจากหลัง หัวฉีดหันตามทิศที่พุ่ง (หน่วยเดียวกับหุ่น  +z = ปากดูดน้ำ  -z = หัวฉีด)
import * as THREE from 'three';
import { mergeGeometries, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
const { sin, cos, PI, min, max, exp, random } = Math, V = (...a) => new THREE.Vector3(...a), sm = (a, b, v) => { v = min(1, max(0, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
export function createJets({ MAT, root, W, R, kit }) {
  const { box, slab, side, cylZ, at } = kit;
  const mesh = L => { const g = new THREE.Group(), by = {}; for (const [m, q] of L) (by[m] ||= []).push(q.index ? q.toNonIndexed() : q); for (const m in by) { for (const q of by[m]) for (const k of Object.keys(q.attributes)) if (k !== 'position' && k !== 'normal') q.deleteAttribute(k); const e = new THREE.Mesh(mergeGeometries(by[m]), MAT[m]); e.castShadow = e.receiveShadow = !MAT[m].isMeshBasicMaterial; g.add(e); } return g; };
  // ปลอกโค้งรอบเครื่อง: รูปตัด [รัศมี, z] เรียงทวนเข็ม กวาดจากมุม a0 ถึง a1 (0 = บน) ปิดหัวท้ายให้หนาจริง
  const sec = (P, a0 = 0, a1 = 2 * PI) => { const n = max(5, Math.ceil((a1 - a0) / (2 * PI) * 44)), full = a1 - a0 > 6.28, p = [], id = [], pt = ([r, z], a) => V(sin(a) * r, cos(a) * r, z); const tri = (a, b, c) => p.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z); for (let i = 0; i < n; i++) { const A = a0 + (a1 - a0) * i / n, B = a0 + (a1 - a0) * (i + 1) / n; P.forEach((q, j) => { const w = P[(j + 1) % P.length], a = pt(q, A), b = pt(w, A), c = pt(w, B), d = pt(q, B); tri(a, b, c); tri(a, c, d); }); } if (!full) { const f = THREE.ShapeUtils.triangulateShape(P.map(q => new THREE.Vector2(...q)), []); for (const [i, j, k] of f) { tri(pt(P[i], a0), pt(P[k], a0), pt(P[j], a0)); tri(pt(P[i], a1), pt(P[j], a1), pt(P[k], a1)); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return toCreasedNormals(g, .5); };
  // แผ่นเกราะโค้งขอบลบมุม r นอก th หนา
  const pan = (r0, r1, z0, z1, a0, a1, th = .10) => sec([[r0 - th, z0], [r0 - .03, z0], [r0, z0 + .05], [r1, z1 - .05], [r1 - .03, z1], [r1 - th, z1]], a0, a1), ring = (r, w, z0, z1) => sec([[r - w, z0], [r, z0], [r, z1], [r - w, z1]]);
  const uT = { value: 0 }, D = PI / 180;
  const plume = new THREE.CylinderGeometry(1, .18, 1, 30, 14, true).translate(0, -.5, 0).rotateX(PI / 2), PM = i => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: 2, side: 2, uniforms: { uT, k: { value: 0 }, o: { value: i * 3.1 } }, vertexShader: 'varying float y; varying vec3 n,v; void main(){ y=-position.z; vec4 q=modelViewMatrix*vec4(position,1.); n=normalize(mat3(modelViewMatrix)*vec3(position.x,position.y,0.)); v=normalize(-q.xyz); gl_Position=projectionMatrix*q; }', fragmentShader: 'varying float y; varying vec3 n,v; uniform float uT,k,o; void main(){ float f=pow(abs(dot(normalize(n),normalize(v))),1.5), a=(1.-y)*(1.-y)*smoothstep(0.,.04,y); float w=.84+.16*sin(y*30.-uT*42.+o); vec3 c=mix(vec3(.05,.32,.95),vec3(.70,.97,1.15),f*(1.-y)); gl_FragColor=vec4(c*f*a*w*k*1.5,1.); }' });
  const heat = new THREE.MeshBasicMaterial({ color: 0 }), C0 = new THREE.Color('#7fe4ff');
  const one = s => { const g = new THREE.Group(); g.visible = false; root.add(g); const q = s;
    g.add(mesh([
      // แกนเครื่องสีเข้ม ท่อ และช่องระบาย
      ['gun', cylZ(.80, .80, 2.9).translate(0, 0, .15)], ['dk', ring(.90, .16, -1.55, -1.20)], ['dk', ring(.92, .16, .52, .72)],
      // ปลอกหน้า: วงปากดูดน้ำสีขาว ขอบทอง
      ['wht', sec([[.74, 1.35], [1.00, 1.30], [1.10, 1.55], [1.08, 2.10], [.98, 2.32], [.86, 2.36], [.80, 2.20]])], ['gld', ring(1.105, .06, 1.50, 1.58)], ['dk', ring(.82, .10, 1.2, 2.18)],
      // เกราะแดงสองบาน เว้นร่องข้าง เห็นเครื่องข้างใน
      ['red', pan(.93, 1.14, -1.50, 1.30, -62 * D, 62 * D)], ['red', pan(.93, 1.14, -1.35, 1.30, 118 * D, 242 * D)],
      // สันเกราะเหลี่ยมพาดบน ปลายหน้าแหลมยื่นคลุมปากดูดน้ำ
      ['red', at(side([[-1.75, -.02], [-1.45, .34], [.20, .46], [1.75, .34], [2.75, -.02], [1.6, -.12], [-1.2, -.14]], .62, .06), [0, 1.10, 0])], ['wht', at(side([[-.9, .20], [-.75, .40], [.2, .52], [1.5, .42], [2.1, .20]], .36, .04), [0, 1.10, 0])], ['gld', at(side([[-1.5, .02], [-1.46, .08], [1.9, .10], [2.35, .02]], .65, .012), [0, 1.10, 0])],
      ['gld', pan(1.08, 1.09, .38, .46, -62 * D, 62 * D, .06)], ['gld', pan(1.08, 1.09, .38, .46, 118 * D, 242 * D, .06)],
      ...[74, 90, 106, 254, 270, 286].map(a => ['sil', at(box([.10, .10], [.10, .10], 1.5, [0, 0], .03), [sin(a * D) * .88, cos(a * D) * .88, -.35], [90, 0, 0])]), ...[-.75, -.25, .25].map(z => ['dk', ring(.96, .12, z, z + .10)]),
      // ครีบบังคับทิศ: บน และข้างนอก ลู่หลัง
      ['red', at(side([[-2.05, .30], [-1.75, 1.05], [-1.35, 1.12], [.55, .16], [.55, -.05], [-1.2, -.05]], .13, .04), [0, 1.05, 0])], ['gld', at(side([[-2.0, .52], [-1.78, 1.02], [-1.64, 1.04], [-1.72, .50]], .15, .012), [0, 1.05, 0])],
      ['blu', at(side([[-2.15, .32], [-1.85, 1.25], [-1.40, 1.32], [.35, .16], [.35, -.05], [-1.2, -.05]], .13, .04), [q * 1.0, -.10, 0], [0, 0, -q * 100])], ['wht', at(side([[-2.02, .62], [-1.82, 1.21], [-1.44, 1.27], [-1.30, .98]], .155, .02), [q * 1.0, -.10, 0], [0, 0, -q * 100])],
      // หัวขับเล็กใต้เครื่อง
      ...[-.34, .34].flatMap(x => [['gun', cylZ(.20, .24, 1.25).translate(x, -1.10, -1.0)], ['gld', cylZ(.255, .255, .07).translate(x, -1.10, -1.32)], ['blk', cylZ(.16, .16, .05).translate(x, -1.10, -1.64)]]),
      // คอหัวฉีด
      ['gun', sec([[.60, -1.95], [.84, -1.95], [.90, -1.55], [.60, -1.55]])], ['gld', ring(.93, .10, -1.72, -1.62)], ['blk', sec([[.02, -1.75], [.70, -1.75], [.70, -1.70], [.02, -1.70]])]]));
    // กลีบหัวฉีดกางหุบได้
    const pet = []; for (let i = 0; i < 12; i++) { const h = new THREE.Group(), a = i * 30 * D; h.position.set(sin(a) * .80, cos(a) * .80, -1.86); h.rotation.z = -a; const p = new THREE.Group(); p.add(...mesh([['gn2', at(box([.36, .09], [.46, .09], .95, [0, .0], .03), [0, .02, -.44], [90, 0, 0])], ['dk', at(box([.20, .05], [.26, .05], .62, [0, 0], .015), [0, .075, -.42], [90, 0, 0])]]).children); h.add(p); g.add(h); pet.push(p); }
    const hot = new THREE.Mesh(new THREE.RingGeometry(.01, .66, 36).rotateY(PI).translate(0, 0, -1.775), heat); g.add(hot);
    // ใบพัดในปากดูดน้ำ
    const fan = mesh([...[...Array(9)].map((_, i) => ['sil', at(box([.20, .05], [.12, .05], .62, [.06, 0], .012).rotateY(.6), [sin(i * 40 * D) * .43, cos(i * 40 * D) * .43, 1.86], [0, 0, -i * 40])]), ['gld', cylZ(.20, .05, .42).translate(0, 0, 1.98)], ['dk', cylZ(.78, .78, .06).translate(0, 0, 1.62)]]); g.add(fan);
    const pl = new THREE.Mesh(plume, PM(s + 1)); pl.position.z = -2.35; pl.frustumCulled = false; pl.renderOrder = 6; g.add(pl);
    // แขนยึดหลัง
    const arm = mesh([['dk', side([[0, -.34], [0, .34], [1, .24], [1, -.24]], .34, .04)], ['sil', side([[.10, .16], [.12, .36], [.90, .27], [.90, .12]], .20, .02)]]); arm.visible = false; root.add(arm); return { s, g, pet, fan, pl, arm, tail: V(), dir: V() }; };
  const J = [one(1), one(-1)];
  /* ---------- ฟองอากาศ ---------- */
  const N = 420, bp = new Float32Array(N * 3).fill(-999), ba = new Float32Array(N), bs = new Float32Array(N), bv = new Float32Array(N * 3), bt = new Float32Array(N), bg = new THREE.BufferGeometry(); let bi = 0, live = 0; bg.setAttribute('position', new THREE.BufferAttribute(bp, 3)); bg.setAttribute('a', new THREE.BufferAttribute(ba, 1)); bg.setAttribute('s', new THREE.BufferAttribute(bs, 1)); const uH = { value: 900 };
  const bub = new THREE.Points(bg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uH }, vertexShader: 'attribute float a,s; varying float k; uniform float uH; void main(){ k=a; vec4 q=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*q; gl_PointSize=min(46.,s*uH/max(.6,-q.z)); }', fragmentShader: 'varying float k; void main(){ vec2 p=gl_PointCoord*2.-1.; float r=length(p); if(r>1.||k<.01) discard; float rim=smoothstep(.55,.95,r)*(1.-smoothstep(.95,1.,r)), hi=1.-smoothstep(.0,.30,length(p-vec2(-.35,-.38))); gl_FragColor=vec4(vec3(.62,.84,.95)+hi*.4,(rim*.75+hi*.8+.10)*k); }' })); bub.frustumCulled = false; bub.visible = false; W.add(bub);
  const pT = V(), qT = new THREE.Quaternion(), sT = V(), qa = new THREE.Quaternion(), ea = new THREE.Euler(), a = V(), h = V(), d = V(), Z = V(0, 0, 1); let u = 0, th = 0, px = 0, pr = 0, ph = 0, sp = 0;
  const me = { J, tools: { mesh, sec, pan, ring, plume, plumeMat: PM }, emit(p, dir, n, w) { while (n--) put(p, dir, w * (.5 + random()), .5); }, get u() { return u; }, reset() { u = th = px = pr = 0; me.show(false); bub.visible = false; bt.fill(0); bp.fill(-999); ba.fill(0); live = 0; }, show(v) { for (const o of J) { o.g.visible = v; o.arm.visible = v; } },
    // on กางไหม  vx vz ความเร็วในมุมมองหุ่น (-1..1)  boost พุ่งหลบ
    tick(dt, on, vx = 0, vz = 0, boost = 0, H = 900) { uT.value += dt; uH.value = H * .9; u += ((on ? 1 : 0) - u > 0 ? min(dt / .85, 1 - u) : -min(dt / .4, u)); const v = u > .001; me.show(v); if (!v) { if (live) bubbles(dt); return; }
      const e = 1 - exp(-dt * 7), go = min(1.2, Math.hypot(vx, vz) + boost); px += (vx - px) * e; pr += (vz - pr) * e; th += ((.34 + .66 * go) * sm(.75, 1, u) - th) * (1 - exp(-dt * 9)); ph += dt * (4 + 26 * th); R.torso.matrixWorld.decompose(pT, qT, sT);
      const o1 = sm(0, .45, u), o2 = sm(.30, .72, u), o3 = sm(.62, 1, u), pop = 1 + .10 * sin(PI * sm(.55, .95, u)); heat.color.copy(C0).multiplyScalar(.05 + 2.2 * th);
      J.forEach((o, i) => { const s = o.s; a.set(s * (.75 + 1.10 * o2), 1.05 + .15 * o2, -1.75 - 1.05 * o1).applyQuaternion(qT).add(pT); h.set(s * .72, .90, -1.25).applyQuaternion(qT).add(pT);
        // หัวฉีดชี้สวนทางที่ไป: ลอยนิ่งชี้ลงเฉียงหลัง เดินหน้าลู่ไปหลัง ถอยชี้ลงหน้า  เลี้ยวแล้วสองลำบิดไม่เท่ากัน
        ea.set(-(1.02 - .62 * max(0, pr) + .50 * max(0, -pr)) * o2 - (1 - o2) * 1.55, s * .10 * o2 + px * .34, -px * .30 - s * .06, 'YXZ'); qa.setFromEuler(ea).premultiply(qT); o.g.position.copy(a); o.g.quaternion.copy(qa); o.g.scale.setScalar((.35 + .65 * o1) * pop * 1.06);
        for (const q of o.pet) q.rotation.x = .16 - .30 * o3 * (.55 + .45 * th) + .02 * sin(ph * 3 + i); o.fan.rotation.z = s * ph; const k = th * (1 + .10 * sin(uT.value * 37 + i * 2)); o.pl.visible = k > .02; o.pl.scale.set(.74, .74, max(.01, 1.2 + 5.2 * k)); o.pl.material.uniforms.k.value = min(1.3, .5 + k * .8) * sm(.02, .2, k);
        d.subVectors(a, h); o.arm.position.copy(h); o.arm.scale.set(1, 1, max(.01, d.length())); o.arm.quaternion.setFromUnitVectors(Z, d.normalize());
        root.updateMatrixWorld(); o.g.updateMatrixWorld(); o.tail.set(0, 0, -2.9).applyMatrix4(o.g.matrixWorld); o.dir.set(0, 0, -1).transformDirection(o.g.matrixWorld); });
      sp += dt * (10 + 46 * th) * o3; while (sp > 1) { sp--; const o = J[bi & 1]; put(o.tail, o.dir, 2.2 + 6 * th * random(), .45); }
      bubbles(dt); } };
  const put = (p, q, w, sc) => { const n = bi++ % N; for (let c = 0; c < 3; c++) { const r = random() - .5; bp[n * 3 + c] = p.getComponent(c) + r * sc; bv[n * 3 + c] = q.getComponent(c) * w + r * (1.5 + w * .5); } bt[n] = 1; bs[n] = .035 + .11 * random() ** 2; live = 1; };
  const bubbles = dt => { live = 0; const k = exp(-dt * 2.6); for (let n = 0; n < N; n++) { if (bt[n] <= 0) continue; live = 1; bt[n] -= dt * .62; bv[n * 3] *= k; bv[n * 3 + 1] = bv[n * 3 + 1] * k + dt * 3.4; bv[n * 3 + 2] *= k; for (let c = 0; c < 3; c++) bp[n * 3 + c] += bv[n * 3 + c] * dt; ba[n] = max(0, min(1, bt[n] * 2.2) * min(1, (1 - bt[n]) * 8 + .2)); if (bt[n] <= 0) bp[n * 3 + 1] = -999; } bub.visible = !!live; bg.attributes.position.needsUpdate = bg.attributes.a.needsUpdate = bg.attributes.s.needsUpdate = true; };
  return me; }
