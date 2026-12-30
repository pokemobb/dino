// กติกาการล่า รวมตัวเลขสมดุลไว้ที่เดียว: ธาตุของชุด จุดแพ้ทางของบอส ความแรงบอส และของฟื้นชีวิต
// ปืนชุดยิงไม่หมด แต่แรงตามธาตุ  ปืนพิเศษไม่มีธาตุ แรงกว่าปืนชุดทั่วไป แต่แพ้ชุดที่ถูกธาตุเล็กน้อย
export const ELEM = {
  none: { n: 'กลาง', c: '#cfc9bb', d: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zm0 3.500a4.500 4.500 0 1 1 0 9 4.500 4.500 0 0 1 0-9z' },
  fire: { n: 'ไฟ', c: '#ff8a3a', d: 'M12.500 2c.8 4-3.900 5.600-3.900 9.600 0 1 .5 1.900 1.200 2.500-.1-2 1-3.200 2.300-4.300.3 2.200 2.700 3 2.700 5.500 0 .8-.3 1.500-.7 2.100 1.800-.7 3.100-2.400 3.100-4.800C17.200 8 13.500 6.200 12.500 2M7.200 11C5.700 12.400 5 14 5 15.800 5 19.300 8.100 22 12 22s7-2.700 7-6.200c0-1.300-.3-2.500-.9-3.600.1 4.300-2.700 7.300-6.100 7.300s-5.600-3.200-4.800-8.500' },
  volt: { n: 'สายฟ้า', c: '#ffe45a', d: 'M13.500 2 5 13.500h5.500L9.500 22 19 9.800h-6z' },
  heavy: { n: 'กระแทก', c: '#c7b2ff', d: 'M12 2l2.300 5.200L19.500 5l-2 5.300 4.500 1.700-4.500 2 2 5-5.200-2.200L12 22l-2.300-5.200L4.500 19l2-5L2 12l4.500-1.700-2-5.300 5.200 2.200z' } };
export const SUIT_EL = { base: 'none', home: 'fire', open: 'fire', lake: 'fire', pine: 'volt', fall: 'volt', manta: 'volt', jelly: 'volt', cave: 'heavy', beach: 'heavy', fern: 'heavy', shark: 'heavy', abyss: 'heavy' };
// บอส: [แพ้ธาตุ, ทนธาตุ]  ตัวที่อยู่ในแดนหิมะนับเป็น ice ทุกตัว
export const FOE_EL = { rex: ['heavy', 'fire'], horn: ['volt', 'heavy'], anky: ['heavy', 'fire'], stego: ['fire', 'heavy'], spino: ['volt', 'fire'], carno: ['fire', 'volt'], ice: ['fire', 'volt'], shark: ['volt', 'heavy'], abyss: ['fire', 'volt'], jelly: ['heavy', 'fire'] };
export const WEAK = 2, RESIST = .5;
export const HP = 1.35;                                  // เลือดบอสชดเชยที่ยิงได้ไม่หยุด
export const POWER = 1.2;                               // ตัวคูณความแรงปืนทุกกระบอก (ปืนชุด ปืนพิเศษ เพื่อนช่วยยิง)
export const RAGE = { n: 2.05, an: 2.5, fury: 3.3 };     // ตัวคูณความแรงบอส: ปกติ โกรธ คลั่ง (เดิม 1.65 / 2 / 2.7)
export const CAP = 88;                                   // โดนทีเดียวจากเลือดเต็มต้องไม่ล้ม
export const HEAL = 30, DODGE = 5, LEECH = .25;          // เก็บแคปซูล / หลบสวย / ปืนกุหลาบดูดต่อลูก
export const rage = f => f.fury ? RAGE.fury : f.an > 0 ? RAGE.an : RAGE.n;
// ผลของธาตุเมื่อใช้ชุด s ยิงตัว f: 1 แพ้ทาง  -1 ทน  0 ธรรมดา
export const match = (s, f) => { const w = f?.boss && FOE_EL[f.K.wk]; return !w ? 0 : w[0] === SUIT_EL[s] ? 1 : w[1] === SUIT_EL[s] ? -1 : 0; };
// ชุด s เหมาะกับบอสชุดนี้แค่ไหน: ถูกธาตุ +1 โดนทน -1 รวมทุกตัว
export const fit = (s, L) => L.reduce((n, w) => n + (w[0] === SUIT_EL[s] ? 1 : w[1] === SUIT_EL[s] ? -1 : 0), 0);
export const mult = m => m > 0 ? WEAK : m < 0 ? RESIST : 1;
export const icon = k => `<svg viewBox="0 0 24 24" fill="${ELEM[k].c}" aria-hidden="true"><path d="${ELEM[k].d}"/></svg>`;
