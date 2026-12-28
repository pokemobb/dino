// สัตว์ยักษ์ในสนามล่า: รูปทรงต่อยอดจากโครงที่วัดไว้แล้ว (clay-spec) ปั้นล่วงหน้าเก็บใน tex/beast-*.bin
import * as THREE from 'three';
import { sculpt, rigged } from './clay-core.js?v=1798450704';
import { SPEC } from './clay-spec.js?v=1798450704';
import { createMove } from './clay-move.js?v=1798450704';
import { PAL, skinMat } from './clay-skin.js?v=1798450704';
const { sin, cos, min, max, abs, hypot, PI } = Math, A = SPEC.tri, B = SPEC.rex, cp = v => JSON.parse(JSON.stringify(v));

// สีผิว: หม่น ด้าน เข้ากับสนามล่าแต่ละแห่ง
Object.assign(PAL, {
  horn: { back: '#4a3a2c', flank: '#8a7358', belly: '#b9a88c', leg: '#665440', mark: '#2a1f17', face: '#7c654c', sf: .03, st: .55, tile: .31, bump: .0072, frill: '#8c3a26' },
  anky: { back: '#3d3a33', flank: '#6f6a5a', belly: '#a39b86', leg: '#524d41', mark: '#23211c', face: '#645e50', sf: .05, st: .7, tile: .36, bump: .0090 },
  stego: { back: '#2f3a30', flank: '#5f6b50', belly: '#a5a488', leg: '#454f3d', mark: '#1a231c', face: '#566149', sf: .045, st: .7, tile: .30, bump: .0070 },
  carno: { back: '#5d6c78', flank: '#a3b0b8', belly: '#dfe4e4', leg: '#72818c', mark: '#2c3b48', face: '#8e9ca6', sf: .055, st: .8, tile: .24, bump: .0055 },
  spino: { back: '#26363a', flank: '#55695f', belly: '#aaa88c', leg: '#3b4d49', mark: '#122024', face: '#4b5f58', sf: .06, st: .85, tile: .26, bump: .0055, sail: '#8e3b2a' } });

// ขาและลำตัวของตัวสี่ขา (เหมือนไทรเซอราทอปส์) ไม่มีแผงคอ
const legs = (C, E, limb, lg, w = 1) => {
  limb('leg', [[154, 232, 44, 34, 42 * w], [163, 258, 44, 33, 48 * w], [171, 284, 35, 28, 53 * w], [171, 302, 30, 25, 54.5 * w], [159, 325, 27, 23, 54 * w], [146, 346, 22, 19, 54 * w], [136, 368, 18.5, 17, 54 * w], [136, 386, 19.5, 19, 54 * w], [140, 405, 24.5, 24, 54 * w]], 14);
  lg([166, 214, 54 * w], 22, [190, 284, 66 * w], 14, 13); lg([124, 244, 34], 18, [152, 296, 60 * w], 12, 13); E('leg', [194, 297, 56 * w], [12, 15, 14], 9); E('leg', [150, 322, 61 * w], [15, 21, 12], 10, { a: -.45 }); lg([140, 335, 54 * w], 8, [118, 366, 54 * w], 6.5, 7);
  limb('leg', [[333, 234, 38, 30, 46 * w], [326, 258, 36, 30, 53 * w], [318, 284, 32, 27, 58 * w], [316, 305, 29, 25, 60 * w], [320, 334, 24, 21.5, 58.5 * w], [322, 362, 19, 18, 57.5 * w], [323, 382, 19.5, 18.6, 57 * w], [327, 405, 24, 24, 57 * w]], 14);
  lg([346, 222, 58 * w], 22, [330, 276, 75 * w], 13, 13); E('leg', [294, 297, 62 * w], [13, 17, 13], 9); E('leg', [334, 316, 69 * w], [13, 23, 11], 9);
  for (const [x, X] of [[142, 54 * w], [328, 57 * w]]) for (const [dx, dX, r] of [[17, 0, 9.5], [13, 13, 9], [13, -13, 9], [3, 20, 8]]) E('leg', [x + dx, 415, X + dX], [r + 2, r, r], 5); };
