// สัตว์ประหลาดทะเลลึกหกตัว: เดินตามบทที่ผูกกับตำแหน่งเรือ [เรืออยู่ที่ x, ห่างไปข้างหน้า, ข้าง, สูง] แต่ขยับด้วยแรงกับกระดูกของตัวเอง
import * as THREE from 'three';
import { sin, cos, PI, exp, min, max, hypot, atan2, V3, cl, sm } from './deep.js?v=1798223344';
import { leviathan, ammonite, veil, squid, angler, serpent, LURE } from './fauna.js?v=1798223344';
import { wob, spring } from './bones.js?v=1798223344';
// face = ช่วงที่หันมาจ้องเรือ  jaw = ช่วงอ้าปาก/พุ่งหนวด  look = [จาก, ถึง, น้ำหนักที่กล้องหันตาม]
// ช่วงที่เรือจอดนิ่งดับไฟ (HOLD) บทเดินตามเวลาในช่วงแคบ ๆ นั้น
export const HOLD = [[130, 131, 34], [268, 269, 30], [362, 363, 26]];
// ทุกตัวว่ายผ่านไปตามทางของมัน ไม่หันมาจ้องเรือ
// scan = กล้องซูมไล่ลายจากหัวไปหาง, look = กล้องตามตัว, fast = ไล่ล่า, fwd = หมึกพุ่งเอาหนวดนำ
export const CAST = [
  { k: 'lev', S: 76, K: [[46, -96, -14, -26], [54, -40, -6, -25], [63, 16, 4, -25], [74, 96, 16, -27]], ky: .6 },
  // ปลาผ้าลอยเล่นไกล ๆ แล้วต้องหนีหมึกยักษ์ที่พุ่งออกมาจากความมืด
  { k: 'vel', S: 40, K: [[99, 84, -50, 16], [106, 66, -26, 13], [113, 54, 2, 12], [116.4, 46, 16, 12], [117.5, 36, -5, 11], [118.6, 24, -33, 13], [119.7, -10, -41, 16], [121.1, -48, -20, 20], [122.7, -62, 28, 25], [124.7, -20, 72, 31], [127.6, 60, 98, 41]], look: [108, 122.4, .3], fast: [117, 128] },
  { k: 'sqd', S: 44, K: [[115.6, 110, 66, 20], [117.4, 78, 44, 14], [118.8, 54, 22, 12], [120, 38, -10, 12], [121.2, 14, -36, 13], [122.4, -24, -34, 16], [123.8, -62, 0, 21], [125.6, -80, 48, 24], [129, -90, 60, 24], [133, -30, 50, 18], [137, 20, 46, 13], [141, 31, 26, 12], [146, 27, 0, 12], [150, 20, -22, 13], [155, 6, -50, 18], [163, -40, -80, 28]], fwd: [115, 127], fast: [115, 125], jaw: [[118.2, 119.2], [120.6, 121.8]], look: [117.6, 122.6, .75], mate: 'vel', scan: [138.5, 151] },
  // ลีไวอาธานว่ายตัดหน้าอยู่ไกล ๆ
  { k: 'lev', S: 100, K: [[79, 160, -80, 8], [88, 116, -14, 9], [96, 96, 46, 12], [104, 80, 120, 22]], look: [84, 97, .35], ky: .8 },
  // จอดนิ่ง ดับไฟทั้งลำ มันว่ายเลียบข้างเรือไปช้า ๆ
  { k: 'lev', S: 110, K: [[126, 190, -56, 14], [129, 140, -34, 9], [130.02, 104, -27, 7], [130.3, 58, -27, 5], [130.6, 4, -28, 5], [130.88, -60, -31, 7], [131.6, -120, -30, 12], [136, -210, -10, 30]], jaw: [[130.12, 130.2]], look: [128, 130.86, .55], ky: 1.7 },
  // เงาใหญ่ข้างหลังปลาตะเกียง
  { k: 'lev', S: 110, K: [[234, 160, -110, 28], [245, 140, -14, 27], [255, 146, 84, 30], [262, 150, 140, 34]], ky: 1 },
  { k: 'amo', S: 13, z: .45, K: [[215, 60, -44, 10], [222, 44, -20, 9], [229, 36, 6, 9], [236, 32, 34, 13], [242, 26, 70, 20]], scan: [221, 230] },
  { k: 'ang', S: 46, K: [[232, 100, -56, 14], [239, 74, -34, 11], [246, 58, -6, 10], [252, 50, 24, 11], [258, 30, 60, 16], [265, -16, 96, 24]], jaw: [[246.4, 248]], look: [235, 243, .5], scan: [243, 254.6], z: .8 },
  // เรือจอดดับไฟ ลีไวอาธานผ่านเหนือหัว แล้วเจอหมึกยักษ์ ไล่กันรอบเรืออย่างเร็ว จากนั้นว่ายเอื่อยผ่านไป
  { k: 'lev', S: 110, K: [[266, -150, 10, 30], [268.02, -112, 6, 28], [268.3, -46, 2, 22], [268.6, 22, 0, 21], [268.9, 88, 2, 21], [270, 124, -8, 20], [272.4, 190, -84, 16], [274, 216, -158, 14], [275.2, 172, -124, 14], [276.55, 100, -52, 16], [277.75, 66, -2, 16], [278.7, 60, 32, 15], [279.8, 90, 62, 18], [281.2, 144, 50, 24], [283, 200, 8, 28], [286, 196, -60, 24], [290, 130, -84, 19], [294, 98, -50, 16], [297.5, 84, -6, 15], [300, 50, 52, 16], [302.5, -40, 76, 15], [304.5, -112, 30, 9], [307.5, -92, 4, 4], [311, -70, -2, 2], [314.5, -54, 2, 2], [317.5, -43, 0, 2], [319.6, -38, 0, 4], [322, -24, 2, 18], [325.5, 0, 6, 29], [331, 60, 10, 32], [338, 130, -10, 30], [346, 220, -50, 34]], fast: [274, 284], rush: [304.5, 321], jaw: [[276.6, 277.9], [280, 281.4], [309, 310.8], [312.8, 314.6], [316.4, 320.6]], look: [272.6, 287.4, .8], mate: 'sqd', scan: [287.4, 299.5], up: [266.5, 269.8] },
  { k: 'sqd', S: 40, K: [[272.6, 196, -150, 20], [274.2, 150, -108, 18], [275.6, 96, -50, 15], [276.8, 64, -2, 14], [277.8, 58, 34, 13], [278.8, 88, 62, 18], [280.2, 142, 50, 26], [282, 214, 8, 36], [284, 300, -60, 50]], fast: [272, 287] },
  // เรือจอดดับไฟรอบสอง ปลาไหลยาวว่ายผ่านข้างเรือ
  { k: 'srp', S: 110, K: [[349, 130, 50, -6], [355, 96, 26, -2], [360, 70, -6, 2], [362.02, 56, -24, 4], [362.3, 18, -33, 6], [362.6, -34, -36, 7], [362.95, -100, -36, 9], [365, -170, -30, 14], [371, -280, -20, 24]], look: [350.5, 361, .25], scan: [353.5, 361] },
  // ปลาไหลหนีตายแซงเรือไป เพราะข้างหลังคือลีไวอาธาน แล้วมันก็เปลี่ยนมาไล่เรือแทน
  { k: 'srp', S: 110, K: [[371.2, -150, -40, 2], [373.4, -62, -32, 4], [375.4, 14, -28, 8], [377.4, 80, -16, 16], [380, 170, 6, 32], [384, 300, 30, 60]], fast: [371, 384], look: [373.6, 377, .3] },
  { k: 'lev', S: 110, K: [[375, -230, -24, 8], [380, -165, -10, 4], [382.4, -120, -3, 3], [384.2, -90, 3, 4], [385.6, -66, -1, 3], [386.9, -84, -5, 5], [388.3, -61, 1, 2], [389.5, -76, 4, 1], [391.3, -50, 0, 1], [392.2, -47, 0, 6], [392.8, -44, 0, 15], [394.2, 4, 0, 14], [395.8, 56, 4, 18], [398, 92, 20, 8], [400.4, 84, 46, -6], [402.8, 44, 46, -8], [405, 4, 36, -1], [407.6, -46, 16, 4], [411, -130, -30, 0]], fast: [380, 405], rush: [380, 397], jaw: [[384.7, 386.1], [387.5, 388.8], [390.2, 393.2], [401.4, 402.6]], ky: .8 },
  // ไกลออกไปข้างหลัง อีกตัวกำลังไล่ปลาไหลอยู่
  { k: 'srp', S: 90, K: [[384.02, -150, -70, 30], [386, -140, -22, 34], [388, -146, 34, 36], [390, -170, 90, 34]], fast: [384, 390] },
  { k: 'lev', id: 'lev2', S: 100, K: [[383, -200, -250, 26], [385.6, -164, -130, 26], [387.6, -146, -66, 28], [389.6, -142, -8, 30], [391, -156, 34, 32]], fast: [383, 391], jaw: [[386.4, 389]] },
  // ตัวอื่นรอบ ๆ ตอนกล้องถอยออกมาเห็นทั้งหมด
  { k: 'srp', S: 90, K: [[395.6, 210, 66, 16], [398, 158, 52, 26], [400.4, 108, 28, 30], [402.8, 74, -14, 31], [405, 60, -54, 29], [408, 56, -130, 32]], fast: [395.6, 408] },
  { k: 'lev', id: 'lev2', S: 100, K: [[396.4, 280, 86, 8], [399.2, 222, 72, 16], [401.7, 160, 54, 26], [404.3, 108, 26, 30], [406.7, 74, -16, 30], [409.1, 60, -58, 28], [411, 58, -120, 30]], fast: [396.4, 410], jaw: [[400, 401.4], [403, 404.6]] },
  { k: 'lev', id: 'lev3', S: 100, K: [[395, -50, -80, -40], [398, 0, -62, -40], [401, 46, -36, -40], [404, 46, 8, -40], [408, 22, 64, -38]] }];
