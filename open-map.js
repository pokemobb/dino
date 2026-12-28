// หน้าแผนที่: ลูกโลกหมุนได้ หน้าเกาะกับหน้าแดนล่า มีหมุดรูปบอสทุกตัว แตะเพื่อดูแล้วเดินทางไปหา
import { ARMS, PRIZE } from './open-arms.js?v=1798469809';
import { createGlobe } from './open-globe.js?v=1798469809';
// ขยับชื่อโซนหลบหมุดบอส (หน่วยเมตร)
const OFF = { home: [-10, 25], lake: [26, -14], beach: [-18, 4], open: [6, 16], fall: [-4, 8], cave: [0, -10], pine: [0, 0], fern: [0, 0] };
// ภาพแดนล่ากว้างข้างละ 300 เมตร แต่ละแดนเลื่อนออกจากกลาง 44 เมตรให้มีทะเลบอสอยู่ตรงกลาง
const HX = 300, OUT = 44, MID = { shark: [0, -36], abyss: [-33, 24], jelly: [33, 24] };
export function createMapUI({ root, SIZE, HALF, ZONES, SEAS, LANDS, ALL, arena, kills, owned, find, tap, path, go, close, board, forge, me, ground }) {
  const wrap = root.querySelector('#mapw'), pins = root.querySelector('#pins'), list = root.querySelector('#bl'), card = root.querySelector('#bcard'), ttl = root.querySelector('#mtt'), hint = root.querySelector('header p'), seg = [...root.querySelectorAll('#gseg button')]; let sel = 'rex', gate = false, E = [], ready = false;
  const cx = LANDS.reduce((a, l) => a + l.x, 0) / LANDS.length, cz = LANDS.reduce((a, l) => a + l.z, 0) / LANDS.length;
  const mv = L => { const x = L.x - cx, z = L.z - cz, k = 1 + OUT / Math.hypot(x, z); return [x * k, z * k]; };
  const B = [{ id: 'rex', k: 'rex', n: ALL.rex.n, at: 'ลานกว้าง ใกล้ทุ่งลาวา', to: 'open', act: 'ไปที่ทุ่งลาวา', g: 0, x: () => arena().x, z: () => arena().z },
    ...['shark', 'abyss', 'jelly'].map(k => { const S = SEAS.find(s => s.k === k); return { id: k, k, n: ALL[k].n, at: S.n, to: k, act: 'ดำลงไปล่า', g: 1, side: 1, x: () => MID[k][0], z: () => MID[k][1] }; }),
    ...LANDS.flatMap(L => L.big.map((k, i) => ({ id: L.k + k, k, n: L.nm?.[k] || ALL[k].n, at: L.n, to: L.k, act: 'ออกล่า', g: 2, side: 1, x: () => mv(L)[0] + L.den[i][0] * 1.25, z: () => mv(L)[1] + L.den[i][1] * 1.1, img: L.nm?.[k] && k === 'anky' ? 'anky2' : k })))];
  const src = b => `tex/hunt-${b.img || b.k}.webp`, G = ['บนเกาะ', 'ทะเลกลางแดนล่า ใช้ชุดกับปืนใต้น้ำ', 'แดนล่ารอบทะเล'];
  // วางป้ายกับหมุดทุกอันตามการหมุน อันที่ไปอยู่ด้านหลังซ่อนไว้
  const place = () => { const W = wrap.clientWidth; for (const e of E) { const q = globe.at(e.s, e.X(), e.Z()), o = max(0, min(1, (q.z - .10) * 5)); e.el.style.left = q.x * W + 'px'; e.el.style.top = q.y * W + 'px'; e.el.style.opacity = o; e.el.style.visibility = o < .05 ? 'hidden' : 'visible'; } const s = globe.side; seg.forEach((b, i) => b.setAttribute('aria-pressed', i === s)); };
  const { max, min, hypot } = Math, globe = createGlobe({ canvas: wrap.querySelector('canvas'), S0: 205, S1: 345, onMove: place });
  const hunt = new Image(); hunt.onload = () => globe.tex(1, (g, N, S) => { const w = N * HX / S; g.imageSmoothingQuality = 'high'; g.drawImage(hunt, (N - w) / 2, (N - w) / 2, w, w); });
  const pick = (id, move) => { sel = id; const b = B.find(q => q.id === id), gun = PRIZE[b.k]?.[0];
    card.innerHTML = `<img src="${src(b)}" alt=""><div><h3>${b.n}</h3><p>${b.at}</p><p class="gn">${gun ? `ดรอปปืน${b.g === 1 ? 'น้ำ' : ''} ${ARMS[gun].n}${owned(gun) ? ' (มีแล้ว)' : ''}` : ''}</p></div><button data-go="${b.id}">${b.act}</button>`;
    for (const e of root.querySelectorAll('[data-b]')) e.setAttribute('aria-pressed', e.dataset.b === id); if (move) { root.querySelector(`#bl [data-b="${id}"]`)?.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' }); globe.turn(b.side || 0, b.x(), b.z()); } };
  // ลากเพื่อหมุน แตะเพื่อเลือกหรือวิ่งไป
  let pd = null; const pos = e => [e.clientX, e.clientY, performance.now()];
  wrap.addEventListener('pointerdown', e => { if (pd) return; pd = { id: e.pointerId, a: pos(e), l: pos(e), mv: 0 }; });
  addEventListener('pointermove', e => { if (!pd || e.pointerId !== pd.id) return; if (e.pointerType === 'mouse' && !e.buttons) return end(e); const p = pos(e), W = wrap.clientWidth; if (!pd.mv && hypot(p[0] - pd.a[0], p[1] - pd.a[1]) > 7) { pd.mv = 1; globe.down(); } if (pd.mv) { globe.drag((p[0] - pd.l[0]) / W, (p[1] - pd.l[1]) / W, (p[2] - pd.l[2]) / 1000); } pd.l = p; });
  // ปัดสองนิ้วบนแทร็กแพดหรือหมุนลูกกลิ้งเมาส์ก็หมุนได้
  wrap.addEventListener('wheel', e => { e.preventDefault(); if (pd) return; const k = e.deltaMode ? 16 : 1, W = wrap.clientWidth, c = v => max(-60, min(60, v * k)); const dx = e.shiftKey && !e.deltaX ? e.deltaY : e.deltaX; globe.nudge(-c(dx) / W, -c(e.shiftKey ? 0 : e.deltaY) / W); }, { passive: false });
  wrap.addEventListener('dragstart', e => e.preventDefault());
  let skip = 0; const end = e => { if (!pd || e.pointerId !== pd.id) return; if (pd.mv) { globe.up(); skip = performance.now(); } pd = null; }; addEventListener('pointerup', end); addEventListener('pointercancel', end);
  root.addEventListener('click', e => { if (performance.now() - skip < 80) { e.stopPropagation(); e.preventDefault(); return; } const b = e.target.closest('[data-b],[data-go],[data-z]'); if (b) { e.stopPropagation(); if (b.dataset.b) { const q = B.find(q => q.id === b.dataset.b); return gate && b.closest('#pins') ? go(q.to, true) : pick(b.dataset.b, true); } if (b.dataset.z) { if (gate) go(b.dataset.z, true); return; } return go(B.find(q => q.id === b.dataset.go).to, false); }
    if (gate || !e.target.closest('#mapw')) return; const r = wrap.getBoundingClientRect(), p = globe.pick((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height); if (!p) return; if (!p.side) { if (hypot(p.x, p.z) < HALF) tap(p.x, p.z); return; } const n = B.filter(b => b.side).map(b => [hypot(b.x() - p.x, b.z() - p.z), b.id]).sort((a, b) => a[0] - b[0])[0]; if (n[0] < 70) pick(n[1], true); });
  seg.forEach((b, i) => b.onclick = e => { e.stopPropagation(); globe.turn(i); });
  root.querySelector('#hboard').onclick = board; root.querySelector('#mforge').onclick = forge; root.querySelector('#shut').onclick = close;
  return { globe, live() { const p = me(), y = pins.querySelector('.you'); if (y) { y.firstChild.style.transform = `rotate(${p.a}rad)`; if (!globe.moving) place(); } }, close() { globe.show(false); pd = null; }, open(g, live) { gate = !!g; root.classList.toggle('gate', gate); ttl.textContent = gate ? 'จะไปที่ไหน' : 'แผนที่โลก'; hint.textContent = gate ? 'ปัดเพื่อหมุน แตะชื่อเพื่อไป' : 'ปัดเพื่อหมุน แตะพื้นเพื่อวิ่งไป'; if (!ready) { ready = true; hunt.src = 'tex/globe-hunt.webp'; }
      globe.tex(0, (g2, N, S) => { const k = N / 2 / S; ground(g2, N / 2 - HALF * k, SIZE * k); const q = path(); if (q) { g2.strokeStyle = '#ffe3a6'; g2.lineWidth = 5; g2.lineCap = g2.lineJoin = 'round'; g2.setLineDash([11, 9]); g2.beginPath(); [[me().x, me().z], ...q].forEach((e, i) => g2[i ? 'lineTo' : 'moveTo'](N / 2 + e[0] * k, N / 2 + e[1] * k)); g2.stroke(); g2.setLineDash([]); } });
      const p = me(), hot = live(), H = [], add = (s, X, Z, h) => { E.push({ s, X, Z }); H.push(h); }; E = [];
      for (const z of ZONES) { const n = find.num(z.k), o = OFF[z.k] || [0, 0]; add(0, () => z.x + o[0], () => z.z + o[1], `<button class="zn" data-z="${z.k}" ${gate ? '' : 'tabindex="-1"'}><b>${z.n}</b><i aria-label="ชิ้นส่วน ${n} จาก 5">${'<u class="o"></u>'.repeat(n)}${'<u></u>'.repeat(5 - n)}</i></button>`); }
      for (const s of SEAS) if (s.k === 'manta') add(0, () => s.hx + 8, () => s.hz + 26, `<button class="zn sea" data-z="manta"><b>${s.n}</b></button>`);
      for (const L of LANDS) add(1, () => mv(L)[0], () => mv(L)[1] + 62, `<button class="zn ld" data-z="${L.k}" ${gate ? '' : 'tabindex="-1"'}><b>${L.n}</b></button>`);
      for (const b of B) add(b.side || 0, b.x, b.z, `<button class="pin ${b.g === 1 ? 'sea' : ''} ${b.g === 2 ? 'ld' : ''} ${hot(b.k) ? '' : 'out'}" data-b="${b.id}" aria-label="${b.n} อยู่ที่${b.at}"><img src="${src(b)}" alt="" draggable="false"></button>`);
      add(0, () => me().x, () => me().z, `<span class="you"><svg viewBox="-12 -14 24 26" style="transform:rotate(${p.a}rad)"><path d="M0-12 9 9 0 4-9 9z"/></svg></span>`);
      pins.innerHTML = H.join(''); [...pins.children].forEach((el, i) => E[i].el = el);
      list.innerHTML = G.map((t, g) => `<h4>${t}</h4>` + B.filter(b => b.g === g).map(b => { const n = kills(b.k); return `<button data-b="${b.id}"><img src="${src(b)}" alt=""><span><b>${b.n}</b><small>${b.at}</small></span><em class="${n ? 'ok' : ''}">${n ? `ล่าแล้ว ${n}` : 'ยังไม่เคยล่า'}</em></button>`; }).join('')).join(''); pick(sel); list.scrollTop = 0; globe.show(true, 0); place(); } };
}
