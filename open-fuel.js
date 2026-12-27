// เชื้อเพลิงของยาน: เก็บได้สูงสุด 5 ถัง ถังบินอยู่บนเกาะและบนฟ้า ถังดำน้ำอยู่ใต้น้ำ
import * as THREE from 'three';
import { groundY, slope, seaR, inCave, ISLES } from './open-world.js?v=1798399834';

const { min, max, abs, sin, cos, hypot, PI } = Math, TAU = PI * 2, V3 = THREE.Vector3;
export const FULL = 5; const FLY = 12, DIVE = 16, BACK = 45, C = { a: '#ff9a35', s: '#3fe0ff' };

export function createFuel({ scene, isle, P, lead, DN, gear, play, snd, fx, toast }) {
  const F0 = play.save.fuel, T = { a: F0?.a ?? FULL, s: F0?.s ?? FULL }; play.save.fuel = T;
  /* ---------- ถังโลหะ: ตัวถังเหล็กรมดำ ฝาหัวท้าย โครงกันกระแทก แถบพลังเรืองแสง ---------- */
  const join = L => { const P0 = [], N = [], I = []; for (const g of L) { const o = P0.length / 3; P0.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); for (const i of g.index.array) I.push(i + o); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P0, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return g; };
  const lathe = p => { const g = new THREE.LatheGeometry(p.map(q => new THREE.Vector2(...q)), 28); g.computeVertexNormals(); return g; }, at = (g, x, y, z) => g.translate(x, y, z);
  const shell = join([lathe([[0, -.62], [.27, -.62], [.33, -.57], [.33, -.44], [.28, -.40], [.28, -.30], [.25, -.28]]), lathe([[.25, .28], [.28, .30], [.28, .40], [.33, .44], [.33, .57], [.27, .62], [.12, .63], [.12, .72], [.08, .75], [0, .75]]),
    ...[0, 1, 2, 3].map(i => at(new THREE.BoxGeometry(.075, .92, .075), cos(i * PI / 2 + .785) * .30, 0, sin(i * PI / 2 + .785) * .30)), new THREE.TorusGeometry(.17, .028, 10, 24, PI).translate(0, .66, 0)]);
  const cell = join([new THREE.CylinderGeometry(.215, .215, .58, 28, 1, true), ...[-.14, .14].map(y => new THREE.TorusGeometry(.222, .014, 8, 28).rotateX(PI / 2).translate(0, y, 0))]);
  const steel = new THREE.MeshStandardMaterial({ color: '#767b80', metalness: .88, roughness: .34, envMapIntensity: 1.6 }), O = new THREE.Object3D();
  const kinds = {}; for (const k of ['a', 's']) { const n = k === 'a' ? 34 : 22, sh = new THREE.InstancedMesh(shell, steel, n), gl = new THREE.InstancedMesh(cell, new THREE.MeshBasicMaterial({ color: new THREE.Color(C[k]).multiplyScalar(1.7), side: 2 }), n); sh.castShadow = true; sh.frustumCulled = gl.frustumCulled = false; scene.add(sh, gl); kinds[k] = { sh, gl }; }
  /* ---------- วางถัง: ตำแหน่งเดิมทุกครั้ง ไม่ทับต้นไม้หิน ---------- */
  let seed = 7123; const rr = (a, b) => { seed = (seed * 16807) % 2147483647; return a + (b - a) * seed / 2147483647; }, cans = [], far = (k, x, z, d) => cans.every(c => c.k !== k || hypot(c.x - x, c.z - z) > d);
  const put = (k, x, y, z, sky) => cans.push({ k, x, y, z, sky, t: 0, on: 1, r: rr(0, TAU), s: 0 });
  for (let i = 0, n = 0; i < 6000 && n < 24; i++) { const x = rr(-125, 125), z = rr(-125, 125), h = groundY(x, z), [sx, sz] = slope(x, z, .8); if (h < .7 || h > 24 || hypot(sx, sz) > .55 || inCave(x, z) > .02 || hypot(x, z) < 12 || !isle.free(x, z, 1) || !far('a', x, z, i < 3500 ? 26 : 17)) continue; put('a', x, h + .95, z); n++; }
  // ถังบนฟ้า: ลอยเหนือยอดไม้ให้ยานรบบินเก็บ
  for (let i = 0, n = 0; i < 900 && n < 10; i++) { const x = rr(-95, 95), z = rr(-95, 95), h = max(0, groundY(x, z)); if (h > 14 || !far('a', x, z, 20) || ISLES.some(q => hypot(q.x - x, q.z - z) < 28)) continue; put('a', x, h + 37, z, 1); n++; }
  for (let i = 0, n = 0; i < 9000 && n < 22; i++) { const x = rr(-170, 170), z = rr(-170, 170), h = groundY(x, z); if (h > -5.2 || hypot(x, z) > seaR(x, z) - 9 || !far('s', x, z, i < 5000 ? 30 : 18)) continue; put('s', x, n % 2 ? h + 1.4 : max(h + 1.4, -3.2), z); n++; }
  /* ---------- หน้าปัด ---------- */
  const el = document.querySelector('#fuel'), bars = [...el.querySelectorAll('i')]; let shown = '', hold = 0, warn = 0, full = 0, sT = 0; const q = new V3();
  const low = k => toast(k === 'a' ? 'เชื้อเพลิงบินหมด หาถังสีส้มบนเกาะ' : 'เชื้อเพลิงดำน้ำหมด หาถังสีฟ้าในน้ำ', 3);
  const me = { T, cans, get near() { const l = lead(), k = me.kind(); if (!gear.rides || T[k] > 2.2) return null; const p = P(l); let b = null, bd = 1e9; for (const c of cans) if (c.on && c.k === k) { const d = hypot(c.x - p.x, c.z - p.z); if (d < bd) { bd = d; b = c; } } return b && { c: b, col: C[k] }; }, COL: C,
    kind: () => { const l = lead(), p = P(l); return !l.air && (l.dp > .1 || p.y < 1.4 && groundY(p.x, p.z) < -.8) ? 's' : 'a'; },
    // ถามก่อนขึ้นบินหรือดำน้ำ: หมดแล้วบอกทางไปหาถัง
    can(k) { if (T[k] > .12) return true; if (warn <= 0) { warn = 3; low(k); snd.play('ping', { gain: .2, rate: .6 }); } hold = 3; return false; },
    use(k, dt) { if (T[k] <= 0) return false; const was = Math.ceil(T[k]); T[k] = max(0, T[k] - dt / (k === 'a' ? FLY : DIVE)); if (T[k] <= 0) { toast(k === 'a' ? 'เชื้อเพลิงหมด กำลังร่อนลงจอด' : 'เชื้อเพลิงหมด กำลังลอยขึ้นผิวน้ำ', 3); play.store(); return false; } if (Math.ceil(T[k]) < was && Math.ceil(T[k]) === 1) { toast('เหลือถังสุดท้ายแล้ว', 2); snd.play('ping', { gain: .25, rate: .7 }); } return true; },
    tick(dt, t) { hold -= dt; warn -= dt; full -= dt; const l = lead(), p = P(l), R = gear.rides ? 3 : 1.7, up = gear.rides ? 1 : .8;
      const n = { a: 0, s: 0 }; for (const c of cans) { if (!c.on) { if ((c.t -= dt) <= 0) c.on = 1; } const d = hypot(c.x - p.x, c.z - p.z), y = c.y + .10 * sin(t * 1.6 + c.r); c.s += ((c.on ? 1 : 0) - c.s) * (1 - Math.exp(-dt * 7));
        if (gear.rides && c.on && d < R && abs(p.y + up - c.y) < (c.sky ? 4 : 2.6) && !l.lift) { if (T[c.k] > FULL - .08) { if (full <= 0) { full = 8; toast('ถังเต็มแล้ว 5/5', 1.8); hold = 2.5; } } else { c.on = 0; c.t = BACK; T[c.k] = min(FULL, T[c.k] + 1); play.store(); hold = 3.5; me.last = c.k; toast(`${c.k === 'a' ? 'เชื้อเพลิงบิน' : 'เชื้อเพลิงดำน้ำ'} ${Math.ceil(T[c.k] - .05)}/5`, 1.8); play.puff({ x: c.x, y: c.y, z: c.z }, 18, { c: C[c.k], up: 2, sp: 2.8, s: .22, L: .7 }); fx.wave?.({ x: c.x, y: c.y - .6, z: c.z }, C[c.k], 5); snd.play('charge', { gain: .4, rate: 1.5 }); fx.buzz(25); for (const e of DN) e.joy = max(e.joy, .6); } }
        if (gear.rides && d < 130 && c.s > .02) { const K = kinds[c.k]; O.position.set(c.x, y, c.z); O.rotation.set(.16 * sin(t * .9 + c.r), t * .8 + c.r, 0); O.scale.setScalar(c.s * (c.sky ? 1.7 : 1.1)); O.updateMatrix(); const i = n[c.k]++; K.sh.setMatrixAt(i, O.matrix); K.gl.setMatrixAt(i, O.matrix); } }
      for (const k in kinds) { const K = kinds[k]; K.sh.count = K.gl.count = n[k]; K.sh.instanceMatrix.needsUpdate = K.gl.instanceMatrix.needsUpdate = true; }
      if ((sT += dt) > 5) { sT = 0; if (gear.rides) play.store(); }
      const k = gear.rides ? me.kind() : hold > 0 ? me.last || 'a' : '', v = k ? k + Math.round(T[k] * 20) : ''; if (v !== shown) { shown = v; el.hidden = !k; if (k) { el.style.setProperty('--c', C[k]); el.classList.toggle('low', T[k] <= 1); el.setAttribute('aria-label', `เชื้อเพลิง ${Math.ceil(T[k])} จาก 5 ถัง`); bars.forEach((b, i) => b.style.setProperty('--v', min(1, max(0, T[k] - i)) * 100 + '%')); } } } };
  return me;
}
