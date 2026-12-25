// ไดโนตัวใหญ่ทรงเดียวกับน้องส้ม เดินผ่านหลังถ้ำตอนทุกคนซ่อนอยู่ข้างใน
// เท้าวางตรงจุดจริงทุกก้าว (คำนวณข้อเข่าจากตำแหน่งเท้า) จึงไม่ลื่นไถล
import * as THREE from 'three';
import { createRex } from './rex.js?v=1798168161';
import { fromCave } from './home.js?v=1798168161';
const { sin, cos, min, max, PI, sqrt, acos, atan2, abs } = Math, TAU = PI * 2;
const SC = 4.7, BACK = -14.5, SPAN = 18, SIDE = 1.7, DUTY = .64, A = .25, CYC = 2 * A / DUTY * SC, V = 2.15;   // ขนาด, ห่างหลังถ้ำ, ระยะเดินซ้ายขวา, ระยะต่อรอบก้าว, ความเร็ว
const L1 = Math.hypot(.4, .05), L2 = Math.hypot(.27, .02), TOE = .26;
const sm = (a, b, x) => { x = min(1, max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, cl = (x, a, b) => min(b, max(a, x));
export function createGiant(scene, ground, onStep, onGrowl) {
  const x = createRex({ detail: .026 }), B = x.bones, g = x.group, RP = x.restPos; g.scale.setScalar(SC); g.visible = false; scene.add(g);
  g.traverse(o => { if (o.isMesh) o.castShadow = false; });
  // เงาใต้ตัว
  { const c = document.createElement('canvas'); c.width = c.height = 128; const q = c.getContext('2d'), gr = q.createRadialGradient(64, 64, 4, 64, 64, 64); gr.addColorStop(0, 'rgba(6,12,8,.75)'); gr.addColorStop(.55, 'rgba(6,12,8,.4)'); gr.addColorStop(1, 'rgba(6,12,8,0)'); q.fillStyle = gr; q.fillRect(0, 0, 128, 128); const m = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 2.6), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 })); m.rotation.x = -PI / 2; m.position.set(0, .05, -.1); g.add(m); }
  const O = new THREE.Vector3(), D = new THREE.Vector3(); let dir = 1, s = 0, v = 0, t = 0, stop = 0, hold = 0, n = [0, 0], y0 = 0, pt = [0, 0, 0], lk = 0, gr = false;
  const leg = (k, L, ph, hy, hz, hp, hr, side, yw) => {   // k = ซ้าย/ขวา, ph = จังหวะก้าว 0..1 (0 = เท้าแตะพื้น)
    let z, y = .15, p;
    if (ph < DUTY) { const q = ph / DUTY; z = A - 2 * A * q; p = .62 * sm(.68, 1, q) - .16 * (1 - sm(0, .1, q)); }
    else { const q = (ph - DUTY) / (1 - DUTY), e = q * q * (3 - 2 * q); z = -A + 2 * A * (.35 * q + .65 * e); y += .17 * sin(PI * q) * (1 - .25 * q); p = .62 * (1 - sm(0, .55, q)) - .16 * sm(.45, 1, q); }
    { const q = max(0, p); y += TOE * sin(q) - .15 * (1 - cos(q)); z += TOE * (1 - cos(q)) + .15 * sin(q) - .13; }
    const jy = hy + .02 * cos(hp) + .02 * sin(hp) + k * .32 * sin(hr), jz = hz + .02 * sin(hp) - .02 * cos(hp) - k * .32 * sin(yw), dy = y - jy, dz = z - jz, d = cl(Math.hypot(dy, dz), .2, L1 + L2 - .003);
    const th = atan2(-dz, -dy) - acos(cl((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1)), kn = PI - acos(cl((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2), -1, 1));
    B['thigh' + L].rotation.set(th - hp, -yw, -hr - side / max(.4, -dy)); B['shin' + L].rotation.x = kn; B['foot' + L].rotation.x = p - th - kn;
  };
  const quake = createQuake(scene);
  x.dye({ base: '#4b4846', dark: '#5a1410', cream: '#8d8172', eye: '#e0480c' });   // สีของตัวเอง ไม่ตามสีที่เลือกให้น้องส้ม
  const api = { on: false, x, g, k: 0, gait: () => s / CYC, get t() { return t; }, get left() { return api.on ? 1 : 0; }, get hold() { return hold; }, get s() { return s; },
    line: null, ground: null, start(line, gnd) { api.line = line || null; api.ground = gnd || ground; dir = -dir; api.on = g.visible = true; s = 0; v = V; t = 0; hold = 0; gr = false; n = [0, 0]; const mid = SPAN / CYC; stop = (Math.round(mid) + .05) * CYC; x.resetPose(); pt = [0, 0, 0]; lk = 0; },
    end() { api.on = g.visible = false; },
    update(dt) {
      quake.update(dt); if (!api.on) return; t += dt;
      // เดินมา ค่อย ๆ หยุดหลังถ้ำ ก้มมองหา แล้วเดินต่อ
      const left = stop - s; if (hold < 4.2 && left < 1.7) { if (left > .004) { v = max(.05, V * sqrt(max(0, left / 1.7))); s += min(left, v * dt); } else { v = 0; s = stop; hold += dt; } } else { v += (V - v) * (1 - Math.exp(-dt * 1.5)); s += v * dt; }
      const w = v / V, c = s / CYC, m = c * TAU, br = sin(t * 1.25), look = sm(.1, 1.3, hold) * (1 - sm(3.1, 4.3, hold)); lk += (look - lk) * (1 - Math.exp(-dt * 4));
      const u = s - SPAN; if (api.line) { const [a, b] = api.line, k = .5 + u / 42; O.set(a.x + (b.x - a.x) * k, 0, a.z + (b.z - a.z) * k); D.copy(b).sub(a).normalize(); } else fromCaveTo(O, dir * (u - 1.1) / 1.45 + SIDE, BACK); const y = api.ground(O.x, O.z); y0 = t < dt * 1.5 ? y : y0 + (y - y0) * (1 - Math.exp(-dt * 2)); g.position.set(O.x, y0, O.z); g.rotation.y = atan2(D.x, D.z);
      // ลำตัว: ทิ้งน้ำหนักลงขาที่ยืน ย่อรับตอนเท้าแตะ
      const bob = -.062 + .018 * cos(m * 2 - 2.1) * (.25 + .75 * w) + .004 * br, side = .05 * sin(m + .75), hp = .07 + .018 * cos(m * 2 - 1.2) * w + .05 * lk, hr = .045 * sin(m + .75) * (.4 + .6 * w), hy = cos(m - .2) * .07 * w;
      B.hips.position.set(RP.hips.x + side, RP.hips.y + bob, RP.hips.z); B.hips.rotation.set(hp, hy, -hr * .6);
      const hh = .8 + bob; [['L', 1, 0], ['R', -1, .5]].forEach(([L, k, o], i) => { const q = c + o, ph = q - Math.floor(q); leg(k, L, ph, hh, -.1, hp, -hr * .6, side, hy); const f = Math.floor(q); if (f > n[i]) { n[i] = f; if (t > .2) { B['foot' + L].getWorldPosition(O); quake.hit(O, onStep?.(O, i) ?? 1, api.line, y0); } } });
      B.spine.rotation.set(-.02, -hy * .5, hr * .3); B.chest.rotation.set(-.02 + .012 * br, -hy * .7, hr * .45 + .02 * sin(m) * w);
      const sd = -dir;   // ด้านที่หันเข้าหาถ้ำ
      B.neck.rotation.set(.1 + .03 * cos(m * 2 - 2.6) * w + .2 * lk, -hy * .4 + sd * .42 * lk, 0); B.neck2.rotation.set(.04, sd * .2 * lk, 0); B.head.rotation.set(-.1 - .035 * cos(m * 2 - 3) * w + .12 * lk + .03 * sin(t * 2.6) * lk, sd * (.5 * lk + .16 * sin(max(0, hold - 1) * 1.5) * lk) + .06 * sin(t * .6), sd * .07 * lk);
      for (let i = 0; i < 3; i++) { const q = x.tail[i]; if (q) B[q.n].rotation.set([-.06, .03, .06][i] - .02 * cos(m * 2 - 2.4 - i * .7) * w, (.13 * sin(m - .9 - i * .75) * (.25 + .75 * w) + .035 * sin(t * .8 - i)) * (1 + .25 * i), 0); }
      for (const [L, k] of [['L', 1], ['R', -1]]) { B['arm' + L].rotation.set(.12 + .1 * k * sin(m) * w, 0, k * .04); B['fore' + L].rotation.x = -.18 + .06 * k * sin(m - .7) * w; }
      B.belly && B.belly.scale.setScalar(1 + .015 * br); const roar = sm(1.5, 1.9, hold) * (1 - sm(2.7, 3.2, hold)); if (hold > 1.5 && !gr) { gr = true; onGrowl?.(g.position); }
      const bl = (t % 5.3) < .22 ? sin((t % 5.3) / .22 * PI) : 0; x.jaw(.3 + .05 * br + .6 * roar + .02 * sin(t * 31) * roar); x.lid((.66 - .06 * roar) * (1 - bl)); x.mood(1.25, 0); x.look(sd * .22 * lk, -.06 - .12 * lk); x.pupil(.2); x.grin(-.8 + .1 * roar);
      if (s > SPAN * 2) api.end();
    } };
  function fromCaveTo(o, lx, lz) { const a = fromCave(lx, lz), b = fromCave(lx + dir, lz); o.copy(a); D.copy(b).sub(a).normalize(); }
  return api;
}

