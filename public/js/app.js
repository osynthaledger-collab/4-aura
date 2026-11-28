/* 4 AURA shared storefront runtime: header, footer, cart, wishlist, search, helpers */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const money = (n) => 'Rs. ' + Number(n).toLocaleString('en-PK');
  const api = async (url, opt) => {
    const r = await fetch(url, opt && opt.body ? { ...opt, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(opt.body) } : opt);
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { const e = new Error(j.error || 'Something went wrong'); e.data = j; e.status = r.status; throw e; }
    return j;
  };
  const store = {
    get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
    set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
  };
  const I = {
    search: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
    user: '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/></svg>',
    heart: '<svg viewBox="0 0 24 24"><path d="M12 21s-8-5.2-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.800-8 11-8 11z"/></svg>',
    bag: '<svg viewBox="0 0 24 24"><path d="M5 8h14l-1 12H6L5 8z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></svg>',
    menu: '<svg viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
    x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  };

  const A = window.A = { $, $$, esc, money, api, store, I, settings: null, cats: [] };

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
      const { items: prods } = await api('/api/products?per=48&ids=' + encodeURIComponent(ids));
      const lines = []; let changed = false;
      for (const i of it) {
        const p = prods.find((x) => x.slug === i.slug); const v = p && p.variants.find((x) => x.id === i.variant);
        if (!p || !v) { changed = true; continue; }
        const qty = Math.min(i.qty, Math.max(v.stock, 0)); if (qty !== i.qty) changed = true;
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
      <a href="/product?p=${esc(l.slug)}"><img src="/img/p/${esc(l.slug)}/0.svg" width="76" height="96" alt="${esc(l.p.name)}" loading="lazy"></a>
      <div><h3><a href="/product?p=${esc(l.slug)}">${esc(l.p.name)}</a></h3>
        <div class="v">${esc(l.v.label)} · ${money(l.p.price)}</div>
        <div class="r"><div class="qty" role="group" aria-label="Quantity">
          <button data-act="dec" aria-label="Decrease quantity">−</button><output>${l.qty}</output><button data-act="inc" aria-label="Increase quantity" ${l.qty >= Math.min(20, l.stock) ? 'disabled' : ''}>+</button></div>
          <strong>${money(l.total)}</strong></div>
        <button class="rm" data-act="rm">Remove</button></div></div>`;
  A.lineHTML = lineHTML;
  A.bindLines = (root, after) => root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]'); if (!b) return; const li = b.closest('.li'); if (!li) return;
    const s = li.dataset.s, v = li.dataset.v; const cur = A.cart.items().find((x) => x.slug === s && x.variant === v); if (!cur) return;
    const q = b.dataset.act === 'inc' ? cur.qty + 1 : b.dataset.act === 'dec' ? cur.qty - 1 : 0;
    A.cart.set(s, v, q); after && after();
  });

  A.shipText = (sub) => {
    const s = A.settings; if (!s) return '';
    const left = s.freeShippingThreshold - sub;
    return left > 0 ? `Add ${money(left)} more for free shipping` : 'You have unlocked free shipping';
  };

  let drawerSeq = 0;
  A.renderDrawer = async () => {
    const body = $('#drawer'); if (!body) return; const seq = ++drawerSeq;
    let d; try { d = await A.cart.detailed(); } catch { $('#drawerItems').innerHTML = '<div class="alert err" style="margin-top:16px">We could not load your bag. Please check your connection.</div>'; return; }
    if (seq !== drawerSeq) return;
    const th = A.settings ? A.settings.freeShippingThreshold : 0;
    if (!d.lines.length) {
      $('#drawerItems').innerHTML = '<div class="none"><h3>Your bag is empty</h3><p style="color:var(--ink-2)">Discover something you will love.</p><a class="btn" href="/shop">Start shopping</a></div>';
      $('#drawerFoot').hidden = true; return;
    }
    $('#drawerItems').innerHTML = d.lines.map((l) => lineHTML(l)).join('');
    $('#drawerFoot').hidden = false;
    const pct = th ? Math.min(100, d.subtotal / th * 100) : 0;
    $('#drawerFoot').innerHTML = `<div style="font-size:.8rem">${esc(A.shipText(d.subtotal))}</div><div class="free-bar"><i style="width:${pct}%"></i></div>
      <div class="row-s"><span>Subtotal</span><strong>${money(d.subtotal)}</strong></div>
      <p style="font-size:.78rem;color:var(--ink-2);margin:4px 0 12px">Shipping and discounts are calculated at checkout.</p>
      <a class="btn block" href="/checkout">Proceed to checkout</a>
      <a class="btn ghost block" style="margin-top:8px" href="/cart">View bag</a>`;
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
      const d = await api('/api/search?q=' + encodeURIComponent(q));
      if ($('#soIn').value.trim() !== q) return;
      if (!d.products.length && !d.categories.length) {
        $('#soRes').innerHTML = `<div class="none"><h3>No results for “${esc(q)}”</h3><p style="color:var(--ink-2)">Check the spelling or try a broader term.</p><a class="btn ghost" href="/shop">Browse all products</a></div>`; return;
      }
      $('#soRes').innerHTML = (d.categories.length ? `<h3>Categories</h3><div class="chips">${d.categories.map((c) => `<a class="chip" href="/shop?c=${esc(c.slug)}">${esc(c.name)}</a>`).join('')}</div>` : '') +
        (d.products.length ? `<h3>Products</h3>${d.products.map((p) => `<a class="sr-item" href="/product?p=${esc(p.slug)}"><img src="/img/p/${esc(p.slug)}/0.svg" alt="" width="64" height="64"><span>${esc(p.name)}<br><small>${money(p.price)}</small></span></a>`).join('')}<p style="margin-top:16px"><a class="link" href="/shop?q=${encodeURIComponent(q)}">See all results</a></p>` : '');
    } catch { $('#soRes').innerHTML = '<div class="alert err">Search is unavailable right now.</div>'; }
  };
  A.openSearch = () => { closeAll(); const s = $('#so'); s.classList.add('on'); document.body.style.overflow = 'hidden'; defaultSearch(); setTimeout(() => $('#soIn').focus(), 80); };

  // ---------- card ----------
  const stars = (r, n) => r ? `<div class="stars" aria-label="Rated ${r} out of 5">${'★'.repeat(Math.round(r))}${'☆'.repeat(5 - Math.round(r))}<small>(${n})</small></div>` : '';
  A.card = (p, opts = {}) => {
    const sw = p.variants.filter((v) => v.swatch);
    const img2 = p.images > 1 ? `<img src="/img/p/${esc(p.slug)}/1.svg" alt="" loading="lazy" width="400" height="400">` : '';
    const one = p.variants.filter((v) => v.stock > 0);
    return `<article class="card" data-slug="${esc(p.slug)}"><div class="im">
      ${p.isNew && !opts.noNew ? '<span class="tag">NEW</span>' : ''}${p.discount ? `<span class="tag sale">-${p.discount}%</span>` : ''}${!p.inStock ? '<span class="tag so">SOLD OUT</span>' : ''}
      <a href="/product?p=${esc(p.slug)}" tabindex="-1" aria-hidden="true"><img src="/img/p/${esc(p.slug)}/0.svg" alt="${esc(p.name)}" ${opts.eager ? '' : 'loading="lazy"'} width="400" height="400">${img2}</a>
      <button class="wl" data-wl="${esc(p.slug)}" aria-pressed="${A.wish.has(p.slug)}" aria-label="Add ${esc(p.name)} to wishlist">${I.heart}</button>
      ${p.inStock ? `<button class="quick" data-quick="${esc(p.slug)}">${one.length === 1 && p.variants.length === 1 ? 'Quick add' : 'Choose options'}</button>` : ''}
    </div><div class="meta"><span class="cat-l">${esc(p.type)}</span><h3><a href="/product?p=${esc(p.slug)}">${esc(p.name)}</a></h3>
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
      api('/api/products/' + slug).then(({ product: p }) => {
        const av = p.variants.filter((v) => v.stock > 0);
        if (p.variants.length === 1 && av.length === 1) { A.cart.add(p.slug, av[0].id, 1); A.toast('Added to your bag'); }
        else location.href = '/product?p=' + slug;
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
  const topNav = [['Home', '/'], ['Shop All', '/shop']];
  const headerHTML = (s, cats) => {
    const tops = cats.filter((c) => !c.parent);
    const kids = (slug) => cats.filter((c) => c.parent === slug);
    const makeup = kids('makeup');
    const mega = (c) => {
      const k = kids(c.slug);
      return `<li><button aria-haspopup="true" aria-expanded="false" data-mega>${esc(c.name)} <span aria-hidden="true">▾</span></button>
        <div class="mega"><div><h4>${esc(c.name)}</h4>${[['', 'All ' + c.name]].concat(k.map((x) => [x.slug, x.name])).map(([sl, n]) => `<a href="/shop?c=${sl || c.slug}">${esc(n)}</a>`).join('')}</div>
        <div><h4>Discover</h4><a href="/shop?flag=new">New Arrivals</a><a href="/shop?flag=best">Best Sellers</a><a href="/shop?flag=sale">Sale</a></div>
        <div class="feat" data-feat="${esc(c.slug)}"><h4>Featured</h4></div></div></li>`;
    };
    const navLinks = `<li><a href="/"${location.pathname === '/' ? ' aria-current="page"' : ''}>Home</a></li><li><a href="/shop">Shop All</a></li>${tops.filter((c) => ['makeup', 'skincare'].includes(c.slug)).map(mega).join('')}
      ${makeup.filter((c) => ['face', 'eyes', 'lips'].includes(c.slug)).map((c) => `<li><a href="/shop?c=${c.slug}">${esc(c.name)}</a></li>`).join('')}
      <li><a href="/shop?flag=new">New Arrivals</a></li><li><a href="/shop?flag=best">Best Sellers</a></li><li><a href="/shop?flag=sale">Sale</a></li>`;
    const mob = `<div class="body"><ul>
      <li><a href="/">Home</a></li><li><a href="/shop">Shop All</a></li>
      ${tops.map((c) => `<li><a href="/shop?c=${c.slug}">${esc(c.name)}</a>${kids(c.slug).length ? `<div class="sub">${kids(c.slug).map((k) => `<a href="/shop?c=${k.slug}">${esc(k.name)}</a>`).join('')}</div>` : ''}</li>`).join('')}
      <li><a href="/shop?flag=new">New Arrivals</a></li><li><a href="/shop?flag=best">Best Sellers</a></li><li><a href="/shop?flag=sale">Sale</a></li></ul>
      <div class="minor" style="margin-top:14px"><a href="/wishlist">Wishlist</a><a href="/track">Track your order</a><a href="/page?p=contact">Contact us</a></div></div>`;
    return `<a class="skip" href="#main">Skip to content</a>
      <div class="ann" role="region" aria-label="Announcements">${s.announcements.map((a, i) => `<p class="${i ? '' : 'on'}">${esc(a)}</p>`).join('')}</div>
      <header class="hdr" id="hdr"><div class="wrap hdr-in">
        <button class="ib burger" id="burger" aria-label="Open menu" aria-controls="mnav" aria-expanded="false">${I.menu}</button>
        <a class="logo" href="/" aria-label="4 AURA COSMATICE home">4 AURA<small>COSMATICE</small></a>
        <nav aria-label="Primary"><ul class="nav">${navLinks}</ul></nav>
        <div class="icons"><button class="ib" id="sBtn" aria-label="Search">${I.search}</button>
          <a class="ib" href="/track" aria-label="Track your order" title="Track order">${I.user}</a>
          <a class="ib" href="/wishlist" aria-label="Wishlist">${I.heart}<span class="badge" id="wishBadge" data-n="0"></span></a>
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
      <div class="brand"><a class="logo" href="/">4 AURA<small>COSMATICE</small></a><p style="max-width:30ch">Beauty. Confidence. You.</p>
        <form class="inline-form" data-nl style="margin-top:10px"><label class="sr" for="fnl">Email address</label><input id="fnl" type="email" placeholder="Email address" autocomplete="email" required><button class="btn light">Join</button></form><div class="msg" aria-live="polite"></div></div>
      <div><h4>Shop</h4><ul>${li([['Shop All', '/shop'], ['Makeup', '/shop?c=makeup'], ['Skincare', '/shop?c=skincare'], ['New Arrivals', '/shop?flag=new'], ['Best Sellers', '/shop?flag=best']])}</ul></div>
      <div><h4>Customer Care</h4><ul>${li([['Contact Us', '/page?p=contact'], ['FAQs', '/page?p=faq'], ['Shipping Information', '/page?p=shipping'], ['Returns &amp; Exchange', '/page?p=returns'], ['Track Your Order', '/track']])}</ul></div>
      <div><h4>About</h4><ul>${li([['Our Story', '/page?p=about'], ['Our Philosophy', '/page?p=about#philosophy']])}</ul></div>
      <div><h4>Policies</h4><ul>${li([['Privacy Policy', '/page?p=privacy'], ['Terms &amp; Conditions', '/page?p=terms'], ['Refund Policy', '/page?p=refund']])}</ul></div>
      <div><h4>Connect</h4><ul>${soc.length ? soc.map(([n, h]) => `<li><a href="${esc(h)}" rel="noopener" target="_blank">${n}</a></li>`).join('') : '<li><a href="/page?p=contact">Contact us</a></li>'}</ul></div>
      </div><div class="bot"><span>© ${new Date().getFullYear()} 4 AURA COSMATICE. All rights reserved.</span><span>${s.payments.cod ? 'Cash on Delivery available' : ''}</span></div></div></footer><div id="toastHost"></div>`;
  };

  A.nlBind = (root = document) => $$('[data-nl]', root).forEach((f) => f.addEventListener('submit', async (e) => {
    e.preventDefault(); const m = f.parentElement.querySelector('.msg'); const inp = f.querySelector('input');
    m.className = 'msg'; m.textContent = 'Subscribing…';
    try { await api('/api/newsletter', { method: 'POST', body: { email: inp.value } }); m.className = 'msg ok'; m.textContent = 'Thank you. You are on the list.'; inp.value = ''; }
    catch (err) { m.className = 'msg err'; m.textContent = err.message; }
  }));

  A.init = async () => {
    try { [A.settings, A.cats] = await Promise.all([api('/api/settings'), api('/api/categories')]); }
    catch { A.settings = { announcements: [], social: {}, payments: {}, freeShippingThreshold: 0, provinces: [] }; }
    document.body.insertAdjacentHTML('afterbegin', headerHTML(A.settings, A.cats));
    document.body.insertAdjacentHTML('beforeend', footerHTML(A.settings));
    const main = $('main'); if (main) { main.id = 'main'; main.classList.add('page-in'); main.tabIndex = -1; }
    A.updateBadges(); A.nlBind();
    // announcement rotation
    const ps = $$('.ann p'); if (ps.length > 1) { let i = 0; setInterval(() => { ps[i].classList.remove('on'); i = (i + 1) % ps.length; ps[i].classList.add('on'); }, 4500); }
    const h = $('#hdr'); const onS = () => h.classList.toggle('scrolled', scrollY > 40); onS(); addEventListener('scroll', onS, { passive: true });
    $('#burger').addEventListener('click', () => { open($('#mnav')); $('#burger').setAttribute('aria-expanded', 'true'); });
    $('#cBtn').addEventListener('click', A.openDrawer);
    A.bindLines($('#drawerItems'));
    $('#sBtn').addEventListener('click', A.openSearch);
    $('#soX').addEventListener('click', () => { closeSearch(); });
    $('#scrim').addEventListener('click', closeAll);
    $$('[data-close]').forEach((b) => b.addEventListener('click', () => { closeAll(); $('#burger').setAttribute('aria-expanded', 'false'); }));
    addEventListener('keydown', (e) => { if (e.key === 'Escape') { closeAll(); $$('.nav li.open').forEach((l) => l.classList.remove('open')); } });
    $('#soIn').addEventListener('input', (e) => { clearTimeout(st); const q = e.target.value.trim(); st = setTimeout(() => runSearch(q), 180); });
    $('#soIn').addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.value.trim()) { saveRecent(e.target.value.trim()); location.href = '/shop?q=' + encodeURIComponent(e.target.value.trim()); } });
    $('#soRes').addEventListener('click', (e) => { const c = e.target.closest('[data-q]'); if (c) { $('#soIn').value = c.dataset.q; saveRecent(c.dataset.q); location.href = '/shop?q=' + encodeURIComponent(c.dataset.q); } if (e.target.closest('a')) saveRecent($('#soIn').value.trim()); });
    // mega: click toggle for touch / keyboard, hover handled in CSS
    $$('[data-mega]').forEach((b) => b.addEventListener('click', () => { const li = b.parentElement; const o = li.classList.toggle('open'); b.setAttribute('aria-expanded', o); }));
    // feature product in mega
    A.api('/api/products?per=48').then(({ items }) => {
      $$('[data-feat]').forEach((el) => {
        const c = el.dataset.feat; const kids = A.cats.filter((x) => x.parent === c).map((x) => x.slug);
        const p = items.find((x) => (x.category === c || kids.includes(x.category)) && x.isNew) || items.find((x) => x.category === c || kids.includes(x.category));
        if (p) el.insertAdjacentHTML('beforeend', `<a href="/product?p=${esc(p.slug)}"><img src="/img/p/${esc(p.slug)}/0.svg" alt="" width="190" height="190" loading="lazy">${esc(p.name)}<br><small>${money(p.price)}</small></a>`);
      });
    }).catch(() => {});
    A.reveal();
    document.dispatchEvent(new Event('aura:ready'));
  };
  document.addEventListener('DOMContentLoaded', A.init);
})();
