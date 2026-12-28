// กระดานล่า: เลือกสนามล่า ชิ้นส่วนที่เก็บได้จากสัตว์ยักษ์ และอัปเกรดปืน พลังงาน เกราะ (เก็บในเซฟเดียวกับเกม)
import { KINDS } from './open-beasts.js?v=1798450704';
const MAX = 5, REX = { n: 'ราชาทีเร็กซ์', w: 'ราชาประจำเกาะ รออยู่ที่ลานกว้าง', mat: ['rexM', 'เขี้ยวราชา'] }, ALL = { rex: REX, ...KINDS };
const UP = [{ k: 'pw', n: 'ปืนแรงขึ้น', w: v => `ความแรง +${v * 10}%`, m: ['horn', 'carno', 'rex'] }, { k: 'en', n: 'ประหยัดพลังงาน', w: v => `ใช้พลังงาน -${v * 7}%`, m: ['stego', 'spino', 'rex'] }, { k: 'ar', n: 'เกราะหนาขึ้น', w: v => `เจ็บน้อยลง ${v * 9}%`, m: ['anky', 'horn', 'rex'] }];
export function createCraft({ save, store, snd, toast, guns, lands, hunting, go, back, ready }) {
  const S = save.hunt ||= {}; S.m ||= {}; S.up ||= {}; S.kill ||= {}; const lv = k => S.up[k] || 0, cost = k => 3 + 3 * lv(k), have = u => u.m.reduce((a, k) => a + (S.m[k] || 0), 0);
  const apply = () => { guns.pw = 1 + .1 * lv('pw'); guns.eco = 1 - .07 * lv('en'); guns.arm = 1 - .09 * lv('ar'); }; apply();
  const el = document.createElement('div'); el.id = 'board'; el.hidden = true; document.body.append(el); let tab = 0;
  const pic = k => `<img src="tex/hunt-${k}.webp" alt="" onerror="this.style.visibility='hidden'">`;
  const card = (k, nm) => { const K = ALL[k], n = S.kill[k] || 0; return `<li>${pic(k)}<div><b>${nm || K.n}</b><span>${K.w}</span><em>${n ? `ล่าแล้ว ${n} ครั้ง` : 'ยังไม่เคยล่า'}</em></div></li>`; };
  const draw = () => { const cur = lands.in, L = lands.LANDS;
    el.innerHTML = `<header><div role="tablist"><button role="tab" aria-selected="${!tab}" data-t="0">ออกล่า</button><button role="tab" aria-selected="${!!tab}" data-t="1">อัปเกรด</button></div><button data-x>ปิด</button></header>` + (tab ? `<ul class="mats">${Object.keys(ALL).map(k => `<li>${pic(k)}<b>${S.m[k] || 0}</b><span>${ALL[k].mat[1]}</span></li>`).join('')}</ul>` + UP.map(u => { const v = lv(u.k), c = cost(u.k), h = have(u), full = v >= MAX; return `<section class="up"><div><h3>${u.n}</h3><p class="dots" aria-label="ระดับ ${v} จาก ${MAX}">${Array.from({ length: MAX }, (_, i) => `<i class="${i < v ? 'on' : ''}"></i>`).join('')}</p><p>${full ? u.w(v) + ' เต็มแล้ว' : `${v ? u.w(v) + ' → ' : ''}${u.w(v + 1)}`}</p><small>ใช้ ${u.m.map(k => ALL[k].mat[1]).join(' หรือ ')}</small></div><button data-u="${u.k}" ${full || h < c ? 'disabled' : ''}>${full ? 'เต็ม' : `อัปเกรด<small>${h}/${c} ชิ้น</small>`}</button></section>`; }).join('')
      : (cur ? `<button class="home" data-home>กลับเกาะไดโนเสาร์</button>` : '') + L.map(q => `<section class="land ${q.k}"><h3>${q.n}</h3><ul>${q.big.map(k => card(k, q.nm?.[k])).join('')}</ul><button data-go="${q.k}" ${cur?.k === q.k ? 'disabled' : ''}>${cur?.k === q.k ? 'อยู่ที่นี่แล้ว' : 'ออกล่า'}</button></section>`).join('') + `<section class="land isle"><h3>เกาะไดโนเสาร์</h3><ul>${card('rex')}</ul></section>`); };
  el.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.x !== undefined) return me.show(0); if (b.dataset.t) { tab = +b.dataset.t; draw(); return; }
    if (b.dataset.home !== undefined) { me.show(0); back(); return; } if (b.dataset.go) { if (!ready()) return; me.show(0); go(b.dataset.go); return; }
    const u = UP.find(q => q.k === b.dataset.u); if (!u) return; let c = cost(u.k); if (have(u) < c || lv(u.k) >= MAX) return; for (const k of [...u.m].sort((a, z) => (S.m[z] || 0) - (S.m[a] || 0))) { const n = Math.min(c, S.m[k] || 0); S.m[k] = (S.m[k] || 0) - n; c -= n; } S.up[u.k] = lv(u.k) + 1; apply(); store(); snd.play('gotAll', { gain: .8 }); draw(); };
  const me = { S, ALL, get open() { return !el.hidden; }, show(v, t) { if (v) { if (t !== undefined) tab = t; draw(); el.scrollTop = 0; } el.hidden = !v; },
    get kills() { return Object.values(S.kill).reduce((a, b) => a + b, 0); },
    // ชนะแล้วได้ชิ้นส่วนของตัวนั้น อวัยวะแตกได้เพิ่ม
    loot(k, n) { S.m[k] = (S.m[k] || 0) + n; S.kill[k] = (S.kill[k] || 0) + 1; store(); const up = UP.find(u => lv(u.k) < MAX && have(u) >= cost(u.k)); setTimeout(() => toast(`ได้${ALL[k].mat[1]} ${n} ชิ้น` + (up ? ' อัปเกรดได้แล้ว แตะแผนที่เล็กแล้วเปิดกระดานล่า' : ''), 4.6), 2600); } };
  return me;
}
