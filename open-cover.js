// เพลงหน้ารอโหลด: พยายามเล่นทันที ถ้าเบราว์เซอร์ยังไม่ยอมก็เริ่มตอนแตะจอครั้งแรก กดเริ่มเกมแล้วค่อย ๆ เบาหาย
(() => {
  const a = new Audio('snd/cover.m4a'), T = /[?&]test/.test(location.search); a.loop = true; a.preload = 'auto'; a.volume = 0; let S = {}, mute = false, gone = false, v = 0, on = false, id = 0;
  try { const q = JSON.parse(!T && localStorage.getItem('dino-open-v1') || '{}'); S = q.set || {}; mute = !!q.mute; } catch {}
  const lvl = () => mute ? 0 : Math.min(1, .30 * ((S.mus ?? 80) / 80) ** 1.6);
  const fade = () => { clearInterval(id); id = setInterval(() => { const to = gone ? 0 : lvl(); v += Math.max(-.012, Math.min(.012, to - v)); a.volume = Math.max(0, Math.min(1, v)); if (Math.abs(to - v) < .001) { clearInterval(id); if (gone) { a.pause(); a.removeAttribute('src'); a.load(); } else if (!to) a.pause(); } }, 50); };
  const EV = ['pointerdown', 'pointerup', 'keydown'], off = () => EV.forEach(e => removeEventListener(e, tap, true));
  const go = () => { if (gone || mute || document.hidden) return; a.play().then(() => { if (gone) return a.pause(); on = true; off(); fade(); }).catch(() => {}); };
  const tap = e => { if (!e.target.closest?.('#go,#hunt0')) go(); };
  EV.forEach(e => addEventListener(e, tap, true)); go();
  document.addEventListener('visibilitychange', () => { if (gone || !on) return; document.hidden ? a.pause() : go(); });
  window.COVM = { a, get on() { return on && !a.paused; }, get level() { return v; }, set(s, m) { S = s; mute = m; if (gone) return; if (on && a.paused && !m) go(); else fade(); }, end() { if (gone) return; gone = true; off(); fade(); } };
})();
