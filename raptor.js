// แร็ปเตอร์แบบสมจริง: ปั้นด้วยสมการระยะ (SDF) ครึ่งตัวแล้วสะท้อน, ผิวเกล็ดคำนวณในชเดอร์
// หน่วยประมาณเมตร หันหน้าไปทาง +z พื้นคือ y=0
import * as THREE from 'three';
const { sqrt, min, max, exp, abs, sin, cos, PI, floor, ceil, atan2, pow, hypot } = Math;
const clamp = (v, a = 0, b = 1) => min(max(v, a), b), sm = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;

/* ---------- กระดูก ---------- */
const NT = 12, TY = [1.49, 1.5, 1.5, 1.495, 1.49, 1.485, 1.485, 1.485, 1.49, 1.5, 1.515, 1.535, 1.555], TR = [.27, .222, .197, .185, .163, .14, .118, .101, .087, .076, .062, .04, .014];
export const TS = .285;
const tz = i => -.3 - i * TS;
const HY = -.27, HZ = .13;                                      // หัวปั้นในพิกัดเดิมแล้วเลื่อนมาไว้ปลายคอ
export const HINGE = [2.125 + HY, 1.29 + HZ], OPEN = .42;                 // ขากรรไกรล่างปั้นแบบอ้าไว้ แล้วหุบด้วยกระดูก
const J = (x, y, z) => { const a = y + HY - HINGE[0], b = z + HZ - HINGE[1], c = cos(OPEN), s = sin(OPEN); return [x, HINGE[0] + a * c - b * s, HINGE[1] + b * c + a * s]; };
const HIP0 = [.15, 1.45, 0], KNEE0 = [.2, 1.0, .34], ANK0 = [.19, .56, -.14], HIP = [.15, 1.505, -.02], KNEE = [.205, .94, .3], ANK = [.182, .495, -.1], MTP = [.19, .11, .04], SHO = [.165, 1.35, .74], ELB = [.225, 1.09, .55], WRI = [.2, .955, .856];
const add = (a, b) => a.map((v, i) => v + b[i]);
// นิ้วเท้า: [ชื่อ, ข้อต่อ..., ปลาย, รัศมีโคน, รัศมีปลาย]
const TOES = [['t3', [.188, .062, .075], [.184, .058, .205], [.176, .043, .335], .044, .03], ['t4', [.232, .06, .06], [.302, .053, .165], [.362, .041, .262], .041, .028], ['t2', [.146, .092, .055], [.12, .142, .112], [.106, .172, .152], .04, .034], ['t1', [.16, .115, -.005], [.145, .085, -.04], [.14, .06, -.055], .022, .016]];
const FING = [['f1', [.182, .91, .918], [.168, .848, .968], [.157, .776, 1.0], .0155, .0095], ['f2', [.2, .905, .93], [.2, .834, .999], [.2, .75, 1.042], .0165, .0095], ['f3', [.218, .91, .92], [.234, .85, .976], [.247, .78, 1.014], .0148, .009]];
const B0 = [['hips', null, [0, 1.52, -.05]], ['spine1', 'hips', [0, 1.55, .2]], ['spine2', 'spine1', [0, 1.55, .42]], ['chest', 'spine2', [0, 1.54, .63]],
  ['neck1', 'chest', [0, 1.58, .82]], ['neck2', 'neck1', [0, 1.665, .98]], ['neck3', 'neck2', [0, 1.755, 1.12]], ['neck4', 'neck3', [0, 1.835, 1.24]], ['head', 'neck4', [0, 1.89, 1.36]],
  ['jaw', 'head', [0, ...HINGE]], ['throat', 'neck3', [0, 1.65, 1.2]], ['belly', 'spine1', [0, 1.25, .2]],
  ...TY.slice(0, NT).map((y, i) => ['tail' + (i + 1), i ? 'tail' + i : 'hips', [0, y, tz(i)]])];
const side = s => { const L = s > 0 ? 'L' : 'R', m = p => [p[0] * s, p[1], p[2]]; return [
  ['rib' + L, 'spine2', m([.18, 1.4, .4])], ['thigh' + L, 'hips', m(HIP)], ['shin' + L, 'thigh' + L, m(KNEE)], ['meta' + L, 'shin' + L, m(ANK)], ['foot' + L, 'meta' + L, m(MTP)],
  ...TOES.flatMap(t => [[t[0] + 'a' + L, 'foot' + L, m(t[1])], [t[0] + 'b' + L, t[0] + 'a' + L, m(t[2])]]),
  ['arm' + L, 'chest', m(SHO)], ['fore' + L, 'arm' + L, m(ELB)], ['hand' + L, 'fore' + L, m(WRI)], ...FING.flatMap(t => [[t[0] + 'a' + L, 'hand' + L, m(t[1])], [t[0] + 'b' + L, t[0] + 'a' + L, m(t[2])]])]; };
const NC = B0.length, SL = side(1), SR = side(-1), NS = SL.length, BONES = [...B0, ...SL, ...SR], BI = Object.fromEntries(BONES.map((b, i) => [b[0], i]));
const POS = Object.fromEntries(BONES.map(b => [b[0], b[2]]));
// แกนตัวจากปลายหางถึงหัว: ช่วง i เป็นของกระดูก SEG[i]
const AX = [[1.555, tz(NT)], ...TY.slice(0, NT).map((y, i) => [y, tz(i)]).reverse(), ...['spine1', 'spine2', 'chest', 'neck1', 'neck2', 'neck3', 'neck4', 'head'].map(n => POS[n].slice(1))];
const SEG = [...Array(NT)].map((_, i) => BI['tail' + (NT - i)]).concat(['hips', 'spine1', 'spine2', 'chest', 'neck1', 'neck2', 'neck3', 'neck4'].map(n => BI[n]));
function axis(y, z) { let bd = 1e9, bu = 0, by = 0; for (let i = 0; i < AX.length - 1; i++) { const a = AX[i], b = AX[i + 1], dy = b[0] - a[0], dz = b[1] - a[1]; let t = ((y - a[0]) * dy + (z - a[1]) * dz) / (dy * dy + dz * dz); if (i) t = max(0, t); if (i < AX.length - 2) t = min(1, t); const q = clamp(t, 0, 1), d = hypot(y - a[0] - dy * q, z - a[1] - dz * q); if (d < bd) { bd = d; bu = i + t; by = ((y - a[0] - dy * q) * dz - (z - a[1] - dz * q) * dy) / hypot(dy, dz); } } return [bu, by, bd]; }

