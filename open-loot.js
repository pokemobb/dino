// ชิ้นส่วนที่หลุดจากซากบอสใต้น้ำ: วางบนพื้นทะเลข้างซาก มีลำแสงชี้ ว่ายเข้าใกล้แล้วเก็บ ไม่เก็บก็ไม่หาย (เข้ากระเป๋าเองตอนออกจากทะเล)
import * as THREE from 'three';
const { sin, cos, min, max, hypot, exp, PI } = Math;
const COL = { shark: '#ffa04d', abyss: '#6dffd0', jelly: '#c58bff' };
function geo(k) {
  if (k === 'shark') { const s = new THREE.Shape(); [[-.5, .28], [-.2, .52], [.34, .46], [.56, .08], [.3, -.44], [-.12, -.56], [-.54, -.2]].forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); const g = new THREE.ExtrudeGeometry(s, { depth: .1, bevelEnabled: true, bevelThickness: .06, bevelSize: .07, bevelSegments: 2, curveSegments: 1 }); g.translate(0, 0, -.05); const P = g.attributes.position; for (let i = 0; i < P.count; i++) P.setZ(i, P.getZ(i) - .35 * P.getX(i) ** 2 - .2 * P.getY(i) ** 2); g.computeVertexNormals(); return g; }
  if (k === 'abyss') { const g = new THREE.IcosahedronGeometry(.40, 1), P = g.attributes.position; for (let i = 0; i < P.count; i++) P.setY(i, P.getY(i) * 1.35); g.computeVertexNormals(); return g; }
  const n = 14, m = 9, V = [], I = []; for (let i = 0; i <= n; i++) { const u = i / n, r = .17 * (1 - u) ** .8 * (1 + .12 * sin(u * 26)) + .004, y = -.6 + 1.25 * u, x = .42 * u * u - .14; for (let j = 0; j < m; j++) { const a = j / m * 2 * PI; V.push(x + r * cos(a), y, r * sin(a)); if (i < n) { const p = i * m + j, q = i * m + (j + 1) % m; I.push(p, p + m, q, q, p + m, q + m); } } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
const MAT = { shark: { color: '#4b555c', metalness: .75, roughness: .42, emissive: '#ff7a2a', emissiveIntensity: .10 }, abyss: { color: '#2a7a6c', metalness: .35, roughness: .22, emissive: '#1fae86', emissiveIntensity: .22, flatShading: true }, jelly: { color: '#6d48a0', metalness: .15, roughness: .38, emissive: '#8a4bff', emissiveIntensity: .28 } };
export function createSeaLoot({ P, lead, DN, bind, snd, play, got }) {
  const K = {}, items = []; let sum = 0;
  const beamG = new THREE.CylinderGeometry(.04, .13, 8, 14, 1, true).translate(0, 4, 0);
  const beamM = c => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { c: { value: new THREE.Color(c) }, o: { value: 1 } }, vertexShader: 'varying vec2 u; varying vec3 n,e; void main(){ u=uv; n=normalize(normalMatrix*normal); vec4 q=modelViewMatrix*vec4(position,1.); e=normalize(-q.xyz); gl_Position=projectionMatrix*q; }', fragmentShader: 'varying vec2 u; varying vec3 n,e; uniform vec3 c; uniform float o; void main(){ float f=abs(dot(normalize(n),e)); gl_FragColor=vec4(c,o*.42*f*f*pow(1.-u.y,1.6)*smoothstep(0.,.04,u.y)); }' });
  const me = { items,
    // สร้างไว้ก่อนตอนเข้าทะเล จะได้ไม่กระตุกตอนบอสล้ม
    prep(k, G) { if (K[k]) return; const g = geo(k), m = new THREE.MeshStandardMaterial(MAT[k]), b = beamM(COL[k]); bind(m); K[k] = Array.from({ length: 6 }, () => { const r = new THREE.Group(), a = new THREE.Mesh(g, m), l = new THREE.Mesh(beamG, b); a.castShadow = true; r.add(a, l); r.visible = false; G.add(r); return { r, a, l, on: false, k }; }); },
    drop(k, L) { for (const q of L) { const o = K[k].find(o => !o.on); if (!o) { got(k, 1, true); continue; } o.on = true; o.t = -.12 * items.length; o.p = q; o.s = 0; o.r.visible = true; o.r.scale.setScalar(.001); items.push(o); } },
    flush() { const n = {}; for (const o of items) { o.on = false; o.r.visible = false; n[o.k] = (n[o.k] || 0) + 1; } items.length = 0; sum = 0; for (const k in n) got(k, n[k], true); },
    tick(dt) { const p = P(lead()); for (let i = items.length; i--;) { const o = items[i], q = o.p; o.t += dt; const dx = p.x - q.x, dy = p.y + .8 - q.y, dz = p.z - q.z, d = hypot(dx, dy, dz); if (o.t > .8 && hypot(dx, dz) < 5.5) { /* ลอยเข้าหาตัวเมื่อใกล้พอ */ o.s = min(16, o.s + dt * 16); const m = min(1, o.s * dt / (d || 1)); q.x += dx * m; q.y += dy * m; q.z += dz * m; } else o.s = 0;
        if (o.t > .8 && d < 1.5 || o.t > 120) { o.on = false; o.r.visible = false; items.splice(i, 1); sum++; const all = !items.some(e => e.k === o.k); got(o.k, 1, false, all ? sum : 0); if (all) sum = 0; play.puff({ x: q.x, y: q.y, z: q.z }, 12, { c: COL[o.k], sp: 2.4, up: 1.2, g: .3, s: .16, L: .9, o: .8 }); snd.play('got', { gain: .85, rate: 1 + .05 * sum }); for (const e of DN) e.joy = max(e.joy, 1.2); continue; }
        const u = min(1, max(0, o.t) / .5); o.r.position.set(q.x, q.y + .12 * sin(o.t * 1.8 + i), q.z); o.r.scale.setScalar(max(.001, 1.25 * u * (1 + .5 * sin(u * PI)))); o.a.rotation.set(.25 * sin(o.t * .9), o.t * 1.1 + i, .2); o.l.visible = o.s === 0; } } };
  return me;
}