const feet = (spike, w = 1) => { for (const [x, X, b] of [[142, 54 * w, 'toe*'], [328, 57 * w, 'finger*']]) for (const [dx, dX] of [[25, 0], [20, 15.5], [20, -15.5]]) spike('dark', b, [x + dx - 7, 413, X + dX * .9], [x + dx + 3.5, 424, X + dX * 1.12], 7.5, 12); };
const legRig = w => ({ leg: [[156, 226, 46 * w], [174, 298, 55 * w], [136, 368, 54 * w], [140, 409, 54 * w], [162, 415, 54 * w]], fore: [[334, 232, 52 * w], [314, 298, 60 * w], [322, 376, 57 * w], [328, 410, 57 * w], [350, 415, 57 * w]] });
const boneAt = x => x < 187 ? 'hips' : x < 258 ? 'spine' : x < 350 ? 'chest' : 'neck1';

/* ---------- แองไคโลซอรัส: ตัวกว้างเตี้ย หนามรอบตัว หางลูกตุ้ม ---------- */
const AW = 1.2, AB = [[-74, 290, 303, 7], [-40, 286, 304, 9], [0, 281, 306, 12], [40, 270, 310, 18], [70, 254, 314, 30], [96, 234, 320, 48], [118, 214, 325, 64], [142, 198, 330, 78], [168, 187, 333, 88], [200, 178, 336, 96], [235, 174, 339, 101], [270, 175, 340, 100], [300, 180, 338, 93], [330, 190, 334, 80], [358, 203, 330, 64], [385, 216, 326, 52], [412, 226, 322, 45], [440, 233, 318, 41], [462, 238, 312, 37]];
SPEC.anky = { ...A, name: 'แองไคโลซอรัส', p: 2.3, mid: .6, BODY: AB,
  SKULL: [[424, 236, 300, 12], [440, 228, 306, 38], [462, 224, 309, 47], [488, 224, 312, 46], [512, 229, 316, 40], [530, 238, 319, 34], [545, 250, 322, 28], [555, 262, 325, 22], [563, 276, 327, 15], [570, 291, 324, 8], [573, 302, 314, 1.5]],
  JAW: [[430, 298, 314, 14], [452, 302, 318, 30], [480, 306, 326, 31], [510, 312, 333, 26], [530, 316, 338, 21], [545, 320, 340, 15], [555, 324, 338, 8], [560, 328, 334, 2]],
  shape({ limb, E, C, spike, ball }) { const lg = (...a) => C('leg', ...a); legs(C, E, limb, lg, AW); feet(spike, AW); C('body', [390, 262, 14], 40, [446, 262, 12], 42, 24);
    C('body', [-66, 296, 17], 15, [-92, 296, 15], 16, 7); E('body', [-80, 292, 0], [25, 15, 21], 7);
    C('horn', [454, 238, 40], 9, [430, 222, 66], 1.8, 5); C('horn', [462, 288, 46], 8, [446, 300, 68], 1.8, 5); C('skull', [500, 232, 26], 9, [540, 250, 18], 6, 8); E('skull', [519, 250, 40], [7, 6, 6], 5, { cut: 1 }); E('skull', [561, 292, 13], [5, 5, 4], 3, { cut: 1 });
    ball('eye', 'head', [518, 251, 34.5], 4.4); ball('dark', 'head', [519, 251, 38], 1.7, 12);
    const top = x => { for (let i = 1; i < AB.length; i++) if (x <= AB[i][0]) { const a = AB[i - 1], b = AB[i], t = (x - a[0]) / (b[0] - a[0]); return [a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, a[3] + (b[3] - a[3]) * t]; } return AB[AB.length - 1].slice(1); };
    // แถวเกราะบนหลัง: ใกล้กลางเป็นปุ่มเตี้ย ข้างลำตัวเป็นหนามยาว
    for (const [u, L, r] of [[.20, 9, 9], [.52, 12, 10], [.80, 16, 10], [1, 30, 11]]) for (let x = 112; x < 392; x += u === 1 ? 31 : 27) { const X0 = x + (u === .52 ? 13 : u === .8 ? 5 : 0), [t, b, w] = top(X0), a = u * PI / 2, cy = t + (b - t) * .6, X = sin(a) * w * .97, y = cy - (cy - t) * Math.pow(max(0, cos(a)), .75) * .98, nx = sin(a), ny = -cos(a), k = 1 - .35 * abs(X0 - 240) / 150; spike('dark', boneAt(X0), [X0, y - ny * 4, X - nx * 4], [X0 - 7 - L * .3, y + ny * L * k, X + nx * L * k], r * k, 9); }
    for (let i = 0; i < 6; i++) { const x = 84 - i * 25, [t, , w] = top(x), k = 1 - i * .09; spike('dark', 'tail' + min(6, i + 1), [x, t + 8, w * .82], [x - 9, t - 3, w * .9 + 17 * k], 7.4 * k, 8); } },
  rig: { spine: [['hips', 160, 236], ['spine', 215, 230], ['chest', 300, 238], ['neck1', 382, 262], ['neck2', 420, 268], ['head', 458, 272], ['', 566, 306]], tail: [[138, 252], [110, 272], [82, 284], [54, 290], [22, 293], [-14, 295], [-90, 296]], jaw: [[462, 302], [556, 330]], ...legRig(AW) },
  gait: { ...cp(A.gait), sway: .06, roll: .04, tail: .05, neckRoar: .16 }, skin: { ...cp(A.skin), eye: [518, 251, 36, 6, 11] }, LINE: [] };

