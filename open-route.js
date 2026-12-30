// วิ่งไปเองตามจุดที่แตะบนแผนที่: หาทางเลี่ยงหน้าผาและต้นไม้ แล้วเดินตามจุดไปทีละช่วง
import { groundY, HALF } from './open-world.js?v=1798638468';
const C = 3, N = Math.floor(HALF * 2 / C), { hypot, abs, min, max, atan2 } = Math, at = v => max(0, min(N - 1, Math.floor((v + HALF) / C))), mid = i => i * C - HALF + C / 2;
export function createRoute({ free, max: RM }) {
  let H = null, K = null; const block = new Map();
  // ตารางพื้น คิดครั้งเดียวตอนใช้ครั้งแรก
  const grid = () => { if (H) return; H = new Float32Array(N * N); K = new Uint8Array(N * N); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = mid(i), z = mid(j), n = j * N + i; H[n] = groundY(x, z); K[n] = hypot(x, z) > RM ? 0 : H[n] < -.6 ? 2 : free(x, z, .9) ? 1 : 7; } };
  const find = (sx, sz, tx, tz) => { grid(); const s = at(sz) * N + at(sx), t = at(tz) * N + at(tx), G = new Float32Array(N * N).fill(1e9), P = new Int32Array(N * N).fill(-1), D = new Uint8Array(N * N), Q = [[0, s]], ti = t % N, tj = t / N | 0; let best = s, bh = 1e9; G[s] = 0;
    const push = e => { let i = Q.length; Q.push(e); while (i) { const p = i - 1 >> 1; if (Q[p][0] <= Q[i][0]) break; [Q[p], Q[i]] = [Q[i], Q[p]]; i = p; } }, pop = () => { const r = Q[0], l = Q.pop(); if (Q.length) { Q[0] = l; let i = 0; for (;;) { let m = i, a = 2 * i + 1; if (a < Q.length && Q[a][0] < Q[m][0]) m = a; if (a + 1 < Q.length && Q[a + 1][0] < Q[m][0]) m = a + 1; if (m === i) break; [Q[m], Q[i]] = [Q[i], Q[m]]; i = m; } } return r; };
    while (Q.length) { const n = pop()[1]; if (D[n]) continue; D[n] = 1; const i = n % N, j = n / N | 0, h = hypot(i - ti, j - tj); if (h < bh) { bh = h; best = n; } if (n === t) break;
      for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { if (!a && !b) continue; const x = i + a, y = j + b; if (x < 0 || y < 0 || x >= N || y >= N) continue; const m = y * N + x; if (D[m] || !K[m]) continue; const l = hypot(a, b), up = (max(H[m], -.6) - max(H[n], -.6)) / (l * C); if (up > .82 || up < -1.6 || a && b && (K[j * N + x] === 7 || K[y * N + i] === 7)) continue; const g = G[n] + l * (K[m] + (block.get(m) || 0) + abs(up) * 1.4); if (g < G[m]) { G[m] = g; P[m] = n; push([g + hypot(x - ti, y - tj), m]); } } }
    const L = []; for (let n = best; n !== -1; n = P[n]) L.push([mid(n % N), mid(n / N | 0)]); L.reverse(); if (best === t) L[L.length - 1] = [tx, tz]; return { L, ok: bh < 2.5 }; };
  let R = null;
  const me = { get on() { return !!R; }, get path() { return R && R.L.slice(R.i); }, get to() { return R?.to; },
    go(p, x, z) { block.clear(); const { L, ok } = find(p.x, p.z, x, z), e = L[L.length - 1]; if (L.length < 2) { R = null; return hypot(p.x - x, p.z - z) < 4 ? 2 : 0; } R = { L, i: 1, to: { x: e[0], z: e[1] }, t: 0, px: p.x, pz: p.z, n: 0 }; return ok ? 1 : 3; }, stop() { R = null; },
    // คืนทิศที่ต้องหันไป และบอกเมื่อถึงหรือไปต่อไม่ได้
    tick(p, dt) { if (!R) return null; while (R.i < R.L.length - 1 && hypot(p.x - R.L[R.i][0], p.z - R.L[R.i][1]) < 3.4) R.i++; const e = R.L[R.i], d = hypot(p.x - e[0], p.z - e[1]); if (R.i === R.L.length - 1 && d < 2) { R = null; return { end: 1 }; } let jump = false;
      if ((R.t += dt) > 1.2) { const m = hypot(p.x - R.px, p.z - R.pz); R.t = 0; R.px = p.x; R.pz = p.z; if (m < 1.2) { if (++R.n % 2) jump = true; else { if (R.n > 9) { R = null; return { end: 2 }; } const k = at(e[1]) * N + at(e[0]); block.set(k, (block.get(k) || 0) + 30); const T = R.to, n = R.n, q = find(p.x, p.z, T.x, T.z); R = { L: q.L, i: min(1, q.L.length - 1), to: T, t: 0, px: p.x, pz: p.z, n }; } } else if (m > 4) R.n = max(0, R.n - 1); }
      const a = R.L[min(R.i + (d < 5 ? 1 : 0), R.L.length - 1)]; return { a: atan2(a[0] - p.x, a[1] - p.z), slow: R.i === R.L.length - 1 && d < 5, jump }; } };
  return me;
}