// ฝุ่นฟุ้งใต้เท้า กับเศษหินและผงร่วงจากปากถ้ำ เกิดตรงจังหวะเท้าแตะพื้น
function createQuake(scene) {
  const c = document.createElement('canvas'); c.width = c.height = 64; const q = c.getContext('2d'); for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 15 * sqrt(i / 26), X = 32 + cos(a) * r, Y = 32 + sin(a) * r, h = q.createRadialGradient(X, Y, 0, X, Y, 15); h.addColorStop(0, 'rgba(255,255,255,.34)'); h.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = h; q.fillRect(0, 0, 64, 64); }
  const tex = new THREE.CanvasTexture(c), P = Array.from({ length: 44 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: '#b5ad9a', transparent: true, depthWrite: false, opacity: 0 })); s.visible = false; scene.add(s); return { s, t: 9, d: 1, v: new THREE.Vector3(), z: 1, o: 0 }; }); let pi = 0;
  const N = 46, rock = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: '#3a3832', roughness: 1, envMapIntensity: .3 }), N), S = Array.from({ length: N }, () => ({ p: new THREE.Vector3(0, -9, 0), v: new THREE.Vector3(), w: 0, a: 0, r: 0, t: 9, b: 0 })), o = new THREE.Object3D(); rock.frustumCulled = false; rock.castShadow = true; rock.visible = false; scene.add(rock); let si = 0;
  const R = (a, b) => a + (b - a) * Math.random();
  const puff = (x, y, z, vx, vy, vz, size, d, op) => { const k = P[pi = (pi + 1) % P.length]; k.s.position.set(x, y, z); k.v.set(vx, vy, vz); k.z = size; k.d = d; k.o = op; k.t = 0; k.s.material.rotation = R(0, TAU); k.s.visible = true; };
  return {
    hit(p, n, out, gy = 0) {
      for (let i = 0; i < 11; i++) { const a = i / 11 * TAU + R(-.3, .3), v = R(2, 4); puff(p.x + cos(a) * .8, gy + .35, p.z + sin(a) * .8, cos(a) * v, R(.3, 1), sin(a) * v, R(1.9, 3.1), R(1.1, 1.9), .8); }
      if (out) return; const m = Math.round(4 + 10 * n); for (let i = 0; i < m; i++) { const k = S[si = (si + 1) % N], lx = R(-1.7, 1.7), w = fromCave(lx, R(1.7, 2.35)); k.p.set(w.x, 1.45 * (3.1 - .5 * lx * lx * .55) - R(0, .3), w.z); k.v.set(R(-.3, .3), R(-.6, 0), R(0, .5)); k.r = R(.025, .06) * (Math.random() < .2 ? 1.7 : 1); k.w = R(-9, 9); k.a = R(0, 6); k.t = -R(0, .22); k.b = 0; }
      for (let i = 0; i < 3 + 3 * n; i++) { const lx = R(-1.6, 1.6), w = fromCave(lx, 2.2); puff(w.x, 1.45 * (3 - .28 * lx * lx), w.z, R(-.1, .1), -R(.5, 1.1), R(0, .2), R(.5, .9), R(1.1, 1.8), .5 * n); }
    },
    update(dt) {
      for (const k of P) { if (k.t >= k.d) { k.s.visible = false; continue; } k.t += dt; const u = min(1, k.t / k.d), e = Math.exp(-dt * 2.2); k.s.position.addScaledVector(k.v, dt); k.v.multiplyScalar(e); k.s.scale.setScalar(k.z * (.6 + 1.5 * sqrt(u))); k.s.material.opacity = k.o * min(1, u * 9) * (1 - u) * (1 - u); }
      let live = false; S.forEach((k, i) => { k.t += dt; const on = k.t > 0 && k.t < 5; if (on) { live = true; if (k.b < 3) { k.v.y -= 9.8 * dt; k.p.addScaledVector(k.v, dt); k.a += k.w * dt; if (k.p.y < k.r) { k.p.y = k.r; k.v.y *= -.32; k.v.x *= .5; k.v.z *= .5; k.w *= .4; k.b++; } } } o.position.copy(k.p); o.rotation.set(k.a, k.a * .7, 0); o.scale.setScalar(on ? k.r * min(1, (5 - k.t) * 2) : 0); o.updateMatrix(); rock.setMatrixAt(i, o.matrix); }); rock.visible = live; rock.instanceMatrix.needsUpdate = true;
    } };
}