export function beasts(g) {
  const lure = V3(), LP = V3(), E = new THREE.Euler(0, 0, 0, 'YXZ'), Q = new THREE.Quaternion(), iq = new THREE.Quaternion(), A = V3(), H = V3(), D = V3(), MK = { lev: leviathan, vel: () => veil(1), sqd: squid, amo: () => ammonite(1), ang: angler, srp: serpent }, B = {};
  const get = (id, k) => B[id] ||= (() => { const o = MK[k](), m = o.q || o; m.visible = false; g.add(m); return { k, o, m, d: m.userData, sp: m.userData.sp, S: 0, p: V3(), v: V3(), on: null, t: Math.random() * 40, u: {} }; })();
  for (const c of CAST) get(c.id || c.k, c.k);
  const key = (K, x) => { let i = 0; while (i < K.length - 2 && K[i + 1][0] < x) i++; const u = cl((x - K[i][0]) / (K[i + 1][0] - K[i][0]), 0, 1), P = j => K[cl(j, 0, K.length - 1)]; return [1, 2, 3].map(j => { const a = P(i - 1), b = P(i), c = P(i + 1), d = P(i + 2), h = c[0] - b[0], m = b === a ? 0 : (c[j] - a[j]) / (c[0] - a[0]) * h, n = d === c ? (c[j] - b[j]) : (d[j] - b[j]) / (d[0] - b[0]) * h, w = u * u, q = w * u; return (2 * q - 3 * w + 1) * b[j] + (q - 2 * w + u) * m + (3 * w - 2 * q) * c[j] + (q - w) * n; }); };
  const size = (b, S) => { if (b.S === S) return; b.S = S; if (b.sp) { b.sp.S = S; b.sp.u.uSS.value = S; b.m.scale.setScalar(1); if (b.d.K) b.d.K.value = S; } else b.m.scale.setScalar(S); };
  const PT = V3(), api = { lure, LP, wk: 0, zm: 0, rush: 0, rate: .7, w: 0, seen: false, ky: 1, up: 0, B, reset() { for (const k in B) { B[k].on = null; B[k].m.visible = false; } api.seen = false; api.w = 0; },
    // x ตำแหน่งเรือ, q จุดกับทิศเรือ, vs ความเร็วเรือ
    run(x, q, vs, t, dt, asp, sv = 0) { api.sv = sv; vs = min(vs, 6);
      dt = min(dt, .05); for (const k in B) B[k].want = null; api.seen = false; api.w = 0; api.ky = 1; api.up = 0; api.zm = 0; api.rate = .7; let wk = 0, ru = 0; const nr = cl(.8 / asp - 1, 0, .75);
      for (const c of CAST) if (x > c.K[0][0] && x < c.K[c.K.length - 1][0]) B[c.id || c.k].want = c;
      for (const k in B) { const b = B[k], c = b.want; b.m.visible = !!c; if (!c) { b.on = null; continue; } if (c.ky) api.ky = c.ky; size(b, c.S); const n = max(1, Math.ceil(dt / .02)); for (let i = 0; i < n; i++) step(b, c, x, q, vs, dt / n, nr); if (c.up) api.up = sm(c.up[0], c.up[0] + 1.2, x) * (1 - sm(c.up[1] - 1.2, c.up[1], x)); 
        // คลื่นจากตัวใหญ่ที่ว่ายเข้ามาใกล้
        { let dd = 1e9; if (b.sp) for (let i = 0; i < b.sp.N; i += 3) dd = min(dd, b.sp.P[i].distanceTo(q.p)); else dd = b.p.distanceTo(q.p) - b.S * .3; wk = max(wk, (1 - sm(12, 62, dd)) * min(1, b.S / 70) * (.35 + .65 * sm(4, 28, hypot(b.v.x - vs, b.v.y, b.v.z)))); }
        if (c.rush) ru = max(ru, sm(c.rush[0], c.rush[0] + 1.5, x) * (1 - sm(c.rush[1] - 1.2, c.rush[1], x)));
        if (c.scan && x > c.scan[0] && x < c.scan[1]) { const f = sm(c.scan[0] + (c.scan[1] - c.scan[0]) * .15, c.scan[1], x), h = .5 * min(1, (x - c.scan[0]) / 1.2) * min(1, (c.scan[1] - x) / 1.2); api.seen = true; api.w = .9; api.zm = h * 2 * (c.z ?? 1); if (b.sp) { const e = f * .86 * (b.sp.N - 1), i = Math.floor(e); PT.copy(b.sp.P[i]).lerp(b.sp.P[i + 1], e - i); } else PT.copy(b.p).addScaledVector(D.set(0, 0, 1).applyQuaternion(b.q), b.S * (.28 - .62 * f)); LP.copy(PT); }
        else if (c.look && x > c.look[0] && x < c.look[1]) { api.seen = true; api.w = c.look[2]; b.sp ? b.sp.head(0, .02, b.sp.zn * .5 + .2, LP) : LP.copy(b.p).addScaledVector(D.set(0, 0, 1).applyQuaternion(b.q), b.S * .3); if (c.mate && B[c.mate]?.m.visible) LP.lerp(B[c.mate].p, .45); if (c.fast && x > c.fast[0]) api.rate = 1.8; } }
      api.rush = ru; api.wk += (wk - api.wk) * (1 - exp(-dt * (wk > api.wk ? 2.2 : .7)));
    } };
  function step(b, c, x, q, vs, dt, nr) {
    const { k, S, u, sp, d, o, m, p, v } = b, T = key(c.K, x), t = b.t += dt, fc = c.face && x > c.face[0] && x < c.face[1], open = c.jaw?.some(j => x > j[0] && x < j[1]) || c.act?.some(j => x > j[0] && x < j[1]), arm = !sp && !(c.fwd && x > c.fwd[0] && x < c.fwd[1]), run = c.fast && x > c.fast[0] && x < c.fast[1];
    A.set(q.p.x + T[0] + (c.nr || 0) * nr, q.p.y + T[2] + .3 * sin(t * .4), q.p.z + T[1]);
    if (b.on !== c) { b.on = c; p.copy(A); const N = key(c.K, x + .02).map((n, i) => T[i] + (n - T[i]) * 50); { const w = min(vs, 2.5); v.set(w * (1 + N[0] - T[0]), (N[2] - T[2]) * w, (N[1] - T[1]) * w); if (v.length() > c.S * .6) v.setLength(c.S * .6); } b.y = fc ? atan2(q.p.x - p.x, q.p.z - p.z) : atan2(v.x, v.z) + (arm ? PI : 0); b.x = b.yr = b.z = 0; b.q ||= new THREE.Quaternion(); sp?.reset(); if (o.arms) o.arms.on = false; for (const i in u) delete u[i]; }
    // ชดเชยความเร็วเป้าหมาย จะได้ไม่ลากตามหลังบท
    const ex = max(.004, vs * .3), N = key(c.K, x + ex), vk = vs / ex; H.set(vs + (N[0] - T[0]) * vk, (N[2] - T[2]) * vk, (N[1] - T[1]) * vk); A.sub(p).multiplyScalar(1.3).addScaledVector(H.sub(v), 1.9); const mx = S * .45 + 3; if (A.length() > mx) A.setLength(mx); v.addScaledVector(A, dt); p.addScaledVector(v, dt);
    const sv = api.sv, vx = v.x + sv, hv = hypot(vx, v.z), dx = q.p.x - p.x, dz = q.p.z - p.z, ty = fc ? atan2(dx, dz) + .10 * wob(t * .3, 3) : hv > .25 ? atan2(vx, v.z) + (arm ? PI : 0) : b.y, e = atan2(sin(ty - b.y), cos(ty - b.y)); { const ym = run ? 2.6 : .75; b.yr += (cl(e * (run ? 2.4 : .9), -ym, ym) - b.yr) * (1 - exp(-dt * (run ? 5 : 1.8))); } b.y += b.yr * dt;
    const tx = fc ? -atan2(q.p.y + 1.2 - p.y, hypot(dx, dz)) : cl(-v.y / (hv + 2) * (arm ? -1 : 1), -.6, .6); b.x += (tx + .05 * wob(t * .27, 6) - b.x) * (1 - exp(-dt * 1.2)); b.z += (cl(-b.yr * .8, -.6, .6) - b.z) * (1 - exp(-dt * 1.3)); E.set(b.x, b.y, b.z);
    if (k === 'vel') { E.x += spring(u, 'px', open ? -.40 : .08 * wob(t * .3, 5), 1.3, .8, dt); E.z += spring(u, 'pz', open ? .7 : .10 * wob(t * .35, 8), 1.4, .8, dt); } Q.setFromEuler(E); b.q.copy(Q); D.set(0, 0, 1).applyQuaternion(Q);
    if (sp) {
      const am0 = (v.dot(D) + sv * D.x * .7) / S, thr = cl(.42 + am0 * 3.2 + Math.abs(b.yr) * .6 + .22 * wob(t * .23, 4) + (open && k === 'ang' ? .5 : 0) + (run ? .55 : 0), .28, run ? 2.1 : 1.25); sp.update(p, Q, dt, thr); const am = sp.beat;
      d.jaw.value = max(k === 'ang' ? -.2 : .01, spring(u, 'j', (k === 'ang' ? -.04 : .03) + .03 * sin(t * 1.25) + (open ? { srp: .80, lev: 1.0 }[k] || .62 : 0), k === 'lev' ? 2.6 : 6, .55, dt));
      if (k === 'lev') { d.flip.update(am, b.yr * 2, t, dt); d.fl.value.set(0, 0, 0, .35 + .3 * sin(t * .8) + 1.5 * d.jaw.value); sp.hx = spring(u, 'hx', (open ? -.35 : 0) + .08 * wob(t * .4, 11), 3, .7, dt); sp.hy = spring(u, 'hy', .18 * wob(t * .31, 12) + b.yr * .5, 1.8, .8, dt); }
      if (k === 'vel') { m.material.uniforms.gain.value = 1.9; u.lp = (u.lp || 0) + dt * (1.1 + .9 * am); const e2 = .30 + .32 * am; d.limb.update((K, j) => { const s = K < 3 ? -1 : 1; if (K % 3 === 0) { const w = u.lp - j * .55, a = e2 * [.62, .22, .20, .18, .16, .1][j]; return [s * a * sin(w) * 1.25, s * a * -.55 * sin(w - .7), a * .5 * cos(w)]; } const w = u.lp * .8 - j * .62 + K * 1.7, a = .05 + .028 * j; return [a * .5 * sin(w * .83 + 1), a * sin(w) - b.yr * .10, a * .8 * sin(w * .9 + K)]; }); }
      if (k === 'ang') { const f = d.fl.value, l = d.lu.value; f.x += dt * (1.6 + 2.2 * am); f.w = .25 + .22 * sin(t * 1.25) + 1.6 * d.jaw.value; sp.head(...LURE, H); if (!u.lg || u.lg.distanceTo(H) > S) u.lg = H.clone(); u.lg.lerp(H, 1 - exp(-dt * 2.6)); H.sub(u.lg).multiplyScalar(-1 / S).applyQuaternion(iq.copy(sp.Q[0]).invert()); if (H.length() > .16) H.setLength(.16); H.x += .022 * sin(t * 1.3); H.y += .016 * sin(t * 1.9 + 1); l.lerp(H, 1 - exp(-dt * 6)); sp.head(LURE[0] + l.x, LURE[1] + l.y, LURE[2] + l.z, lure); }
    } else {
      u.c = (u.c ?? .3) + dt / (run ? 1.7 : 3.8); const ph = u.c % 1, j = sm(0, .30, ph) * (1 - sm(.32, .98, ph)), sq = k === 'sqd'; if (sq) { o.jet.value = j; o.fin.value += dt * (2 + 1.6 * (1 - j)); o.be.set(spring(u, 'bx', -b.yr * 1.6 + .26 * wob(t * .5, 3), 2.4, .6, dt), spring(u, 'by', .28 * wob(t * .43, 4), 2.4, .6, dt)); o.bk.value = max(0, spring(u, 'bk', open ? 1 : .1, 7, .6, dt)); } else Q.multiply(iq.setFromAxisAngle(H.set(1, 0, 0), spring(u, 'rk', -.30 * j + .10 * wob(t * .6, 7), 2.6, .35, dt)));
      m.position.copy(p).addScaledVector(D, -.012 * S * j); m.quaternion.copy(Q); if (!sq) m.quaternion.multiply(iq.setFromAxisAngle(H.set(0, 1, 0), -PI / 2)); m.updateMatrixWorld(true);
      const ext = sq ? max(.8, spring(u, 'ex', open ? 1.75 : 1, open ? 7 : 2.2, .8, dt)) : 1, want = open ? (sq ? .9 : 1.05) : fc ? .55 + .25 * wob(t * .5, 1) : .10; H.copy(v).multiplyScalar(1.76 / S * .6); H.x -= vs * 1.05 / S; if (H.length() > 1.4) H.setLength(1.4); o.update(H, max(0, spring(u, 'op', want, want > (u.op || 0) ? 2.2 : 3.6, .8, dt)), t, dt, ext);
    }
  }
  return api;
}
