document.addEventListener('aura:ready', () => {
  const { $, $$, esc, catalog, card, cats } = window.A; const A = window.A;
  const sp = new URLSearchParams(location.search);
  const S = { c: sp.get('c') || '', flag: sp.get('flag') || '', concern: sp.get('concern') || '', q: sp.get('q') || '', sort: sp.get('sort') || '', type: (sp.get('type') || '').split(',').filter(Boolean), skin: (sp.get('skin') || '').split(',').filter(Boolean), min: sp.get('min') || '', max: sp.get('max') || '', inStock: sp.get('inStock') === '1', page: 1 };
  const titles = { new: 'New arrivals', best: 'Best sellers', sale: 'Sale' };
  const concernNames = { oily: 'Oily skin', dry: 'Dry skin', sensitive: 'Sensitive skin', acne: 'Acne-prone skin', pigmentation: 'Pigmentation', 'sun-protection': 'Sun protection' };
  let facets = { types: [], skin: [] }, items = [], total = 0;

  const qs = (o = {}) => {
    const s = { ...S, ...o }; const p = new URLSearchParams();
    ['c', 'flag', 'concern', 'q', 'sort', 'min', 'max'].forEach((k) => s[k] && p.set(k, s[k]));
    if (s.type.length) p.set('type', s.type.join(',')); if (s.skin.length) p.set('skin', s.skin.join(','));
    if (s.inStock) p.set('inStock', '1'); return p;
  };
  const head = () => {
    const cat = cats.find((c) => c.slug === S.c);
    const t = S.q ? `Results for “${S.q}”` : cat ? cat.name : S.flag ? titles[S.flag] : S.concern ? concernNames[S.concern] || 'Collection' : 'Shop all';
    $('#title').textContent = t; document.title = t + ' | 4 AURA COSMATICE';
    $('#desc').textContent = S.flag === 'sale' ? 'Genuine reductions on selected products.' : cat ? `Explore our ${cat.name.toLowerCase()} range.` : 'Makeup and skincare essentials.';
    const parent = cat && cat.parent ? cats.find((c) => c.slug === cat.parent) : null;
    $('#crumbs').innerHTML = `<a href="./">Home</a> / <a href="shop.html">Shop</a>${parent ? ` / <a href="shop.html?c=${parent.slug}">${esc(parent.name)}</a>` : ''} / <span aria-current="page">${esc(t)}</span>`;
    $('#sort').value = S.sort;
  };
  const chk = (g, v, on) => `<label><input type="checkbox" data-g="${g}" value="${esc(v)}" ${on ? 'checked' : ''}> ${esc(v)}</label>`;
  const filtersHTML = () => {
    const tops = cats.filter((c) => !c.parent);
    return `<div class="fgrp"><h4>Category</h4>${[{ slug: '', name: 'All products' }, ...tops.flatMap((t) => [t, ...cats.filter((k) => k.parent === t.slug)])].map((c) => `<label><input type="radio" name="cat" data-g="c" value="${esc(c.slug)}" ${S.c === c.slug ? 'checked' : ''}> ${c.parent ? '&nbsp;&nbsp;' : ''}${esc(c.name)}</label>`).join('')}</div>
      ${facets.types.length ? `<div class="fgrp"><h4>Product type</h4>${facets.types.map((t) => chk('type', t, S.type.includes(t))).join('')}</div>` : ''}
      <div class="fgrp"><h4>Price (Rs.)</h4><div class="row"><input type="number" inputmode="numeric" min="0" placeholder="Min" data-g="min" value="${esc(S.min)}" aria-label="Minimum price"><span>–</span><input type="number" inputmode="numeric" min="0" placeholder="Max" data-g="max" value="${esc(S.max)}" aria-label="Maximum price"></div></div>
      ${facets.skin.length ? `<div class="fgrp"><h4>Skin type</h4>${facets.skin.map((t) => chk('skin', t, S.skin.includes(t))).join('')}</div>` : ''}
      <div class="fgrp"><h4>Availability</h4><label><input type="checkbox" data-g="inStock" ${S.inStock ? 'checked' : ''}> In stock only</label></div>`;
  };
  const renderFilters = () => { const h = filtersHTML(); $('#filters').innerHTML = h; $('#fBody').innerHTML = h; };
  const readFilters = (root) => {
    S.c = (root.querySelector('[name=cat]:checked') || { value: S.c }).value;
    S.type = $$('[data-g=type]:checked', root).map((e) => e.value); S.skin = $$('[data-g=skin]:checked', root).map((e) => e.value);
    S.min = root.querySelector('[data-g=min]').value; S.max = root.querySelector('[data-g=max]').value; S.inStock = root.querySelector('[data-g=inStock]').checked;
  };

  const load = async (append) => {
    const grid = $('#grid');
    if (!append) { grid.innerHTML = Array(6).fill('<div class="skel"></div>').join(''); S.page = 1; }
    try {
      const p = qs(); p.set('page', S.page); p.set('per', 12);
      const d = await catalog.list(p);
      total = d.total; facets = d.facets; items = append ? items.concat(d.items) : d.items;
      history.replaceState(null, '', '?' + qs()); head();
      if (!append && !$('#filters').innerHTML) renderFilters();
      $('#count').textContent = total + (total === 1 ? ' product' : ' products');
      grid.innerHTML = items.length ? items.map((x) => card(x)).join('') : `<div class="none" style="grid-column:1/-1"><h2>No products found</h2><p style="color:var(--ink-2)">Try removing a filter or searching for something else.</p><button class="btn ghost" id="reset">Clear filters</button></div>`;
      $('#pager').innerHTML = items.length ? `<span>Showing ${items.length} of ${total}</span>${items.length < total ? '<button class="btn ghost" id="more">Load more</button>' : ''}` : '';
    } catch { grid.innerHTML = '<div class="alert err" style="grid-column:1/-1">We could not load products. Please try again.</div>'; }
  };
  const clearAll = () => { Object.assign(S, { type: [], skin: [], min: '', max: '', inStock: false, concern: '', q: '' }); renderFilters(); load(); };

  document.addEventListener('click', (e) => {
    if (e.target.id === 'more') { S.page++; load(true); }
    if (e.target.id === 'reset') clearAll();
  });
  $('#sort').addEventListener('change', (e) => { S.sort = e.target.value; load(); });
  let t; const apply = () => { readFilters($('#filters')); clearTimeout(t); t = setTimeout(() => { renderFilters(); load(); }, 250); };
  $('#filters').addEventListener('change', apply); $('#filters').addEventListener('input', (e) => { if (e.target.type === 'number') apply(); });
  $('#fOpen').addEventListener('click', () => { renderFilters(); A.openPanel($('#fsheet')); });
  $('#fClose').addEventListener('click', A.closeAll);
  $('#fApply').addEventListener('click', () => { readFilters($('#fBody')); A.closeAll(); renderFilters(); load(); });
  $('#fClear').addEventListener('click', () => { clearAll(); A.closeAll(); });
  A.onWishChange = () => {};
  head(); load();
});
