// มิสไซล์ใต้น้ำของหุ่น: เครื่องยิงลูกใหญ่ในมือ แท่นคู่บนไหล่ ลูกพุ่งออก เร่งเครื่อง แล้วเลี้ยวเข้าหาบอส ทิ้งสายฟองตามทาง
import * as THREE from 'three';
const { sin, cos, PI, min, max, exp, random } = Math, V = (...a) => new THREE.Vector3(...a), sm = (a, b, v) => { v = min(1, max(0, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
export function createMissiles({ root, W, R, CN, JT, kit, SC, onHit }) {
  const { box, side, cylZ, at } = kit, { mesh, sec, pan, ring, plumeMat, plume } = JT.tools, D = PI / 180;
  // ลูกมิสไซล์ยาว 3.9 (จมูกอยู่ +z) สร้างครั้งเดียว ใช้รูปทรงร่วมกันทุกลูก
  const proto = mesh([
    ['red', sec([[.0, 1.95], [.0, 1.10], [.42, 1.10], [.40, 1.32], [.33, 1.58], [.20, 1.80], [.08, 1.92]].reverse())], ['gld', ring(.435, .06, 1.03, 1.11)],
    ['wht', sec([[.30, -1.35], [.42, -1.35], [.42, 1.03], [.30, 1.03]])], ['red', ring(.428, .06, .52, .66)], ['dk', ring(.428, .06, -.34, -.28)], ['blk', ring(.426, .06, .80, .84)],
    ['blu', sec([[.20, -1.72], [.34, -1.72], [.43, -1.30], [.43, -.92], [.30, -.92]])], ['gld', ring(.437, .05, -.95, -.88)], ['gun', sec([[.12, -1.95], [.30, -1.95], [.25, -1.70], [.12, -1.70]])], ['blk', cylZ(.20, .20, .05).translate(0, 0, -1.80)],
    ...[45, 135, 225, 315].flatMap(a => [['red', at(side([[-1.95, .22], [-1.90, .62], [-1.60, .66], [-.85, .10], [-.85, -.06], [-1.6, -.06]], .07, .02), [sin(a * D) * .36, cos(a * D) * .36, 0], [0, 0, -a])], ['wht', at(side([[.05, .16], [.12, .30], [.28, .30], [.72, .02], [.72, -.04], [.05, -.04]], .05, .015), [sin(a * D) * .38, cos(a * D) * .38, 0], [0, 0, -a])]])]);
  const missile = () => proto.clone();
  /* ---------- เครื่องยิงในมือ ---------- */
  const hold = new THREE.Group(); hold.matrixAutoUpdate = false; hold.visible = false; root.add(hold);
  hold.add(mesh([
    ['gun', at(box([.44, 4.3], [.36, 4.1], .34, [0, 0], .06), [0, .16, 1.45])], ['dk', at(box([.20, 3.7], [.20, 3.7], .16, [0, 0], .03), [0, .38, 1.5])],
    ['gun', at(box([.26, .40], [.24, .34], .85, [0, .06], .05), [0, -.38, 0], [10, 0, 0])], ['gun', at(box([.26, .36], [.24, .32], .70, [0, 0], .05), [0, -.30, 1.95])],
    // ปลอกท้ายกันไอพ่น และห่วงประคองหน้า
    ['red', pan(.62, .66, -.75, 1.15, -128 * D, 128 * D, .10).translate(0, .86, 0)], ['wht', pan(.665, .70, -.45, .72, -44 * D, 44 * D, .07).translate(0, .86, 0)], ['gld', pan(.675, .675, 1.02, 1.12, -128 * D, 128 * D, .06).translate(0, .86, 0)], ['dk', ring(.60, .10, -.85, -.70).translate(0, .86, 0)],
    ['red', pan(.60, .58, 2.35, 3.05, -118 * D, 118 * D, .10).translate(0, .86, 0)], ['gld', pan(.605, .60, 2.96, 3.05, -118 * D, 118 * D, .05).translate(0, .86, 0)],
    ['blu', at(side([[-.9, -.12], [-.7, .16], [2.2, .12], [3.3, -.02], [3.1, -.16], [-.6, -.20]], .54, .05), [0, .10, 0])], ['gld', at(side([[-.5, -.02], [-.48, .03], [2.4, .02], [2.7, -.03]], .56, .01), [0, .10, 0])],
    ['dk', at(box([.22, .80], [.26, .92], .24, [0, 0], .04), [0, 1.64, .20])], ['gld', cylZ(.10, .10, .06).translate(0, 1.66, .64)]]));
  const mh = missile(); mh.position.set(0, .86, 1.75); hold.add(mh);
  /* ---------- แท่นคู่บนไหล่ ---------- */
  const rack = [1, -1].map(s => { const g = new THREE.Group(); g.visible = false; root.add(g); g.add(mesh([
      ['gun', side([[-1.5, -.40], [-1.5, .40], [-1.1, .56], [1.0, .50], [1.35, .20], [1.35, -.30], [.9, -.52], [-1.0, -.52]], .30, .05)],
      ['red', at(side([[-1.35, .10], [-1.15, .98], [.30, 1.02], [.95, .66], [.80, .10]], .14, .04), [s * .98, -.30, 0])], ['gld', at(side([[-1.05, .72], [-.98, .82], [.26, .86], [.70, .62], [.24, .76]], .16, .012), [s * .98, -.30, 0])], ['red', at(side([[-1.35, .10], [-1.15, .98], [.30, 1.02], [.95, .66], [.80, .10]], .14, .04), [-s * .98, -.30, 0])],
      ['wht', at(box([1.90, 1.10], [2.06, 1.30], .16, [0, 0], .05), [0, .62, -.35])], ['dk', at(box([2.0, .30], [2.0, .30], 1.02, [0, 0], .05), [0, 0, -1.35])], ['gld', at(box([1.96, .06], [1.96, .06], .05, [0, 0], .01), [0, .70, .30])]]));
    const ms = [-.50, .50].map(x => { const m = missile(); m.position.set(x, -.02, .95); g.add(m); return m; }); return { g, ms, n: 0, t: [0, 0] }; });
  /* ---------- ลูกที่กำลังพุ่ง ---------- */
  const F = [...Array(9)].map((_, i) => { const g = missile(), pl = new THREE.Mesh(plume, plumeMat(i)); pl.position.z = -1.92; pl.scale.set(.30, .30, 3); pl.frustumCulled = false; pl.renderOrder = 6; g.add(pl); g.visible = false; W.add(g); return { g, pl, p: g.position, v: V(), t: -1, sh: 0, sz: 1, a: 0, e: 0, tg: V() }; });
  const BIG = new THREE.Matrix4().makeScale(1.5, 1.5, 1.42).setPosition(0, .06, .25), Q = new THREE.Quaternion(), Z = V(0, 0, 1), d = V(), w = V(), c = V(), S = V(); let th = 9;
  const fire = (from, dir, size, sh) => { const f = F.find(q => q.t < 0) || F.reduce((a, b) => a.t > b.t ? a : b); if (f.t >= 0) onHit(f, 1); f.t = 0; f.sh = sh; f.sz = size; f.p.copy(from); f.v.copy(dir).normalize().multiplyScalar(9); f.a = random() * 6.28; f.g.scale.setScalar(SC * size); f.g.quaternion.setFromUnitVectors(Z, dir); f.g.visible = true; JT.emit(from, d.copy(dir).negate(), 14, 5); };
  return { F, hold, rack, get flying() { return F.some(f => f.t >= 0); }, reset() { for (const f of F) { f.t = -1; f.g.visible = false; } th = 9; for (const r of rack) r.t[0] = r.t[1] = 9; this.show(0); }, show(u) { hold.visible = u > .4; for (const r of rack) r.g.visible = u > .4; },
    // ยิงจากมือ: แนวเล็งเดียวกับที่แขนชี้
    hand(sh, size = 1.3) { root.updateMatrixWorld(); S.set(0, 1.35, 3.2).applyMatrix4(R.grip.matrix).applyMatrix4(root.matrixWorld); d.set(0, 0, 1).transformDirection(R.grip.matrix).transformDirection(root.matrixWorld); w.copy(d); fire(S, w, size, sh); th = 0; },
    back(i, sh, size = 1.05) { const r = rack[i], j = r.n++ & 1; r.g.updateWorldMatrix(true, false); S.set(j ? .5 : -.5, 0, 2.2).applyMatrix4(r.g.matrixWorld); d.set(0, .16, 1).transformDirection(r.g.matrixWorld); w.copy(d); fire(S, w, size, sh); r.t[j] = 0; },
    tick(dt, u, tg) { this.show(u); th += dt; { const k = sm(.12, .5, th); mh.visible = th > .12; mh.position.z = .35 + 1.40 * k; mh.scale.setScalar(.9 + .1 * k); hold.matrix.copy(R.grip.matrix).multiply(BIG); hold.matrixWorldNeedsUpdate = true; }
      rack.forEach((r, i) => { const o = CN.G[i].g; r.g.position.copy(o.position); r.g.quaternion.copy(o.quaternion); r.g.scale.copy(o.scale); r.ms.forEach((m, j) => { r.t[j] += dt; const k = sm(.25, .7, r.t[j]); m.visible = r.t[j] > .25; m.position.z = -.3 + 1.25 * k; }); });
      for (const f of F) { if (f.t < 0) continue; f.t += dt; if (tg) f.tg.copy(tg); d.subVectors(f.tg, f.p); const L = d.length(), sp = f.t < .16 ? 9 : min(40, 9 + (f.t - .16) * 75); d.normalize(); /* แยกวงออกนิดก่อนรวมเข้าเป้า */ const off = max(0, 1 - f.t * 1.7) * .55; w.set(cos(f.a) * d.z, sin(f.a), -cos(f.a) * d.x).multiplyScalar(off); d.add(w).normalize(); w.copy(f.v).normalize().lerp(d, 1 - exp(-dt * (f.t < .16 ? 2 : 7 + f.t * 9))).normalize(); f.v.copy(w).multiplyScalar(sp); const st = sp * dt; f.p.addScaledVector(f.v, dt); Q.setFromUnitVectors(Z, w); f.g.quaternion.copy(Q); f.g.rotateZ(f.t * 5); const k = sm(.10, .3, f.t); f.pl.visible = k > .02; f.pl.scale.z = 1 + 3.4 * k; f.pl.material.uniforms.k.value = 1.2 * k;
        f.e += dt * 60; while (f.e > 1) { f.e--; c.copy(f.p).addScaledVector(w, -1.0 * f.sz - random() * st); JT.emit(c, S.copy(w).negate(), 1, 1.6); }
        if (L < 1.1 + st || f.t > 2.6) { f.t = -1; f.g.visible = false; onHit(f, 0); } } } }; }