/* ---------- สเตโกซอรัส: หลังโค้งสูง แผ่นกระดูกสองแถว หางหนาม ---------- */
const SB = [[-60, 322, 328, 2], [-30, 314, 330, 6], [0, 305, 332, 11], [30, 292, 332, 17], [56, 272, 332, 24], [80, 244, 332, 33], [100, 214, 333, 42], [120, 184, 333, 52], [142, 154, 330, 62], [165, 132, 327, 68], [190, 118, 327, 72], [215, 113, 332, 75], [245, 118, 340, 76], [280, 136, 344, 74], [310, 160, 343, 66], [340, 186, 339, 56], [365, 208, 333, 45], [390, 230, 327, 35], [415, 249, 322, 27], [440, 263, 319, 22], [462, 270, 315, 18]];
SPEC.stego = { ...A, name: 'สเตโกซอรัส', kHead: 9, crack: [492, 520, 7, 1.3], BODY: SB,
  SKULL: [[424, 272, 306, 8], [440, 266, 309, 19], [462, 264, 312, 23.5], [488, 270, 315, 22.5], [512, 280, 319, 18.5], [530, 289, 322, 15], [545, 297, 324, 11], [553, 304, 323, 6.5], [557, 310, 319, 1]],
  JAW: [[430, 304, 316, 9], [452, 308, 321, 19], [480, 313, 326, 19.5], [510, 318, 330, 16], [530, 322, 332, 12], [541, 325, 331, 7], [546, 327, 330, 2]],
  shape({ limb, E, C, spike, ball }) { const lg = (...a) => C('leg', ...a); legs(C, E, limb, lg); feet(spike); C('body', [150, 205, 38], 32, [180, 240, 44], 28, 24); C('body', [385, 280, 8], 26, [446, 292, 6], 19, 20);
    C('skull', [486, 274, 17], 5, [520, 288, 11], 4, 6); E('skull', [505, 286, 21], [6, 5, 5], 4, { cut: 1 }); E('skull', [547, 303, 8], [4, 4, 3], 2.6, { cut: 1 }); ball('eye', 'head', [504.5, 287, 17], 3.6); ball('dark', 'head', [505.4, 287, 19.8], 1.4, 12);
    for (const [x, y, w, l] of [[-22, 314, 7, 44], [-46, 319, 5, 40]]) spike('bone', x < -30 ? 'tail6' : 'tail5', [x + 8, y + 4, w * .4], [x - 26, y - 14, w + l], 6.4, 12); },
  // แผ่นหลังสลับซ้ายขวา [ตามตัว, ความสูง, กว้าง, กระดูก]
  plates: Array.from({ length: 15 }, (_, i) => { const x = 424 - i * 30.5, u = i / 14, h = 20 + 74 * Math.pow(sin(PI * min(1, .1 + u * .86)), 1.25); return [x, h, h * .62, i % 2 ? 1 : -1, x > 400 ? 'neck2' : x > 350 ? 'neck1' : x > 258 ? 'chest' : x > 187 ? 'spine' : x > 130 ? 'hips' : 'tail' + max(1, min(6, Math.round((150 - x) / 26)))]; }),
  rig: { spine: [['hips', 160, 212], ['spine', 215, 200], ['chest', 300, 222], ['neck1', 372, 262], ['neck2', 412, 283], ['head', 452, 292], ['', 552, 316]], tail: [[138, 226], [112, 262], [86, 288], [60, 306], [32, 316], [0, 322], [-60, 326]], jaw: [[458, 306], [542, 330]], ...legRig(1) },
  gait: { ...cp(A.gait), tail: .05, sway: .04, neckRoar: .1 }, skin: { ...cp(A.skin), eye: [505, 287, 18, 5, 9] }, LINE: [] };