/* ---------- รูปทรง ---------- */
const G = { body: [], head: [], jaw: [], leg: [], arm: [] };
const P = (g, o) => { if (g === 'head') for (const k of ['c', 'a', 'e']) if (Array.isArray(o[k])) o[k] = [o[k][0], o[k][1] + HY, o[k][2] + HZ]; G[g].push(o); return o; };
const ell = (g, b, c, r, k, o = {}) => P(g, { t: 0, b: BI[b], b2: BI[b], c, r, k, cs: cos(o.a || 0), sn: sin(o.a || 0), h: .02, sx: 1, ...o });          // a = เอียงรอบแกน x
const cone = (g, b, a, ra, e, rb, k, o = {}) => { const q = { t: 1, b: BI[b], b2: BI[o.to || b], a, ra, e, rb, k, h: .02, sx: 1, ...o }; q.d = e.map((v, i) => v - a[i]); q.l2 = q.d[0] ** 2 + q.d[1] ** 2 + q.d[2] ** 2; return P(g, q); };
const AXI = { ax: 1, h: .045 };
// ลำตัว: ลึกแต่แคบ
ell('body', 'spine2', [0, 1.405, .4], [.218, .33, .43], .1, AXI);
ell('body', 'chest', [0, 1.405, .68], [.19, .28, .25], .12, AXI);
ell('body', 'hips', [0, 1.465, -.04], [.175, .255, .4], .12, AXI);
ell('body', 'spine1', [0, 1.35, .14], [.165, .215, .32], .12, AXI);
cone('body', 'hips', [0, 1.66, -.28], .045, [0, 1.735, .14], .06, .07, AXI);
cone('body', 'spine2', [0, 1.735, .14], .06, [0, 1.69, .62], .055, .07, AXI);
for (let i = 0; i < NT; i++) cone('body', 'tail1', [0, TY[i], tz(i)], TR[i], [0, TY[i + 1], tz(i + 1)], TR[i + 1], i ? .02 : .12, { ...AXI, sx: 1.12 });
const NK = { ...AXI, sx: 1.24 }; cone('body', 'neck1', [0, 1.518, .7], .236, [0, 1.65, .97], .175, .1, NK); cone('body', 'neck2', [0, 1.65, .97], .175, [0, 1.75, 1.13], .15, .05, NK);
cone('body', 'neck3', [0, 1.75, 1.13], .15, [0, 1.835, 1.26], .148, .04, NK); cone('body', 'neck4', [0, 1.835, 1.26], .148, [0, 1.9, 1.42], .14, .03, NK);
cone('body', 'neck2', [.085, 1.6, .78], .1, [.06, 1.86, 1.26], .062, .04, AXI);                                                              // กล้ามเนื้อข้างคอ
cone('body', 'neck2', [0, 1.62, .92], .08, [0, 1.865, 1.18], .088, .07, AXI); cone('body', 'neck4', [0, 1.905, 1.2], .1, [0, 2.02, 1.38], .11, .05, AXI); cone('body', 'neck2', [.02, 1.47, .84], .115, [.02, 1.715, 1.24], .05, .08, AXI);                                                               // หลอดลม/คอหน้า
ell('body', 'ribL', [.12, 1.42, .42], [.09, .2, .29], .06, { h: .05 });
ell('body', 'belly', [0, 1.215, .2], [.135, .105, .3], .09, { h: .05 });
cone('body', 'hips', [.09, 1.45, -.1], .175, [.06, 1.45, -1.05], .11, .06, AXI);                                                                  // กล้ามเนื้อโคนหาง
cone('body', 'chest', [.115, 1.62, .58], .08, [.12, 1.4, .76], .1, .045, AXI);                                                                  // สะบัก
ell('body', 'chest', [.05, 1.34, .74], [.13, .15, .17], .1, AXI);                                                                                 // อก
// หัว
const HD = { h: .012 };
const he = (c, r, k, o) => ell('head', 'head', c, r, k, { ...HD, ...o }), hc = (a, ra, e, rb, k, o) => cone('head', 'head', a, ra, e, rb, k, { ...HD, ...o });
he([0, 2.226, 1.34], [.09, .1, .155], .01); he([0, 2.284, 1.235], [.056, .056, .11], .05); he([0, 2.262, 1.43], [.062, .05, .1], .04);
he([.062, 2.21, 1.315], [.05, .07, .08], .02); he([.068, 2.115, 1.27], [.052, .11, .068], .018, { a: .2 });                  // กล้ามเนื้อขมับและกราม
hc([0, 2.2, 1.45], .08, [0, 2.16, 1.765], .04, .03, { sx: 1.12 });
hc([.062, 2.166, 1.335], .034, [.06, 2.174, 1.44], .037, .02); hc([.06, 2.174, 1.44], .037, [.056, 2.172, 1.512], .036, .015); hc([.056, 2.172, 1.512], .036, [.051, 2.155, 1.587], .034, .012); hc([.051, 2.155, 1.587], .034, [.045, 2.13, 1.665], .032, .012); hc([.045, 2.13, 1.665], .032, [.027, 2.102, 1.79], .027, .012);   // ริมฝีปากบน
hc([0, 2.27, 1.49], .046, [0, 2.222, 1.67], .031, .03, { sx: .75 }); hc([0, 2.222, 1.67], .031, [0, 2.158, 1.778], .026, .02, { sx: .75 });   // สันจมูกสูงลาดตรง
hc([.03, 2.258, 1.52], .021, [.018, 2.18, 1.768], .015, .016);                                                                     // สันจมูกคู่
he([0, 2.146, 1.788], [.038, .036, .033], .018); he([0, 2.1, 1.795], [.034, .025, .021], .012);
hc([.062, 2.292, 1.36], .022, [.073, 2.299, 1.465], .023, .014); hc([.073, 2.299, 1.465], .023, [.07, 2.284, 1.525], .019, .01); hc([.07, 2.284, 1.525], .019, [.042, 2.222, 1.61], .01, .02);          // สันคิ้วยื่นเหนือตา
he([.088, 2.262, 1.385], [.018, .02, .036], .026, { cut: 1 });       // แอ่งขมับ ร่องกลางจมูก
hc([.086, 2.198, 1.37], .02, [.07, 2.194, 1.53], .014, .012);
he([.083, 2.19, 1.6], [.02, .024, .05], .022, { cut: 1, a: .2 }); he([.1, 2.208, 1.375], [.022, .024, .022], .014, { cut: 1 });
he([.044, 2.158, 1.752], [.013, .008, .013], .004, { cut: 1 });
export const EYE = [.069, 2.236 + HY, 1.482 + HZ], ER = .029;
he([.064, 2.234, 1.48], [.034, .038, .046], .012); he([.096, 2.235, 1.485], [.025, .026, .031], .006, { cut: 1 });
he([0, 2.112, 1.545], [.04, .042, .215], .01, { cut: 1, a: .16 });
// ขอบปากบน/ล่างตามความยาว ใช้วางฟันและลงสี
const tab = T => z => { let i = 0; while (i < T.length - 2 && z > T[i + 1][0]) i++; const a = T[i], b = T[i + 1], t = clamp((z - a[0]) / (b[0] - a[0])); return mix(a[1], b[1], t); };
const LY = tab([[1.33, 2.131], [1.44, 2.137], [1.512, 2.137], [1.587, 2.121], [1.662, 2.099], [1.72, 2.086], [1.81, 2.075]]), LX = tab([[1.33, .064], [1.44, .06], [1.56, .052], [1.69, .044], [1.8, .025]]), JT = tab([[1.3, 2.142], [1.44, 2.146], [1.512, 2.142], [1.587, 2.117], [1.662, 2.095], [1.72, 2.082], [1.79, 2.071]]), JX = tab([[1.3, .062], [1.5, .052], [1.68, .034], [1.79, .017]]);
// ขากรรไกรล่าง
const jc = (a, ra, e, rb, k, o) => cone('jaw', 'jaw', J(...a), ra, J(...e), rb, k, { ...HD, ...o });
jc([.057, 2.07, 1.32], .078, [.054, 2.08, 1.5], .071, .01, { sx: 1.35 }); jc([.054, 2.08, 1.5], .071, [.036, 2.056, 1.66], .039, .012, { sx: 1.3 }); jc([.036, 2.056, 1.66], .039, [.016, 2.049, 1.782], .022, .012, { sx: 1.1 }); jc([.02, 2.046, 1.4], .046, [.006, 2.046, 1.75], .022, .024);
ell('jaw', 'jaw', J(0, 2.047, 1.782), [.024, .024, .024], .012, HD);
ell('jaw', 'jaw', J(0, 2.13, 1.56), [.034, .03, .165], .01, { ...HD, cut: 1, a: OPEN + .16 }); ell('jaw', 'jaw', J(0, 2.1, 1.31), [.06, .05, .05], .02, HD);
cone('jaw', 'head', [.058, 2.158 + HY, 1.35 + HZ], .016, J(.056, 2.115, 1.385), .013, .016, { ...HD, to: 'jaw' });                     // เยื่อมุมปาก
cone('jaw', 'head', [.062, 2.158 + HY, 1.3 + HZ], .024, J(.06, 2.105, 1.335), .019, .02, { ...HD, to: 'jaw' });                                           // มุมปาก
// ขา
const wp = (b, p) => { const [A, E, a, e] = b === 'thigh' ? [HIP0, KNEE0, HIP, KNEE] : b === 'shin' ? [KNEE0, ANK0, KNEE, ANK] : b === 'meta' ? [ANK0, MTP, ANK, MTP] : []; if (!A) return p;
  const u = [E[1] - A[1], E[2] - A[2]], v = [e[1] - a[1], e[2] - a[2]], L = hypot(...u), M = hypot(...v), y = p[1] - A[1], z = p[2] - A[2], t = (y * u[0] + z * u[1]) / L, n = (z * u[0] - y * u[1]) / L; return [p[0], a[1] + (t * M / L * v[0] - n * v[1]) / M, a[2] + (t * M / L * v[1] + n * v[0]) / M]; };
