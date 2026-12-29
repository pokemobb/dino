// ท่าเคลื่อนไหวของพี่ส้มในโลกกว้าง: ยืน เดิน วิ่ง กระโดด ว่ายน้ำ (เท้าติดพื้นจริง ยกมาจากท่าเดินในสวน)
import * as THREE from 'three';
import { createLimber } from './limber.js';
const { sin, cos, min, max, PI, abs, exp, sqrt, atan2 } = Math, clamp = (v, a, b) => min(max(v, a), b);
const ease = (a, b, v) => { const k = clamp((v - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
export function createRexMover(rex) {
  const B = rex.bones, rp = rex.restPos, rs = rex.rest, limb = createLimber(4.8, .1), T = {}, C = {}; for (const k in B) { T[k] = [0, 0, 0]; C[k] = [0, 0, 0]; }
  let ph = 0, t = 0, gw = 0, run = 0, air = 0, sw = 0, puff = 0, bph = 0, blink = 2, bt = 9, joy = 0, jaw = 0; const sac = { t: 1, x: 0, y: 0, hx: 0, hy: 0 }, load = { L: 1, R: 1 };
  const H = new THREE.Vector3(), J = new THREE.Vector3(), D = new THREE.Vector3(), K = new THREE.Vector3(), P = new THREE.Vector3(), R = new THREE.Vector3(), QA = new THREE.Quaternion(), QB = new THREE.Quaternion(), QC = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0);
  const me = { limb, get ph() { return ph; }, mouth: 0, happy: 0, roar: -1, rw: .8, peek: 0, load, nod: -.16, nodK: 1,
    update(dt, { v = 0, w = 0, up = 0, swim = 0, yaw = 0, look = 0 } = {}) {
      dt = min(dt, .05); t += dt; const e = (a, b, r) => a + (b - a) * (1 - exp(-dt * r));
      gw = e(gw, v > .08 || abs(w) > .5 ? 1 : 0, 9); run = e(run, ease(1.5, 3.1, v), 7); air = e(air, up, 14); sw = e(sw, swim, 5); puff = e(puff, run, .5); joy = e(joy, me.happy, 6);
      const d = .62 - .24 * run, A = min(.16 + .2 * run + .055 * max(0, v - 3.4), .47), g = max(v, abs(w) * .3); if (sw > .5) ph += dt * (3.2 + 2.6 * min(v, 2)); else if (gw > .02) ph += dt * 2 * PI * max(g, .25) * d / (2 * A);
      bph += dt * (1.7 + 5 * puff); const br = sin(bph) * (1 + .5 * puff), land = 1 - sw;
      for (const k in T) T[k][0] = T[k][1] = T[k][2] = 0; const a = (k, x = 0, y = 0, z = 0) => { const q = T[k]; q[0] += x; q[1] += y; q[2] += z; }, both = (k, x = 0, y = 0, z = 0) => { a(k + 'L', x, y, z); a(k + 'R', x, -y, -z); };
      const L0 = limb.step(dt, { idle: 1 - max(gw, sw), walk: 0, yaw }), yr = clamp(limb.s.yr, -2, 2);
      let bx = .055 * cos(ph - 1.95) * gw * (1 - .4 * run) * land + L0.lx, by = .006 * br - .02 - .1 * L0.cr;
      // ก้าวเดิน: สะโพกถ่ายน้ำหนักไปขาที่ยืน อกหมุนสวน หัวนิ่ง
      { const amp = gw * land * (.6 + .4 * run) * (1 - .6 * air), m = ph - 1.95, q = cos(m) * amp, c = cos(ph) * amp, lean = .26 * run * gw * land, s2 = sin(2 * ph) * amp;
        by += amp * ((-.05 + .02 * cos(2 * m)) * (1 - run) + run * (-.045 - .055 * cos(2 * m)));
        a('hips', .03 * gw + lean + .035 * s2, -.2 * c, .105 * q); a('chest', -.035 * s2, .29 * c, -.1 * q); a('neck', .06 * sin(2 * ph - .6) * amp - lean * .3, -.05 * c, -.02 * q); a('head', -lean * .72 - .06 * sin(2 * ph - 1) * amp, -.03 * c, -.02 * q); a('tail1', -lean * .5);
        for (const [s, L] of [[1, 'L'], [-1, 'R']]) { a('arm' + L, -.4 * s * c - lean * .5); a('fore' + L, -.24 * s * cos(ph - .7) * amp); a('hand' + L, .2 * run * gw); } }
      // ข้อต่อมีชีวิตตอนยืน + เอี้ยวตัวตามโค้ง
      a('hips', .5 * L0.pt, L0.hy, -.05 * yr * gw); a('chest', L0.ar, L0.tw + .1 * yr); a('neck', L0.np, .5 * L0.ny + .16 * yr + .4 * look); a('head', L0.hp + .3 * L0.np, .5 * L0.ny + .1 * yr + .5 * look, L0.hr); both('arm', .1 * L0.am, 0, .1 * L0.am);
      // กระโดด: กางแขน เก็บขา หางกระดก
      both('arm', -.7 * air, 0, .5 * air); both('fore', -.3 * air); a('hips', -.1 * air); a('head', -.08 * air); a('tail1', .2 * air);
      // ดีใจ: เด้งและแกว่งแขน
      { const q = sin(t * 9), k = joy * (1 - gw); by += .05 * abs(q) * k; both('arm', (-.8 + .3 * q) * k, 0, .4 * k); a('head', -.1 * k, 0, .08 * sin(t * 4.5) * k); }
      // คำราม: สูดลมช้า ๆ ยืดอกแอ่นหลังยกเท้า ค้าง แล้วกระทืบโถมไปหน้าอ้าปากสุด หัวและหางสั่น ก่อนผ่อนกลับช้า ๆ
      let out = 0, inh = 0, fwx = 0, trem = 0, lift1 = 0, wide = 0; if (me.roar >= 0) { const W = me.rw, q = me.roar, u = q - W; inh = ease(0, W * .78, q) * (1 - ease(-.05, .06, u)); out = ease(-.03, .07, u) * (1 - ease(1.05, 1.95, u)); const ov = u > 0 ? exp(-u * 7) * cos(u * 17) : 0; trem = out * (1 - ease(.8, 1.2, u)); lift1 = ease(W * .25, W * .85, q) * (1 - ease(-.04, .04, u)); wide = ease(0, W * .5, q) * (1 - ease(1.2, 2, u)); const hold = inh * sin(t * 38) * .012 * ease(W * .6, W, q), s1 = trem * sin(t * 71), sw1 = trem * sin(max(0, u) * 8.5);
        by += .05 * inh - .1 * out - .06 * ov * out; fwx = -.16 * inh + .24 * out + .06 * ov * out; a('hips', -.28 * inh + .4 * out + .12 * ov * out + hold, .05 * sw1); a('chest', -.26 * inh + .1 * out + .05 * ov, .08 * sw1); a('neck', -.2 * inh - .12 * out + .012 * s1, .12 * sw1); a('head', .14 * inh - .56 * out + .02 * s1 - .08 * ov, .14 * sw1, .05 * trem * cos(max(0, u) * 8.5)); a('tail1', .24 * inh - .66 * out);
        both('arm', .35 * inh - .75 * out, 0, .25 * inh + .75 * out); both('fore', -.5 * inh + .2 * out + .05 * s1); both('hand', .3 * inh - .3 * out); }
      if (me.ext) { const q = me.ext(a, both); by += q.y; fwx += q.z; }
      if (me.peek) { const q = me.peek; a('neck', .16 * max(q, 0) - .3 * max(-q, 0)); a('head', -.08 * max(q, 0) - .2 * max(-q, 0), 0, .16 * max(q, 0)); a('hips', .1 * max(q, 0) - .16 * max(-q, 0)); both('arm', -.9 * max(-q, 0), 0, .7 * max(-q, 0)); }
      // ว่ายน้ำ: ตัวเอน ขาพุ้ยสลับ แขนพุ้ย หางโบกส่ง
      if (sw > .004) { a('hips', .62 * sw, .07 * sin(ph) * sw, .06 * sin(ph) * sw); a('chest', -.1 * sw, -.12 * sin(ph) * sw); a('neck', -.3 * sw); a('head', -.24 * sw, .05 * sin(ph) * sw);
        for (const [s, L] of [[1, 'L'], [-1, 'R']]) { const q = sin(ph + (s > 0 ? 0 : PI)), q2 = sin(ph + (s > 0 ? 0 : PI) - .7); a('thigh' + L, (.15 + .5 * q) * sw, 0, .1 * s * sw); a('shin' + L, (.45 - .35 * q2) * sw); a('foot' + L, (.5 + .3 * q2) * sw); a('arm' + L, (-.55 - .5 * q) * sw, 0, s * .35 * sw); a('fore' + L, -.3 * sw); } }
      // หาง 10 ท่อน: คลื่นไล่จากโคนไปปลาย
      rex.tail.forEach((q, i) => { const k = i / 9; a(q.n, -.02 * k * gw * sin(2 * ph - i * .4) + L0.tl * .04, (.045 + .05 * k) * ((1 - gw) * .55 * (sin(t * 1.1 - i * .45) + .5 * sin(t * 1.9 - i * .6)) + gw * land * cos(ph - .5 - i * .28) * (1 - .3 * run) + sw * 2.4 * sin(ph * .8 - i * .42)) - .05 * yr * (.4 + k) + .07 * L0.ty * k + .16 * joy * sin(t * 12 - i * .5) * k + .09 * trem * sin(t * 46 - i * .9) * (.3 + k) + .05 * out * sin(t * 6 - i * .5)); });
      for (const [p, q] of [['chest', 'spine'], ['neck', 'neck2']]) for (let i = 0; i < 3; i++) T[p][i] = T[q][i] = T[p][i] * .5;
      for (const [s, L] of [[1, 'L'], [-1, 'R']]) { const l = load[L]; for (let i = 0; i < 3; i++) { a('toe' + L + i, .3 * (1 - l), (i - 1) * (.16 * l - .1)); } for (let i = 0; i < 2; i++) a('fin' + L + i, .12 + .1 * sin(t * 1.7 + i * 2 + s) + .2 * gw * sin(ph + i * .8 + s)); }
      const k0 = 1 - exp(-dt * (out > .02 ? 40 : 22)); for (const k in B) { if (k === 'jaw') continue; const c = C[k], q = T[k]; for (let i = 0; i < 3; i++) c[i] += (q[i] - c[i]) * k0; B[k].rotation.set(c[0], c[1], c[2]); }
      B.hips.position.set(rp.hips.x + bx, rp.hips.y + by, rp.hips.z + L0.fw + fwx); for (const [s, L] of [[1, 'L'], [-1, 'R']]) { const q = rp['arm' + L]; B['arm' + L].position.set(q.x, q.y + .014 * br + .02 * s * cos(ph - 1.95) * gw * land, q.z - .035 * s * cos(ph) * gw * land); }
      B.belly.scale.set(1 + .028 * br + .13 * inh - .03 * out, 1 + .017 * br + .07 * inh, 1 + .036 * br + .14 * inh); B.throat.scale.setScalar(1 + .03 * br + .1 * inh + .16 * out + .03 * trem * sin(t * 60));
      // หัวตั้งตรง ไม่พลิกตะแคง
      rex.group.updateMatrixWorld(true); { const g0 = rex.group.matrixWorld.elements, base = atan2(g0[1], g0[5]); for (const [b, p] of [[B.neck2, .5], [B.head, 1]]) { B.head.updateWorldMatrix(true, false); const m = B.head.matrixWorld.elements, q = atan2(m[1], m[5]) - base; if (abs(q) < 1.2) b.rotateZ((clamp(C.head[2], -.12, .12) - q) * p); } }
      // หัวไม่เงย: เกินระดับที่ตั้งไว้เหลือแค่ราวหนึ่งในสิบ (คางของส้มลาดขึ้น หัวเอียงขึ้นนิดเดียวก็ดูเชิด) ยกเว้นจังหวะคำราม
      { const k = me.nodK * (1 - .75 * max(inh, out)); if (k > .01) { B.head.updateWorldMatrix(true, false); const h = B.head.matrixWorld.elements, g = rex.group.matrixWorld.elements, n = Math.hypot(h[8], h[9], h[10]) * Math.hypot(g[4], g[5], g[6]), q = Math.asin(clamp((h[8] * g[4] + h[9] * g[5] + h[10] * g[6]) / n, -1, 1)), x = max(0, q - me.nod + .7 * clamp(g[9] / Math.hypot(g[8], g[9], g[10]), -.2, .25)) * .88 * k; me.tilt = q - x; B.neck2.rotateX(x * .35); B.head.rotateX(x * .65); } }
      // ขา: เท้าอยู่กับพื้น ตัวขยับอยู่เหนือเท้า
      const wg = 1 - sw; if (wg > .01) for (const [s, L] of [[1, 'L'], [-1, 'R']]) {
        const u = ((ph / (2 * PI) + (s > 0 ? 0 : .5)) % 1 + 1) % 1, AA = min(A, max(g, .1) / 1.1 * .3 + .04); let z, lift, p; const A1 = v > 1 ? A : min(A, AA);
        if (u < d) { const q = u / d; z = A1 * (1 - 2 * q); p = -.14 * (1 - ease(0, .14, q)) + (.12 + 1.7 * A1) * ease(.55, 1, q); lift = .05 * (1 - ease(0, .36, q)); }
        else { const q = (u - d) / (1 - d); z = -A1 + 2 * A1 * ease(0, 1, q); lift = (.1 + .16 * run) * sin(PI * q) ** 1.3 + .05 * ease(.55, 1, q); p = (.12 + 1.7 * A1) * (1 - ease(0, .45, q)) - .14 * ease(.4, 1, q) + .4 * run * sin(PI * q); }
        const go = gw * (1 - air); p = p * go + .5 * air; z = z * go + (s > 0 ? .1 : -.06) * air; lift = lift * go + .2 * air; if (me.foot) { const q = me.foot[s > 0 ? 0 : 1]; lift += q; z += .25 * q; p -= .25 * q; } if (wide) { const gg = 1 - gw; z += gg * (s > 0 ? -.13 * wide : .2 * wide); lift += gg * (s < 0 ? .3 * lift1 : 0); } load[L] = 1 - clamp(lift / .08, 0, 1);
        const T0 = rs['toe' + L], F0 = rs['foot' + L], c = cos(p), n = sin(p), oy = F0[1] - T0[1], oz = F0[2] - T0[2], pw = max(0, s * L0.up) * (1 - gw);
        J.set(F0[0] + s * (.015 + .12 * L0.st + .08 * wide) * (1 - gw), T0[1] + oy * c - oz * n + lift + .22 * pw + (p < 0 ? -.1 * n : 0), T0[2] + oy * n + oz * c + z + .1 * pw);
        const hip = B.hips, la = rp['shin' + L].length(), lb = rp['foot' + L].length(); H.copy(rp['thigh' + L]).applyQuaternion(hip.quaternion).add(hip.position); D.copy(J).sub(H); const dl = D.length(), sf = la + lb - .06, l = dl < sf ? max(dl, .3) : sf + .058 * (1 - exp(-(dl - sf) / .058)); D.normalize();
        const ca = clamp((la * la + l * l - lb * lb) / (2 * la * l), -1, 1); P.set(s * .12, 0, 1).addScaledVector(D, -D.z - s * .12 * D.x).normalize(); K.copy(D).multiplyScalar(la * ca).addScaledVector(P, la * sqrt(1 - ca * ca));
        QA.setFromUnitVectors(R.copy(rp['shin' + L]).normalize(), P.copy(K).normalize()); QC.copy(hip.quaternion).invert().multiply(QA); B['thigh' + L].quaternion.slerp(QC, wg);
        QB.setFromUnitVectors(R.copy(rp['foot' + L]).normalize(), P.copy(D).multiplyScalar(l).sub(K).normalize()); QC.copy(QA).invert().multiply(QB); B['shin' + L].quaternion.slerp(QC, wg);
        QA.setFromAxisAngle(X, p + .4 * pw); QC.copy(QB).invert().multiply(QA); B['foot' + L].quaternion.slerp(QC, wg); QA.setFromAxisAngle(X, -max(p, 0) * wg * (1 - .6 * clamp(lift / .05, 0, 1))); B['toe' + L].quaternion.multiply(QA);
      }
      // หน้า: ตาเปิด ยิ้มเป็นมิตร กะพริบตาเป็นจังหวะ
      if ((sac.t -= dt) < 0) { sac.t = .6 + Math.random() * 2.4; sac.x = (Math.random() - .5) * .5; sac.y = (Math.random() - .42) * .2; } sac.hx = e(sac.hx, sac.x + look * .5, 22); sac.hy = e(sac.hy, sac.y, 22);
      if ((blink -= dt) < 0) { blink = 1.8 + Math.random() * 3; bt = 0; } bt += dt; const bl = ease(0, .06, bt) * (1 - ease(.08, .2, bt));
      jaw = e(jaw, max(me.mouth, .35 * run * (1 - inh), .5 * joy * (me.roar < 0 ? 1 : 0), .16 * inh, out * (1.42 + .07 * sin(t * 64) * trem)), out > .02 ? 34 : 16); rex.jaw(.13 + .85 * jaw, .64 * (1 - min(1, jaw * 2.5))); rex.lid(1.08 + .1 * out, 0, bl * (1 - out), bl * (1 - out)); rex.mood(-.2, .15 * joy); rex.grin(1); rex.blush(0); rex.pupil(.48); rex.look(sac.hx, sac.hy);
    } };
  return me;
}