const topAt = (T, x) => { for (let i = 1; i < T.length; i++) if (x <= T[i][0]) return T[i - 1][1] + (T[i][1] - T[i - 1][1]) * (x - T[i - 1][0]) / (T[i][0] - T[i - 1][0]); return T[T.length - 1][1]; };

/* ---------- ไทรเซอราทอปส์ป่า คาร์โนทอรัส สไปโนซอรัส ---------- */
SPEC.horn = { ...A, name: 'ไทรเซอราทอปส์', shape(o) { A.shape(o); this.toes = A.toes; } };
SPEC.carno = { ...B, name: 'คาร์โนทอรัส', BODY: B.BODY.map(([x, a, b, w]) => [x, a + (x > 480 ? 4 : 0), b - (b - a) * .07 * (x > 430 && x < 690 ? 1 : 0), w * .9]),
  shape(o) { B.shape(o); this.toes = B.toes; for (const [d, l] of [[0, 0]]) { o.spike('dark', 'head', [779, 141, 21], [789, 104, 50], 12, 18); } for (let i = 0; i < 13; i++) { const x = 690 - i * 26, y = topAt(B.BODY, x); o.spike('dark', x > 672 ? 'neck1' : x > 625 ? 'chest' : x > 575 ? 'spine' : x > 520 ? 'hips' : x > 462 ? 'tail1' : 'tail2', [x, y + 8, 5], [x - 9, y - 9 + i * .3, 6], 6, 8); } } };
// ใบเรือกลางหลัง: แผ่นหนังมีซี่กระดูก
const sailTop = x => 164 - 104 * Math.pow(max(0, sin(PI * min(1, max(0, (x - 448) / 240)))), .72);
SPEC.spino = { ...B, name: 'สไปโนซอรัส', BODY: B.BODY.map(([x, a, b, w]) => [x, a, b - (b - a) * .05 * (x > 480 && x < 690 ? 1 : 0), w * .93]),
  shape(o) { B.shape(o); this.toes = B.toes; o.F('body', (X, y, x) => { const t = sailTop(x) + 2.2 * sin(x * .42), h = min(1, max(0, (170 - y) / 100)); return max(abs(X) - 4.6 + 2.2 * h - 1.1 * sin(x * .42) ** 2, t - y, y - 206, 446 - x, x - 690); }, 7, [568, 118, 6, 122]); } };