const lg = (b, a, ra, e, rb, k, o) => cone('leg', b + 'L', wp(b, a), ra, wp(b, e), rb, k, { h: .03, ...o, ...(o?.to ? { to: o.to + 'L' } : {}) });
lg('thigh', [.13, 1.43, -.01], .24, [.2, 1.06, .29], .135, .01, { sx: 1.38 });
lg('thigh', [.135, 1.44, .18], .145, [.212, 1.07, .34], .078, .03, { sx: 1.25 }); lg('thigh', [.145, 1.4, -.19], .172, [.2, 1.02, .17], .09, .035, { sx: 1.4 });
lg('thigh', [.19, 1.4, .02], .11, [.222, 1.12, .24], .055, .025);
// น่อง: ป่องด้านหลังแล้วสอบลงเป็นเอ็น, หน้าแข้งโค้ง
const F = { sx: 1.75 };
lg('shin', [.202, 1.02, .31], .1165, [.197, .82, .13], .1098, .02, F); lg('shin', [.197, .82, .13], .1098, [.189, .6, -.1], .0694, .02, F);
lg('shin', [.216, .95, .13], .112, [.204, .8, .0], .088, .025, F); lg('shin', [.204, .8, .0], .088, [.19, .6, -.18], .0403, .02, F); lg('shin', [.176, .92, .17], .084, [.185, .74, .0], .056, .02, F);
lg('shin', [.206, 1.0, .35], .0784, [.196, .72, .06], .065, .015, F); ell('leg', 'shinL', wp('shin', [.205, 1.02, .355]), [.05, .0726, .0594], .02, { h: .03 });
// ข้อเท้าแคบ มีปุ่มกระดูกสองข้าง + ส้น
ell('leg', 'metaL', wp('meta', [.19, .565, -.135]), [.044, .0928, .0905], .015); ell('leg', 'metaL', wp('meta', [.19, .585, -.205]), [.024, .0638, .0394], .02); ell('leg', 'metaL', wp('meta', [.222, .56, -.13]), [.018, .034, .036], .012); ell('leg', 'metaL', wp('meta', [.16, .56, -.13]), [.018, .034, .036], .012);
// ท่อนเหนือเท้า: แผ่นแบนบาง + เอ็นสามเส้นบานลงหาแต่ละนิ้ว
lg('meta', [.19, .56, -.145], .068, [.19, .34, -.1], .05, .01, { sx: 2.2 }); lg('meta', [.19, .34, -.1], .05, [.19, .13, -.012], .056, .01, { sx: 1.7 });
lg('meta', [.19, .55, -.075], .027, [.19, .33, -.03], .022, .005); lg('meta', [.19, .33, -.03], .022, [.188, .09, .072], .034, .005);
lg('meta', [.209, .54, -.1], .024, [.226, .33, -.052], .021, .005); lg('meta', [.226, .33, -.052], .021, [.242, .085, .058], .033, .005);
lg('meta', [.171, .54, -.1], .024, [.155, .33, -.056], .02, .005); lg('meta', [.155, .33, -.056], .02, [.138, .115, .048], .032, .005);
lg('meta', [.19, .57, -.19], .026, [.19, .32, -.13], .024, .015, { sx: 1.3 }); lg('meta', [.19, .32, -.13], .024, [.188, .13, -.02], .034, .015, { sx: 1.2 });
ell('leg', 'footL', [.192, .088, .035], [.056, .046, .06], .015);
for (const t of TOES) { const [n, a, b, c, ra, rb] = t, m = (ra + rb) / 2; lg(n + 'a', a, ra, b, m * .92, .015, { h: .01 }); lg(n + 'b', b, m, c, rb, .006, { h: .01 }); const y = -.35 * m; ell('leg', n + 'aL', add(a.map((v, i) => (v + b[i]) / 2), [0, y, 0]), [m * 1.02, m * .8, m * 1.1], .008, { h: .01 }); ell('leg', n + 'bL', add(a.map((_, i) => mix(b[i], c[i], .75)), [0, y * .8, 0]), [rb * 1.1, rb * .95, rb * 1.25], .008, { h: .01 }); }
// แขน
const ar = (b, a, ra, e, rb, k, o) => cone('arm', b + 'L', a, ra, e, rb, k, { h: .02, ...o });
ar('arm', SHO, .118, [.218, 1.11, .57], .07, .01, { sx: 1.3 }); ell('arm', 'armL', [.195, 1.33, .72], [.062, .105, .095], .02); ar('arm', [.2, 1.31, .64], .06, [.228, 1.14, .55], .04, .014, { sx: 1.2 }); ar('arm', [.185, 1.27, .74], .052, [.215, 1.13, .62], .032, .014);
ar('fore', ELB, .08, [.215, 1.035, .68], .06, .012, { sx: 1.5 }); ar('fore', [.215, 1.035, .68], .06, WRI, .033, .012, { sx: 1.25 }); ar('fore', [.236, 1.09, .59], .046, [.211, .995, .77], .024, .01, { sx: 1.2 }); ar('fore', [.21, 1.05, .56], .04, [.2, .97, .78], .021, .01); ell('arm', 'foreL', [.226, 1.085, .53], [.028, .03, .03], .012);
ar('hand', WRI, .032, [.2, .915, .912], .029, .01, { sx: .78 }); for (const dx of [-.02, 0, .02]) ar('hand', [.2 + dx * .5, .979, .873], .0105, [.2 + dx * 1.05, .934, .937], .011, .005);
for (const t of FING) { const [n, a, b, c, ra, rb] = t, m = (ra + rb) / 2; ar(n + 'a', a, ra, b, m * .85, .008, { h: .007 }); ar(n + 'b', b, m, c, rb, .003, { h: .007 }); }
const KS = { head: .035, jaw: .012, leg: .045, arm: .035 }, ORDER = ['body', 'head', 'jaw', 'leg', 'arm'];

function pd(p, x, y, z) {
  if (p.t) { const s = p.sx, px = (x - p.a[0]) * s, py = y - p.a[1], pz = z - p.a[2]; const d = p.d, dx = d[0] * s; const h = clamp((px * dx + py * d[1] + pz * d[2]) / (dx * dx + d[1] * d[1] + d[2] * d[2])); p.T = h; const X = px - dx * h, Y = py - d[1] * h, Z = pz - d[2] * h; return (sqrt(X * X + Y * Y + Z * Z) - p.ra - (p.rb - p.ra) * h) / max(1, s); }
  const X = x - p.c[0], a = y - p.c[1], b = z - p.c[2], Y = a * p.cs + b * p.sn, Z = b * p.cs - a * p.sn, r = p.r, k0 = sqrt((X / r[0]) ** 2 + (Y / r[1]) ** 2 + (Z / r[2]) ** 2); p.T = 0; if (k0 < 1e-6) return -min(r[0], r[1], r[2]);
  return k0 * (k0 - 1) / sqrt((X / r[0] ** 2) ** 2 + (Y / r[1] ** 2) ** 2 + (Z / r[2] ** 2) ** 2);
}
const smin = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * .25; };
function field(L, x, y, z) { x = abs(x); let D = 9; for (const n of ORDER) { const l = L[n]; if (!l.length) continue; let d = 9; for (const p of l) { const q = pd(p, x, y, z); d = p.cut ? -smin(-d, q, p.k) : smin(d, q, p.k); } D = n === 'body' ? d : smin(D, d, KS[n]); } return D; }

const along = (A, E, l) => { const a = [A[1], A[2]], d = [E[1] - A[1], E[2] - A[2]], L = hypot(...d); let n = [-d[1] / L, d[0] / L]; if (n[1] < 0) n = n.map(v => -v); return l.map(([t, o]) => [a[0] + d[0] * t + n[0] * o, a[1] + d[1] * t + n[1] * o]); };
const GR = [
  ['leg', .026, .015, along(HIP, KNEE, [[.02, .13], [.3, .105], [.62, .05], [.9, .045]])], ['leg', .026, .016, along(HIP, KNEE, [[.12, -.1], [.4, -.05], [.7, -.03], [1.0, -.075]])], ['leg', .02, .008, along(HIP, KNEE, [[.55, -.13], [.8, -.11]])], ['leg', .018, .008, along(HIP, KNEE, [[.6, .0], [.98, .0]])],
  ['leg', .015, .012, along(KNEE, ANK, [[.0, .05], [.4, .035], [.95, .012]])], ['leg', .016, .013, along(KNEE, ANK, [[.05, -.02], [.45, -.025], [1, -.028]])], ['leg', .013, .008, along(KNEE, ANK, [[.12, .015], [.6, .008]])],
  ['arm', .014, .012, along(SHO, ELB, [[.3, .02], [.7, .0], [1, -.01]])], ['arm', .016, .012, along(SHO, ELB, [[.12, -.09], [.36, -.045], [.42, .02], [.3, .085]])], ['arm', .011, .009, along(ELB, WRI, [[.0, .0], [.45, .006], [.98, .0]])], ['arm', .01, .007, along(ELB, WRI, [[.12, .028], [.6, .018]])],
  ['body', .022, .017, [[1.66, .5], [1.5, .5], [1.34, .57], [1.2, .66]]], ['body', .026, .017, [[1.64, .16], [1.46, .24], [1.3, .26], [1.16, .2]]], ['body', .03, .008, [[1.56, -.22], [1.47, -.5], [1.49, -.85]]], ['body', .02, .009, [[1.63, .4], [1.55, .2], [1.57, -.05]]],
  ['neck', .02, .013, [[1.86, 1.27], [1.68, 1.0], [1.5, .82], [1.42, .72]]], ['neck', .018, .011, [[1.95, 1.24], [1.78, .98], [1.66, .74]]], ['neck', .016, .009, [[1.78, 1.3], [1.6, 1.08], [1.42, .92]]], ['neck', .012, .008, [[1.9, 1.33], [1.74, 1.16], [1.56, 1.0]]], ['body', .026, .006, [[1.52, -.28], [1.41, -.44], [1.4, -.6]]], ['body', .02, .009, [[1.5, .62], [1.38, .48], [1.34, .34]]],
  // หัว: ขอบกล้ามเนื้อกราม ขมับ โหนกแก้ม เอ็นมุมปาก
  ['head', .013, .012, [[2.262, 1.4], [2.225, 1.31], [2.15, 1.265], [2.05, 1.27]]], ['head', .012, .008, [[2.185, 1.58], [2.185, 1.47], [2.18, 1.38]]], ['head', .011, .01, [[2.25, 1.41], [2.2, 1.385], [2.15, 1.4]]], ['head', .01, .006, [[2.24, 1.34], [2.19, 1.31], [2.15, 1.32]]], ['head', .01, .005, [[2.2, 1.55], [2.15, 1.47]]],
  ['jaw', .012, .011, [[2.135, 1.33], [2.07, 1.335], [2.0, 1.36]]], ['jaw', .011, .009, [[2.12, 1.39], [2.06, 1.4], [2.02, 1.43]]], ['jaw', .012, .0035, [[2.09, 1.42], [2.075, 1.53], [2.06, 1.64]]], ['jaw', .01, .005, [[2.035, 1.42], [2.035, 1.56]]],
];
const segd = (l, y, z) => { let b = 9; for (let i = 0; i < l.length - 1; i++) { const p = l[i], q = l[i + 1], u = q[0] - p[0], v = q[1] - p[1], t = clamp(((y - p[0]) * u + (z - p[1]) * v) / (u * u + v * v)), d = hypot(y - p[0] - u * t, z - p[1] - v * t); if (d < b) { b = d; segd.s = (i + t) / (l.length - 1); } } return b; };
// ร่องคมที่ก้น ขอบสองข้างนูนขึ้นเป็นมัด
const groove = (g, y, z) => { let e = 0, dk = 0; for (const [k, w, d, l] of GR) if (k === g) { const q = (segd(l, y, z) + (noise(y * 11, z * 11, 4) - .5) * .022) / w; if (q < 4 && q > -4) { const tp = .15 + .85 * sm(0, .22, segd.s) * (1 - sm(.78, 1, segd.s)); e += tp * d * (-exp(-q * q) + .42 * exp(-((q - 2) ** 2) * .9)); dk = max(dk, tp * exp(-q * q * 1.3) * min(1, d / .013)); } } return [e, dk]; };
const CHL = [HIP, KNEE, ANK, MTP], CHA = [SHO, ELB, WRI, [.2, .8, 1.0]];
const chain = (C, y, z) => { let b = 9, r = 0, s = 0; for (let i = 0; i < 3; i++) { const p = C[i], q = C[i + 1], u = q[1] - p[1], v = q[2] - p[2], L = hypot(u, v), t = ((y - p[1]) * u + (z - p[2]) * v) / L / L, c = clamp(t), d = hypot(y - p[1] - u * c, z - p[2] - v * c); if (d < b) { b = d; r = s + clamp(t, i ? 0 : -.6, 1) * L; } s += L; } return r; };
const h3 = (x, y, z) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export const noise = (x, y, z) => { const X = floor(x), Y = floor(y), Z = floor(z); let a = x - X, b = y - Y, c = z - Z; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); c = c * c * (3 - 2 * c); const f = (i, j) => mix(mix(h3(X, Y + i, Z + j), h3(X + 1, Y + i, Z + j), a), 0, 0), g = j => mix(f(0, j), f(1, j), b); return mix(g(0), g(1), c); };
const fbm = (x, y, z) => .55 * noise(x, y, z) + .3 * noise(x * 2.1, y * 2.1, z * 2.1) + .15 * noise(x * 4.3, y * 4.3, z * 4.3);

