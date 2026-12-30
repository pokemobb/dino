// พืชและโขดหินใต้ทะเลรอบเกาะ
import * as THREE from 'three';
import { groundY, M, coast, hole } from './open-world.js?v=1798603110';
import { PH } from './photo.js?v=1798475539';
const { sin, cos, min } = Math, TAU = Math.PI * 2, R = (a, b) => a + (b - a) * Math.random();

export async function createWild({ scene }) {
  /* ---------- น้ำลึกรอบเกาะ: สาหร่ายสูงและโขดหินใต้น้ำ ---------- */
  const sea = new THREE.Group(); scene.add(sea); {
    const O = new THREE.Object3D(), C = new THREE.Color(), pick = (n, f) => { const L = []; for (let i = 0; i < n * 12 && L.length < n; i++) { const a = R(0, TAU), r = coast(cos(a), sin(a)) + R(2, 34), x = cos(a) * r, z = sin(a) * r, y = groundY(x, z); if (y < -4.5 && f(x, z)) L.push([x, z, y]); } return L; };
    const kg = new THREE.PlaneGeometry(.2, 1, 2, 14).translate(0, .5, 0), km = M({ color: '#565f3c', side: 2, roughness: .7, emissive: '#0f2018' }, s => { hole(s); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;').replace('#include <begin_vertex>', '#include <begin_vertex>\n{ float h=uv.y*length(instanceMatrix[1].xyz), q=instanceMatrix[3].x*.7+instanceMatrix[3].z; transformed.x+=(sin(uT*.6+h*.42+q)*.10*h+.16*sin(h*2.6+q))*1.4*uv.y; transformed.z+=cos(uT*.5+h*.36+q)*.12*h*uv.y; }'); }); const K = pick(900, (x, z) => sin(x * .13) + cos(z * .15) > .15), k = new THREE.InstancedMesh(kg, km, K.length); K.forEach(([x, z, y], i) => { O.position.set(x, y - .2, z); O.rotation.set(0, i * 2.4, 0); O.scale.set(R(.8, 1.5), min(R(2.5, 9), -y - .8), 1); O.updateMatrix(); k.setMatrixAt(i, O.matrix); k.setColorAt(i, C.setHSL(R(.14, .26), .28, R(.34, .6))); }); k.frustumCulled = false; sea.add(k);
    const rg = new THREE.IcosahedronGeometry(1, 3), rp = rg.attributes.position; for (let i = 0; i < rp.count; i++) { const x = rp.getX(i), y = rp.getY(i), z = rp.getZ(i), q = 1 + .22 * sin(x * 3.1 + 1) * cos(z * 2.7) + .14 * sin(y * 5 + x * 4); rp.setXYZ(i, x * q, y * q * .8, z * q); } rg.computeVertexNormals(); const B = pick(190, () => true), b = new THREE.InstancedMesh(rg, M({ map: PH.rock, color: '#b9c4bd' }, () => {}), B.length); B.forEach(([x, z, y], i) => { const s = R(.5, 1) ** 2 * R(1, 3.6); O.position.set(x, y + s * .15, z); O.rotation.set(R(-.3, .3), i, R(-.3, .3)); O.scale.setScalar(s); O.updateMatrix(); b.setMatrixAt(i, O.matrix); }); b.frustumCulled = false; sea.add(b); }
  return { sea, tick(dt, T, wet) { sea.visible = !!wet; } };
}
