document.addEventListener('aura:ready', async () => {
  const { $, esc } = window.A; const A = window.A;
  let list = [];
  try { list = await (await fetch('data/lookbook.json?v=20261130b')).json(); }
  catch { $('#mason').innerHTML = '<div class="alert err">We could not load the lookbook. Please refresh.</div>'; return; }
  $('#mason').innerHTML = list.map((p, i) => `<button class="mi rv" data-i="${i}" style="aspect-ratio:${p.w}/${p.h}" aria-label="View photo ${i + 1}: ${esc(p.alt)}"><img src="img/lookbook/${p.id}-thumb.webp" width="${p.w}" height="${p.h}" alt="${esc(p.alt)}" loading="lazy" decoding="async"></button>`).join('');
  A.reveal();
  const lb = $('#lb'), im = $('#lbI'); let cur = 0, last;
  const show = (i) => { cur = (i + list.length) % list.length; const p = list[cur]; im.src = `img/lookbook/${p.id}-full.webp`; im.alt = p.alt; $('#lbC').textContent = `${p.alt} · ${cur + 1} / ${list.length}`; };
  const open = (i) => { last = document.activeElement; show(i); lb.hidden = false; document.body.style.overflow = 'hidden'; $('#lbX').focus(); };
  const close = () => { lb.hidden = true; document.body.style.overflow = ''; last && last.focus && last.focus(); };
  $('#mason').addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (b) open(+b.dataset.i); });
  $('#lbX').addEventListener('click', close); $('#lbP').addEventListener('click', () => show(cur - 1)); $('#lbN').addEventListener('click', () => show(cur + 1));
  lb.addEventListener('click', (e) => { if (e.target === lb) close(); });
  addEventListener('keydown', (e) => { if (lb.hidden) return; if (e.key === 'Escape') close(); if (e.key === 'ArrowLeft') show(cur - 1); if (e.key === 'ArrowRight') show(cur + 1); });
  let sx = null; lb.addEventListener('touchstart', (e) => { sx = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener('touchend', (e) => { if (sx === null) return; const d = e.changedTouches[0].clientX - sx; sx = null; if (Math.abs(d) > 50) show(cur + (d < 0 ? 1 : -1)); });
});
