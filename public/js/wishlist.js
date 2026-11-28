document.addEventListener('aura:ready', () => {
  const { $, api, card } = window.A; const A = window.A;
  const draw = async () => {
    const ids = A.wish.list();
    if (!ids.length) { $('#grid').innerHTML = '<div class="none" style="grid-column:1/-1"><h2>Nothing saved yet</h2><p style="color:var(--ink-2)">Tap the heart on any product to save it here.</p><a class="btn" href="/shop">Browse products</a></div>'; return; }
    try { const d = await api('/api/products?per=48&ids=' + ids.join(',')); $('#grid').innerHTML = d.items.map((p) => card(p, { noNew: true })).join(''); }
    catch { $('#grid').innerHTML = '<div class="alert err" style="grid-column:1/-1">Could not load your wishlist.</div>'; }
  };
  A.onWishChange = () => setTimeout(draw, 250);
  draw();
});
