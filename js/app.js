/* 4 AURA shared storefront runtime: header, footer, cart, wishlist, search, helpers */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const money = (n) => 'Rs. ' + Number(n).toLocaleString('en-PK');
  // ---------- static catalogue (reads data/*.json; no server, no API) ----------
  const cache = {};
  const loadJSON = (f) => cache[f] || (cache[f] = fetch('data/' + f + '?v=20261130b').then((r) => {
    if (!r.ok) throw new Error('Could not load data/' + f);
    return r.json();
  }).catch((e) => { delete cache[f]; throw e; }));
  const clean = (x, max = 300) => String(x == null ? '' : x).replace(/[<>]/g, '').trim().slice(0, max);
  const pub = (p) => {
    const total = p.variants.reduce((a, v) => a + v.stock, 0);
    return { ...p, inStock: total > 0, discount: p.compare && p.compare > p.price ? Math.round((1 - p.price / p.compare) * 100) : 0 };
  };
  const catalog = {
    settings: () => loadJSON('settings.json'),
    categories: () => loadJSON('categories.json'),
    async all() { return (await loadJSON('products.json')).map(pub); },
    // q: plain object or URLSearchParams. Supports c, flag, concern, type, skin, min, max, inStock, q, ids, sort, page, per
    async list(q = {}) {
      if (q instanceof URLSearchParams) q = Object.fromEntries(q);
      let list = await catalog.all();
      const cat = q.c || q.category;
      if (cat) {
        const kids = (await catalog.categories()).filter((c) => c.parent === cat).map((c) => c.slug);
        list = list.filter((p) => p.category === cat || kids.includes(p.category));
      }
      if (q.flag === 'new') list = list.filter((p) => p.isNew);
      if (q.flag === 'sale') list = list.filter((p) => p.discount > 0);
      if (q.flag === 'best') list = list.slice().sort((a, b) => b.sold - a.sold).slice(0, 8);
      if (q.concern) list = list.filter((p) => p.concerns.includes(q.concern));
      if (q.type) { const t = q.type.split(','); list = list.filter((p) => t.includes(p.type)); }
      if (q.skin) { const t = q.skin.split(','); list = list.filter((p) => p.skinTypes.some((x) => t.includes(x))); }
      if (q.min) list = list.filter((p) => p.price >= +q.min);
      if (q.max) list = list.filter((p) => p.price <= +q.max);
      if (q.inStock === '1' || q.inStock === true) list = list.filter((p) => p.inStock);
      if (q.q) { const terms = clean(q.q, 60).toLowerCase().split(/\s+/); list = list.filter((p) => { const h = `${p.name} ${p.type} ${p.category} ${p.short}`.toLowerCase(); return terms.every((t) => h.includes(t)); }); }
      if (q.ids) { const ids = Array.isArray(q.ids) ? q.ids : String(q.ids).split(','); list = list.filter((p) => ids.includes(p.slug)); }
      const sorts = {
        newest: (a, b) => Number(b.isNew) - Number(a.isNew),
        best: (a, b) => b.sold - a.sold,
        'price-asc': (a, b) => a.price - b.price,
        'price-desc': (a, b) => b.price - a.price,
      };
      if (sorts[q.sort]) list.sort(sorts[q.sort]);
      const facets = {
        types: [...new Set(list.map((p) => p.type))],
        skin: [...new Set(list.flatMap((p) => p.skinTypes))],
        maxPrice: list.reduce((m, p) => Math.max(m, p.price), 0),
      };
      const page = Math.max(1, +q.page || 1), per = Math.min(48, +q.per || 12);
      return { total: list.length, page, per, facets, items: list.slice((page - 1) * per, page * per) };
    },
    async get(slug) {
      const all = await catalog.all();
      const product = all.find((x) => x.slug === slug);
      if (!product) throw new Error('Product not found');
      const related = all.filter((x) => x.slug !== slug && x.category === product.category).slice(0, 4);
      let reviews = [];
      try { reviews = (await loadJSON('reviews.json')).filter((r) => r.slug === slug && r.approved); } catch {}
      return { product, related, reviews };
    },
    async search(q) {
      q = clean(q, 60).toLowerCase();
      if (!q) return { products: [], categories: [] };
      const terms = q.split(/\s+/);
      const products = (await catalog.all()).filter((p) => { const h = `${p.name} ${p.type} ${p.category} ${p.short}`.toLowerCase(); return terms.every((t) => h.includes(t)); }).slice(0, 6);
      const categories = (await catalog.categories()).filter((c) => c.name.toLowerCase().includes(q));
      return { products, categories };
    },
  };
  const store = {
    get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
    set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
  };
  const I = {
    search: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
    heart: '<svg viewBox="0 0 24 24"><path d="M12 21s-8-5.2-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.800-8 11-8 11z"/></svg>',
    bag: '<svg viewBox="0 0 24 24"><path d="M5 8h14l-1 12H6L5 8z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></svg>',
    menu: '<svg viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
    x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  };

  const A = window.A = { $, $$, esc, money, catalog, store, I, settings: null, cats: [] };

  // Product image URL. Products with real photos list a `photos` base path in data/products.json
  // (files: <photos>-<n>-640.webp for cards, <photos>-<n>-1200.webp for the gallery). Others keep the SVG placeholder.
  A.img = (p, i = 0, big = false) => p.photos ? `${p.photos}-${i}-${big ? 1200 : 640}.webp` : `img/p/${p.slug}/${i}.svg`;

  // ---------- toast ----------
  let tt;
  A.toast = (m) => {
    let t = $('.toast'); if (!t) { t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
    t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 2600);
  };

  // ---------- wishlist ----------
  A.wish = {
    list: () => store.get('au_wish', []),
    has: (s) => A.wish.list().includes(s),
    toggle(s) {
      let l = A.wish.list(); const on = !l.includes(s);
      l = on ? [...l, s] : l.filter((x) => x !== s); store.set('au_wish', l); A.updateBadges(); return on;
    },
  };

  // ---------- cart ----------
  A.cart = {
    items: () => store.get('au_cart', []),
    save(i) { store.set('au_cart', i); A.updateBadges(); A.renderDrawer(); },
    count: () => A.cart.items().reduce((a, i) => a + i.qty, 0),
    add(slug, variant, qty = 1, openDrawer = true) {
      const it = A.cart.items(); const f = it.find((x) => x.slug === slug && x.variant === variant);
      if (f) f.qty = Math.min(20, f.qty + qty); else it.push({ slug, variant, qty });
      A.cart.save(it); A.pulse(); if (openDrawer) A.openDrawer();
    },
    set(slug, variant, qty) {
      let it = A.cart.items(); const f = it.find((x) => x.slug === slug && x.variant === variant);
      if (f) f.qty = qty; it = it.filter((x) => x.qty > 0); A.cart.save(it);
    },
    clear() { store.set('au_cart', []); A.updateBadges(); A.renderDrawer(); },
    // joins cart lines with live catalogue data
    async detailed() {
      const it = A.cart.items(); if (!it.length) return { lines: [], subtotal: 0 };
      const ids = [...new Set(it.map((i) => i.slug))].join(',');
      const { items: prods } = await catalog.list({ per: 48, ids });
      const lines = []; let changed = false;
      for (const i of it) {
        const p = prods.find((x) => x.slug === i.slug); const v = p && p.variants.find((x) => x.id === i.variant);
        if (!p || !v) { changed = true; continue; }
        const qty = v.stock > 0 ? Math.min(i.qty, 20) : 0; if (qty !== i.qty) changed = true;
        if (qty > 0) lines.push({ ...i, qty, p, v, total: p.price * qty, stock: v.stock });
      }
      if (changed) store.set('au_cart', lines.map(({ slug, variant, qty }) => ({ slug, variant, qty })));
      return { lines, subtotal: lines.reduce((a, l) => a + l.total, 0) };
    },
  };
  A.pulse = () => { const b = $('#cartBadge'); if (b) { b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); } };
  A.updateBadges = () => {
    const c = A.cart.count(), w = A.wish.list().length;
    const cb = $('#cartBadge'), wb = $('#wishBadge');
    if (cb) { cb.textContent = c || ''; cb.dataset.n = c; }
    if (wb) { wb.textContent = w || ''; wb.dataset.n = w; }
  };

  const lineHTML = (l, compact) => `
    <div class="li" data-s="${esc(l.slug)}" data-v="${esc(l.variant)}">
      <a href="product.html?p=${esc(l.slug)}"><img src="${esc(A.img(l.p, 0))}" width="76" height="96" alt="${esc(l.p.name)}" loading="lazy" style="object-fit:cover"></a>
      <div><h3><a href="product.html?p=${esc(l.slug)}">${esc(l.p.name)}</a></h3>
        <div class="v">${esc(l.v.label)} · ${money(l.p.price)}</div>
        <div class="r"><div class="qty" role="group" aria-label="Quantity">
          <button data-act="dec" aria-label="Decrease quantity">−</button><output>${l.qty}</output><button data-act="inc" aria-label="Increase quantity" ${l.qty >= 20 ? 'disabled' : ''}>+</button></div>
          <strong>${money(l.total)}</strong></div>
        <button class="rm" data-act="rm">Remove</button></div></div>`;
  A.lineHTML = lineHTML;
  A.bindLines = (root, after) => root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]'); if (!b) return; const li = b.closest('.li'); if (!li) return;
    const s = li.dataset.s, v = li.dataset.v; const cur = A.cart.items().find((x) => x.slug === s && x.variant === v); if (!cur) return;
    const q = b.dataset.act === 'inc' ? cur.qty + 1 : b.dataset.act === 'dec' ? cur.qty - 1 : 0;
    A.cart.set(s, v, q); after && after();
  });

  // Static site: there is no checkout. If the owner sets contact.whatsapp (a wa.me link) or contact.email
  // in data/settings.json, the bag can be sent as a pre-filled message the visitor sends themselves.
  A.bagActions = (d) => {
    const c = (A.settings && A.settings.contact) || {};
    const text = ['Hello 4 AURA COSMATICE, I would like to enquire about these items:']
      .concat(d.lines.map((l) => `- ${l.p.name} (${l.v.label}) x ${l.qty}: ${money(l.total)}`), [`Subtotal: ${money(d.subtotal)}`]).join('\n');
    let btn = '';
    if (c.whatsapp) { try { const u = new URL(c.whatsapp); u.searchParams.set('text', text); btn = `<a class="btn block" href="${esc(u.href)}" target="_blank" rel="noopener">Send enquiry on WhatsApp</a>`; } catch {} }
    if (!btn && c.email) btn = `<a class="btn block" href="mailto:${esc(c.email)}?subject=${encodeURIComponent('Product enquiry')}&body=${encodeURIComponent(text)}">Send enquiry by email</a>`;
    if (!btn) btn = '<a class="btn block" href="page.html?p=contact">Contact us</a>';
    return `<p class="bag-note" style="font-size:.78rem;color:var(--ink-2);margin:4px 0 12px">Online checkout is not available. This website is a catalogue showcase; no orders are taken or saved here.</p>${btn}`;
  };

  A.shipText = (sub) => {
    const s = A.settings; if (!s) return '';
    const left = s.freeShippingThreshold - sub;
    return left > 0 ? `Add ${money(left)} more for free shipping` : 'You have unlocked free shipping';
  };

  let drawerSeq = 0;
  A.renderDrawer = async () => {
    const body = $('#drawer'); if (!body) return; const seq = ++drawerSeq;
    let d; try { d = await A.cart.detailed(); } catch { $('#drawerItems').innerHTML = '<div class="alert err" style="margin-top:16px">We could not load your bag. Please refresh the page.</div>'; return; }
    if (seq !== drawerSeq) return;
    const th = A.settings ? A.settings.freeShippingThreshold : 0;
    if (!d.lines.length) {
      $('#drawerItems').innerHTML = '<div class="none"><h3>Your bag is empty</h3><p style="color:var(--ink-2)">Discover something you will love.</p><a class="btn" href="shop.html">Start shopping</a></div>';
      $('#drawerFoot').hidden = true; return;
    }
    $('#drawerItems').innerHTML = d.lines.map((l) => lineHTML(l)).join('');
    $('#drawerFoot').hidden = false;
    const pct = th ? Math.min(100, d.subtotal / th * 100) : 0;
    $('#drawerFoot').innerHTML = `<div style="font-size:.8rem">${esc(A.shipText(d.subtotal))}</div><div class="free-bar"><i style="width:${pct}%"></i></div>
      <div class="row-s"><span>Subtotal</span><strong>${money(d.subtotal)}</strong></div>
      ${A.bagActions(d)}
      <a class="btn ghost block" style="margin-top:8px" href="cart.html">View bag</a>`;
  };

  // ---------- panels ----------
  let lastFocus;
  const open = (el) => { lastFocus = document.activeElement; el.classList.add('on'); $('#scrim').classList.add('on'); document.body.style.overflow = 'hidden'; const f = el.querySelector('input,button,a'); setTimeout(() => f && f.focus(), 60); };
  const closeAll = () => { $$('.mnav.on,.drawer.on,.sheet.on').forEach((e) => e.classList.remove('on')); $('#scrim').classList.remove('on'); closeSearch(); document.body.style.overflow = ''; lastFocus && lastFocus.focus && lastFocus.focus(); };
  A.openPanel = open; A.closeAll = closeAll;
  A.openDrawer = () => { A.renderDrawer(); open($('#drawer')); };

  // ---------- search ----------
  const closeSearch = () => { const s = $('#so'); if (s && s.classList.contains('on')) { s.classList.remove('on'); document.body.style.overflow = ''; } };
  let st;
  const recents = () => store.get('au_recent', []);
  const saveRecent = (q) => { if (q.length < 2) return; store.set('au_recent', [q, ...recents().filter((x) => x !== q)].slice(0, 5)); };
  const defaultSearch = () => {
    const r = recents(); const trending = ['Lipstick', 'Foundation', 'Serum', 'Palette'];
    $('#soRes').innerHTML = (r.length ? `<h3>Recent searches</h3><div class="chips">${r.map((x) => `<button class="chip" data-q="${esc(x)}">${esc(x)}</button>`).join('')}</div>` : '') +
      `<h3>Popular right now</h3><div class="chips">${trending.map((x) => `<button class="chip" data-q="${esc(x)}">${esc(x)}</button>`).join('')}</div>`;
  };
  const runSearch = async (q) => {
    if (!q) return defaultSearch();
    try {
      const d = await catalog.search(q);
      if ($('#soIn').value.trim() !== q) return;
      if (!d.products.length && !d.categories.length) {
        $('#soRes').innerHTML = `<div class="none"><h3>No results for “${esc(q)}”</h3><p style="color:var(--ink-2)">Check the spelling or try a broader term.</p><a class="btn ghost" href="shop.html">Browse all products</a></div>`; return;
      }
      $('#soRes').innerHTML = (d.categories.length ? `<h3>Categories</h3><div class="chips">${d.categories.map((c) => `<a class="chip" href="shop.html?c=${esc(c.slug)}">${esc(c.name)}</a>`).join('')}</div>` : '') +
        (d.products.length ? `<h3>Products</h3>${d.products.map((p) => `<a class="sr-item" href="product.html?p=${esc(p.slug)}"><img src="${esc(A.img(p, 0))}" alt="" width="64" height="64" style="object-fit:cover"><span>${esc(p.name)}<br><small>${money(p.price)}</small></span></a>`).join('')}<p style="margin-top:16px"><a class="link" href="shop.html?q=${encodeURIComponent(q)}">See all results</a></p>` : '');
    } catch { $('#soRes').innerHTML = '<div class="alert err">Search is unavailable right now.</div>'; }
  };
  A.openSearch = () => { closeAll(); const s = $('#so'); s.classList.add('on'); document.body.style.overflow = 'hidden'; defaultSearch(); setTimeout(() => $('#soIn').focus(), 80); };

  // ---------- card ----------
  const stars = (r, n) => r ? `<div class="stars" aria-label="Rated ${r} out of 5">${'★'.repeat(Math.round(r))}${'☆'.repeat(5 - Math.round(r))}<small>(${n})</small></div>` : '';
  A.card = (p, opts = {}) => {
    const sw = p.variants.filter((v) => v.swatch);
    const img2 = p.images > 1 ? `<img src="${esc(A.img(p, 1))}" alt="" loading="lazy" decoding="async" width="640" height="640">` : '';
    const one = p.variants.filter((v) => v.stock > 0);
    return `<article class="card" data-slug="${esc(p.slug)}"><div class="im">
      ${p.isNew && !opts.noNew ? '<span class="tag">NEW</span>' : ''}${p.discount ? `<span class="tag sale">-${p.discount}%</span>` : ''}${!p.inStock ? '<span class="tag so">SOLD OUT</span>' : ''}
      <a href="product.html?p=${esc(p.slug)}" tabindex="-1" aria-hidden="true"><img src="${esc(A.img(p, 0))}" alt="${esc(p.name)}" ${opts.eager ? '' : 'loading="lazy"'} decoding="async" width="640" height="640">${img2}</a>
      <button class="wl" data-wl="${esc(p.slug)}" aria-pressed="${A.wish.has(p.slug)}" aria-label="Add ${esc(p.name)} to wishlist">${I.heart}</button>
      ${p.inStock ? `<button class="quick" data-quick="${esc(p.slug)}">${one.length === 1 && p.variants.length === 1 ? 'Quick add' : 'Choose options'}</button>` : ''}
    </div><div class="meta"><span class="cat-l">${esc(p.type)}</span><h3><a href="product.html?p=${esc(p.slug)}">${esc(p.name)}</a></h3>
      <div class="price"><b>${money(p.price)}</b>${p.compare ? `<s>${money(p.compare)}</s>` : ''}</div>${stars(p.rating, p.reviewCount)}
      ${sw.length ? `<div class="sw" aria-label="${sw.length} shades">${sw.slice(0, 5).map((v) => `<span style="background:${esc(v.swatch)}" title="${esc(v.label)}"></span>`).join('')}${sw.length > 5 ? `<small>+${sw.length - 5}</small>` : ''}</div>` : ''}
    </div></article>`;
  };
  // delegated card handlers
  document.addEventListener('click', (e) => {
    const w = e.target.closest('[data-wl]');
    if (w) { e.preventDefault(); const on = A.wish.toggle(w.dataset.wl); w.setAttribute('aria-pressed', on); w.classList.remove('pop'); void w.offsetWidth; w.classList.add('pop'); A.toast(on ? 'Saved to your wishlist' : 'Removed from your wishlist'); if (A.onWishChange) A.onWishChange(); return; }
    const q = e.target.closest('[data-quick]');
    if (q) {
      e.preventDefault(); const slug = q.dataset.quick;
      catalog.get(slug).then(({ product: p }) => {
        const av = p.variants.filter((v) => v.stock > 0);
        if (p.variants.length === 1 && av.length === 1) { A.cart.add(p.slug, av[0].id, 1); A.toast('Added to your bag'); }
        else location.href = 'product.html?p=' + slug;
      }).catch(() => A.toast('Could not add that item. Please try again.'));
    }
  });

  // reveal on scroll
  A.reveal = (root = document) => {
    const els = $$('.rv:not(.in)', root);
    if (!('IntersectionObserver' in window)) return els.forEach((e) => e.classList.add('in'));
    const io = new IntersectionObserver((en) => en.forEach((x) => { if (x.isIntersecting) { x.target.classList.add('in'); io.unobserve(x.target); } }), { rootMargin: '0px 0px -8% 0px' });
    els.forEach((e) => io.observe(e));
  };

  // ---------- chrome ----------
  const headerHTML = (s, cats) => {
    const tops = cats.filter((c) => !c.parent);
    const kids = (slug) => cats.filter((c) => c.parent === slug);
    const makeup = kids('makeup');
    const mega = (c) => {
      const k = kids(c.slug);
      return `<li><button aria-haspopup="true" aria-expanded="false" data-mega>${esc(c.name)} <span aria-hidden="true">▾</span></button>
        <div class="mega"><div><h4>${esc(c.name)}</h4>${[['', 'All ' + c.name]].concat(k.map((x) => [x.slug, x.name])).map(([sl, n]) => `<a href="shop.html?c=${sl || c.slug}">${esc(n)}</a>`).join('')}</div>
        <div><h4>Discover</h4><a href="shop.html?flag=new">New Arrivals</a><a href="shop.html?flag=best">Best Sellers</a><a href="shop.html?flag=sale">Sale</a></div>
        <div class="feat" data-feat="${esc(c.slug)}"><h4>Featured</h4></div></div></li>`;
    };
    const navLinks = `<li><a href="./"${/(^|\/)(index\.html)?$/.test(location.pathname) ? ' aria-current="page"' : ''}>Home</a></li><li><a href="shop.html">Shop All</a></li>${tops.filter((c) => ['makeup', 'skincare'].includes(c.slug)).map(mega).join('')}
      ${makeup.filter((c) => ['face', 'eyes', 'lips'].includes(c.slug)).map((c) => `<li><a href="shop.html?c=${c.slug}">${esc(c.name)}</a></li>`).join('')}
      <li><a href="shop.html?flag=new">New Arrivals</a></li><li><a href="shop.html?flag=best">Best Sellers</a></li><li><a href="shop.html?flag=sale">Sale</a></li><li><a href="gallery.html">Lookbook</a></li>`;
    const mob = `<div class="body"><ul>
      <li><a href="./">Home</a></li><li><a href="shop.html">Shop All</a></li>
      ${tops.map((c) => `<li><a href="shop.html?c=${c.slug}">${esc(c.name)}</a>${kids(c.slug).length ? `<div class="sub">${kids(c.slug).map((k) => `<a href="shop.html?c=${k.slug}">${esc(k.name)}</a>`).join('')}</div>` : ''}</li>`).join('')}
      <li><a href="shop.html?flag=new">New Arrivals</a></li><li><a href="shop.html?flag=best">Best Sellers</a></li><li><a href="shop.html?flag=sale">Sale</a></li><li><a href="gallery.html">Lookbook</a></li></ul>
      <div class="minor" style="margin-top:14px"><a href="wishlist.html">Wishlist</a><a href="page.html?p=contact">Contact us</a></div></div>`;
    return `<a class="skip" href="#main">Skip to content</a>
      <div class="ann" role="region" aria-label="Announcements">${s.announcements.map((a, i) => `<p class="${i ? '' : 'on'}">${esc(a)}</p>`).join('')}</div>
      <header class="hdr" id="hdr"><span class="prog" id="prog"></span><div class="wrap hdr-in">
        <button class="ib burger" id="burger" aria-label="Open menu" aria-controls="mnav" aria-expanded="false">${I.menu}</button>
        <a class="logo" href="./" aria-label="4 AURA COSMATICE home">4 AURA<small>COSMATICE</small></a>
        <nav aria-label="Primary"><ul class="nav">${navLinks}</ul></nav>
        <div class="icons"><button class="ib" id="sBtn" aria-label="Search">${I.search}</button>
          <a class="ib" href="wishlist.html" aria-label="Wishlist">${I.heart}<span class="badge" id="wishBadge" data-n="0"></span></a>
          <button class="ib" id="cBtn" aria-label="Open shopping bag">${I.bag}<span class="badge" id="cartBadge" data-n="0"></span></button></div>
      </div></header>
      <div class="scrim" id="scrim"></div>
      <aside class="mnav" id="mnav" aria-label="Menu"><div class="pan-h"><span class="logo">4 AURA<small>COSMATICE</small></span><button class="ib" data-close aria-label="Close menu">${I.x}</button></div>${mob}</aside>
      <aside class="drawer" id="drawer" aria-label="Shopping bag"><div class="pan-h"><h2>Your bag</h2><button class="ib" data-close aria-label="Close bag">${I.x}</button></div><div class="items" id="drawerItems"></div><div class="foot" id="drawerFoot" hidden></div></aside>
      <div class="so" id="so" role="dialog" aria-label="Search"><div class="wrap"><div class="so-bar"><span class="ib">${I.search}</span><input id="soIn" type="search" placeholder="Search products" autocomplete="off" aria-label="Search products"><button class="ib" id="soX" aria-label="Close search">${I.x}</button></div><div class="so-res" id="soRes"></div></div></div>`;
  };
  const footerHTML = (s) => {
    const li = (a) => a.map(([n, h]) => `<li><a href="${h}">${n}</a></li>`).join('');
    const soc = [['Instagram', s.social.instagram], ['Facebook', s.social.facebook], ['WhatsApp', s.social.whatsapp]].filter((x) => x[1]);
    return `<footer class="ftr"><div class="wrap"><div class="cols">
      <div class="brand"><a class="logo" href="./">4 AURA<small>COSMATICE</small></a><p style="max-width:30ch">Beauty. Confidence. You.</p></div>
      <div><h4>Shop</h4><ul>${li([['Shop All', 'shop.html'], ['Makeup', 'shop.html?c=makeup'], ['Skincare', 'shop.html?c=skincare'], ['New Arrivals', 'shop.html?flag=new'], ['Best Sellers', 'shop.html?flag=best'], ['Lookbook', 'gallery.html']])}</ul></div>
      <div><h4>Customer Care</h4><ul>${li([['Contact Us', 'page.html?p=contact'], ['FAQs', 'page.html?p=faq'], ['Shipping Information', 'page.html?p=shipping'], ['Returns &amp; Exchange', 'page.html?p=returns']])}</ul></div>
      <div><h4>About</h4><ul>${li([['Our Story', 'page.html?p=about'], ['Our Philosophy', 'page.html?p=about#philosophy']])}</ul></div>
      <div><h4>Policies</h4><ul>${li([['Privacy Policy', 'page.html?p=privacy'], ['Terms &amp; Conditions', 'page.html?p=terms'], ['Refund Policy', 'page.html?p=refund']])}</ul></div>
      <div><h4>Connect</h4><ul>${soc.length ? soc.map(([n, h]) => `<li><a href="${esc(h)}" rel="noopener" target="_blank">${n}</a></li>`).join('') : '<li><a href="page.html?p=contact">Contact us</a></li>'}</ul></div>
      </div><div class="bot"><span>© ${new Date().getFullYear()} 4 AURA COSMATICE. All rights reserved.</span><span>Catalogue showcase. Online ordering is not available.</span></div></div><div class="mark" aria-hidden="true">4 AURA</div></div></footer><div id="toastHost"></div>`;
  };

  A.init = async () => {
    try { [A.settings, A.cats] = await Promise.all([catalog.settings(), catalog.categories()]); }
    catch { A.settings = { announcements: [], social: {}, contact: {}, freeShippingThreshold: 0 }; }
    document.body.insertAdjacentHTML('afterbegin', headerHTML(A.settings, A.cats));
    document.body.insertAdjacentHTML('beforeend', footerHTML(A.settings));
    const main = $('main'); if (main) { main.id = 'main'; main.classList.add('page-in'); main.tabIndex = -1; }
    A.updateBadges();
    // announcement rotation
    const ps = $$('.ann p'); if (ps.length > 1) { let i = 0; setInterval(() => { ps[i].classList.remove('on'); i = (i + 1) % ps.length; ps[i].classList.add('on'); }, 4500); }
    const h = $('#hdr'), pg = $('#prog');
    const onS = () => { h.classList.toggle('scrolled', scrollY > 40); const m = document.documentElement.scrollHeight - innerHeight; pg.style.transform = `scaleX(${m > 0 ? Math.min(1, scrollY / m) : 0})`; };
    onS(); addEventListener('scroll', onS, { passive: true });
    $('#burger').addEventListener('click', () => { open($('#mnav')); $('#burger').setAttribute('aria-expanded', 'true'); });
    $('#cBtn').addEventListener('click', A.openDrawer);
    A.bindLines($('#drawerItems'));
    $('#sBtn').addEventListener('click', A.openSearch);
    $('#soX').addEventListener('click', () => { closeSearch(); });
    $('#scrim').addEventListener('click', closeAll);
    $$('[data-close]').forEach((b) => b.addEventListener('click', () => { closeAll(); $('#burger').setAttribute('aria-expanded', 'false'); }));
    addEventListener('keydown', (e) => { if (e.key === 'Escape') { closeAll(); $$('.nav li.open').forEach((l) => l.classList.remove('open')); } });
    $('#soIn').addEventListener('input', (e) => { clearTimeout(st); const q = e.target.value.trim(); st = setTimeout(() => runSearch(q), 180); });
    $('#soIn').addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.value.trim()) { saveRecent(e.target.value.trim()); location.href = 'shop.html?q=' + encodeURIComponent(e.target.value.trim()); } });
    $('#soRes').addEventListener('click', (e) => { const c = e.target.closest('[data-q]'); if (c) { $('#soIn').value = c.dataset.q; saveRecent(c.dataset.q); location.href = 'shop.html?q=' + encodeURIComponent(c.dataset.q); } if (e.target.closest('a')) saveRecent($('#soIn').value.trim()); });
    // mega: click toggle for touch / keyboard, hover handled in CSS
    $$('[data-mega]').forEach((b) => b.addEventListener('click', () => { const li = b.parentElement; const o = li.classList.toggle('open'); b.setAttribute('aria-expanded', o); }));
    // feature product in mega
    catalog.list({ per: 48 }).then(({ items }) => {
      $$('[data-feat]').forEach((el) => {
        const c = el.dataset.feat; const kids = A.cats.filter((x) => x.parent === c).map((x) => x.slug);
        const p = items.find((x) => (x.category === c || kids.includes(x.category)) && x.isNew) || items.find((x) => x.category === c || kids.includes(x.category));
        if (p) el.insertAdjacentHTML('beforeend', `<a href="product.html?p=${esc(p.slug)}"><img src="${esc(A.img(p, 0))}" alt="" width="190" height="190" loading="lazy">${esc(p.name)}<br><small>${money(p.price)}</small></a>`);
      });
    }).catch(() => {});
    A.reveal();
    document.dispatchEvent(new Event('aura:ready'));
  };
  document.addEventListener('DOMContentLoaded', A.init);
})();