/* ---------- ข้อมูลในเกม ---------- */
export const KINDS = {
  horn: { n: 'เขาเหล็ก', w: 'ไทรเซอราทอปส์ดุร้าย พุ่งชนรุนแรง', S: 1.75, hp: 1700, bite: 22, run: 12.5, walk: 3.3, el: 'rock', mv: { charge: 5, gore: 3, stomp: 2, swing: 1 }, mat: ['hornM', 'เขาเหล็กหัก'], part: ['เขา', 'ขา', 'หาง'], reach: 3.0 },
  anky: { n: 'ค้อนศึก', w: 'แองไคโลซอรัสหุ้มเกราะ หางทุบพื้นแตก', S: 1.8, hp: 2100, bite: 26, run: 8.5, walk: 2.7, el: 'rock', mv: { swing: 5, club: 5, stomp: 1, charge: 1 }, mat: ['ankyM', 'เกล็ดเกราะ'], part: ['หัว', 'ขา', 'ลูกตุ้มหาง'], reach: 3.0, hard: .82 },
  stego: { n: 'หลังดาบ', w: 'สเตโกซอรัส สะบัดหนามหางใส่จากระยะไกล', S: 1.75, hp: 1900, bite: 21, run: 9, walk: 2.9, el: 'spore', mv: { swing: 4, volley: 4, stomp: 2, charge: 1 }, mat: ['stegoM', 'แผ่นหลังดาบ'], part: ['หัว', 'ขา', 'หนามหาง'], reach: 2.8 },
  carno: { n: 'เขี้ยวเหมันต์', w: 'คาร์โนทอรัสหิมะ วิ่งเร็วที่สุด เสกหนามน้ำแข็ง', S: 1.55, hp: 1800, bite: 21, run: 14, walk: 4.4, el: 'ice', mv: { charge: 5, snap: 4, club: 3, swing: 2 }, mat: ['carnoM', 'เกล็ดเหมันต์'], part: ['เขา', 'ขา', 'หาง'], reach: 3.6, head: [1.02, 1.1, .82] },
  spino: { n: 'ครีบมรณะ', w: 'สไปโนซอรัส นักล่าหนองน้ำ พ่นโคลนพิษ', S: 2.0, hp: 2600, bite: 26, run: 10.5, walk: 3.8, el: 'mud', mv: { snap: 4, volley: 4, swing: 3, charge: 2 }, mat: ['spinoM', 'ครีบมรณะ'], part: ['หัว', 'ขา', 'หาง'], reach: 3.9, head: [.82, .84, 1.26], arm: 1.5 } };

/* ---------- ปั้นและเก็บ (ใช้ตอนเตรียมไฟล์เท่านั้น) / โหลดกลับมาใช้ ---------- */
export function plateGeo(M, spec) { const U = M.U, G = {}; for (const [x, h, w, sd, bone] of spec.plates || []) { const s = new THREE.Shape(), y0 = topAt(spec.BODY, x); s.moveTo(-w * .34, 14); s.bezierCurveTo(-w * .6, -h * .1, -w * .72, -h * .42, -w * .16, -h); s.bezierCurveTo(w * .2, -h * .9, w * .62, -h * .4, w * .36, 14); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: 2.4, bevelEnabled: true, bevelThickness: 2.4, bevelSize: 2, bevelSegments: 2, curveSegments: 7 }), p = g.attributes.position, o = [], a = sd * .30; for (let i = 0; i < p.count; i++) { const X = p.getX(i), Y = p.getY(i), Zz = p.getZ(i) - 1.2, k = 1 - .5 * min(1, max(0, -Y / h)), up = -Y, lx = Zz * k; const wx = sd * 9 + lx * cos(a) + up * sin(a), wy = up * cos(a) - lx * sin(a); o.push(wx * U, (spec.y0 - y0 + wy) * U, (x - spec.x0 + X * .92 - up * .12) * U); } (G[bone] ||= []).push(...o); }
  return Object.entries(G).map(([bone, P]) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); g.setIndex(Array.from({ length: P.length / 3 }, (_, i) => i)); return { g, m: 'plate', bone }; }); }
