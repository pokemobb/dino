// ท่าทางของน้องไทรเซราทอปส์: ทุกท่าคือชุดตัวเลขเดียวกัน ผสมกันด้วยน้ำหนัก จึงต่อกันลื่นทุกคู่
import * as THREE from 'three';
import { NT, TOE_ANGLE } from './tri.js?v=1798042098';
const { sin, cos, PI, max, min, abs, exp, sqrt } = Math, V = (...a) => new THREE.Vector3(...a);
const sm = (a, b, v) => { const t = min(max((v - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };
const LEGS = [['fl', 'L', 'arm', 'fore', 'hand'], ['fr', 'R', 'arm', 'fore', 'hand'], ['hl', 'L', 'thigh', 'shin', 'foot'], ['hr', 'R', 'thigh', 'shin', 'foot']];
// by/bz ตัวขึ้นลง/หน้าหลัง, bp/br/bw เอียงก้มเงย/ตะแคง/หัน, sp สันหลัง, np/nw คอ, hp/hw/hr หัว, jaw ปาก, lid ตา, tx/tw/tc หาง(ยก/ส่าย/ม้วน), ขา x y z p=งุ้มเท้า
const ZERO = { by: 0, bz: 0, bx: 0, bp: 0, br: 0, bw: 0, sp: 0, sw: 0, np: 0, nw: 0, hp: 0, hw: 0, hr: 0, jaw: .85, lid: 1, tx: 0, tw: 0, tc: 0, breath: 1, gx: 0, gy: 0, pupil: .55, speed: 0, smile: .4, st: 0, flare: 0, brow: 0, nose: 0, tng: 0, gulp: 0, toes: 0, mt: 0, ms: 0, wk: 0, blush: 0, tout: 0 };
for (const [l] of LEGS) for (const k of 'xyzp') ZERO[l + k] = 0;
const KEYS = Object.keys(ZERO);

// ก้าวขา: ph 0..1, st = ช่วงเท้าแตะพื้น, A = ครึ่งช่วงก้าว, H = ยกสูง
// เท้าลอกส้นก่อนยก ปลายนิ้วแตะพื้นท้ายสุด แล้วเชิดปลายเท้าก่อนวางส้น
// ความเร็วเท้าตอนยกกับตอนแตะพื้นต่อกันพอดี (เส้นโค้งเฮอร์ไมต์) จึงไม่มีจังหวะสะดุด
function step(o, l, ph, st, A, H, roll = .42) {
  ph -= Math.floor(ph); const z = l + 'z', p = l + 'p'; if (ph < st) { const u = ph / st; o[z] += A * (1 - 2 * u); o[p] += roll * sm(.55, 1, u) - .1 * sm(.16, 0, u); return; }
  const q = (ph - st) / (1 - st), m = -2 * A * (1 - st) / st, q2 = q * q, q3 = q2 * q; o[z] += -A * (2 * q3 - 3 * q2 + 1) + m * (q3 - 2 * q2 + q) + A * (3 * q2 - 2 * q3) + m * (q3 - q2);
  const u = q; o[l + 'y'] += H * 16 * u * u * (1 - u) ** 2 * (1.25 - .5 * u); o[p] += roll * (1 - sm(0, .75, q)) + .3 * sin(PI * q) ** 2 * (1 - q) - .1 * sm(.55, 1, q);
}
// พายน้ำหนึ่งรอบ: ยื่นไปหน้า -> กางออกข้าง -> กวาดไปหลัง -> หุบกลับ (ช่วงกวาดเร็วกว่าช่วงหุบ) off = ขาซ้ายขวาเหลื่อมกันกี่รอบ
function stroke(o, f, off, F, H, lag = 1.6) {
  for (const [l, , a] of LEGS) { const s = l[1] === 'l' ? 1 : -1, c = a === 'arm' ? F : H, u = f - (a === 'arm' ? 0 : lag) - (s < 0 ? off * 2 * PI : 0), g = u - .38 * sin(u) * 1 + .12 * sin(2 * u), out = sin(g); o[l + 'x'] = s * (c.out + c.wide * out); o[l + 'z'] = c.z + c.reach * cos(g); o[l + 'y'] = c.y + c.lift * sin(g + .5); o[l + 'p'] = .55 - .55 * cos(g + .5); }
}
const zero = o => { for (const l of ['fl', 'fr', 'hl', 'hr']) o[l + 'x'] = o[l + 'y'] = o[l + 'z'] = o[l + 'p'] = 0; return o; };
const P = {
  stand: t => ({ flare: .08 * sin(t * .7), sw: .05 * sin(t * .53), toes: .1 * max(0, sin(t * .8)) ** 6, tw: .16 * sin(t * 1.1), hw: .1 * sin(t * .53), hp: .03 * sin(t * .9), hr: .05 * sin(t * .41) }),
  // เดิน: หลังซ้าย หน้าซ้าย หลังขวา หน้าขวา ห่างกันหนึ่งในสี่รอบ ตัวถ่ายน้ำหนักไปขาที่ยืน
  walk: t => { const f = t * .82, a = f * 2 * PI, A = .25, st = .66, o = zero({ by: -.1 + .012 * cos(a * 2 + .6), bx: .028 * sin(a - .5), br: .028 * sin(a - .5), bw: .035 * cos(a), bp: .01 * sin(a * 2), sw: -.07 * cos(a - .5), st: -.05 * sin(a - .9), np: .05, hp: .03 + .03 * sin(a * 2 + 1.4), hw: .05 * sin(a * .5), tw: .26 * sin(a - .8), speed: 2 * A * .82 / st }); step(o, 'hl', f, st, A, .13); step(o, 'fl', f + .75, st, A, .15); step(o, 'hr', f + .5, st, A, .13); step(o, 'fr', f + .25, st, A, .15); return o; },
  // วิ่ง: ขาหลังถีบเกือบพร้อมกัน ขาหน้ารับ หลังงอเหยียดตามรอบ
  chase: t => { const f = t * 1.75, a = f * 2 * PI, A = .27, st = .44, o = zero({ by: -.12 + .03 * sin(a * 1 - 2.2), bz: .02 * cos(a), bp: .045 * sin(a + .4), sp: .09 * sin(a - .9), np: -.06 - .04 * sin(a + .1), hp: .05 - .05 * sin(a - .5), jaw: 1, tx: -.3 + .1 * sin(a - 1), tw: .08 * sin(a * .5), flare: -.25, nose: .6, speed: 2 * A * 1.75 / st }); step(o, 'hl', f, st, A, .2, .5); step(o, 'hr', f + .88, st, A, .2, .5); step(o, 'fr', f + .5, st, A, .22, .5); step(o, 'fl', f + .38, st, A, .22, .5); return o; },
  prance: t => { const q = .5 - .5 * cos(t * 2.4), r = .5 + .5 * cos(t * 2.4); return { st: .1 * cos(t * 2.4), sw: .08 * cos(t * 2.4), flare: .3, brow: .5, by: -.06, bp: -.1, br: .05 * cos(t * 2.4), np: -.08, hr: .1 * cos(t * 2.4), hw: .25 * cos(t * 2.4), jaw: 1, fry: .42 * q, frz: .3 * q, frp: .5 * q, fly: .42 * r, flz: .3 * r, flp: .5 * r, tw: .35 * sin(t * 4.8) }; },
  rear: t => ({ sp: -.3, flare: .5, brow: .6, toes: .6, bp: -.5 + .03 * sin(t * 2), by: -.02, bz: -.1, np: .34, hp: .2 + .05 * sin(t * 2.2), jaw: 1, frx: -.02, fry: .8 + .1 * sin(t * 5), frz: .32, frp: .5, flx: .02, fly: .68 + .1 * sin(t * 5 + 2), flz: .38, flp: .6, tx: .32, tw: .15 * sin(t * 2), hlz: .12, hrz: .12 }),
  celebrate: t => { const b = abs(sin(t * 4)); return { bp: -.72, by: -.03 + .05 * b, bz: -.12, sp: -.46, st: .1 * sin(t * 4), flare: .5, brow: .7, toes: 1, np: .7, hp: .42, hr: .14 * sin(t * 4), hw: .12 * sin(t * 2), jaw: 1.12, flx: .62, fly: 2.55 + .1 * b, flz: -.12, flp: -1.5, frx: -.62, fry: 2.55 + .1 * b, frz: -.12, frp: -1.5, tx: .95, tw: .25 * sin(t * 4), hlx: .1, hrx: -.1, hlz: .12, hrz: .12, smile: 1 }; },
  // เล็มหญ้า: ก้มงับ กระตุกให้ขาด แล้วเงยขึ้นนิดหนึ่งบดเคี้ยวซ้ายขวา
  eat: t => { const c = t % 4.4, up = sm(1.5, 2.1, c) * (1 - sm(3.7, 4.35, c)), d = 1 - up, rip = sm(1.0, 1.12, c) * (1 - sm(1.4, 1.62, c)), m = sin(t * 8.5); return { sp: .1 + .03 * d, gulp: up * max(0, sin((c - 3) * 5)) ** 3 * (c > 3 ? 1 : 0), tng: .3 * d * sin(t * 7), nose: .3 + .4 * d, by: -.07 - .03 * d, bp: .13 + .06 * d, np: .16 + .2 * d - .06 * rip, hp: .02 + .06 * d + .03 * d * (1 - rip) * sin(t * 9) - .1 * rip, hw: .16 * rip * sin(t * 20) + .05 * up * sin(t * 4.25), hr: .05 * up * sin(t * 4.25) + .06 * rip * sin(t * 20), jaw: d * (1 - rip) * (.5 + .45 * (.5 + .5 * sin(t * 9))) + rip * .12 + up * (.32 + .2 * m), lid: 1 - .25 * d, smile: .4 + .3 * up, tw: .3 * sin(t * 1.4), flz: .1, frz: -.12, gy: -.25 * d }; },
  drink: t => ({ sp: .12, gulp: .5 + .5 * sin(t * 5), tng: .5 + .5 * sin(t * 5), by: -.1, bp: .2, np: .22, hp: .04 + .02 * sin(t * 5), jaw: .3 + .22 * (.5 + .5 * sin(t * 5)), lid: .3, tw: .14 * sin(t), flx: .06, frx: -.06, flz: .1, frz: .1 }),
  sniff: t => ({ sp: .1, sw: .1 * sin(t * .9), nose: .5 + .5 * sin(t * 11), brow: .3 * sin(t * 1.3), by: -.06, bp: .14, np: .37, hp: .06 + .025 * sin(t * 11), hw: .26 * sin(t * .9), nw: .12 * sin(t * .9), jaw: .25, tw: .2 * sin(t * 1.7), frz: .16, flz: -.08, gy: -.3 }),
  scared: t => ({ sp: -.05, flare: .9, brow: 1, toes: 1, nose: .6, by: -.1, bz: -.16, bp: -.08, br: .014 * sin(t * 31), np: -.12, hp: .02, nw: .1, hw: .28 + .012 * sin(t * 37), hr: .06, jaw: 1.1, pupil: .34, fly: .5 + .02 * sin(t * 29), flz: .24, flx: .2, flp: -.5, frz: -.1, tx: .2, tc: .25, lid: 1.1, smile: 0 }),
  climb: t => ({ sp: -.36, flare: -.2, brow: .4, toes: .3 * sin(t * 3), bp: -.58, by: 0, bz: -.12, np: .06, hp: -.14 + .05 * sin(t * 3), hw: .08 * sin(t * 1.5), jaw: .95, flx: -.12, fly: 1.65 + .07 * sin(t * 3), flz: .86, flp: -.9, frx: .12, fry: 1.65 + .07 * sin(t * 3 + PI), frz: .86, frp: -.9, tx: .45, tw: .2 * sin(t * 2), hlz: .1, hrz: -.06 }),
  dive: t => { const q = sin(t * 2.6); return { sp: -.14, flare: -.4, toes: .5, by: .5 + .16 * q, bp: .2 + .12 * cos(t * 2.6), np: -.12, hp: -.1, jaw: .95, flz: .52, fly: .52 + .18 * q, flp: .5, frz: .4, fry: .46 + .18 * q, frp: .5, hlz: -.62, hly: .86 + .16 * q, hlp: 1.3, hrz: -.7, hry: .78 + .16 * q, hrp: 1.3, tx: -.5, speed: 1.6 }; },
  // ว่ายผิวน้ำ: กางขาออกข้าง พุ้ยน้ำสลับกัน
  swim: t => { const f = t * 3; const o = { sw: .1 * sin(f - 1), st: .06 * sin(f), nose: .4, toes: 1, by: -.5 + .035 * sin(f * 2), bp: -.1 + .03 * sin(f * 2 + 1), br: .05 * sin(f), np: -.22, hp: .1, jaw: .8, tx: -.42, tw: .35 * sin(f - 1.4), speed: .7 }; stroke(o, f, .5, { out: .4, wide: .2, z: .04, reach: .3, y: .26, lift: .16 }, { out: .32, wide: .16, z: -.16, reach: .24, y: .2, lift: .12 }); return o; },
  // ว่ายใต้น้ำ: ตัวลอย กางแขนขากว้าง กวาดน้ำออกข้างแล้วถีบไปข้างหลัง ตัวกับหางเป็นคลื่นตาม
  paddle: t => { const f = t * 2.7, o = { by: .9 + .05 * sin(f - 2.2), bz: .05 * sin(f - 2.6), bp: -.04 + .07 * sin(f - 1.2), br: .05 * sin(f * .5), sp: -.08 + .09 * sin(f - 2), sw: .07 * sin(f * .5), np: -.16 + .06 * sin(f - 2.6), hp: .06 - .06 * sin(f - 2.9), hw: .08 * sin(f * .37), jaw: .85, nose: .3, toes: .5 + .5 * sin(f), flare: -.1 - .12 * sin(f - 2), tx: -.12 + .26 * sin(f - 3), tw: .3 * sin(f * .5 - 1), breath: .6, speed: .7 }; stroke(o, f, .07, { out: .5, wide: .34, z: .12, reach: .5, y: 1.42, lift: .26 }, { out: .36, wide: .3, z: -.42, reach: .42, y: 1.3, lift: .2 }, 2.4); return o; },
  // คำราม: สูดลม เงยหน้า อ้าปากสุด สั่นขากรรไกร แล้วผ่อน
  roar: t => { const k = t % 3.6, a = sm(.25, .6, k) * (1 - sm(2.5, 3.1, k)), i = sm(0, .25, k) * (1 - sm(.25, .5, k)), s = a * sin(t * 42); return { bp: -.05 - .14 * a, by: -.04 - .03 * i - .1 * a, np: .06 - .34 * a + .1 * i + .008 * s, hp: .1 - .5 * a + .01 * s, sp: -.08 * a, hw: .1 * a * sin(t * 2), jaw: .5 + 2.35 * a + .06 * s, lid: 1 - .3 * a, mt: -.6 * a, brow: -.8 * a, flare: 1 * a + .06 * s, nose: 1, tng: 1.1 * a + .15 * s, gulp: .5 * a, fry: .16 * a, frz: .2 * a, frp: .3 * a, flz: .05, tx: .15 * a, tw: .1 * sin(t * 3), toes: .6 * a, breath: 1 + 2 * i, smile: 0 }; },
  bellow: t => { const s = .008 * sin(t * 24); return { bp: -.2, by: -.13, np: -.42 + s, hp: -.42 + s, sp: -.1, flare: .3 + s * 6, brow: .3, nose: .7, tng: .4 + s * 12, jaw: 2.1 + .35 * sin(t * 2.4), lid: .9, flz: .08, frz: -.06, tx: .12, tw: .12 * sin(t * 2), smile: 0 }; },
  sit: t => ({ sp: .22, flare: .1, toes: .3 * max(0, sin(t * 1.1)) ** 4, bp: -.5, by: -.42, bz: -.05, np: .24, hp: .2 + .02 * sin(t * 1.3), hw: .16 * sin(t * .6), jaw: .95, hlx: .16, hlz: .42, hrx: -.16, hrz: .42, flz: -.14, frz: -.14, tx: -.12, tc: .5, tw: .1 * sin(t * 1.4), smile: .8 }),
  // นอนหงาย (buddy.js พลิกทั้งตัวให้): ขาชี้ฟ้าหุบหลวม ๆ กระตุกเบา ๆ เหมือนฝัน
  back: t => { const d = sm(.62, .8, sin(t * .43)), k = d * sin(t * 9); return { sw: .1 * sin(t * .5), sp: .05, by: -.1, np: .64, hp: .12, nw: .12, hw: .16, hr: .06 * sin(t * .6), jaw: .42 + .06 * sin(t * 1.5), lid: -.05, smile: .8, flare: -.4, brow: -.1, tng: .4, breath: 2.6, tx: .5, tw: .1 * sin(t * .7) + .12 * k, toes: .25 + .3 * d,
    flx: -.02, fly: .34 + .05 * sin(t * 1.5) + .06 * k, flz: .06, flp: .9, frx: .02, fry: .3 + .05 * sin(t * 1.5 + .6) - .06 * k, frz: -.02, frp: .8, hlx: .1, hly: .26 + .04 * sin(t * 1.5 + 1) - .05 * k, hlz: .1, hlp: .7, hrx: -.1, hry: .32 + .04 * sin(t * 1.5 + 2) + .05 * k, hrz: .02, hrp: .8 }; },
  sleep: t => ({ sw: -.32, sp: .1, flare: -.35, brow: -.2, toes: .2 * max(0, sin(t * .7)) ** 8, by: -.5, bp: .1, br: .03, np: -.16, hp: .0, nw: -.16, hw: -.2, hr: -.1, jaw: .3, lid: -.05, hlx: .22, hlz: .34, hrx: -.22, hrz: .34, flx: .04, flz: .42, frx: -.04, frz: .42, fly: 0, tx: -.3, tc: -.95, breath: 2.6, smile: .6 }),
  scratch: t => { const k = sin(t * 17); return { bp: -.46, by: -.42, br: .1, sp: .2, sw: -.16, st: .1, toes: k, flare: .15, brow: -.2, bz: -.05, np: .22, nw: .1, hp: .24, hr: .26 + .02 * k, hw: .1, jaw: .95, lid: .75, hrx: -.24, hry: 1.1 + .07 * k, hrz: 1.05 + .06 * k, hrp: -.6, hlx: .14, hlz: .4, flx: .04, flz: -.12, frz: -.14, frx: .06, tc: .7, tx: -.12, smile: .8 }; },
  play: t => { const q = max(0, sin(t * 2.2)); return { sw: .1 * sin(t * 2.2), flare: .3, brow: .5, st: .05 * sin(t * 3), by: -.05, bp: .1, np: .2 - .1 * q, hp: .08 + .08 * sin(t * 2.2), jaw: .95, frz: .12 + .22 * q, fry: .26 * q, frp: .4 * q, tw: .5 * sin(t * 6), hw: .1 * sin(t * 2.2), smile: 1, gy: -.2 }; },
  push: t => { const o = { by: -.13, bp: .17, bz: .1, np: .1, hp: .02 + .02 * sin(t * 6), jaw: .35, tw: .12 * sin(t * 2), lid: .8, speed: .3 }, f = t * .5; for (const l of ['fl', 'fr', 'hl', 'hr']) o[l + 'y'] = o[l + 'z'] = o[l + 'p'] = 0; for (const [l, a] of [['hl', 0], ['fl', .75], ['hr', .5], ['fr', .25]]) step(o, l, f + a, .75, .22, .13); for (const l of ['hl', 'hr']) o[l + 'z'] -= .14; return o; },
  carry: t => { const o = P.walk(t); o.np = -.02; o.hp = .02 + .02 * sin(t * PI * 3); o.jaw = .42; o.smile = .2; o.tng = -.6; return o; },
  dig: t => { const f = t * 9, a = sin(f), b = cos(f); return { by: -.12, bp: .2, np: .16, hp: .06 + .03 * a, jaw: .7, flz: .2 + .24 * a, fly: .1 + .1 * b, flp: .5, frz: .2 - .24 * a, fry: .1 - .1 * b, frp: .5, tw: .3 * sin(t * 5), br: .03 * a, st: .1 * a, sw: .07 * a, toes: -.5 + .5 * b, nose: .5, hlx: .06, hrx: -.06, gy: -.2 }; },
  alert: t => { const k = t % 4, a = sm(0, .25, k) - sm(1.9, 2.2, k); return { flare: .55, brow: .9, nose: .5, sw: .1 * a - .05, by: -.05, bp: -.07, np: -.2, hp: .04, hw: .5 * a - .22, hr: .05, jaw: .5, lid: 1.12, pupil: .46, tx: -.25, tw: .05 * sin(t * 2), gx: .1 * a, smile: 0 }; },
};
// สีหน้า: แต่ละหน้าคือค่าของ ตา เปลือกตา คิ้ว จมูก แก้ม ปาก ลิ้น และการเอียงหัว (ah/aw/ar บวกเพิ่มจากท่า)
const F = {
  smile: t => ({ jaw: .5 + .06 * sin(t * 2), smile: 1, lid: .95, ms: .45, brow: .3, blush: .35, ar: .06 * sin(t * 1.3) }),
  laugh: t => { const k = abs(sin(t * 7)); return { jaw: .8 + .4 * k, smile: 1.3, lid: .42, ms: 1, brow: .7, blush: .8, tng: .4 * k, nose: .4, ah: -.1 + .06 * k, ar: .07 * sin(t * 3.5) }; },
  wow: t => ({ jaw: 1.2, smile: -.2, lid: 1.2, pupil: .36, brow: 1.3, nose: .6, flare: .8, ah: -.08, gy: .1 }),
  love: t => ({ jaw: .35, smile: 1.1, lid: .85, ms: .7, pupil: .74, brow: .8, blush: 1, mt: .25, ar: .2 * sin(t * 1.6), ah: -.04 }),
  wink: t => ({ jaw: .75, smile: 1.2, lid: .95, ms: .4, wk: sm(.25, .5, t % 2.4) - sm(1.1, 1.35, t % 2.4), brow: .5, blush: .5, ar: .2 }),
  silly: t => ({ jaw: .85, smile: 1, lid: .8, ms: .3, tout: 1, tng: -.4 + .7 * sin(t * 6), brow: .6 * sin(t * 3), blush: .5, ar: -.24, gx: .25 * sin(t * 3) }),
  curious: t => ({ jaw: .15, smile: .2, lid: 1.1, brow: 1, nose: .6 * abs(sin(t * 5)), ar: .3 * sin(t * .9), gx: .3 * sin(t * .9), pupil: .62, flare: .3 }),
  angry: t => ({ jaw: .25 + .06 * sin(t * 13), smile: -1, lid: .55, mt: -1, brow: -1.4, nose: 1.2 + .3 * sin(t * 5), pupil: .42, flare: .9, ah: .14, gy: -.05 }),
  sad: t => ({ jaw: .08, smile: -1.2, lid: .62, mt: 1, brow: .5, pupil: .68, flare: -.6, ah: .2, ar: .08, gy: -.3, aw: .1 * sin(t * .8) }),
  sleepy: t => { const y = sm(1.6, 2.4, t % 6) - sm(3.6, 4.3, t % 6); return { jaw: .1 + 1.35 * y, smile: -.1 * y, lid: .34 + .08 * sin(t * 1.4) - .4 * y, brow: -.3 + .9 * y, tng: .6 * y, ah: .1 + .05 * sin(t * 1.4) - .26 * y, flare: -.4, blush: .2 }; },
  shy: t => ({ jaw: .12, smile: .8, lid: .66, ms: .5, mt: .5, blush: 1.2, brow: .3, ah: .16, aw: .24, gx: -.35, gy: -.15, ar: .12 + .04 * sin(t * 2) }),
  grumpy: t => ({ jaw: .03, smile: -.8, lid: .7, mt: -.6, brow: -.8, nose: .8 * max(0, sin(t * 3)), aw: -.22, gx: .3, ah: -.03 }),
};
const AF = { ah: 0, aw: 0, ar: 0 }, FACEKEYS = ['jaw', 'smile', 'lid', 'ms', 'mt', 'brow', 'nose', 'pupil', 'blush', 'tng', 'tout', 'wk', 'flare', 'gx', 'gy'];
export const FACES = [['auto', 'ตามท่า'], ['smile', 'ยิ้ม'], ['laugh', 'หัวเราะ'], ['wow', 'ตื่นเต้น'], ['love', 'หลงรัก'], ['wink', 'ขยิบตา'], ['silly', 'แลบลิ้น'], ['curious', 'สงสัย'], ['angry', 'โกรธ'], ['sad', 'เศร้า'], ['sleepy', 'ง่วง หาว'], ['shy', 'เขิน'], ['grumpy', 'งอน']];
// หน้าประจำท่า: มีหลายหน้า = สลับเองไปเรื่อย ๆ, null = ใช้ปากกับตาของท่านั้น
const MOOD = { stand: ['smile', 'curious', 'laugh', 'wink', 'love', 'silly', 'sleepy'], walk: ['smile', 'curious', 'laugh'], chase: ['laugh', 'wow'], prance: ['laugh', 'smile'], rear: ['wow', 'laugh'], celebrate: ['laugh'], sit: ['smile', 'love', 'wink', 'shy', 'silly'], play: ['laugh', 'wow', 'smile'], dive: ['wow', 'laugh'], climb: ['wow', 'curious'], swim: ['smile', 'laugh'], paddle: ['smile', 'laugh', 'wow'], scratch: ['silly', 'love'], alert: ['curious', 'grumpy'], roar: [null], push: ['grumpy'], dig: ['curious', 'smile'] };
export const POSES = [['stand', 'ยืนหายใจ'], ['walk', 'เดิน'], ['chase', 'วิ่งไล่'], ['prance', 'ย่ำเท้า'], ['rear', 'ยกสองขา'], ['celebrate', 'ดีใจ'], ['eat', 'กินหญ้า'], ['drink', 'กินน้ำ'], ['sniff', 'ดมกลิ่น'], ['scared', 'ตกใจ'], ['climb', 'เกาะต้นไม้'], ['dive', 'กระโจน'], ['swim', 'ว่ายน้ำ'], ['roar', 'คำราม'], ['bellow', 'ร้องเรียก'], ['sit', 'นั่ง'], ['sleep', 'นอนหลับ'], ['scratch', 'เกาตัว'], ['play', 'เล่นบอล'], ['push', 'ดันหิน'], ['carry', 'คาบไม้'], ['dig', 'ขุดดิน'], ['alert', 'ระวังตัว']];

export function createMover(x) {
  let face = 'auto', cur = null, fi = 0, fT = 1.2; const fw = Object.fromEntries(Object.keys(F).map(k => [k, 0])), fu = { ...fw }, fc = { ...fw }; const w = Object.fromEntries(Object.keys(P).map(k => [k, 0])), clock = { ...w }, u = { ...w }, out = { ...ZERO }, B = x.bones, R = x.rest; w.stand = u.stand = 1; let now = 'stand', T = 0, blinkAt = 2;
  const SP = ['spine1', 'spine2', 'spine3', 'spine4', 'spine5', 'chest'], SW = [.16, .18, .18, .18, .16, .14], NK = ['neck1', 'neck2', 'neck3'], lag = { n: [0, 0, 0], w: [0, 0, 0], tw: Array(NT + 1).fill(0), tx: Array(NT + 1).fill(0), px: 0, py: 0, fx: 0, fy: 0, low: 0, l1: 0, dip: 0, d1: 0 };
  const tl = Array.from({ length: NT }, (_, i) => { const a = R['tail' + (i + 1)], e = i < NT - 1 ? R['tail' + (i + 2)] : [0, .56, -2.54], v = V(e[0] - a[0], e[1] - a[1], e[2] - a[2]), q = (i + 1) / NT; return { v, L: v.length(), lo: .42 * (1 - q) ** 1.05 + .035 }; });
  const q0 = new THREE.Quaternion(), W = {}; const legs = LEGS.map(([l, S, a, b, c]) => { const h = V(...R[a + S]), k = V(...R[b + S]), f = V(...R[c + S]), d = f.clone().sub(h), pole = k.clone().sub(h); pole.addScaledVector(d, -pole.dot(d) / d.lengthSq()).normalize(); return { l, s: S === 'L' ? 1 : -1, cl: (a === 'arm' ? 'clav' : 'haunch') + S, a: a + S, b: b + S, c: c + S, h, k, f, pole, up: k.clone().sub(h), lo: f.clone().sub(k), L1: k.distanceTo(h), L2: f.distanceTo(k), n: d.clone().cross(pole).normalize() }; });
  const basis = (dir, n) => { const a = dir.clone().normalize(), c = n.clone().addScaledVector(a, -n.dot(a)).normalize(); return new THREE.Matrix4().makeBasis(a, c, a.clone().cross(c)); };
  for (const g of legs) { g.iu = basis(g.up, g.n).invert(); g.il = basis(g.lo, g.n).invert(); }
  const turn = (dir, n, inv) => new THREE.Quaternion().setFromRotationMatrix(basis(dir, n).multiply(inv));
  // ตำแหน่ง/ทิศของกระดูกเทียบกับตัวกลุ่ม
  const chain = n => { const b = B[n], p = b.parent && b.parent.isBone ? chain(b.parent.name) : null; return W[n] = p ? { p: b.position.clone().applyQuaternion(p.q).add(p.p), q: p.q.clone().multiply(b.quaternion) } : { p: b.position.clone(), q: b.quaternion.clone() }; };
  const ext = { nw: 0, hw: 0, sw: 0, br: 0, tw: 0, jaw: 0 };
  return {
    ext, rate: 1, w, clock, out, poses: P, fw, faces: F, get now() { return now; }, get face() { return face === 'auto' ? cur : face; }, setFace(n) { face = n; if (F[n]) fc[n] = 0; else fT = 0; }, jumpFace(n) { face = n; for (const k in fw) fw[k] = fu[k] = +(k === n); }, to(n) { if (n !== now) { if (w[n] < .02) clock[n] = 0; fi = 0; fT = .15; } now = n; }, jump(n) { for (const k in w) w[k] = u[k] = +(k === n); now = n; },
    update(dt) {
      T += dt; dt = min(dt, .05); let s = 0; const e = 1 - exp(-dt * 7.5);
      for (const k in w) { u[k] += ((k === now) - u[k]) * e; w[k] += (u[k] - w[k]) * e; if (w[k] < 5e-4 && k !== now && u[k] < 5e-4) w[k] = u[k] = 0; s += w[k]; }
      for (const k of KEYS) out[k] = 0; for (const k in w) if (w[k]) { clock[k] += dt * (k === 'walk' || k === 'chase' || k === 'swim' || k === 'paddle' ? this.rate : 1); const o = P[k](clock[k]), f = w[k] / s; for (const j of KEYS) out[j] += f * (o[j] ?? ZERO[j]); }
      // ผสมสีหน้าทับท่า
      { fT -= dt; if (fT <= 0) { const m = MOOD[now]; cur = m ? m[fi++ % m.length] : null; if (cur && fw[cur] < .02) fc[cur] = 0; fT = cur === 'sleepy' ? 5 : 2.4 + Math.random() * 1.6; }
        const pick = face === 'auto' ? cur : face, e3 = 1 - exp(-dt * 11); let tot = 0; for (const k in fw) { fu[k] += ((k === pick) - fu[k]) * e3; fw[k] += (fu[k] - fw[k]) * e3; tot += fw[k]; }
        AF.ah = AF.aw = AF.ar = 0; if (tot > .001) { const n = max(1, tot), mix = Object.fromEntries(FACEKEYS.map(k => [k, out[k] * (1 - min(tot, 1))])); for (const k in fw) if (fw[k] > .001) { fc[k] += dt; const q = F[k](fc[k]), f = fw[k] / n; for (const j of FACEKEYS) mix[j] += f * (q[j] ?? ZERO[j]); for (const j in AF) AF[j] += f * (q[j] || 0); } { let own = 0; for (const k of ['roar', 'bellow', 'eat', 'drink', 'carry']) own += w[k] / s; for (const j of ['jaw', 'tng', 'tout', 'smile']) mix[j] += (out[j] - mix[j]) * own; } for (const j of FACEKEYS) out[j] = mix[j]; } }
      out.hp += AF.ah; out.hw += AF.aw; out.hr += AF.ar; for (const k in ext) out[k] += ext[k];
      const o = out, br = sin(T * (o.breath > 1.5 ? 1.5 : 2.3)) * .012 * o.breath; x.resetPose();
      // เท้าต้องไม่จมพื้น และตัวยกหลบตอนย่อ
      B.hips.position.set(o.bx, R.hips[1] + o.by + br * .25, R.hips[2] + o.bz); B.hips.rotation.set(o.bp, o.bw, o.br, 'YXZ'); SP.forEach((k, i) => B[k].rotation.set(o.sp * SW[i], o.sw * 2 * SW[i], o.st * SW[i], 'YXZ')); B.belly.scale.set(1 + br * 1.5, 1 + br * 1.8, 1 + br * .6); for (const S of 'LR') B['rib' + S].scale.set(1 + br * 2.4, 1 + br, 1 + br); B.throat.scale.setScalar(1 + br * 1.2 + o.gulp * .1); B.throat.position.z += .04 * o.gulp;
      // เท้าที่ยืนต้องติดพื้น: ถ้าสะโพกสูงเกินระยะขา ให้ย่อตัวลง
{ const base = B.hips.position.y, rx = B.hips.rotation.x; let L = 0, Dp = 0; for (let it = 0; it < 3; it++) { let low = 0, dip = 0; for (const g of legs) { const l = g.l, c = chain(g.a), h = Math.hypot(g.f.x + o[l + 'x'] - c.p.x, g.f.z + o[l + 'z'] - c.p.z), v = sqrt(max(.04, ((g.L1 + g.L2) * .975) ** 2 - h * h)), over = (c.p.y - (g.f.y + max(o[l + 'y'], 0)) - v) * (1 - sm(.05, .3, o[l + 'y'])); if (l[0] === 'h') low = max(low, over); else dip = max(dip, over); } L += low; Dp += max(0, dip - low) / 1.2; B.hips.position.y = base - L; B.hips.rotation.x = rx + Dp; }
        const f = 1 - exp(-dt * 14); lag.l1 += (L - lag.l1) * f; lag.low += (lag.l1 - lag.low) * f; lag.d1 += (Dp - lag.d1) * f; lag.dip += (lag.d1 - lag.dip) * f; B.hips.position.y = base - lag.low; B.hips.rotation.x = rx + lag.dip; }
      // คอ 3 ข้อ แล้วค่อยถึงหัว ข้อหลังตามข้อหน้าเล็กน้อย
      NK.forEach((k, i) => { const f = 1 - exp(-dt * (22 - i * 4)); lag.n[i] += (o.np - lag.n[i]) * f; lag.w[i] += (o.nw + o.hw * .35 - lag.w[i]) * f; B[k].rotation.set((lag.n[i] - br * .8) / 3, lag.w[i] / 3, o.hr * .1, 'YXZ'); });
      B.head.rotation.set(o.hp + br * .6, o.hw * .65, o.hr * .7, 'YXZ');
      // แผงคอกางหุบ และสะบัดตามหัว
      { const vx = (o.hp + o.np - lag.px) / max(dt, .004), vy = (o.hw - lag.py) / max(dt, .004); lag.px = o.hp + o.np; lag.py = o.hw; const e2 = 1 - exp(-dt * 9), c = v => min(max(v, -2.5), 2.5); lag.vx = (lag.vx || 0) + (c(vx) * .05 - (lag.vx || 0)) * e2; lag.vy = (lag.vy || 0) + (c(vy) * .05 - (lag.vy || 0)) * e2; lag.fx += (lag.vx - lag.fx) * e2; lag.fy += (lag.vy - lag.fy) * e2; const f = o.flare; B.frill.rotation.set(-f * .06 - lag.fx, -lag.fy * .5, 0); B.frillT.rotation.set(-f * .1 - lag.fx, 0, -lag.fy * .4); B.frillL.rotation.set(0, -f * .16 - lag.fy + br, 0); B.frillR.rotation.set(0, f * .16 - lag.fy - br, 0); }
      for (const [S, d] of [['L', 1], ['R', -1]]) { B['brow' + S].position.y += .036 * o.brow; B['brow' + S].rotation.z = d * (.12 * o.brow - .35 * o.mt); B['nose' + S].scale.setScalar(1 + .22 * o.nose + br); B['cheek' + S].scale.setScalar(1 + .05 * max(o.smile, 0) + .04 * o.gulp); B['cheek' + S].position.y += .025 * o.smile; }
      B.tongue1.position.z += .17 * o.tout; B.tongue1.position.y += .015 * o.tout; B.tongue1.rotation.x = -.05 * o.tng; B.tongue2.rotation.x = -.16 * o.tng; B.tongue3.rotation.x = -.3 * o.tng;
      // หาง 14 ข้อ: แรงเหวี่ยงไหลจากโคนไปปลาย
      { let a = o.tw, u = o.tx; const f = 1 - exp(-dt * 26); for (let i = 1; i <= NT; i++) { const q = i / NT; lag.tw[i] += (a - lag.tw[i]) * f; lag.tx[i] += (u - lag.tx[i]) * f; a = lag.tw[i]; u = lag.tx[i]; B['tail' + i].rotation.set(u * (q < .3 ? .17 : .075), o.tc * .15 + a * (.05 + .13 * q), a * .02); } }
      // หางไม่จมพื้น: ข้อไหนจะต่ำกว่าพื้นให้งอนขึ้นอย่างนุ่มนวล
      for (let i = 1, c = chain('hips'), up = 0; i <= NT; i++) { const b = B['tail' + i], p = b.position.clone().applyQuaternion(c.q).add(c.p), q = c.q.clone().multiply(b.quaternion), g = tl[i - 1], y = p.y + g.v.clone().applyQuaternion(q).y, k = .03, z = (y - g.lo) / k, want = z > 20 ? y : g.lo + k * Math.log(1 + exp(z)); const li = min(.7, (want - y) / g.L * 1.1), dn = min(up, max(0, (want - p.y) / g.L - .12) * .8); up += li - dn; b.rotation.x += li - dn;   // แตะพื้นแล้วทอดราบ ไม่งอนขึ้น
        c = { p, q: c.q.clone().multiply(b.quaternion) }; }
      // สะบักกับสะโพกขยับตามก้าว
      for (const g of legs) { const l = g.l, q = B[g.cl], z = min(max(o[l + 'z'], -.5), .8), y = min(o[l + 'y'], 1.2); q.rotation.set(-z * .28 - y * .1, 0, g.s * y * .06); q.position.y += .035 * min(y, 1) - .01 * abs(z); q.position.z += z * .06; }
      for (const g of legs) {
        const par = chain(B[g.a].parent.name), H = B[g.a].position.clone().applyQuaternion(par.q).add(par.p), l = g.l, t = g.f.clone().add(V(o[l + 'x'], max(o[l + 'y'], 0) + sin(max(o[l + 'p'], 0) ** 2 / (max(o[l + 'p'], 0) + .06)) * .15, o[l + 'z'])), d = t.clone().sub(H), L = g.L1 + g.L2, r0 = max(d.length(), .22), s0 = L * .975, D = r0 < s0 ? r0 : s0 + L * .023 * (1 - exp(-(r0 - s0) / (L * .023))); d.normalize();
        const pole = g.pole.clone().applyQuaternion(par.q); if (d.dot(pole) > .8) pole.add(V(0, l[0] === 'f' ? -1 : 1, 0)); pole.addScaledVector(d, -pole.dot(d)).normalize();
        const c = (g.L1 ** 2 + D * D - g.L2 ** 2) / (2 * g.L1 * D), K = H.clone().addScaledVector(d, g.L1 * c).addScaledVector(pole, g.L1 * sqrt(max(0, 1 - c * c))), F = H.clone().addScaledVector(d, D), n = d.clone().cross(pole).normalize();
        const qu = turn(K.clone().sub(H), n, g.iu), ql = turn(F.clone().sub(K), n, g.il), qf = q0.setFromEuler(new THREE.Euler(o[l + 'p'], 0, 0)).clone();
        B[g.a].quaternion.copy(par.q.clone().invert().multiply(qu)); B[g.b].quaternion.copy(qu.clone().invert().multiply(ql)); B[g.c].quaternion.copy(ql.clone().invert().multiply(qf));
        // นิ้วเท้า: ตอนแตะพื้นแบนราบกับพื้น ตอนลอยงุ้มและกางออก
        const air = sm(.03, .22, o[l + 'y']), pt = o[l + 'p'], ts = o.toes; for (let k = 0; k < 4; k++) { const a = B[g.c + k + 'a'], b = B[g.c + k + 'b'], an = TOE_ANGLE[g.c + k], w1 = air * (.16 + .05 * sin(T * 2.2 + k * .9)) - (1 - air) * max(pt, 0) * .8, w2 = air * .2 - (1 - air) * max(pt, 0) * .2; a.rotation.set(w1 - air * ts * .22 - (1 - air) * max(0, ts) * .12 * (k % 2), an * (.05 + air * .16 * (1 + max(ts, 0))), 0, 'YXZ'); b.rotation.x = w2 - air * ts * .2; }
      }
      if (T > blinkAt + .16) blinkAt = T + 1.6 + Math.random() * 3.4; const bl = T > blinkAt ? 1 - sin(PI * min((T - blinkAt) / .16, 1)) : 1;
      x.jaw(o.jaw); x.grin(o.smile); x.lid(min(o.lid, bl * 1.2 + min(o.lid, 0)), o.wk); x.mood(o.mt, o.ms); x.blush(o.blush); x.look(o.gx + .06 * sin(T * .7), o.gy); x.pupil(o.pupil);
    } };
}