/* ---------- ทำผิวจากสมการ ---------- */
function build(h) {
  const x0 = -h / 2, y0 = -.02, z0 = tz(NT) - .04, B = 8, nx = ceil(.42 / h / B) * B + 1, ny = ceil(2.4 / h / B) * B + 1, nz = ceil((1.98 - z0) / h / B) * B + 1, V = new Float32Array(nx * ny * nz).fill(1), R = B * h * .87, id = (i, j, k) => i + nx * (j + ny * k);
  const act = [];
  for (let k = 0; k < nz - 1; k += B) for (let j = 0; j < ny - 1; j += B) for (let i = 0; i < nx - 1; i += B) {
    const cx = x0 + (i + B / 2) * h, cy = y0 + (j + B / 2) * h, cz = z0 + (k + B / 2) * h, L = {}; let n = 0; for (const g of ORDER) { L[g] = G[g].filter(p => pd(p, cx, cy, cz) < R * 1.9 + .06); n += L[g].length; } if (!n) continue;
    const d = field(L, cx, cy, cz); if (d > R * 2.2) continue; if (d < -R * 1.7) { for (let c = k; c <= k + B; c++) for (let b = j; b <= j + B; b++) for (let a = i; a <= i + B; a++) if (V[id(a, b, c)] === 1) V[id(a, b, c)] = -1; continue; }
    act.push([i, j, k]); for (let c = k; c <= k + B; c++) for (let b = j; b <= j + B; b++) for (let a = i; a <= i + B; a++) V[id(a, b, c)] = field(L, x0 + a * h, y0 + b * h, z0 + c * h);
  }
  const P = [], I = [], vid = new Map(), cell = (i, j, k) => {
    const q = id(i, j, k); let v = vid.get(q); if (v !== undefined) return v; let n = 0, sx = 0, sy = 0, sz = 0; const c = o => V[q + (o & 1) + (o & 2 ? nx : 0) + (o & 4 ? nx * ny : 0)];
    for (let a = 0; a < 8; a++) for (const e of [1, 2, 4]) if (!(a & e)) { const u = c(a), w = c(a | e); if (u < 0 !== w < 0) { const t = u / (u - w); sx += (a & 1) + (e === 1 ? t : 0); sy += (a >> 1 & 1) + (e === 2 ? t : 0); sz += (a >> 2 & 1) + (e === 4 ? t : 0); n++; } }
    v = P.length / 3; P.push(i ? x0 + (i + sx / n) * h : 0, y0 + (j + sy / n) * h, z0 + (k + sz / n) * h); vid.set(q, v); return v; };
  const quad = (a, b, c, d, f) => f ? I.push(a, b, c, a, c, d) : I.push(a, c, b, a, d, c);
  for (const [i0, j0, k0] of act) for (let k = k0; k < k0 + B; k++) for (let j = j0; j < j0 + B; j++) for (let i = i0; i < i0 + B; i++) {
    const q = id(i, j, k), s = V[q] < 0; if (i && j && k) {} else if (!j || !k) continue;
    if (s !== V[q + 1] < 0) quad(cell(i, j - 1, k - 1), cell(i, j, k - 1), cell(i, j, k), cell(i, j - 1, k), s);
    if (i) { if (s !== V[q + nx] < 0) quad(cell(i - 1, j, k - 1), cell(i - 1, j, k), cell(i, j, k), cell(i, j, k - 1), s); if (s !== V[q + nx * ny] < 0) quad(cell(i - 1, j - 1, k), cell(i, j - 1, k), cell(i, j, k), cell(i - 1, j, k), s); }
  }
  return { P: new Float32Array(P), I };
}
function normals(P, I, seam = true) { const N = new Float32Array(P.length); for (let t = 0; t < I.length; t += 3) { const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (const i of [a, b, c]) { N[i] += x; N[i + 1] += y; N[i + 2] += z; } } for (let i = 0; i < N.length; i += 3) { if (seam && P[i] === 0) N[i] = 0; const l = hypot(N[i], N[i + 1], N[i + 2]) || 1; N[i] /= l; N[i + 1] /= l; N[i + 2] /= l; } return N; }