const load = async id => { const r = await fetch(new URL(`./tex/beast-${id}.bin`, import.meta.url)); if (!r.ok) throw new Error('beast ' + id + ' ' + r.status); const u = new Uint8Array(await new Response((await r.blob()).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()), hn = new DataView(u.buffer).getUint32(0, true), H = JSON.parse(new TextDecoder().decode(u.subarray(4, 4 + hn))); let o = 4 + hn; const take = (T, n) => { const a = new T(u.buffer, o, n).slice(); o += Math.ceil(n * T.BYTES_PER_ELEMENT / 4) * 4; return a; };
  return H.map(q => { const g = new THREE.BufferGeometry(), P = take(Int16Array, q.v * 3), f = new Float32Array(P.length); for (let i = 0; i < f.length; i++) f[i] = P[i] / 4500; g.setAttribute('position', new THREE.BufferAttribute(f, 3)); g.setAttribute('normal', new THREE.BufferAttribute(take(Int8Array, q.v * 3), 3, true)); if (q.c) { g.setAttribute('color', new THREE.BufferAttribute(take(Uint8Array, q.v * 3), 3, true)); } let W = null; if (q.w) W = [take(Uint8Array, q.v * 4), take(Uint8Array, q.v * 4)]; g.setIndex(new THREE.BufferAttribute(take(q.v > 65535 ? Uint32Array : Uint16Array, q.i), 1)); return { g, m: q.m, bone: q.b, W }; }); };
const PLATE = { stego: '#7a4a34' };
// ตัวสัตว์พร้อมขยับ { group, mv, mat, M, bones }
export async function makeBeast(id) { const K = KINDS[id], M = sculpt(SPEC[id]), geos = await load(id), mat = skinMat(id), sm = (c, r) => new THREE.MeshStandardMaterial({ color: c, roughness: r, envMapIntensity: .4 }); mat.envMapIntensity = .45;
  let W = null, n = 0; const M2 = { ...M, weight: () => { const L = []; for (let c = 0; c < 4; c++) { const w = W[1][n * 4 + c]; if (w) L.push([W[0][n * 4 + c], w / 255]); } n++; return L; } };
  const bd = geos.find(q => !q.bone); W = bd.W; const mats = { clay: mat, bone: sm('#c9b48e', .55), dark: sm(id === 'carno' ? '#3a4550' : id === 'anky' ? '#8a7d62' : '#4a382c', .6), eye: sm(id === 'carno' ? '#7fd8ff' : '#d08a1c', .15), flesh: sm('#8f3f3a', .45), plate: sm(PLATE[id] || '#7a4a34', .8) };
  const R = rigged(M2, geos, mats); for (const m of R.meshes) { m.castShadow = m.material === mat || m.material === mats.plate; m.receiveShadow = m.material === mat; }
  if (K.head) R.bones.head.scale.set(...K.head); if (K.arm) for (const s of 'LR') R.bones['uarm' + s].scale.setScalar(K.arm);
  const mv = createMove(M, R), q = SPEC[id], hull = q.BODY.filter((_, i) => i % 3 === 1).map(([x, a, b, w]) => [(x - q.x0) * q.dir * M.U, (q.y0 - (a + b) / 2) * M.U, max(.2, min(w, (b - a) / 2) * M.U)]); hull.push([...[M.J.head.p[2], M.J.head.p[1]], .34]); return { group: R.group, bones: R.bones, mv, mat, M, hull, meshes: R.meshes, tris: geos.reduce((a, e) => a + e.g.index.count / 3, 0) }; }
