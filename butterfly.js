// ผีเสื้อปีกน้ำเงิน: กระพือเป็นจังหวะ ร่อนสลับ บินส่าย ๆ และเกาะพักได้
import * as THREE from 'three';
const { sin, cos, PI, exp, min, max, hypot, atan2 } = Math;
function wingArt() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
  // โคนปีกอยู่ซ้าย หัวอยู่ด้านบน
  const fore = () => { x.beginPath(); x.moveTo(4, 128); x.bezierCurveTo(40, 60, 130, 8, 236, 12); x.bezierCurveTo(254, 40, 226, 104, 196, 132); x.bezierCurveTo(130, 148, 60, 142, 4, 132); x.closePath(); };
  const hind = () => { x.beginPath(); x.moveTo(4, 128); x.bezierCurveTo(70, 128, 150, 130, 186, 146); x.bezierCurveTo(206, 180, 176, 226, 134, 240); x.bezierCurveTo(84, 250, 34, 200, 4, 136); x.closePath(); };
  for (const [f, cx, cy, R] of [[hind, 70, 160, 122], [fore, 70, 100, 168]]) {
    const g = x.createRadialGradient(cx, cy, 6, cx, cy, R); g.addColorStop(0, '#6b4a2c'); g.addColorStop(.35, '#b08a58'); g.addColorStop(.62, '#8a6238'); g.addColorStop(.78, '#3c2a1a'); g.addColorStop(.9, '#0b0d14'); f(); x.fillStyle = g; x.fill();
    x.save(); f(); x.clip(); x.strokeStyle = 'rgba(8,16,34,.55)'; x.lineWidth = 1.6; for (let i = 0; i < 9; i++) { const a = f === fore ? -1.12 + i * .15 : .02 + i * .17; x.beginPath(); x.moveTo(4, 130); x.quadraticCurveTo(4 + cos(a) * 120, 130 + sin(a) * 105, 4 + cos(a) * 270, 130 + sin(a) * 260); x.stroke(); }
    x.strokeStyle = '#0a0b10'; x.lineWidth = 9; f(); x.stroke(); x.fillStyle = 'rgba(236,240,244,.85)'; for (let i = 0; i < 6; i++) { const [px, py] = f === fore ? [232 - i * 6.5, 34 + i * 17] : [186 - i * 9, 168 + i * 13]; x.beginPath(); x.arc(px, py, 2.6, 0, 7); x.fill(); } x.restore();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
export function createButterfly(scene) {
  const g = new THREE.Group(), map = wingArt(), bend = { value: 0 }, wings = [];
  const mat = new THREE.MeshStandardMaterial({ map, alphaTest: .45, side: THREE.DoubleSide, roughness: .42, metalness: .15, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .5 });
  mat.onBeforeCompile = s => { s.uniforms.uB = bend; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uB;').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.y+=uB*position.x*position.x*3.;'); };
  for (const s of [1, -1]) { const q = new THREE.PlaneGeometry(.27, .27, 6, 4); q.rotateX(-PI / 2); q.translate(.135, 0, 0); q.rotateX(0); const p = new THREE.Group(), m = new THREE.Mesh(q, mat); m.castShadow = true; m.scale.z = -1; const inner = new THREE.Group(); inner.scale.x = s; inner.add(m); p.add(inner); p.position.y = .008; g.add(p); wings.push([p, s]); }
  const dark = new THREE.MeshStandardMaterial({ color: '#1a1512', roughness: .8 }), bit = (r, L, z) => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), dark); m.scale.set(r, r, L); m.position.z = z; g.add(m); };
  bit(.011, .05, -.045); bit(.015, .028, .01); bit(.012, .013, .043);
  for (const s of [1, -1]) { const c = new THREE.QuadraticBezierCurve3(new THREE.Vector3(s * .005, .008, .05), new THREE.Vector3(s * .02, .035, .085), new THREE.Vector3(s * .042, .036, .118)); g.add(new THREE.Mesh(new THREE.TubeGeometry(c, 8, .0016, 4), dark)); }
  g.scale.setScalar(1.6); g.visible = false; scene.add(g);
  const p = new THREE.Vector3(), v = new THREE.Vector3(), to = new THREE.Vector3(), d = new THREE.Vector3(); let ph = 0, glide = 0, gt = 1, yaw = 0, spread = 1, seat = null, sit = 0, seatYaw = 0, drop = false, soft = 1;
  return { p, to, speed: 2, avoid: null, get on() { return g.visible; }, get sat() { return sit > .98; },
    enter(x, y, z) { p.set(x, y, z); v.set(0, 0, 0); seat = null; sit = 0; drop = false; soft = 1; g.visible = true; }, hide() { g.visible = false; },
    perch(f) { seat = f; }, free() { if (seat) { v.set(0, 2.6, 0); if (drop || sit) soft = .36; } seat = null; sit = 0; drop = false; },
    update(dt, t) {
      if (!g.visible) return; if (seat) { const s = seat(); to.copy(s.p); seatYaw = s.yaw; if (!drop && !sit) { to.y += .62; if (hypot(to.x - p.x, to.z - p.z) < .16 && p.y > s.p.y + .3) { drop = true; to.y = s.p.y; } } }
      d.copy(to).sub(p); const L = d.length(), sp = min(this.speed, L * 3.2);
      if (seat && (drop && L < .07 || sit > 0)) { sit = min(1, sit + dt * 5); p.lerp(to, sit); v.set(0, 0, 0); }
      else { const w = min(1, L * 1.4) * (drop ? .25 : 1); d.multiplyScalar(sp / (L || 1)); d.x += .55 * w * sin(t * 3.1) + .35 * w * sin(t * 5.3 + 1); d.z += .55 * w * cos(t * 2.7 + 2) + .3 * w * sin(t * 6.1); d.y += .5 * w * sin(t * 4.3) + .3 * w * sin(t * 7.7 + 1); v.lerp(d, 1 - exp(-dt * 4.2)); p.addScaledVector(v, dt); if (p.y < .35) p.y = .35; soft = min(1, soft + dt * 2.6); if (drop) p.y = max(p.y, to.y + hypot(to.x - p.x, to.z - p.z) * 1.1); else if (this.avoid) this.avoid(p, v, soft); }
      if ((gt -= dt) < 0) { glide = glide ? 0 : 1; gt = glide ? .12 + Math.random() * .22 : .5 + Math.random() * .9; }
      const rest = sit > 0, rate = rest ? 2.1 : glide && v.y < .3 ? 4 : 36; ph += dt * rate; spread += ((rest ? .62 : glide ? .35 : 1) - spread) * (1 - exp(-dt * 10));
      const a = rest ? .75 + .55 * sin(ph) : max(drop ? .1 : -9, .28 + .92 * spread * sin(ph)); for (const [w, s] of wings) w.rotation.z = s * a; bend.value = rest ? 0 : -.5 * spread * cos(ph);
      const wy = rest ? seatYaw : hypot(v.x, v.z) > .12 ? atan2(v.x, v.z) : yaw; yaw += atan2(sin(wy - yaw), cos(wy - yaw)) * (1 - exp(-dt * 7));
      g.position.copy(p); if (!rest) g.position.y -= .022 * sin(ph) * spread; else g.position.y += .02; g.rotation.set(rest ? -.5 : -.35 - .12 * max(-1, min(1, v.y)), yaw, 0, 'YXZ');
    } };
}