const C = c => { const q = new THREE.Color(c); return [q.r, q.g, q.b]; };
export const RAPTOR = { back: '#22262a', flank: '#4b4d37', belly: '#a3a080', scute: '#6a5d47', band: '#1c1e19', face: '#535239', lip: '#35352b', mouth: '#6b4541', deep: '#1d1111', foot: '#231c16' };
function skin(h, col) {
  const { P, I } = build(h), n = P.length / 3, all = ORDER.flatMap(g => G[g]).filter(p => !p.cut); let N = normals(P, I);
  const col3 = Object.fromEntries(Object.entries(col).map(([k, v]) => [k, C(v)])), clr = new Float32Array(n * 3), M = new Float32Array(n * 4), SI = new Uint16Array(n * 4), SW = new Float32Array(n * 4), W = new Float32Array(BONES.length), D = new Float32Array(all.length), S = new Float32Array(n), LM = new Float32Array(n * 4);
  for (let v = 0; v < n; v++) {
    const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2], nx = N[v * 3], ny = N[v * 3 + 1], nz = N[v * 3 + 2]; let m = 9; W.fill(0); let axw = 0;
    for (let i = 0; i < all.length; i++) { D[i] = pd(all[i], x, y, z); if (D[i] < m) m = D[i]; }
    const [u, dors] = axis(y, z); S[v] = u;
    for (let i = 0; i < all.length; i++) { const p = all[i], w = exp(-(D[i] - m) / p.h); if (w < .004) continue; if (p.ax) axw = max(axw, w); else if (p.b !== p.b2) { pd(p, x, y, z); W[p.b] = max(W[p.b], w * (1 - p.T)); W[p.b2] = max(W[p.b2], w * p.T); } else W[p.b] = max(W[p.b], w); }
    if (axw) { const f = clamp(u - .5, 0, SEG.length - 1.001), i = f | 0, t = f - i; W[SEG[i]] += axw * (1 - t); W[SEG[i + 1]] += axw * t; }
    // ส่วนที่ห้ามปนกัน: หัวบน/ล่าง
    let q = [...W].map((w, i) => [w, i]).filter(w => w[0] > .003).sort((a, b) => b[0] - a[0]).slice(0, 4), s = q.reduce((a, b) => a + b[0], 0); q.forEach((w, i) => { SW[v * 4 + i] = w[0] / s; SI[v * 4 + i] = w[1]; });
    const b = BONES[q[0][1]][0], wOf = r => q.reduce((a, w) => a + (r.test(BONES[w[1]][0]) ? w[0] / s : 0), 0), wh = wOf(/^head|^jaw/), wj = wOf(/^jaw/), wl = wOf(/^(meta|foot|t\d)/), wa = wOf(/^(hand|f\d|fore)/);
    /* สี */
    const limb = wOf(/^(thigh|shin|arm)/), n1 = fbm(x * 9 + 3, y * 9, z * 9), n2 = fbm(x * 26, y * 26 + 7, z * 26), up = clamp(.5 + .5 * ny), rad = u < NT ? max(.02, TR[clamp(NT - floor(u), 0, 12)]) : .2, dv = clamp(dors / rad * .5 + .5, 0, 1), top = mix(dv * .6 + up * .4, .3 + .45 * up, limb);
    let c = col3.belly.map((q, i) => mix(q, col3.flank[i], sm(.14, .42, top + (n1 - .5) * .22))); c = c.map((q, i) => mix(q, col3.back[i], sm(.6, .76, top + (n1 - .5) * .3 + (n2 - .5) * .12) * .95));
    const bw = u < NT ? 1.15 : 1.55, bp = sin((u * bw + (n1 - .5) * 1.1 + dv * .3) * PI), bd = sm(.25, .75, bp) * sm(.36, .7, top + (n2 - .5) * .15) * (1 - wh) * .3; { const lt = (1 - sm(.012, .055, abs(fbm(x * 15 + 9, y * 11, z * 24) - .5))) * sm(.12, .3, top) * (1 - sm(.6, .72, top)) * (1 - wh) * sm(.35, .55, fbm(x * 5, y * 5 + 3, z * 5) + .06); c = c.map((q, i) => mix(q, col3.belly[i], lt * .62)); } c = c.map((q, i) => mix(q, col3.band[i], bd * (limb > .5 ? .6 : 1)));
    c = c.map((q, i) => mix(q, col3.foot[i], max(wl * .92, wa * .6, wOf(/^shin/) * sm(.78, .5, y) * .85)));
    { const f = wOf(/^(foot|t\d)/), q = y * 38 + z * 46, st = sm(.25, .5, abs(q - floor(q) - .5) * 2) * sm(.35, .8, ny) * f * .55 + sm(.4, .9, nz) * wOf(/^meta/) * sm(.3, .7, abs(y * 34 - floor(y * 34) - .5) * 2) * .35; c = c.map((q, i) => mix(q, col3.scute[i], st)); }   // แผ่นเกล็ดหลังเท้า
    let wet = 0; if (wh > .02) { const Y0 = y, Z0 = z; { const y = Y0 - HY, z = Z0 - HZ, H0 = HINGE[0] - HY, H1 = HINGE[1] - HZ, E1 = EYE[1] - HY, E2 = EYE[2] - HZ;
      const hy = wj > .5 ? 0 : y, ft = clamp(.35 + .5 * up + (n1 - .5) * .5); let f = col3.face.map((q, i) => mix(mix(col3.belly[i], q, .45), mix(q, col3.back[i], .55), sm(.25, .85, ft))); { const tp = sm(2.215, 2.285, y - max(0, 1.5 - z) * .1 + max(0, z - 1.5) * .3 + (n2 - .5) * .03) * (wj > .5 ? 0 : 1), lo = wj > .5 ? .55 : (1 - sm(2.1, 2.19, y)) * .45; f = f.map((q, i) => mix(mix(q, col3.belly[i], lo), col3.back[i], tp * .7)); }
      const ed = hypot(x - EYE[0] - .015, (y - E1) * 1.3, z - E2), mk = max(1 - sm(.028, .055, ed), (1 - sm(.012, .035, abs(y - 2.23 + (z - 1.47) * .12))) * sm(1.22, 1.3, z) * (1 - sm(1.4, 1.46, z)) * .7); f = f.map((q, i) => mix(q, col3.lip[i], mk * .85));
      const pn = sm(1.5, 1.6, z) * (1 - sm(1.77, 1.8, z)) * sm(LY(z) + .028, LY(z) + .05, y) * (wj > .5 ? 0 : 1); f = f.map((q, i) => mix(q, col3.band[i], pn * (.3 + .35 * n2)));
      let inn = 0, cz = z; if (wj > .5) { const dy = y - H0, dz = z - H1, cy = H0 + dy * cos(OPEN) + dz * sin(OPEN), hw = 0; cz = H1 + dz * cos(OPEN) - dy * sin(OPEN); const e = JT(cz), w = JX(cz); inn = sm(e - .014, e - .003, cy) * (1 - sm(w * .95, w * 1.2, x)) * (1 - sm(1.72, 1.75, cz)); if (ny > .2 && x < w * .75 && cy > e - .05 && cz < 1.73) inn = 1; f = f.map((q, i) => mix(q, col3.lip[i], sm(e - .02, e - .008, cy) * .75)); }
      else { const e = LY(z), w = LX(z); inn = (1 - sm(e + .001, e + .009, y)) * (1 - sm(w * .95, w * 1.2, x)) * sm(1.3, 1.34, z) * (1 - sm(1.72, 1.75, z)); if (x < w * .85 && ny < -.2 && z > 1.33 && z < 1.73 && y < e + .04) inn = 1; f = f.map((q, i) => mix(q, col3.lip[i], (1 - sm(e + .006, e + .018, y)) * sm(1.33, 1.37, z) * .75)); }
      const web = sm(.22, .42, wj) * (1 - sm(.58, .8, wj)) * sm(1.335, 1.365, z); inn = max(inn, web * .12); inn = clamp(inn); const dp = 1 - sm(1.4, 1.58, cz); const pr = wj > .5 ? 0 : .5 + .5 * sin(cz * 210 + x * x * 900), gm = wj > .5 ? sm(JX(cz) * .55, JX(cz) * .9, x) : sm(LX(z) * .5, LX(z) * .85, x), fl2 = (.62 + .55 * n2 + .25 * n1) * (1 - .38 * pr) * (1 - .45 * gm); f = f.map((q, i) => mix(q, mix(mix(col3.mouth[i] * fl2, col3.deep[i], dp * (1 - web)), col3.belly[i] * .55, web * .6), inn)); wet = inn; { const ml = (1 - sm(.004, .013, abs(y - (2.138 - (1.33 - z) * .05)))) * sm(1.22, 1.28, z) * (1 - sm(1.34, 1.37, z)) * (wj > .5 ? 0 : .8); f = f.map((q, i) => mix(q, col3.lip[i], ml)); } const no = 1 - sm(.7, 1.15, hypot((x - .043) / .02, (y - 2.158) / .011, (z - 1.752) / .017)); f = f.map(q => q * (1 - .9 * no)); c = c.map((q, i) => mix(q, f[i], sm(.05, .75, wh))); }
    }
    const bl = sm(.5, .72, fbm(x * 13 + 40, y * 13, z * 13)); if (wh < .5) c = c.map((q, i) => mix(q, col3.back[i], bl * .38 * sm(.25, .6, top))); const g = .8 + .4 * n2; clr.set(c.map(q => q * g), v * 3);
    /* เงาซอก */
    let ao = 0; for (const [t, k] of [[.012, .3], [.035, .3], [.08, .25], [.17, .15]]) { let d = 9; const X = abs(x + nx * t), Y = y + ny * t, Z = z + nz * t; for (let i = 0; i < all.length; i++) if (D[i] < t * 2 + .03) { const e = pd(all[i], X, Y, Z); if (e < d) d = e; } ao += k * clamp(1 - max(d, 0) / t); }
    M[v * 4] = clamp(1 - ao * .9, .12, 1); M[v * 4 + 1] = wet; M[v * 4 + 2] = clamp(max(wl, wa, wh * .75)); M[v * 4 + 3] = (1 - max(wl, wa, wh, limb * .5)) * sm(.18, .02, top) * .3;
    /* รอยพับจริง */
    const neck = sm(NT + 3.4, NT + 4.6, u) * (1 - wh), tail = 1 - sm(NT - 1, NT + .4, u), fl = (1 - neck) * (1 - tail) * (1 - max(limb, wl, wa, wh)), w = noise(x * 7, y * 7, z * 7) * 2.6, rid = t => { const f = t - floor(t); return pow(sin(f * PI), .7) - .6; };
    const lgw = wOf(/^(thigh|shin|meta)/), arw = wOf(/^(arm|fore)/), lp = chain(arw > lgw ? CHA : CHL, y, z) * (arw > lgw ? 34 : 25) + (noise(x * 9, y * 9 + 3, z * 9) - .5) * 2.6 + (noise(x * 24, y * 24, z * 24) - .5) * .7, side = .3 + .7 * sm(-.2, .35, nx);
    const g1 = groove('leg', y, z), g2 = groove('arm', y, z), g3 = groove('body', y, z), g4 = groove('neck', y, z), bw2 = (1 - max(limb, wl, wa, wh)), nb = sm(.62, .8, z) * bw2; let hx = [0, 0]; if (wh > .02) { const dy = y - HINGE[0], dz = z - HINGE[1], a = groove('head', y - HY, z - HZ), b = groove('jaw', HINGE[0] - HY + dy * cos(OPEN) + dz * sin(OPEN), HINGE[1] - HZ + dz * cos(OPEN) - dy * sin(OPEN)); hx = a.map((q, i) => mix(q, b[i], sm(.3, .7, wj)) * sm(.05, .5, wh) * (1 - wet)); }
    let ge = side * (hx[0] + g1[0] * lgw * .95 + g2[0] * arw + g3[0] * (1 - nb) * bw2 + g4[0] * nb), gd = side * (hx[1] * .55 + g1[1] * lgw + g2[1] * arw + g3[1] * (1 - nb) * bw2 + g4[1] * nb);
    const bf = fl * sm(1.46, 1.36, y) * sm(.02, .12, z) * (1 - sm(.72, .86, z)), bq = y * 21 + z * 8 + w * 1.5 + noise(x * 5, y * 5, z * 5) * 2, bg = pow(1 - abs(sin(bq * PI)), 3) * bf; ge -= .0075 * bg; gd = max(gd, bg * .8);
    LM[v * 4] = lp; LM[v * 4 + 1] = max(wOf(/^thigh/) * sm(1.62, 1.44, y) * sm(-.3, -.08, z), wOf(/^arm/), wOf(/^shin/) * sm(.52, .78, y), wOf(/^fore/) * .8); LM[v * 4 + 2] = clamp(gd); LM[v * 4 + 3] = clamp(max(lgw, arw, neck * .7, tail * .3, fl * .3, wOf(/^hand/) * .8, wh * .55 * (1 - wet)));
    const nf = neck * sm(-.75, .25, ny) * (1 - sm(NT + 7.3, NT + 7.9, u)), nq = u * 3.3 + (noise(x * 7, y * 6, z * 6) - .5) * 1.5 + x * 3, ng = pow(1 - abs(sin(nq * PI)), 2.6) * nf; ge -= .0085 * ng - .003 * nf * (1 - ng); { const pw = pow(1 - abs(sin((nq + .2) * PI)), 5) * nf * .4 * sm(.3, .5, n2 + .1); for (let i = 0; i < 3; i++) clr[v * 3 + i] = mix(clr[v * 3 + i], col3.belly[i], pw); } LM[v * 4 + 2] = max(LM[v * 4 + 2], ng * .75);   // รอยพับขวางหลังคอ
    let e = ge + neck * (1 - .75 * sm(-.75, .25, ny)) * (.0052 * rid(u * 5.2 + w * .55) + .0016 * rid(u * 11 + w)) + tail * rid(u * 3.6 + w * .35) * min(.0035, rad * .03) + fl * (.0032 * rid(z * 17 + y * 7 + w * .9) * sm(.3, .6, n1) + .0052 * sin((z * 1.0 + (y - 1.4) * .32) * 62) * sm(.12, .24, z) * (1 - sm(.55, .68, z)) * sm(1.18, 1.3, y) * (1 - sm(1.56, 1.68, y)) + .004 * rid(y * 22 + z * 8 + w) * (1 - sm(.04, .16, abs(z - .26))) * (1 - sm(1.3, 1.44, y))) + limb * .0028 * rid(lp) + (max(wl, wa) * .0026 + wOf(/^shin/) * sm(.8, .5, y) * .0022) * rid(y * 30 + z * 34 + w * .9); e += (1 - wh) * .004 * (fbm(x * 16, y * 16, z * 16) - .5) + wh * (1 - wet) * .0022 * (fbm(x * 50, y * 50, z * 50) - .5) * 2;
    e *= 1 - wet; P[v * 3] += P[v * 3] ? nx * e : 0; P[v * 3 + 1] += ny * e; P[v * 3 + 2] += nz * e;
  }
  N = normals(P, I);
  // สะท้อนอีกข้าง
  const map = new Int32Array(n); let c = n; for (let v = 0; v < n; v++) map[v] = P[v * 3] === 0 ? v : c++; const out = (A, s) => { const o = new A.constructor(c * s); o.set(A); for (let v = 0; v < n; v++) if (map[v] !== v) for (let i = 0; i < s; i++) o[map[v] * s + i] = A[v * s + i]; return o; };
  const oP = out(P, 3), oN = out(N, 3), oS = out(SI, 4), oW = out(SW, 4), oC = out(clr, 3), oM = out(M, 4), oU = out(S, 1), oL = out(LM, 4); for (let v = n; v < c; v++) { oP[v * 3] *= -1; oN[v * 3] *= -1; for (let i = 0; i < 4; i++) if (oS[v * 4 + i] >= NC) oS[v * 4 + i] += NS; }
  for (let v = 0; v < n; v++) if (map[v] === v) for (let i = 0; i < 4; i++) if (oS[v * 4 + i] >= NC && BONES[oS[v * 4 + i]][0].startsWith('rib')) { }
  const L = I.length, oI = new Uint32Array(L * 2); oI.set(I); for (let t = 0; t < L; t += 3) { oI[L + t] = map[I[t]]; oI[L + t + 1] = map[I[t + 2]]; oI[L + t + 2] = map[I[t + 1]]; }
  const g = new THREE.BufferGeometry(), at = (k, A, s, q) => g.setAttribute(k, new THREE.BufferAttribute(A, s, q)); at('position', oP, 3); at('normal', oN, 3); at('color', oC, 3); at('aM', oM, 4); at('aU', oU, 1); at('aL', oL, 4); at('skinIndex', oS, 4); at('skinWeight', oW, 4); g.setIndex(new THREE.BufferAttribute(oI, 1)); return g;
}

