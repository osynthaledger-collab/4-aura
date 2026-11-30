document.addEventListener('aura:ready', async () => {
  const { $, esc, catalog, card, cats, reveal } = window.A; const A = window.A;

  // Editorial banner: photo on the right, copy on the left (stacks on phones). Images live in img/banners/.
  const banner = ({ img, w = 1600, h = 640, eyebrow, title, text, href, cta, cls = '' }) =>
    `<div class="banner ${cls}"><img src="img/banners/${img}-1000.webp" srcset="img/banners/${img}-1000.webp 1000w, img/banners/${img}-1600.webp 1600w" sizes="(max-width:700px) 100vw, 1296px" width="${w}" height="${h}" alt="" loading="lazy" decoding="async">
      <div class="bt">${eyebrow ? `<span class="eyebrow">${esc(eyebrow)}</span>` : ''}<h2>${esc(title)}</h2><p>${esc(text)}</p><a class="btn" href="${href}">${esc(cta)} <span aria-hidden="true">→</span></a></div></div>`;

  // categories: photo cards (img/categories/<slug>.webp)
  const show = ['makeup', 'skincare', 'face', 'eyes', 'lips', 'body-care'].map((s) => cats.find((c) => c.slug === s)).filter(Boolean);
  $('#cats').innerHTML = show.map((c) => `<a class="cat" href="shop.html?c=${esc(c.slug)}"><div class="bg"><img src="img/categories/${esc(c.slug)}.webp" alt="" width="480" height="600" loading="lazy" decoding="async"></div><span>${esc(c.name)}<small>Explore →</small></span></a>`).join('');

  $('#newBanner').innerHTML = banner({ img: 'new-arrivals', w: 1600, h: 582, eyebrow: 'Just landed', title: 'New arrivals', text: 'Be the first to experience our latest collection.', href: 'shop.html?flag=new', cta: 'View all' });
  $('#bestBanner').innerHTML = banner({ img: 'best-sellers', w: 1600, h: 640, eyebrow: 'Most loved', title: 'Best sellers', text: 'Our customers’ favourites.', href: 'shop.html?flag=best', cta: 'View all' });

  try {
    const [n, b, all, sale] = await Promise.all([catalog.list({ flag: 'new', per: 8 }), catalog.list({ flag: 'best' }), catalog.list({ per: 48 }), catalog.list({ flag: 'sale', per: 48 })]);
    $('#newRail').innerHTML = n.items.map((p) => card(p, { eager: false })).join('');
    $('#best').innerHTML = b.items.slice(0, 4).map((p) => card(p, { noNew: true })).join('');
    const max = sale.items.reduce((m, p) => Math.max(m, p.discount), 0);
    if (max) {
      $('#saleBanner').innerHTML = banner({ img: 'sale', w: 1600, h: 640, eyebrow: 'Special offer', title: `Up to ${max}% off`, text: 'Glow more. Pay less.', href: 'shop.html?flag=sale', cta: 'Shop the sale', cls: 'rose' });
      $('#promo').hidden = false;
    }
    // collections: banner header + product row
    const COL = {
      makeup: { title: 'Makeup essentials', text: 'Everything you need for a flawless look.' },
      skincare: { title: 'Skincare collection', text: 'Healthy skin, happy you.' },
      lips: { title: 'Lip collection', text: 'Bold. Beautiful. You.' },
      eyes: { title: 'Eye collection', text: 'Define your eyes, enhance your look.' },
    };
    const sec = (slug, flip) => {
      const kids = cats.filter((c) => c.parent === slug).map((c) => c.slug);
      const list = all.items.filter((p) => p.category === slug || kids.includes(p.category)).slice(0, 4);
      if (list.length < 2) return '';
      const c = COL[slug];
      return `<div class="rv col-block">${banner({ img: slug, w: 1600, h: 640, title: c.title, text: c.text, href: `shop.html?c=${slug}`, cta: 'Explore' })}
        <div class="${flip ? 'rail' : 'grid g4'}">${list.map((p) => card(p, { noNew: true })).join('')}</div></div>`;
    };
    $('#collections').innerHTML = sec('makeup', false) + sec('skincare', true) + sec('lips', false) + sec('eyes', true);
    // only offer skin concerns that have products
    const labels = { oily: 'Oily skin', dry: 'Dry skin', sensitive: 'Sensitive skin', acne: 'Acne-prone skin', pigmentation: 'Pigmentation', 'sun-protection': 'Sun protection' };
    const photo = { dry: 'dry', sensitive: 'sensitive', pigmentation: 'pigmentation', 'sun-protection': 'sun' };
    const have = Object.keys(labels).filter((k) => all.items.some((p) => p.concerns.includes(k)));
    if (have.length) $('#concerns').innerHTML = have.map((k) => `<a class="concern" href="shop.html?concern=${k}">${photo[k] ? `<img src="img/concerns/${photo[k]}.webp" alt="" width="320" height="320" loading="lazy" decoding="async">` : ''}<span>${labels[k]}</span></a>`).join('');
    else $('#concernSec').hidden = true;
    reveal();
  } catch { $('#newRail').innerHTML = '<div class="alert err">We could not load products. Please refresh.</div>'; }
  try {
    const lk = await (await fetch('data/lookbook.json?v=20261130b')).json();
    const shots = lk.filter((p) => !p.pack), pk = lk.filter((p) => p.pack);
    $('#lookRail').innerHTML = shots.slice(0, 10).map((p) => `<a href="gallery.html" class="lk"><img src="img/lookbook/${p.id}-thumb.webp" width="${p.w}" height="${p.h}" alt="${esc(p.alt)}" loading="lazy" decoding="async"></a>`).join('');
    $('#lookSec').hidden = false;
    if (pk.length) { $('#packImgs').innerHTML = pk.map((p) => `<img src="img/lookbook/${p.id}-thumb.webp" width="${p.w}" height="${p.h}" alt="${esc(p.alt)}" loading="lazy" decoding="async">`).join(''); $('#packSec').hidden = false; }
  } catch {}
  // customer reviews: shown only when real, approved reviews exist in data/reviews.json
  try {
    const rs = (await (await fetch('data/reviews.json?v=20261130b')).json()).filter((r) => r.approved).slice(0, 6);
    if (rs.length) {
      $('#revs').innerHTML = rs.map((r) => `<figure class="rev" style="margin:0"><div class="stars" aria-label="Rated ${esc(r.rating)} out of 5">${'★'.repeat(Math.round(r.rating || 5))}</div><p>${esc(r.text)}</p><small>${esc(r.name)}</small></figure>`).join('');
      $('#revSec').hidden = false;
    }
  } catch {}
  reveal();
});
