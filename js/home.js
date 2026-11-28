document.addEventListener('aura:ready', async () => {
  const { $, esc, catalog, card, cats, reveal } = window.A; const A = window.A;
  // categories (visual cards use tone-based placeholder artwork until real imagery is supplied)
  const show = ['makeup', 'skincare', 'face', 'eyes', 'lips', 'body-care'].map((s) => cats.find((c) => c.slug === s)).filter(Boolean);
  $('#cats').innerHTML = show.map((c) => `<a class="cat" href="shop.html?c=${esc(c.slug)}"><div class="bg"><svg viewBox="0 0 200 250" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="200" height="250" fill="${esc(c.tone)}"/><circle cx="100" cy="105" r="46" fill="#fff" opacity=".22"/><rect x="84" y="80" width="32" height="90" rx="10" fill="#fff" opacity=".4"/></svg></div><span>${esc(c.name)}<small>Explore →</small></span></a>`).join('');
  try {
    const [n, b, all, sale] = await Promise.all([catalog.list({ flag: 'new', per: 8 }), catalog.list({ flag: 'best' }), catalog.list({ per: 48 }), catalog.list({ flag: 'sale', per: 48 })]);
    $('#newRail').innerHTML = n.items.map((p) => card(p, { eager: false })).join('');
    $('#best').innerHTML = b.items.slice(0, 4).map((p) => card(p, { noNew: true })).join('');
    const max = sale.items.reduce((m, p) => Math.max(m, p.discount), 0);
    if (max) { $('#promoH').textContent = `Up to ${max}% off`; $('#promo').hidden = false; }
    const sec = (title, slug, flip) => {
      const kids = cats.filter((c) => c.parent === slug).map((c) => c.slug);
      const list = all.items.filter((p) => p.category === slug || kids.includes(p.category)).slice(0, 4);
      if (list.length < 2) return '';
      return `<div class="rv" style="margin-bottom:56px"><div class="sec-row"><h2>${esc(title)}</h2><a class="link" href="shop.html?c=${slug}">Explore</a></div>
        <div class="${flip ? 'rail' : 'grid g4'}">${list.map((p) => card(p, { noNew: true })).join('')}</div></div>`;
    };
    $('#collections').innerHTML = sec('Makeup essentials', 'makeup', false) + sec('Skincare collection', 'skincare', true) + sec('Lip collection', 'lips', false) + sec('Eye collection', 'eyes', true);
    // only offer skin concerns that have products
    const labels = { oily: 'Oily skin', dry: 'Dry skin', sensitive: 'Sensitive skin', acne: 'Acne-prone skin', pigmentation: 'Pigmentation', 'sun-protection': 'Sun protection' };
    const have = Object.keys(labels).filter((k) => all.items.some((p) => p.concerns.includes(k)));
    if (have.length) $('#concerns').innerHTML = have.map((k) => `<a class="concern" href="shop.html?concern=${k}">${labels[k]}<span aria-hidden="true">→</span></a>`).join('');
    else $('#concernSec').hidden = true;
    reveal();
  } catch { $('#newRail').innerHTML = '<div class="alert err">We could not load products. Please refresh.</div>'; }
});
