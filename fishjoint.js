// ข้อต่อแบบปลาหางนกยูง (ยกหลักการจาก menubar-crab/app/pet.fish3d-installed.html): คลื่นเดียววิ่งจากไหล่ถึงปลายหาง ยิ่งปลายยิ่งกว้าง · จังหวะโบกผูกกับความเร็วจริง
// · เลี้ยวแล้วหัวไปก่อน ข้อถัด ๆ ไปตามทางเดิมช้ากว่ากันทีละนิด · น้ำ/ลมกดแขนขาให้ลู่ตามความเร็ว
const { sin, pow, min, max, abs, exp } = Math, clamp = (v, a, b) => min(b, max(a, v));
export const BODY_LEN = 2.4;
export function createJoints() {
  const H = []; let clk = 0, yaw = 0;
  const g = { work: 0, rate: 2, ph: 0, swp: 0, sv: 0,
    // มุมของลำตัวที่ตำแหน่ง u (0 ไหล่ … 1 ปลายหาง) เทียบแนวว่าย
    ang: (u, ph, w) => w * (.95 * pow(clamp(u, 0, 1), 1.7) * sin(ph - 2.3 * u + .5) - .11 * (1 - u) * sin(ph + .5)),
    // ส่วนที่ข้อนี้งอเพิ่มจากข้อก่อนหน้า
    bend: (u0, u1, ph, w) => g.ang(u1, ph, w) - g.ang(u0, ph, w),
    // ทิศของตัวเมื่อ d วินาทีก่อน
    past(d) { const t = clk - d; for (let i = H.length - 1; i > 0; i--) if (H[i - 1][0] <= t) { const a = H[i - 1], b = H[i], k = clamp((t - a[0]) / (b[0] - a[0] || 1), 0, 1); return a[1] + (b[1] - a[1]) * k; } return H.length ? H[0][1] : yaw; },
    lag: (d0, d1) => g.past(d1) - g.past(d0),
    step(dt, dy, v, eff) {   // dy: หันไปเท่าไรในเฟรมนี้, v: ความเร็ว, eff: ออกแรงแค่ไหน
      clk += dt; if (abs(dy) < .5) yaw += dy; H.push([clk, yaw]); while (H.length > 3 && H[1][0] < clk - .8) H.shift();
      const w = clamp(v / 1.3, .12, 1.15) * eff; g.work += (w - g.work) * (1 - exp(-dt * 4));
      const to = clamp(6.283 / .7 * v * eff / BODY_LEN, 1.35 + 2.3 * g.work, 12.5); g.rate += (to - g.rate) * (1 - exp(-dt * (to > g.rate ? 9 : 2.6))); g.ph += g.rate * dt;   // เร่งไว ผ่อนช้า
      g.sv += (26 * (clamp(v / 2.2, 0, 1) - g.swp) - 7.5 * g.sv) * dt; g.swp = clamp(g.swp + g.sv * dt, -.4, 1.2);
    } };
  return g;
}
