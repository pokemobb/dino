// เพื่อนของน้อง: ไทรเซราทอปส์ตัวเล็ก เดินเล่นข้าง ๆ เลียนแบบอารมณ์น้อง และวิ่งไล่จับกัน
import * as THREE from 'three';
import { createTri } from './tri.js?v=1798046146';
import { createMover } from './tri-move.js?v=1798046146';
import { createFlow } from './flow.js?v=1798046146';
import { FEED, CAVE, fromCave, toCave, inside, around } from './home.js?v=1798046146';
import { lakePt, footY, nearLake, shoreQ, AX, LK } from './lake.js?v=1798046146';
const { sin, cos, min, max, abs, exp, hypot, atan2, PI, random } = Math, clamp = (v, a, b) => min(max(v, a), b), pick = a => a[random() * a.length | 0], angTo = (a, b) => atan2(sin(b - a), cos(b - a)), sm = (a, b, v) => { const t = min(max((v - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };
export const SIZE = .8, WALK = .62 * SIZE, RUN = 2.15 * SIZE;
const GATE = [[AX.x * 3.2, AX.z * 3.2], [AX.x * 4.7, AX.z * 4.7]];
// น้องส้มซ่าทำอะไรอยู่ → เพื่อนทำอะไร [ท่า..., สีหน้า]
const ECHO = { roar: [['roar', 'scared', 'bellow']], angry: [['alert', 'scared'], 'wow'], stern: [['alert'], 'curious'], look: [['alert'], 'curious'], curious: [['sniff', 'alert'], 'curious'], laugh: [['hop', 'prance', 'celebrate'], 'laugh'], happy: [['hop', 'celebrate'], 'excited'], love: [['sit', 'prance'], 'love'], wink: [['stand'], 'wink'], play: [['hop', 'rear'], 'excited'], jump: [['hop'], 'excited'], land: [['prance'], 'wow'], friend: [['hop', 'celebrate'], 'excited'], sit: [['sit']], belly: [['sit', 'scratch'], 'laugh'], eat: [['eat']], beg: [['sniff', 'stand'], 'sad'], drink: [['stand', 'alert'], 'curious'], sad: [['stand'], 'sad'], cry: [['stand'], 'sad'], lonely: [['stand'], 'love'], hurt: [['alert'], 'shock'], sick: [['sit'], 'sad'], dizzy: [['sit'], 'laugh'], fall: [['alert'], 'shock'], bath: [['prance', 'celebrate'], 'laugh'], tail: [['scared'], 'shock'], turn: [['prance'], 'smile'], bite: [['scared'], 'shock'], surprise: [['scared'], 'shock'], hide: [['sniff', 'alert'], 'curious'], yawn: [['sit'], 'sleepy'], doze: [['sit'], 'sleepy'], sleep: [['sleep']], cower: [['cringe'], 'panic'], fright: [['scared'], 'shock'], wake: [['stand'], 'sleepy'], soak: [['sit', 'alert'], 'smile'], float: [['sit'], 'smile'], dive: [['hop'], 'excited'], swim: [['sit', 'eat', 'stand']], shake: [['scared'], 'laugh'] };
const JOLT = { surprise: .9, bite: .8, tail: .8, fall: .8, hurt: .7, roar: .55, angry: .6, jump: .35, dive: .4 };
const ALONE = ['stand', 'eat', 'sniff', 'hop', 'sit', 'scratch', 'alert', 'prance', 'hop', 'rear', 'celebrate', 'bellow', 'dig', 'roar', 'prance'], TOP = 6.6, FLOAT = .74;

// พลิกทั้งตัวรอบแกนยาว: หมุนรอบกลางลำตัว แล้ววัดจุดต่ำสุดให้หลังแตะพื้นพอดี
export function createRoller(group, sg, h) {
  const n = new THREE.Group(); n.add(...[...group.children]); group.add(n); const r = { a: 0, v: 0, n, step(to, dt, w) { const q = w * w * (to - r.a) - 2 * w * r.v; r.v += q * dt; r.a = clamp(r.a + r.v * dt, 0, 1); if (!to && r.a < .002) r.a = r.v = 0; return r.a; },
    place(low, floor = 0) { const th = sg * PI * r.a; n.rotation.z = th; n.position.set(h * sin(th), 0, 0); group.updateMatrixWorld(true); if (r.a) { const t = min(1, r.a * 4), k = t * t * (3 - 2 * t); n.position.y = (floor - low()) / group.scale.y * k; group.updateMatrixWorld(true); } } }; return r;
}
export function createBuddy(scene, rexM) {
  const tri = createTri({ detail: .03 }), g = tri.group, mv = createMover(tri), p = g.position, B = tri.bones; g.scale.setScalar(SIZE); g.rotation.order = 'YXZ'; scene.add(g);
  const me = { tri, mv, g, v: 0, w: 0, yaw: .05, to: null, run: false, look: null, act: 'stand', hold: 0, seen: '', busy: false, top: 1, side: 1, wait: 1, talk: 0 }; p.set(1.95, 0, -1.3); g.rotation.y = me.yaw;
  // หญ้าคาบในปาก
  const straw = { g: new THREE.Group(), k: 0 }; { const m = new THREE.MeshStandardMaterial({ color: '#a8963f', roughness: .8 }); for (let i = 0; i < 12; i++) { const s = i % 2 ? 1 : -1, r = i / 12, c = new THREE.QuadraticBezierCurve3(new THREE.Vector3(s * .05, 0, 0), new THREE.Vector3(s * (.2 + .06 * r), .03 - .05 * r, .06 * r), new THREE.Vector3(s * (.27 + .12 * ((i * 7) % 5) / 5), -.1 - .12 * r, .12 * r - .02)), o = new THREE.Mesh(new THREE.TubeGeometry(c, 8, .009, 4), m); o.position.z = .05 * ((i * 5) % 4 - 1.5); o.castShadow = true; straw.g.add(o); } straw.g.position.set(0, .06, .5); straw.g.visible = false; B.jaw.add(straw.g); }
  const flow = createFlow(Object.entries(B).filter(([n, o]) => o.isBone && !/brow|cheek|nose|tongue|jaw|rib|throat|belly|tail|frill|[0-3][ab]$/.test(n)).map(([n, o]) => [o, /arm|fore|hand|thigh|shin|foot/.test(n) ? .13 : .045])), lean = { x: 0, v: 0, pv: 0 }, push = [0, 0];
  let route = [], stay = 0, k0 = null; const home = new THREE.Vector3(2, 0, .4), V = new THREE.Vector3(), Q = new THREE.Vector3();
  // ไปจุดหมาย: ผ่านทางเดินไปบึงถ้าอยู่คนละฝั่ง
  const zone = (x, z) => inside(x, z) ? 'cave' : nearLake(x, z) ? 'lake' : 'yard', DOOR = fromCave(.5, 3.4), DEEP = fromCave(.75, -.9), xz = v => [v.x, v.z];
  const goTo = (x, z, run = false) => { const a = zone(p.x, p.z), b = zone(x, z), pts = []; if (a === 'cave' && b !== 'cave') pts.push(xz(DOOR)); if (a !== 'lake') pts.push(...around(p.x, p.z).map(xz)); if (a === 'lake' && b !== 'lake') { if (shoreQ(p.x, p.z) < 1.1) pts.push(xz(lakePt(1.24, .2 * me.side))); pts.push([...GATE[1]], [...GATE[0]]); } if (b === 'lake' && a !== 'lake') pts.push(...GATE.map(q => [...q])); if (b === 'cave' && a !== 'cave') pts.push(xz(DOOR), xz(DEEP)); route = [...pts, [x, z]]; me.to = route.shift(); me.run = run; me.look = null; };
  // ลงน้ำ: เดินเลียบริมน้ำไปฝั่งของตัวเองก่อน แล้วค่อยลง จะได้ไม่ชนน้องส้มที่แช่อยู่ตรงกลาง
  const enter = (via, spot) => { if (!via) return; route = [...(me.to && me.to !== spot ? [me.to] : []), ...route].filter(q => !(q[0] === spot[0] && q[1] === spot[1]) && !nearLake(...q)); route.push(via, spot); me.to = route.shift(); };
  const stop = () => { me.to = null; route = []; };
  me.goTo = goTo; me.stop = stop; me.fwd = () => V.set(sin(me.yaw), 0, cos(me.yaw)).clone(); me.head = () => B.head.localToWorld(new THREE.Vector3(0, .2, .6)); me.headTop = () => B.head.localToWorld(new THREE.Vector3(0, 1.3, .2));
  me.play = (k, face = null, s = 2.5) => { me.act = k; me.hold = s; mv.setFace(face || 'auto'); stop(); };
  // ตำแหน่งข้างน้อง ทางซ้ายหรือขวาของจอ
  const beside = (rex, yaw, hay) => { const c = cos(yaw), s = -sin(yaw), at = sd => { const q = [rex.x + c * 2.35 * sd - sin(yaw) * .75, rex.z + s * 2.35 * sd - cos(yaw) * .75], r = hypot(...q); if (r > 2.9) { q[0] *= 2.9 / r; q[1] *= 2.9 / r; } if (hay) { const d = hypot(q[0] - FEED.x, q[1] - FEED.z); if (d < 1.7) { const m = 1.7 / (d || 1); q[0] = FEED.x + (q[0] - FEED.x) * m; q[1] = FEED.z + (q[1] - FEED.z) * m; } } return [...q, hypot(q[0] - rex.x, q[1] - rex.z)]; }, a = at(me.side), b = at(-me.side); if (b[2] > a[2] + .5) { me.side *= -1; return b; } return a; };
  // ลูกกลมกันชนติดกระดูกจริง: หัว เขา แผงคอ ลำตัว ขา หาง [กระดูก, จุดตอนยืนตรง, รัศมี]
  const T3 = tri.rest, R3 = rexM.rest, L2 = (b, x, y, z, r) => [[b + 'L', [x, y, z], r], [b + 'R', [-x, y, z], r]];
  const MINE = [['head', [0, 1.5, 1.25], .46], ['head', [0, 1.25, 1.7], .27], ['frillT', [.32, 2.28, .74], .27], ['frillT', [-.32, 2.28, .74], .27], ['frill', [0, 1.95, .9], .36], ...L2('frill', .6, 1.85, .88, .28), ['neck1', [0, 1.33, .7], .5], ['chest', [0, 1.3, .35], .62], ['spine3', [0, 1.3, -.2], .72], ['hips', [0, 1.25, -.75], .62], ...L2('fore', .54, .5, .52, .26), ...L2('hand', .55, .14, .72, .24), ...L2('shin', .58, .5, -.7, .27), ...L2('foot', .58, .14, -.66, .25)];
  for (let i = 1; i <= 14; i++) MINE.push(['tail' + i, T3['tail' + i], .47 * (1 - (i - 1) / 14) ** 1.15 + .03]);
  MINE.push(...[[.3, 1.92, 1.6, .13], [.35, 2.1, 1.72, .1], [.41, 2.27, 1.8, .08], [.46, 2.4, 1.85, .05]].flatMap(q => L2('head', ...q).map(v => ['head', v[1], v[2]])), ['head', [0, 1.55, 1.92], .08], ['head', [0, 1.65, 1.95], .05],
    ...L2('frill', .7, 1.38, .97, .22), ...L2('frill', .7, 2.16, .77, .2), ['frillT', [0, 2.52, .7], .2], ['jaw', [0, 1.02, 1.38], .3], ...L2('arm', .56, .95, .56, .3), ...L2('thigh', .57, .95, -.74, .34), ['spine3', [0, 1.5, -.2], .68], ['spine5', [0, 1.5, .25], .6], ['hips', [0, 1.46, -.64], .6]);
  const REX = [['head', [0, 2.05, .45], .64], ['head', [0, 1.98, .95], .5], ['neck', [0, 1.4, .18], .36], ['chest', [0, 1.1, .1], .47], ['hips', [0, .85, -.02], .52], ...L2('arm', .4, 1.08, .28, .15), ...L2('hand', .33, .98, .6, .12), ...L2('shin', .38, .4, -.08, .24), ...L2('foot', .42, .1, .1, .22), ['head', [0, 2.06, 1.12], .43], ['spine', [0, 1.3, -.5], .26], ['tail1', [0, 1.12, -.74], .24], ['tail1c', [0, 1.06, -.93], .19], ...L2('thigh', .4, .62, -.2, .31), ...L2('foot', .4, .13, -.14, .19), ...rexM.tail.map(q => [q.n, q.a, q.ra + .05])];
  const pack = (L, bones, rest, k) => L.map(([b, q, r]) => ({ b: bones[b], o: new THREE.Vector3(...q).sub(new THREE.Vector3(...rest[b])), r: r * k, w: new THREE.Vector3() })), SA = pack(MINE, B, T3, SIZE), SB = pack(REX, rexM.bones, R3, 1), place3 = L => { for (const s of L) s.w.copy(s.o).applyMatrix4(s.b.matrixWorld); };
  me.lowest = L => { place3(L); let m = 9; for (const s of L) if (!s.t) m = min(m, s.w.y - s.r); return m; }; for (const L of [SA, SB]) for (const s of L) s.t = /^tail/.test(s.b.name); const roll = me.roll = createRoller(g, 1, .85);
  me.clear = 9; me.push = 0; me.spheres = [SA, SB];
  // แยกตัวออกจากกันแนวราบ จนไม่มีลูกกลมไหนซ้อน
  const apart = (rex, share, dt) => {
    g.updateMatrixWorld(true); place3(SA); place3(SB); let X = 0, Z = 0, clear = 9;
    for (let it = 0; it < 5; it++) { let best = .004, bx = 0, bz = 0; for (const a of SA) for (const b of SB) { const R = a.r + b.r + .08, dx = a.w.x + X - b.w.x, dy = a.w.y - b.w.y, dz = a.w.z + Z - b.w.z, h = hypot(dx, dz) || .001; if (!it) clear = min(clear, hypot(h, dy) - a.r - b.r); if (abs(dy) >= R) continue; const o = Math.sqrt(R * R - dy * dy) - h; if (o > best) { best = o; const ux = dx / h * .6 + (p.x - rex.x) * .25, uz = dz / h * .6 + (p.z - rex.z) * .25, n = hypot(ux, uz) || 1; bx = ux / n * o; bz = uz / n * o; } } if (!bx && !bz) break; X += bx; Z += bz; }
    me.clear = clear; const n = hypot(X, Z), sp = n ? min(n / dt, .4 + n * 28) / n : 0, k = 1 - exp(-dt * (n ? 20 + 110 * max(0, n - .1) : 12)); push[0] += (X * sp - push[0]) * k; push[1] += (Z * sp - push[1]) * k;   // แรงดันค่อย ๆ มา ค่อย ๆ หาย
    const dx = push[0] * dt, dz = push[1] * dt; me.push += (hypot(...push) - me.push) * (1 - exp(-dt * 8)); if (hypot(dx, dz) > 1e-5) { p.x += dx * (1 - share); p.z += dz * (1 - share); rex.x -= dx * share; rex.z -= dz * share; } return n;
  };
  // ขอบซ้ายขวาของทั้งสองตัวในแนวจอ (วัดจากตัวน้องส้มซ่า)
  me.extent = (yaw, o) => { let lo = 9, hi = -9; const c = cos(yaw), s = -sin(yaw); for (const L of [SA, SB]) for (const q of L) { const v = (q.w.x - o.x) * c + (q.w.z - o.z) * s; lo = min(lo, v - q.r); hi = max(hi, v + q.r); } return [lo, hi]; };
  // ดำน้ำ: ว่ายเคียงข้าง วนรอบ หรือไล่ตามน้องส้มซ่า
  const q = new THREE.Vector3(), vel = new THREE.Vector3(), W = new THREE.Vector3(), PIV = new THREE.Vector3(0, .62, 0), LIFT = 1.4 * SIZE, MID = new THREE.Vector3(0, .62 + LIFT, 0), swim = { on: false, a: 0, pit: 0, roll: 0, spin: 0, bub: 1, t: 0 };
  // เสียงฝีเท้า: ดังตอนเท้าแต่ละข้างแตะพื้นจริง (เบาและแหลมกว่าน้องส้มนิดหนึ่ง สี่เท้าถี่กว่า)
  const FT = ['handL', 'handR', 'footL', 'footR'].map(n => ({ b: B[n], y: 0, up: false })), TR = new THREE.Vector3();
  // ติดน้องส้ม: เดินแล้วตัวไม่ไปไหนเกินครึ่งวินาที -> หยุดมอง -> อ้อมอีกด้าน ถ้ายังไม่ได้ก็ยืนรอตรงนั้น
  const jam = me.jam = { t: 0, pause: 0, tries: 0, rest: 0, gs: 0, x: p.x, z: p.z, n: 0 };
  const jammed = (dt, c, rex) => {
    jam.rest -= dt; if (c.tag || !me.to || c.dive) { jam.t = 0; if (!me.to && jam.pause <= 0) jam.tries = max(0, jam.tries - dt * .25); jam.pause = c.tag ? 0 : max(0, jam.pause - dt); return; }
    if (jam.pause > 0) { if ((jam.pause -= dt) > 0) return; const last = route.length ? route[route.length - 1] : me.to, gx = last[0] - rex.x, gz = last[1] - rex.z;
      if (hypot(gx, gz) < 1.55 && hypot(last[0] - p.x, last[1] - p.z) < 3 || jam.tries > 2) { stop(); jam.rest = c.wade ? .6 : 5; jam.tries = 0; return; }   // จุดหมายถูกทับอยู่ พอใจกับที่ตรงนี้
      const ax = p.x - rex.x, az = p.z - rex.z, r = hypot(ax, az) || 1, a0 = atan2(ax, az), da = angTo(a0, atan2(gx, gz)), sg = (da >= 0 ? 1 : -1) * (jam.tries === 2 ? -1 : 1), R = max(2, r + .35), ok = (x, z) => !(c.hay && hypot(x - FEED.x, z - FEED.z) < 1.3), pts = [];
      for (const k of [.3, .75, 1.25, 1.75]) { const a = a0 + sg * k; if (sg * da < k - .35 && k > .4) break; const x = rex.x + sin(a) * R, z = rex.z + cos(a) * R; if (ok(x, z)) pts.push([x, z]); }
      const zs = zone(last[0], last[1]); route = [...pts.filter(q => zone(...q) === zs || zone(...q) === zone(p.x, p.z)), ...(route.length ? route : [me.to])]; me.to = route.shift(); jam.t = 0; return; }
    const v = me.v; jam.t = v > .12 && jam.gs < v * .45 && me.clear < .3 ? jam.t + dt : max(0, jam.t - dt * 2); if (jam.t > .45) { jam.t = 0; jam.tries = Math.floor(jam.tries) + 1; jam.pause = .8 + random() * .5; jam.n++; }
  };
  const treads = c => { const go = !me.afloat && jam.gs > .1; for (const f of FT) { f.b.getWorldPosition(TR); const h = TR.y - p.y - .2 * SIZE; if (h > .055 * SIZE) f.up = true; else if (f.up && h < .03 * SIZE) { f.up = false; if (go && c.tread) c.tread(TR, me.v / RUN); } } };
  const under = (dt, c) => {
    const d = c.dv, s = swim, H = d.p; s.t += dt;
    if (!s.on) { s.on = true; me.side = (p.x - H.x) * cos(c.yaw) - (p.z - H.z) * sin(c.yaw) >= 0 ? 1 : -1; s.pit = -.55; stop(); me.act = 'swim'; me.hold = 0; me.v = 0; q.set(H.x + cos(c.yaw) * 2.1 * me.side, 5.3, H.z - sin(c.yaw) * 2.1 * me.side); vel.set(0, -.9, 0); s.a = atan2(q.x - H.x, q.z - H.z); mv.setFace('laugh'); c.bubble(q, 16, 2); }
    const race = d.m === 'race', ring = ['hello', 'play', 'turn', 'roll'].includes(d.m), fx = sin(c.ry), fz = cos(c.ry), sd = ((q.x - H.x) * fz - (q.z - H.z) * fx) >= 0 ? 1 : -1;
    if (ring) { s.a += dt * .62; W.set(H.x + sin(s.a) * 2.7, H.y + .25 * sin(s.t * .9), H.z + cos(s.a) * 2.7); } else { s.a = atan2(q.x - H.x, q.z - H.z); const bk = d.m === 'dash' ? -2 : -.3; W.set(H.x + fz * 2.2 * sd + fx * bk, H.y + .3 * sin(s.t * .8), H.z - fx * 2.2 * sd + fz * bk); }
    const lurk = d.m === 'lurk'; if (lurk) { const x = LK.x + cos(c.yaw) * 1.25, z = LK.z - sin(c.yaw) * 1.25; W.set(x, c.floor(x - LK.x, z - LK.z) + .75 + .05 * sin(s.t * 1.3), z); }
    if (race) { s.a = atan2(q.x - H.x, q.z - H.z); if (d.it === 't') W.set(H.x, H.y, H.z); else if (d.flee) W.copy(d.flee); }
    if (d.m !== s.m) { s.m = d.m; if (d.m === 'roll' || d.m === 'play') s.spin = 1; if (d.m !== 'lurk') mv.setFace(pick(['laugh', 'excited', 'wow', 'silly', 'wink'])); }
    { const r = hypot(W.x - LK.x, W.z - LK.z), k = r > 5.8 ? 5.8 / r : 1; W.x = LK.x + (W.x - LK.x) * k; W.z = LK.z + (W.z - LK.z) * k; W.y = clamp(W.y, c.floor(W.x - LK.x, W.z - LK.z) + .45, d.up ? TOP : TOP - 1.7); }
    W.sub(q); const L = W.length(); W.multiplyScalar(min(race ? (d.it === 't' ? 1.6 + 1.4 * min(1, max(0, (d.rt - 1.2) / 3.3)) : 2.9 - .65 * min(1, max(0, (d.rt - 1.2) / 1.8)) - .75 * min(1, max(0, (d.rt - 3) / 3))) : d.m === 'dash' ? 3 : 2.1, L * (race ? 1.7 : 1.25)) / (L || 1)); vel.lerp(W, 1 - exp(-dt * (race ? 2.6 : 1.9))); q.addScaledVector(vel, dt);
    const hv = hypot(vel.x, vel.z), hd = hv > .22 ? atan2(vel.x, vel.z) : lurk ? c.yaw - .75 : atan2(H.x - q.x + sin(c.yaw), H.z - q.z + cos(c.yaw)), wW = clamp(angTo(me.yaw, hd) * 2.2, -1.9, 1.9); me.w += (wW - me.w) * (1 - exp(-dt * 4)); me.yaw += me.w * dt;
    s.pit += ((lurk && hv < .3 && abs(vel.y) < .3 ? .34 : clamp(atan2(vel.y, max(hv, .5)) * .7, -.6, .6)) - s.pit) * (1 - exp(-dt * 2.4)); s.roll += (clamp(-me.w * .28, -.45, .45) - s.roll) * (1 - exp(-dt * 3)); if (s.spin > 0) s.spin = max(0, s.spin - dt / 2.4); const k = 1 - s.spin, sp = s.spin > 0 ? k * k * (3 - 2 * k) * 2 * PI : 0;
    g.rotation.set(-s.pit, me.yaw, s.roll + sp); p.copy(MID).multiplyScalar(-1).applyEuler(g.rotation).add(q).add(PIV);
    if (mv.now !== 'paddle') mv.jump('paddle'); mv.rate = clamp(.7 + L * .3 + hv * .35, .7, 1.7); mv.update(dt); flow.step(dt); const x0 = p.x, z0 = p.z; apart(c.rex, 0, dt); q.x += p.x - x0; q.z += p.z - z0;
    if (!lurk && (s.bub -= dt) < 0) { s.bub = .5 + random() * 1.2; c.bubble(me.head(), 1 + random() * 3 | 0); }
  };
  me.grazed = 0; me.chewed = false;
  me.update = (dt, c) => { // c: {rex, ry, st, T, yaw, hay, cave, far, tag}
    const { rex, st } = c, dist = hypot(p.x - rex.x, p.z - rex.z); me.hold -= dt; me.wait -= dt;
    // เสียงคำราม: สะดุ้งทันที หน้าช็อก แล้วกลัวตัวสั่นจนกว่าจะปลอดภัย พอพ้นภัยก็โล่งใจ
    { if (c.fear) me.dread = c.dive ? .3 : 3.4; else me.dread = max(0, (me.dread || 0) - dt); const f = me.dread > 0 && !['sleep', 'back'].includes(mv.now); if (f && !me.fear) { me.shock = .95; me.hold = me.wait = jam.rest = jam.pause = 0; mv.jolt(1); if (!c.dive) stop(); } else if (!f && me.fear) { mv.setFace('excited'); me.relief = 1.6; } me.fear = f; me.shock = max(0, (me.shock || 0) - dt); mv.fear = f ? 1 : 0; if (f) { const w = me.shock > 0 ? 'shock' : 'panic'; if (me.scareFace !== w || mv.face !== w) { me.scareFace = w; mv.setFace(w); } } else me.scareFace = '';
      if (c.flee && !me.fled) { me.hold = me.wait = jam.rest = jam.pause = 0; stop(); } me.fled = !!c.flee; }
    let pose = me.act;
    if (c.dive) return under(dt, c); if (swim.on) { swim.on = false; mv.jump('swim'); const rx = cos(c.yaw), rz = -sin(c.yaw), at = q => lakePt(.48, .85 * q), dx = q => { const v = at(q); return (v.x - rex.x) * rx + (v.z - rex.z) * rz; }, k = dx(1) * me.side >= dx(-1) * me.side ? 1 : -1, a = at(k); me.side = k; me.pop = 1.4; p.set(a.x, LK.wl - FLOAT - 1.7, a.z); me.act = 'swim'; c.splash(p.x, p.z, .9); mv.setFace('laugh'); me.wait = 1; }
    g.rotation.x *= exp(-dt * 6); g.rotation.z *= exp(-dt * 6);
    const here = zone(p.x, p.z), fy = here === 'lake' ? footY(p.x, p.z) : 0, afloat = fy < LK.wl - FLOAT - .02;
    if (!c.tag) {
      if (c.lead && !me.led) { mv.jolt(.45); mv.setFace('excited'); me.hold = me.wait = jam.rest = jam.pause = 0; if (me.to) stop(); } me.led = c.lead;   // ชวนแล้วออกเดินทันที ไม่ค้างท่าเดิม
      if (c.meal && !me.fed0) { mv.jolt(.5); mv.setFace('excited'); me.hold = me.wait = jam.rest = jam.pause = 0; } me.fed0 = !!c.meal;   // ได้กลิ่นอาหารก็เดินมาเลย
      const sleepy = c.home, wet = !sleepy && (c.lake || c.lead); let spot, roam = false, via = null;
      if (sleepy) spot = xz(fromCave(.72, -.38)); else if (wet) {
        if (c.lead && !['dive', 'emerge', 'float'].includes(st)) spot = xz(lakePt(.72, .3 * me.side)); else if (st === 'drink') spot = xz(lakePt(1.2, .3 * me.side)); else if (c.wade) {   // แช่ข้าง ๆ ในน้ำลึกพอให้ลอย ห่างจากตัวน้องส้ม เลือกฝั่งที่ใกล้กว่า
          const a0 = atan2(-AX.z, -AX.x), aw = angTo(a0, atan2(c.wade.z - LK.z, c.wade.x - LK.x)), deep = shoreQ(c.wade.x, c.wade.z) < .48, at = s => lakePt(deep ? .46 : .62, aw + (deep ? .92 : .66) * s), d = s => { const v = at(s); return hypot(v.x - p.x, v.z - p.z); }; if (!me.wade) { me.side = d(1) < d(-1) ? 1 : -1; if (!c.lead) me.hold = me.wait = jam.rest = 0; } spot = xz(at(me.side)); if (shoreQ(p.x, p.z) > .8) via = xz(lakePt(1.12, aw + .74 * me.side)); }
        else if (st === 'emerge') spot = xz(lakePt(.48, .85 * me.side));
        else if (st === 'float') { me.ang = (me.ang ?? 0) + dt * .34 * (me.drift = (me.drift ?? 1) + ((c.talk ? 0 : .7) - (me.drift ?? 1)) * (1 - exp(-dt * 1.2))); roam = true; { spot = [rex.x - cos(c.yaw) * 2.75 + sin(c.yaw) * .3 + cos(me.ang) * .35, rex.z + sin(c.yaw) * 2.75 + cos(c.yaw) * .3 + sin(me.ang) * .35];   // ลอยข้าง ๆ ให้เห็นทั้งคู่ ไม่บังกัน
        } const r = hypot(spot[0] - LK.x, spot[1] - LK.z), k = r > 4.4 ? 4.4 / r : 1; spot = [LK.x + (spot[0] - LK.x) * k, LK.z + (spot[1] - LK.z) * k]; }
        else spot = xz(lakePt(1.22, .42 * me.side));
      } else spot = c.meal ? [c.meal.x, c.meal.z] : beside(rex, c.yaw, c.hay); me.wade = !!c.wade && wet; const dine = c.meal && !sleepy && !wet;
      const off = hypot(p.x - spot[0], p.z - spot[1]), tidy = sleepy ? .35 : dine ? .3 : wet ? .5 : 1.7, same = here === zone(...spot);
      if (roam && here === 'lake' && afloat) { me.to = spot; route = []; me.run = false; }
      else if (!me.to && me.hold <= 0 && jam.rest <= 0 && (off > tidy || !wet && !sleepy && !dine && off > .9 && (p.x - rex.x) * sin(c.yaw) + (p.z - rex.z) * cos(c.yaw) > 1.1 || me.clear < -.02 && !sleepy && !dine) && (me.wait < 0 || off > 3.4)) { goTo(spot[0], spot[1], dine && off > 1.2 || c.flee || c.lead || !wet && (off > 4 || st === 'cower' || st === 'fright')); enter(via, spot); me.wait = .5 + random() * .8; me.goal = spot; }
      else if (me.to && me.goal && me.hold <= 0 && hypot(spot[0] - me.goal[0], spot[1] - me.goal[1]) > 1.6) { goTo(spot[0], spot[1], me.run); enter(via, spot); me.goal = spot; }
      if (me.seen !== st) { me.seen = st; const e = ECHO[st]; if (e && dist < 7) { me.act = pick(e[0]); mv.setFace(e[1] || 'auto'); if (JOLT[st]) mv.jolt(JOLT[st]); stay = 99; me.echo = true; } else if (me.echo) { me.echo = false; stay = .2 + random() * .8; } }
      if (!me.echo && !c.talk && (stay -= dt) < 0) { me.act = pick(ALONE.filter(k => k !== me.act)); stay = 2 + random() * 2.4; mv.setFace('auto'); if (c.voice) c.voice(me.act); }
      if (me.echo && st === 'idle') { me.echo = false; stay = 1; }
      const ahead = max(0, (p.x - rex.x) * sin(c.yaw) + (p.z - rex.z) * cos(c.yaw)), fr = 1.9 + ahead * 1.4;   // ยืนบังหน้ากล้อง: หันมาหากล้องมากขึ้น
      pose = wet && st === 'drink' ? (off < .7 ? 'drink' : 'stand') : c.talk && c.pose ? c.pose : st === 'sleep' && sleepy && !me.to ? (c.back ? 'back' : 'sleep') : dine && (me.to || off > .45) && me.act === 'eat' ? 'stand' : dine && !me.to && off <= .45 ? 'eat' : me.fear ? (sleepy && here === 'cave' ? 'cringe' : 'scared') : me.act; me.dining = !!dine && !me.to && off <= .45;
      // หันหาน้องส้มซ่า หรือหันเข้ากล้องครึ่งหนึ่ง / ในถ้ำหันออกปากถ้ำ / ริมน้ำก้มกินน้ำ
      me.look = sleepy ? (here === 'cave' ? CAVE.yaw : null) : wet && st === 'drink' ? atan2(LK.x - p.x, LK.z - p.z) : dine && !me.to ? atan2(FEED.x - p.x, FEED.z - p.z) : ['sleep', 'eat', 'dig'].includes(pose) ? null : atan2(rex.x - p.x + sin(c.yaw) * fr, rex.z - p.z + cos(c.yaw) * fr);
    }
    // เดิน / วิ่ง เลี้ยวนุ่ม ๆ
    let wantV = 0, wantW = 0; if (me.to) { let dx = me.to[0] - p.x, dz = me.to[1] - p.z, d = hypot(dx, dz), hd = atan2(dx, dz); if (!c.tag && d < (route.length ? .5 : .16)) { me.to = route.shift() || null; }
      else { // อ้อมน้องส้มซ่ากับกองหญ้า
        for (const [ox, oz, r] of [...(me.chasing || c.loop || here === 'cave' ? [] : [[rex.x, rex.z, 1.5]]), ...(c.hay ? [[FEED.x, FEED.z, 1.55]] : [])]) { const cx = ox - p.x, cz = oz - p.z, cd = hypot(cx, cz), al = (cx * dx + cz * dz) / (d || 1), sd = (cx * dz - cz * dx) / (d || 1); if (al > 0 && al < d + .3 && abs(sd) < r * .95 && cd < r + 1.5) { hd = atan2(cx, cz) - (sd >= 0 ? 1 : -1) * Math.asin(min(1, r / max(cd, r))); break; } }
        const da = angTo(me.yaw, hd); wantW = clamp(da * (me.run ? 5.4 : 4), me.run ? -4.2 : -2.6, me.run ? 4.2 : 2.6); wantV = (afloat ? .95 : me.run ? RUN * me.top * (c.flee ? 1 + .3 * clamp((me.clear - .45) * 2.5, 0, 1) : 1) : WALK * 1.85) * max(me.run ? .35 : .12, cos(da)) * (me.chasing || cos(angTo(me.yaw, atan2(rex.x - p.x, rex.z - p.z))) < (me.fear ? -.35 : .3) ? 1 : clamp(me.clear * 3 + (me.fear ? 0 : .25), .12, 1)) * (c.tag || route.length ? 1 : min(1, d * 1.6 + .25)); } }
    else if (me.look !== null) { const da = angTo(me.yaw, me.look); if (abs(da) > (me.turning ? .06 : me.dining ? .1 : .5)) { me.turning = true; wantW = clamp(da * (me.fear ? 6 : 3.6), me.fear ? -4 : -2.4, me.fear ? 4 : 2.4); } else me.turning = false; }
    jammed(dt, c, rex); if (jam.pause > 0 && !c.tag) { wantV = 0; const da = angTo(me.yaw, atan2(rex.x - p.x, rex.z - p.z)); wantW = abs(da) > .5 ? clamp(da * 1.6, -.9, .9) : 0; }
    if (!c.tag && !me.chasing) wantW *= clamp(me.clear * 3.5 + .4, .4, 1);   // ใกล้กันมากให้หันช้าลง เขากับหางไม่กวาดโดน
    if (me.fear && me.shock > 0 && !afloat) { wantV = wantW = 0; me.w *= exp(-dt * 14); }   // ตกใจจนตัวแข็งก่อน ให้เห็นหน้า แล้วค่อยวิ่ง
    const dunk = afloat ? c.dunk || 0 : 0; if (dunk) { if (me.to) stop(); wantV = .55; wantW = 0; }
    if (roll.a > .04) wantV = wantW = 0;   // พลิกกลับให้เสร็จก่อนค่อยเดิน
    me.v += (wantV - me.v) * (1 - exp(-dt * (wantV > me.v ? (me.fear ? 9 : 5.5) : 6.5))); me.w += (wantW - me.w) * (1 - exp(-dt * 10)); if (abs(me.v) < .01 && !wantV) me.v = 0;
    me.yaw += me.w * dt; p.x += sin(me.yaw) * me.v * dt; p.z += cos(me.yaw) * me.v * dt;
    g.rotation.y = me.yaw; me.afloat = afloat; { const sink = 1.8 * sm(.35, 1.3, dunk) - .12 * sm(0, .25, dunk) * (1 - sm(.25, .5, dunk)), ty = max(fy, LK.wl - FLOAT + .03 * sin(performance.now() * .0017)) - sink; p.y += (ty - p.y) * (1 - exp(-dt * (dunk ? 14 : me.pop > 0 ? 3.2 : afloat ? 4 : 9)));
      if ((me.pop = max(0, (me.pop || 0) - dt)) && !dunk) g.rotation.x = -.5 * sin(PI * me.pop / 1.4);
      // ปักหัวดำตามน้องส้ม: เงยสูดหายใจ แล้วหัวลง ก้นกับหางชี้ขึ้น จมหายไปพร้อมละอองน้ำ
      if (dunk) { g.rotation.x = -.2 * sm(0, .22, dunk) * (1 - sm(.22, .45, dunk)) + .95 * sm(.28, .8, dunk) * (1 - .35 * sm(1.1, 1.6, dunk)); if (dunk > .55 && !me.dunked) { me.dunked = true; const f = me.fwd(); c.splash(p.x + f.x * .7, p.z + f.z * .7, 1); c.ripple(p.x, p.z, 1); } } else me.dunked = false; if (here === 'lake' && p.y < LK.wl - .05 && (me.v > .25 || afloat) && (me.rip = (me.rip || 0) - dt) < 0) { me.rip = .7 + random() * .6; c.ripple(p.x, p.z, .5); } }
    if (here === 'cave') { const [a, b] = toCave(p.x, p.z), v = fromCave(clamp(a, -1.12, 1.12), max(b, -1.5)); if (b < 1.9) { p.x += (v.x - p.x) * min(1, dt * 8); p.z += (v.z - p.z) * min(1, dt * 8); } }
    // เลือกท่าตามความเร็ว แล้วเร่งจังหวะขาให้เท้าไม่ไถล
    const turning = abs(me.w) > .35, mode = afloat ? 'swim' : me.v > .7 && jam.gs > (mv.now === 'chase' ? .95 : 1.15) ? 'chase' : jam.gs > (jam.pause > 0 || jam.rest > 0 && !me.to ? .3 : mv.now === 'walk' || mv.now === 'chase' ? .06 : .1) || turning && !(me.fear && me.shock > 0) ? 'walk' : pose; if (mode !== mv.now) mv.to(mode);
    mv.rate = mode === 'swim' ? (dunk ? 1.9 : .6 + me.v * .7) : mode === 'chase' ? clamp(jam.gs / RUN, .6, 1.6) : mode === 'walk' ? clamp(max(jam.gs, abs(me.w) * .42) / WALK, .3, 2.4) : 1;   // ขาก้าวตามระยะที่ตัวขยับจริง
    const e = 1 - exp(-dt * 6); mv.ext.nw += (clamp(me.w * .13, -.32, .32) - mv.ext.nw) * e; mv.ext.sw += (clamp(me.w * .1, -.26, .26) - mv.ext.sw) * e; mv.ext.br += (clamp(-me.w * me.v * .022, -.1, .1) - mv.ext.br) * e; mv.ext.tw += (clamp(-me.w * .16, -.4, .4) - mv.ext.tw) * e;
    // เหลียวมองน้องส้มซ่า
    mv.ext.jaw += ((c.mouth || 0) - mv.ext.jaw) * (1 - exp(-dt * 22));
    { const a = ['sleep', 'eat', 'sniff', 'drink', 'dig'].includes(mv.now) ? 0 : clamp(angTo(me.yaw, atan2(rex.x - p.x, rex.z - p.z)), -.75, .75) * (dist < 5 ? 1 : 0); mv.ext.hw += (a * (me.v > 1 && !me.chasing ? .35 : .6) - mv.ext.hw) * (1 - exp(-dt * 7)); }
    { const q = mv.clock.eat % 4.4; me.chewed = q > 3.9; if (mv.now === 'eat' && me.dining && mv.w.eat > .5 && q > 1 && q < 1.65) me.grazed += dt / .65; }   // นับคำตอนกระชากหญ้า
    { const on = mv.now === 'eat' && me.dining ? 1 : 0; straw.k += (on - straw.k) * (1 - exp(-dt * 2.5)); straw.g.visible = straw.k > .05; straw.g.scale.setScalar(max(.01, straw.k)); }
    roll.step(mode === 'back' ? 1 : 0, dt, st === 'sleep' ? 2.6 : 6);
    // ออกตัวเชิดหน้า หยุดแล้วโยกหน้าลง ก่อนคืนตัวนุ่ม ๆ
    { const ac = clamp((me.v - lean.pv) / max(dt, .004), -5, 5); lean.pv = me.v; lean.v += (90 * (-ac * .028 - lean.x) - 11 * lean.v) * dt; lean.x += lean.v * dt; mv.ext.bp = afloat ? lean.x * .4 : lean.x; }
    mv.update(dt); flow.step(dt); roll.place(() => me.lowest(SA), -.03); apart(rex, c.tag ? .5 : 0, dt); { const d = hypot(p.x - jam.x, p.z - jam.z) / max(dt, .001); jam.gs += (min(d, 4) - jam.gs) * (1 - exp(-dt * 14)); jam.x = p.x; jam.z = p.z; } treads(c);
  };
  me.inCave = () => zone(p.x, p.z) === 'cave'; me.swim = swim; me.mid = q; me.place = (x, z, yaw) => { p.set(x, 0, z); me.yaw = g.rotation.y = yaw; stop(); };
  return me;
}
