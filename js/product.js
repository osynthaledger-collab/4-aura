document.addEventListener('aura:ready', async () => {
  const { $, $$, esc, catalog, money, card, cats, store } = window.A; const A = window.A;
  const slug = new URLSearchParams(location.search).get('p');
  const root = $('#pdp');
  let data;
  try { data = await catalog.get(slug || ''); }
  catch { root.innerHTML = '<div class="none"><h2>Product not found</h2><p style="color:var(--ink-2)">It may have been removed or the link is incorrect.</p><a class="btn" href="shop.html">Back to shop</a></div>'; return; }
  const p = data.product; document.title = p.name + ' | 4 AURA COSMATICE';
  document.querySelector('meta[name=description]').content = p.short || p.name;
  const cat = cats.find((c) => c.slug === p.category); const parent = cat && cat.parent && cats.find((c) => c.slug === cat.parent);
  $('#crumbs').innerHTML = `<a href="./">Home</a> / <a href="shop.html">Shop</a>${parent ? ` / <a href="shop.html?c=${parent.slug}">${esc(parent.name)}</a>` : ''}${cat ? ` / <a href="shop.html?c=${cat.slug}">${esc(cat.name)}</a>` : ''} / <span aria-current="page">${esc(p.name)}</span>`;
  const ld = { '@context': 'https://schema.org', '@type': 'Product', name: p.name, description: p.short, category: p.type,
    image: new URL(A.img(p, 0, true), location.href).href,
    offers: { '@type': 'Offer', priceCurrency: 'PKR', price: p.price, availability: p.inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock' } };
  const sc = document.createElement('script'); sc.type = 'application/ld+json'; sc.textContent = JSON.stringify(ld).replace(/</g, '\\u003c'); document.head.appendChild(sc);

  let vid = (p.variants.find((v) => v.stock > 0) || p.variants[0]).id, qty = 1, img = 0;
  const cur = () => p.variants.find((v) => v.id === vid);
  const imgs = Array.from({ length: p.images }, (_, i) => esc(A.img(p, i, true)));
  const row = (t, body, open) => !body ? '' : `<details ${open ? 'open' : ''}><summary>${t}</summary><div class="c">${body}</div></details>`;
  const miss = '';
  const ico = { truck: '<svg viewBox="0 0 24 24"><path d="M3 7h11v9H3zM14 10h4l3 3v3h-7"/><circle cx="7" cy="17" r="1.6"/><circle cx="17" cy="17" r="1.6"/></svg>', gem: '<svg viewBox="0 0 24 24"><path d="M3 12l3-7h12l3 7-9 9z"/></svg>', heart: '<svg viewBox="0 0 24 24"><path d="M12 21s-8-5.2-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.800-8 11-8 11z"/></svg>' };
  const specs = Object.entries(p.specs || {});
  const render = () => {
    const v = cur(); const sw = p.variants.length > 1 || p.variants[0].swatch;
    root.innerHTML = `<div class="pdp"><div class="gal"><div class="gal-main" id="gm" aria-label="Product image, tap to zoom"><img id="gi" src="${imgs[img]}" alt="${esc(p.name)}, view ${img + 1}" width="800" height="800"></div>
      ${imgs.length > 1 ? `<div class="thumbs">${imgs.map((s, i) => `<button data-i="${i}" aria-label="Show image ${i + 1}" aria-current="${i === img}"><img src="${esc(A.img(p, i))}" alt="" width="68" height="68"></button>`).join('')}</div>` : ''}
      </div>
      <div class="info"><span class="eyebrow">${esc(cat ? cat.name : p.type)}</span><h1>${esc(p.name)}</h1>
        ${p.rating ? `<div class="stars">${'★'.repeat(Math.round(p.rating))}<small>${p.reviewCount} reviews</small></div>` : '<div style="font-size:.8rem;color:var(--ink-2)">No reviews yet</div>'}
        <div class="price"><b>${money(p.price)}</b>${p.compare ? `<s>${money(p.compare)}</s><i>Save ${p.discount}%</i>` : ''}</div>
        <p style="color:var(--ink-2)">${esc(p.short)}</p>
        <div class="opt-l"><span>${p.variants[0].swatch ? 'Shade' : 'Size'}: <b>${esc(v.label)}</b></span><span style="color:${v.stock > 0 ? 'var(--ok)' : 'var(--err)'}">${v.stock > 0 ? 'In stock' : 'Sold out'}</span></div>
        <div class="opts" role="radiogroup" aria-label="Choose option">${p.variants.map((x) => `<button class="opt" role="radio" aria-checked="${x.id === vid}" data-v="${esc(x.id)}" ${x.stock < 1 ? 'disabled' : ''}>${x.swatch ? `<i style="background:${esc(x.swatch)}"></i>` : ''}${esc(x.label)}</button>`).join('')}</div>
        <div class="buy"><div class="qty" role="group" aria-label="Quantity"><button id="qm" aria-label="Decrease">−</button><output id="qv">${qty}</output><button id="qp" aria-label="Increase">+</button></div>
          <button class="btn" id="add" style="flex:1" ${v.stock < 1 ? 'disabled' : ''}>${v.stock < 1 ? 'Sold out' : 'Add to bag'}</button></div>
        <p style="font-size:.78rem;color:var(--ink-2);margin-top:14px">Online ordering is not available on this website; it is a catalogue showcase.</p>
        <ul class="perks"><li>${ico.truck}<span>${A.settings.freeShippingThreshold ? `Free shipping on orders above ${money(A.settings.freeShippingThreshold)}` : 'Delivery across Pakistan'}</span></li><li>${ico.gem}<span>Quality products from 4 AURA COSMATICE</span></li></ul>
        <div class="acc" style="margin-top:22px">
          ${row('Description', `<p>${esc(p.description)}</p>`, true)}
          ${row('Key benefits', p.benefits.length ? `<ul>${p.benefits.map((b) => `<li>${esc(b)}</li>`).join('')}</ul>` : miss)}
          ${row('How to use', p.howTo ? `<p>${esc(p.howTo)}</p>` : miss)}
          ${row('Ingredients', p.ingredients ? `<p>${esc(p.ingredients)}</p>` : miss)}
          ${row('Suitable skin type', p.skinTypes.length ? `<p>${p.skinTypes.map(esc).join(', ')}</p>` : miss)}
          ${row('Specifications', specs.length ? `<dl>${specs.map(([k, x]) => `<dt>${esc(k)}</dt><dd>${esc(x)}</dd>`).join('')}</dl>` : miss)}
          ${row('Shipping &amp; returns', `<p>See our <a class="link" href="page.html?p=shipping">shipping information</a> and <a class="link" href="page.html?p=returns">returns policy</a>.</p>`)}
        </div></div></div>
      <section style="padding-bottom:30px"><h2 style="font-size:1.9rem;margin-bottom:16px">Customer reviews</h2>${data.reviews.length ? data.reviews.map((r) => `<div class="li" style="grid-template-columns:1fr"><div><div class="stars">${'★'.repeat(r.rating)}</div><p>${esc(r.text)}</p><small>${esc(r.name)}</small></div></div>`).join('') : '<div class="empty-note">No reviews yet.</div>'}</section>`;
    $('#mPrice').textContent = money(p.price * qty); const mb = $('#mAdd'); mb.disabled = v.stock < 1; mb.textContent = v.stock < 1 ? 'Sold out' : 'Add to bag';
  };
  render();
  const add = () => { A.cart.add(p.slug, vid, qty); };
  root.addEventListener('click', (e) => {
    const t = e.target.closest('button'); if (!t) return;
    if (t.dataset.v) { vid = t.dataset.v; render(); $(`[data-v="${vid}"]`).focus(); }
    else if (t.dataset.i) { img = +t.dataset.i; render(); }
    else if (t.id === 'qm') { qty = Math.max(1, qty - 1); $('#qv').textContent = qty; $('#mPrice').textContent = money(p.price * qty); }
    else if (t.id === 'qp') { qty = Math.min(20, qty + 1); $('#qv').textContent = qty; $('#mPrice').textContent = money(p.price * qty); }
    else if (t.id === 'add') add();
  });
  $('#mAdd').addEventListener('click', add);
  // hover zoom (desktop) / tap toggle
  root.addEventListener('mousemove', (e) => { const g = e.target.closest('.gal-main'); if (!g) return; const r = g.getBoundingClientRect(); g.style.setProperty('--zx', ((e.clientX - r.left) / r.width * 100) + '%'); g.style.setProperty('--zy', ((e.clientY - r.top) / r.height * 100) + '%'); });
  root.addEventListener('click', (e) => { const g = e.target.closest('.gal-main'); if (g) g.classList.toggle('zoom'); });
  // swipe between images
  let sx = null; root.addEventListener('touchstart', (e) => { if (e.target.closest('.gal-main')) sx = e.touches[0].clientX; }, { passive: true });
  root.addEventListener('touchend', (e) => { if (sx === null) return; const dx = e.changedTouches[0].clientX - sx; sx = null; if (Math.abs(dx) > 50 && imgs.length > 1) { img = (img + (dx < 0 ? 1 : -1) + imgs.length) % imgs.length; render(); } });
  // mobile bar visible once the main buy button has scrolled out of view
  const mbar = $('#mbar'); const io = new IntersectionObserver(([en]) => mbar.classList.toggle('on', !en.isIntersecting), { threshold: 0 });
  const watch = () => { const a = $('#add'); a && io.observe(a); }; watch();
  new MutationObserver(() => { io.disconnect(); watch(); }).observe(root, { childList: true });
  if (data.related.length) { $('#rel').innerHTML = data.related.map((x) => card(x, { noNew: true })).join(''); $('#relSec').hidden = false; }
  // recently viewed
  const seen = store.get('au_seen', []);
  const others = seen.filter((s) => s !== p.slug);
  store.set('au_seen', [p.slug, ...others].slice(0, 8));
  if (others.length) { try { const d = await catalog.list({ per: 8, ids: others }); if (d.items.length) { $('#rec').innerHTML = d.items.map((x) => card(x, { noNew: true })).join(''); $('#recSec').hidden = false; } } catch {} }
});
