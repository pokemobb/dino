// ลูกโลกหมุนได้รอบตัว: หน้าหนึ่งเป็นเกาะ อีกหน้าเป็นแดนล่า วาดลงแคนวาสธรรมดา ไม่กินการ์ดจอ
const { sin, cos, sqrt, hypot, min, max, PI, abs, exp, round } = Math, TAU = PI * 2, SEA = [40, 78, 88];
// S คือระยะจริงจากกลางแผนที่ถึงขอบซีกโลก
export function createGlobe({ canvas, S0, S1, onMove }) {
  const N = 640, TX = [null, null], x = canvas.getContext('2d'), SZ = {}; let yaw = 0, pit = 0, vy = 0, vp = 0, to = null, raf = 0, last = 0, on = false, still = false, grab = false;
  // เตรียมแสงเงาของทรงกลมไว้ก่อน แต่ละเฟรมเหลือแค่หยิบสี
  const size = D => SZ[D] ||= (() => { const n = D * D, z = new Float32Array(n), l = new Float32Array(n), a = new Uint8Array(n), r = D / 2; for (let j = 0; j < D; j++) for (let i = 0; i < D; i++) { const u = (i + .5 - r) / r, v = (j + .5 - r) / r, q = u * u + v * v, k = j * D + i; if (q >= 1) { z[k] = -1; continue; } const h = sqrt(1 - q); z[k] = h; a[k] = 255 * min(1, (1 - sqrt(q)) * r * .9); l[k] = .34 + .86 * max(0, -.42 * u - .50 * v + .76 * h) ** .85; } return { z, l, a, im: new ImageData(D, D), r }; })();
  const tex = (side, src, half) => { const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d', { willReadFrequently: true }), S = side ? S1 : S0; g.fillStyle = `rgb(${SEA})`; g.fillRect(0, 0, N, N); src(g, N, S); TX[side] = new Uint32Array(g.getImageData(0, 0, N, N).data.buffer); still = false; };
  const paint = D => { const { z, l, a, im, r } = size(D), o = im.data, cy = cos(yaw), sy = sin(yaw), cp = cos(pit), sp = sin(pit), H = N / 2, F = TX[0], B = TX[1] || TX[0]; if (!F) return; canvas.width !== D && (canvas.width = canvas.height = D);
    for (let j = 0, k = 0; j < D; j++) { const v = (j + .5 - r) / r; for (let i = 0; i < D; i++, k++) { const h = z[k], q = k * 4; if (h < 0) { o[q + 3] = 0; continue; } const u = (i + .5 - r) / r, gy = v * cp + h * sp, w = h * cp - v * sp, gx = u * cy - w * sy, gz = u * sy + w * cy, f = H / sqrt(1 + abs(gz)); const c = gz >= 0 ? F[(gy * f + H | 0) * N + (gx * f + H | 0)] : B[(gy * f + H | 0) * N + (H - gx * f | 0)], e = l[k]; o[q] = (c & 255) * e; o[q + 1] = (c >> 8 & 255) * e; o[q + 2] = (c >> 16 & 255) * e; o[q + 3] = a[k]; } }
    x.putImageData(im, 0, 0); };
  // จุดจริงบนพื้น -> ตำแหน่งบนจอ (0..1) กับความลึก
  const at = (side, X, Z) => { const S = side ? S1 : S0; let a = X / S, b = Z / S; const m = hypot(a, b); if (m > .995) { a *= .995 / m; b *= .995 / m; } const c = 1 - (a * a + b * b), k = sqrt(1 + c), gx = (side ? -1 : 1) * a * k, gy = b * k, gz = side ? -c : c, u = gx * cos(yaw) + gz * sin(yaw), w = -gx * sin(yaw) + gz * cos(yaw); return { x: .5 + u / 2, y: .5 + (gy * cos(pit) - w * sin(pit)) / 2, z: gy * sin(pit) + w * cos(pit) }; };
  // จุดบนจอ (0..1) -> พื้นจริง
  const pick = (px, py) => { const u = px * 2 - 1, v = py * 2 - 1, q = u * u + v * v; if (q > .97) return null; const h = sqrt(1 - q), gy = v * cos(pit) + h * sin(pit), w = h * cos(pit) - v * sin(pit), gx = u * cos(yaw) - w * sin(yaw), gz = u * sin(yaw) + w * cos(yaw), f = 1 / sqrt(1 + abs(gz)), side = gz < 0 ? 1 : 0, S = side ? S1 : S0; return { side, x: (side ? -gx : gx) * f * S, z: gy * f * S }; };
  const near = (a, b) => b + round((a - b) / TAU) * TAU, wake = () => { still = false; if (!raf && on) { last = 0; raf = requestAnimationFrame(tick); } };
  const tick = t => { raf = 0; if (!on) return; const dt = min(.05, last ? (t - last) / 1000 : .016); last = t; let mv = grab;
    if (!grab) { if (to) { const k = 1 - exp(-dt * 6.5), dy = to[0] - yaw, dp = to[1] - pit; yaw += dy * k; pit += dp * k; if (abs(dy) + abs(dp) < .004) { yaw = to[0]; pit = to[1]; to = null; } mv = true; } else if (abs(vy) + abs(vp) > .02) { yaw += vy * dt; pit = max(-.85, min(.85, pit + vp * dt)); const k = exp(-dt * 2.6); vy *= k; vp *= k; mv = true; } }
    if (mv) { paint(320); onMove(); raf = requestAnimationFrame(tick); } else if (!still) { still = true; paint(640); onMove(); } };
  return { tex, at, pick, wake, get side() { return cos(yaw) < 0 ? 1 : 0; }, get moving() { return grab || !!to; },
    show(v, side) { on = v; if (v) { vy = vp = 0; to = null; if (side !== undefined) { yaw = side ? PI : 0; pit = 0; } still = false; wake(); } else { cancelAnimationFrame(raf); raf = 0; } },
    turn(side, X = 0, Z = 0) { const S = side ? S1 : S0; vy = vp = 0; to = [near(yaw, (side ? PI : 0) - X / S * .55), max(-.5, min(.5, Z / S * .45))]; wake(); },
    nudge(dx, dy) { const y = to ? to[0] : yaw, p = to ? to[1] : pit; vy = vp = 0; to = [y + dx * 2.1, max(-.85, min(.85, p - dy * 2.1))]; wake(); },
    down() { grab = true; to = null; vy = vp = 0; wake(); }, drag(dx, dy, dt) { yaw += dx * 2.1; pit = max(-.85, min(.85, pit + dy * -2.1)); const k = min(1, dt * 18); vy += (dx * 2.1 / max(.004, dt) - vy) * k; vp += (dy * -2.1 / max(.004, dt) - vp) * k; }, up() { grab = false; vy = max(-9, min(9, vy)); vp = max(-4, min(4, vp)); wake(); } };
}