/* ---------- ผิว: เกล็ด ---------- */
function scaleTex(n = 512, cells = 26) {
  const pts = [], T = new Float32Array(n * n), id = new Uint8Array(n * n), rnd = (i, j, k) => h3(i, j, k + 91); for (let j = 0; j < cells; j++) for (let i = 0; i < cells; i++) pts.push([i + .5 + (rnd(i, j, 0) - .5) * .82 + (j & 1) * .5, j + .5 + (rnd(i, j, 1) - .5) * .7, rnd(i, j, 2)]);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = x / n * cells, v = y / n * cells, a = floor(u), b = floor(v); let d1 = 9, d2 = 9, w = 0; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const I = (a + i + cells) % cells, J = (b + j + cells) % cells, p = pts[J * cells + I]; let dx = abs(p[0] - u), dy = abs(p[1] - v); if (dx > cells / 2) dx = cells - dx; if (dy > cells / 2) dy = cells - dy; const d = hypot(dx, dy); if (d < d1) { d2 = d1; d1 = d; w = p[2]; } else if (d < d2) d2 = d; } const e = d2 - d1; T[y * n + x] = sm(0, .34, e) * (.72 + .28 * w) + .22 * (1 - d1); id[y * n + x] = w * 255; }
  const A = new Uint8Array(n * n * 4), k = n / cells * .32; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * n + x, g = (a, b) => T[((b + n) % n) * n + (a + n) % n]; A[i * 4] = clamp(.5 + (g(x + 1, y) - g(x - 1, y)) * k * .5) * 255; A[i * 4 + 1] = clamp(.5 + (g(x, y + 1) - g(x, y - 1)) * k * .5) * 255; A[i * 4 + 2] = clamp(T[i] / 1.2) * 255; A[i * 4 + 3] = id[i]; }
  const t = new THREE.DataTexture(A, n, n, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
}
// ผิวย่น (ช่องยาวตั้ง) และเส้นเลือด: rg = ความชัน, b = ความสูง, a = ค่าเรียบ
function skinTex(kind, n = 512) {
  const T = new Float32Array(n * n), Q = new Float32Array(n * n), pn = (x, y, c, s) => { const X = floor(x), Y = floor(y); let a = x - X, b = y - Y; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); const f = (i, j) => h3((X + i + c * 8) % c, (Y + j + c * 8) % c, s); return mix(mix(f(0, 0), f(1, 0), a), mix(f(0, 1), f(1, 1), a), b); };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = x / n, v = y / n, i = y * n + x, w1 = pn(u * 6, v * 6, 6, 3) - .5, w2 = pn(u * 6, v * 6, 6, 4) - .5, w3 = pn(u * 18, v * 18, 18, 5) - .5;
    if (kind) { const U = u + w2 * .05 + w3 * .012, V = v + w1 * .05, a = abs(pn(U * 6 + 6, V * 2 + 2, 6, 11) - .5), b = abs(pn(U * 9 + 9, V * 6 + 6, 90, 12) - .5), br = sm(.38, .58, pn(u * 4, v * 4, 4, 14)); T[i] = max((1 - sm(.0, .04, a)) * br, .55 * (1 - sm(0, .045, b)) * sm(.5, .65, pn(u * 7, v * 7, 7, 13))); Q[i] = pn(u * 5, v * 5, 5, 21); }
    else { const cx = 26, cy = 11, U = (u + w1 * .05 + w3 * .012) * cx, V = (v + w2 * .06) * cy, A = floor(U), B = floor(V); let d1 = 9, d2 = 9; for (let j = -2; j <= 2; j++) for (let k = -2; k <= 2; k++) { const I = (A + k + cx * 4) % cx, J = (B + j + cy * 4) % cy, px = A + k + .5 + (h3(I, J, 31) - .5) * .9, py = B + j + .5 + (h3(I, J, 32) - .5) * .9, d = hypot(px - U, (py - V) * 1.1); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; } T[i] = sm(0, .3, d2 - d1) * (.8 + .2 * h3(floor(U), floor(V), 33) * 0 + .2 * (1 - d1)); Q[i] = sm(.0, .1, d2 - d1); } }
  const A = new Uint8Array(n * n * 4), k = kind ? 5 : 3.2; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * n + x, g = (a, b) => T[((b + n) % n) * n + (a + n) % n]; A[i * 4] = clamp(.5 + (g(x + 1, y) - g(x - 1, y)) * k * .5) * 255; A[i * 4 + 1] = clamp(.5 + (g(x, y + 1) - g(x, y - 1)) * k * .5) * 255; A[i * 4 + 2] = clamp(T[i]) * 255; A[i * 4 + 3] = clamp(Q[i]) * 255; }
  const t = new THREE.DataTexture(A, n, n, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
}
const FOLD = { value: 0 }; let TEX, TW, TV; const tex = () => TEX ||= scaleTex();
export function skinMat() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .7, envMapIntensity: .8 }); m.onBeforeCompile = s => {
    s.uniforms.uS = { value: tex() }; s.uniforms.uW = { value: TW ||= skinTex(0) }; s.uniforms.uV = { value: TV ||= skinTex(1) }; s.uniforms.uF = FOLD;
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
attribute vec4 aM,aL; attribute float aU; varying vec4 vM,vL; varying float vU; varying vec3 vR,vNo,vA,vB,vC;`).replace('#include <skinnormal_vertex>', `#include <skinnormal_vertex>
mat3 sk=mat3(skinMatrix[0].xyz,skinMatrix[1].xyz,skinMatrix[2].xyz); sk=normalMatrix*mat3(bindMatrixInverse)*sk*mat3(bindMatrix); vA=sk[0]; vB=sk[1]; vC=sk[2]; vR=position; vNo=normal; vM=aM; vL=aL; vU=aU;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
uniform sampler2D uS,uW,uV; uniform float uF; varying vec4 vM,vL; varying float vU; varying vec3 vR,vNo,vA,vB,vC; float gH,gI; vec3 gG;
// เกล็ดฉายสามด้าน: คืนความชัน (วัตถุ) และความสูง
vec4 trs(sampler2D T,vec3 p,vec3 w,float t){ vec4 a=texture2D(T,p.zy*t),b=texture2D(T,p.xz*t+.37),c=texture2D(T,p.xy*t+.71); return vec4(vec3(0.,a.g-.5,a.r-.5)*w.x+vec3(b.r-.5,0.,b.g-.5)*w.y+vec3(c.r-.5,c.g-.5,0.)*w.z,a.b*w.x+b.b*w.y+c.b*w.z); }
vec4 tri(vec3 p,vec3 w,float t){ vec4 a=texture2D(uS,p.zy*t),b=texture2D(uS,p.xz*t+.37),c=texture2D(uS,p.xy*t+.71); return vec4(vec3(0.,a.g-.5,a.r-.5)*w.x+vec3(b.r-.5,0.,b.g-.5)*w.y+vec3(c.r-.5,c.g-.5,0.)*w.z,a.b*w.x+b.b*w.y+c.b*w.z); }`)
    .replace('#include <color_fragment>', `#include <color_fragment>
{ vec3 n=normalize(vNo),w=pow(abs(n),vec3(5.)); w/=w.x+w.y+w.z; vec3 p=vR; vec4 A=tri(p,w,mix(8.2,8.6,vM.z)),F=tri(p+.13,w,mix(19.,21.,vM.z)),K=trs(uW,p+.05,w,3.1),E=trs(uV,p+.21,w,1.7);
  float nz=smoothstep(14.8,16.2,vU)*(1.-smoothstep(19.,19.7,vU)); float big=mix(.45,.6,vM.z)*(1.-vM.y)*(1.-.75*nz),wr=(1.-vM.y)*(1.-vM.z*.6); gG=A.xyz*big*1.05+F.xyz*(.6-.25*vM.y-.15*nz)+K.xyz*wr*mix(.35,.85,smoothstep(.35,.65,texture2D(uV,p.zy*.9).a))+E.xyz*vL.w*1.5;
  float bs=fract(vU*7.),bl=smoothstep(0.,.14,bs)*smoothstep(1.,.8,bs); gG*=1.-.6*vM.w; float nk=smoothstep(15.6,16.6,vU)*(1.-smoothstep(19.0,19.7,vU))*uF,fp=vU*36.+vR.y*9.+K.w*6.+A.w*.6; gG+=vec3(0.,.56,.83)*cos(fp)*.34*nk; gH=mix(mix(F.w,A.w,big),F.w,vM.y)*mix(1.,.8+.2*K.w/.6,wr); gH=mix(gH,bl*.8,vM.w*.75);
  { float d=abs(fract(vL.x)-.5),aw=fwidth(vL.x)*.7,ln=(1.-smoothstep(.03+aw,.13+aw,d))*vL.y*smoothstep(.25,.6,K.w+.15)*clamp(1.-aw*2.,0.,1.); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.50,.47,.33),ln*.4);   // ลายเส้นขวางบนแขนขา
    float tn=smoothstep(14.6,15.6,vU)*(1.-smoothstep(18.8,19.6,vU))+(1.-smoothstep(11.,12.5,vU))*.9,q=vU*mix(5.5,4.2,step(vU,13.))+(texture2D(uV,p.zy*1.3).a-.5)*5.,aq=fwidth(q)*.7,l2=(1.-smoothstep(.04+aq,.16+aq,abs(fract(q)-.5)))*tn*smoothstep(.4,.6,texture2D(uV,p.zy*2.3+.4).a)*(1.-vL.y)*(1.-vM.z)*clamp(1.-aq*2.,0.,1.); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.5,.47,.33),l2*.42*smoothstep(.0,.35,abs(n.x))*smoothstep(.035,.07,vColor.g));
    float cr=(1.-smoothstep(.1,.55,K.w))*wr*(1.-vL.y*.6); diffuseColor.rgb*=1.-.26*cr; diffuseColor.rgb*=1.-.62*vL.z; diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.2,1.26,1.3)+.018,E.w*vL.w*.8); }
  diffuseColor.rgb*=1.-.3*nk*smoothstep(.2,-1.,sin(fp)); diffuseColor.rgb*=mix(1.,.5+.74*gH,1.-vM.y*.6); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.22,1.2,1.16)+.012,smoothstep(.55,.85,gH)*(1.-vM.y)*.7); }`)
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(mix(.95,.58,smoothstep(.25,.8,gH)),.42,vM.y);')
    .replace('#include <normal_fragment_maps>', '{ vec3 n=normalize(vNo); vec3 g=gG-n*dot(gG,n); normal=normalize(mat3(vA,vB,vC)*(n-g*1.15)); }')
    .replace('#include <aomap_fragment>', 'float ao=vM.x*mix(.6,1.,gH); reflectedLight.indirectDiffuse*=ao; reflectedLight.indirectSpecular*=ao*ao*mix(.35,1.,gH); reflectedLight.directDiffuse*=mix(1.,ao,.45); reflectedLight.directSpecular*=mix(.4,1.,vM.x)*gH*1.2;');
  }; return m;
}
/* ---------- เขี้ยว เล็บ ตา ลิ้น ---------- */
// กรวยโค้ง: ฐานที่ a พุ่งไปทาง dir แล้วงอไปทาง bend
function horn(a, dir, bend, len, r, curve, flat = .7, seg = 14, ring = 12) {
  const d = new THREE.Vector3(...dir).normalize(), b = new THREE.Vector3(...bend); b.addScaledVector(d, -b.dot(d)).normalize(); const s = new THREE.Vector3().crossVectors(d, b), P = [], I = [], C = [], p = new THREE.Vector3(...a), t = new THREE.Vector3(), o = new THREE.Vector3(), q = new THREE.Vector3();
  for (let i = 0; i <= seg; i++) { const u = i / seg, an = curve * u; t.copy(d).multiplyScalar(cos(an)).addScaledVector(b, sin(an)); if (i) p.addScaledVector(t, len / seg); o.copy(b).multiplyScalar(cos(an)).addScaledVector(d, -sin(an)); const R = r * pow(1 - u, .75) * (1 + .1 * sin(u * 3)) + 1e-4; for (let j = 0; j <= ring; j++) { const w = j / ring * PI * 2; q.copy(p).addScaledVector(o, cos(w) * R).addScaledVector(s, sin(w) * R * flat); P.push(q.x, q.y, q.z); const k = .2 + .8 * sm(.05, .5, u) + .08 * sin(w * 5 + u * 9); C.push(k, k, k); } }
  for (let i = 0; i < seg; i++) for (let j = 0; j < ring; j++) { const k = i * (ring + 1) + j, m = k + ring + 1; I.push(k, m, k + 1, k + 1, m, m + 1); } return { P, I, C };
}
function merge(list, org = [0, 0, 0]) { const P = [], I = [], C = []; for (const q of list) { const o = P.length / 3; for (let i = 0; i < q.P.length; i++) P.push(q.P[i] - org[i % 3]); for (const i of q.I) I.push(o + i); C.push(...q.C); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); return g; }
function eyeMat() {
  const m = new THREE.MeshPhysicalMaterial({ roughness: .08, clearcoat: 1, clearcoatRoughness: .05, envMapIntensity: .45 }), u = { uP: { value: .3 } }; m.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vQ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvQ=normalize(position);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vQ; uniform float uP; float hs(float n){return fract(sin(n*91.7)*4375.5);} float ns(float x){float i=floor(x),f=fract(x);return mix(hs(i),hs(i+1.),f*f*(3.-2.*f));}').replace('#include <color_fragment>', `#include <color_fragment>
{ vec2 p=vQ.xy; float r=length(p),a=atan(p.y,p.x); float fi=ns((a+3.2)*22.+r*5.)*.6+ns((a+3.2)*55.)*.4; vec3 ir=mix(vec3(.42,.13,.045),vec3(.13,.035,.015),smoothstep(.25,.78,r)); ir*=.55+.8*fi; ir=mix(ir,vec3(.55,.24,.08),smoothstep(.5,.2,r)*.5); float pu=length(vec2(p.x/(.04+.2*uP),p.y/.5)); ir*=smoothstep(.85,1.1,pu); ir*=1.-smoothstep(.66,.8,r)*.92; if(vQ.z<0.) ir=vec3(.03); diffuseColor.rgb=ir; }`); }; return [m, u];
}
export const raptorSkin = (detail, colors) => skin(detail, { ...RAPTOR, ...colors });
export function createRaptor({ detail = .009, colors, geo } = {}) {
  const g = geo || raptorSkin(detail, colors), mat = skinMat(), bones = {}, list = BONES.map(([n, p, q]) => { const b = new THREE.Bone(); b.name = n; bones[n] = b; const o = p ? POS[p] : [0, 0, 0]; b.position.set(q[0] - o[0], q[1] - o[1], q[2] - o[2]); if (p) bones[p].add(b); return b; });
  const group = new THREE.Group(), body = new THREE.SkinnedMesh(g, mat); body.add(bones.hips); body.bind(new THREE.Skeleton(list)); body.castShadow = body.receiveShadow = true; body.frustumCulled = false; group.add(body);
  const hang = (n, geo, m) => { const o = new THREE.Mesh(geo, m); o.castShadow = o.receiveShadow = true; bones[n].add(o); return o; };
  const ivory = new THREE.MeshPhysicalMaterial({ color: '#d2c8b2', vertexColors: true, roughness: .28, clearcoat: .5, clearcoatRoughness: .2, envMapIntensity: .8 }), clawM = new THREE.MeshPhysicalMaterial({ color: '#24221f', vertexColors: true, roughness: .34, clearcoat: .35, clearcoatRoughness: .3, envMapIntensity: .9 });
  const up = [], lo = [], rn = i => h3(i, 5, 7); for (const s of [1, -1]) { const NU = 17, NL = 14; for (let i = 0; i < NU; i++) { const t = i / (NU - 1), z = mix(1.41, 1.79, t), l = (.013 + .03 * pow(sin(PI * clamp(t * .92 + .06)), 1.3)) * [1, .72, .92, .6][(i * 3 + (s > 0 ? 0 : 1)) % 4]; up.push(horn([s * LX(z) * .93, LY(z) + .007 + HY, z + HZ], [s * .16, -1, .22], [0, 0, -1], l + .006, .0056 + l * .085, .7, .58, 10, 10)); }
    for (let i = 0; i < NL; i++) { const t = i / (NL - 1), z = mix(1.43, 1.775, t), l = (.012 + .02 * pow(sin(PI * clamp(t * .88 + .1)), 1.2)) * [.75, 1, .6, .9][(i * 3 + (s > 0 ? 0 : 1)) % 4], a = J(s * JX(z) * .88, JT(z) - .008, z), dy = 1, dz = .18; lo.push(horn(a, [s * .1, dy * cos(OPEN) - dz * sin(OPEN), dy * sin(OPEN) + dz * cos(OPEN)], [0, .3, -1], l + .006, .005 + l * .085, .65, .58, 10, 10)); } }
  const tips = []; for (const q of [1, -1]) for (let i = 0; i < 24; i++) { const z = mix(1.45, 1.785, i / 23), k = .7 + .5 * h3(i, 3, q + 5); tips.push(horn([q * (LX(z) + .021), LY(z) + .007 + HY, z + HZ], [q * -.1, -1, .1], [0, 0, -1], .017 * k, .0052, .5, .6, 6, 8)); }
  const rim = hang('head', merge(tips, POS.head), ivory);   // ปลายฟันบนโผล่ใต้ริมฝีปากตอนหุบ
  const teeth = [hang('head', merge(up, POS.head), ivory), hang('jaw', merge(lo, POS.jaw), ivory)], bare = o => { const h = .05 * (1 - o); teeth[0].position.y = .012 * (1 - o); teeth[1].position.set(0, -h * cos(OPEN), -h * sin(OPEN)); teeth[1].visible = o > .02; rim.position.y = .045 * o; if (bones.tongue) bones.tongue.visible = o > .02; };   // หุบปาก = ฟันซ่อนในริมฝีปาก
  for (const [s, L] of [[1, 'L'], [-1, 'R']]) {
    const m = p => [p[0] * s, p[1], p[2]], claw = (n, t, l, r, dir, bend, cv) => { const e = t[3], b = t[2], d = dir || e.map((v, i) => v - b[i]), a = e.map((v, i) => v - d[i] / hypot(...d) * r * .4); hang(n + 'b' + L, merge([horn(m(a), m(d), bend, l, r, cv, .62)], m(b)), clawM); };
    claw('t3', TOES[0], .105, .022, [.02, .12, 1], [0, -1, 0], .75); claw('t4', TOES[1], .088, .02, [.5, .1, 1], [0, -1, 0], .75); claw('t2', TOES[2], .155, .0255, [-.05, .8, .75], [0, -.5, 1], 2.1); claw('t1', TOES[3], .035, .011, [-.1, -.4, -1], [0, -1, .2], .7);
    for (let i = 0; i < 3; i++) claw(FING[i][0], FING[i], [.062, .078, .06][i], .0125, null, [0, -.6, -1], 1.15);
  }
  // ตา
  const [em, eu] = eyeMat(), eyes = {}, lids = {}; const lidM = skinMat(); for (const [s, L] of [[1, 'L'], [-1, 'R']]) { const e = new THREE.Mesh(new THREE.SphereGeometry(ER, 40, 30), em), o = new THREE.Group(); o.position.set(EYE[0] * s, EYE[1] - POS.head[1], EYE[2] - POS.head[2]); o.scale.set(1, .93, 1); o.rotation.set(0, s * 1.12, s * -.2, 'YXZ'); e.castShadow = false; o.add(e); bones.head.add(o); eyes[L] = e;
    const lm = new THREE.MeshStandardMaterial({ color: '#33342a', roughness: .85, envMapIntensity: .5, side: THREE.DoubleSide }), mk = f => { const q = new THREE.Mesh(new THREE.SphereGeometry(ER * 1.07, 32, 14, 0, PI * 2, 0, PI / 2), lm); q.scale.y = f; const w = new THREE.Group(); w.add(q); o.add(w); return w; }; lids[L] = [mk(1), mk(-1)]; }
  // ลิ้น
  { const N = 22, R = 14, P = [], I = [], Cc = []; for (let i = 0; i <= N; i++) { const u = i / N, z = mix(1.42, 1.735, u), w = .029 * pow(1 - pow(u, 4), .6) * mix(1, .66, u) + 2e-4, h = .016 * pow(1 - pow(u, 4), .5) + 1e-4, y = JT(z) - .02 + .01 * sin(u * PI) + .012 * u ** 4; for (let j = 0; j <= R; j++) { const a = j / R * PI * 2, q = J(cos(a) * w, y + sin(a) * h - .0065 * exp(-((cos(a) * 5) ** 2)) * (sin(a) > 0) + .0014 * sin(u * 95 + cos(a) * 3) * (sin(a) > .2), z); P.push(...q); const k = (.1 + .8 * sm(0, .5, u)) * (1 - .5 * exp(-((cos(a) * 5) ** 2)) * (sin(a) > 0)) * (.8 + .35 * noise(u * 40, a * 5, 3)); Cc.push(k, k * mix(.9, 1, u), k * mix(.9, 1, u)); } } for (let i = 0; i < N; i++) for (let j = 0; j < R; j++) { const k = i * (R + 1) + j, m = k + R + 1; I.push(k, m, k + 1, k + 1, m, m + 1); } const t = merge([{ P, I, C: Cc }], POS.jaw), o = hang('jaw', t, new THREE.MeshPhysicalMaterial({ color: '#a3716b', vertexColors: true, roughness: .55, clearcoat: .3, clearcoatRoughness: .4, envMapIntensity: .45, side: THREE.DoubleSide })); bones.tongue = o; }
  // เกล็ดสันหลัง
  { const P = [], N = [], I = [], SI = [], SW = [], CC = [], M = [], U = []; let u = 1.2, k = 0; const pos = g.attributes.position, nrm = g.attributes.normal, mid = []; for (let i = 0; i < pos.count; i++) if (pos.getX(i) === 0 && nrm.getY(i) > .1) { const [a, b] = axis(pos.getY(i), pos.getZ(i)); if (b > 0) mid.push([a, i]); } mid.sort((a, b) => a[0] - b[0]);
    const top = SEG.length - .15; while (u < top) { let q = mid[0]; for (const w of mid) if (abs(w[0] - u) < abs(q[0] - u)) q = w; const i = q[1], n = [0, nrm.getY(i), nrm.getZ(i)], f = sin(clamp((u - 1) / (top - 1)) * PI), H = (.003 + .004 * f) * (u > NT + 3.2 ? .35 : 1) * (.8 + .4 * h3(k, 1, 2)), Lb = .012 + .013 * f; const hn = horn([0, pos.getY(i) - n[1] * .005, pos.getZ(i) - n[2] * .005], n, [0, n[2], -n[1]], H + .005, Lb, .75, .38, 6, 8), o = P.length / 3; P.push(...hn.P); I.push(...hn.I.map(a => a + o)); for (let v = 0; v < hn.P.length / 3; v++) { for (let j = 0; j < 4; j++) { SI.push(g.attributes.skinIndex.getComponent(i, j)); SW.push(g.attributes.skinWeight.getComponent(i, j)); } const c = .9 + .5 * hn.C[v * 3]; CC.push(.055 * c, .052 * c, .045 * c); M.push(.9, 0, .3, 0); U.push(u); } u += (.1 + .05 * f) * (u < NT ? .75 : 1); k++; }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('color', new THREE.Float32BufferAttribute(CC, 3)); q.setAttribute('aM', new THREE.Float32BufferAttribute(M, 4)); q.setAttribute('aL', new THREE.Float32BufferAttribute(new Float32Array(U.length * 4), 4)); q.setAttribute('aU', new THREE.Float32BufferAttribute(U, 1)); q.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(SI, 4)); q.setAttribute('skinWeight', new THREE.Float32BufferAttribute(SW, 4)); q.setIndex(I); q.computeVertexNormals(); const o = new THREE.SkinnedMesh(q, mat); o.bind(body.skeleton, body.bindMatrix); o.castShadow = true; o.frustumCulled = false; group.add(o); }
  return { bare, group, body, bones, eyes, lids, pupil: eu.uP, fold: FOLD, rest: POS, tris: g.index.count / 3 };
}
