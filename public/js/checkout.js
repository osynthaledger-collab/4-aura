document.addEventListener('aura:ready', async () => {
  const { $, $$, esc, money, api } = window.A; const A = window.A; const s = A.settings;
  $('#province').insertAdjacentHTML('beforeend', s.provinces.map((p) => `<option>${esc(p)}</option>`).join(''));
  const methods = [['cod', 'Cash on Delivery', 'Pay when your order arrives.', s.payments.cod], ['bank-transfer', 'Bank transfer', 'Not available yet.', s.payments.bankTransfer], ['card', 'Online card payment', 'Not available yet.', s.payments.card]];
  const firstOn = methods.find((m) => m[3]);
  $('#pays').innerHTML = methods.map(([id, n, d, on]) => `<label class="pay ${on ? '' : 'off'}"><input type="radio" name="payment" value="${id}" ${on ? '' : 'disabled'} ${firstOn && firstOn[0] === id ? 'checked' : ''}><span><b>${n}</b><small>${d}</small></span></label>`).join('');
  let d, code = '';
  const draw = async () => {
    d = await A.cart.detailed();
    if (!d.lines.length) { $('#co').innerHTML = '<div class="none" style="grid-column:1/-1"><h2>Your bag is empty</h2><a class="btn" href="/shop">Continue shopping</a></div>'; return false; }
    const disc = code && s.welcomeCode.active && code === s.welcomeCode.code ? Math.round(d.subtotal * s.welcomeCode.percent / 100) : 0;
    const ship = d.subtotal - disc >= s.freeShippingThreshold ? 0 : s.shippingFee;
    $('#sum').innerHTML = `<h2 style="font-size:1.4rem;margin-bottom:8px">Order summary</h2>${d.lines.map((l) => `<div class="li"><div style="position:relative"><img src="/img/p/${esc(l.slug)}/0.svg" alt="" width="76" height="96"></div><div><h3>${esc(l.p.name)}</h3><div class="v">${esc(l.v.label)} × ${l.qty}</div><strong>${money(l.total)}</strong></div></div>`).join('')}
      ${s.welcomeCode.active ? `<div style="display:flex;gap:8px;margin:14px 0 6px"><input id="code" placeholder="Discount code" value="${esc(code)}" aria-label="Discount code" style="flex:1;min-width:0;min-height:44px;padding:0 12px;border:1px solid #cfc6bb;border-radius:4px;font:inherit"><button type="button" class="btn ghost" id="applyCode" style="min-height:44px;padding:0 16px">Apply</button></div><div class="e" id="codeE" style="color:var(--err);font-size:.78rem"></div>` : ''}
      <div class="row-s" style="margin-top:10px"><span>Subtotal</span><span>${money(d.subtotal)}</span></div>
      ${disc ? `<div class="row-s"><span>Discount</span><span>− ${money(disc)}</span></div>` : ''}
      <div class="row-s"><span>Shipping</span><span>${ship ? money(ship) : 'Free'}</span></div>
      <div class="row-s t"><span>Total</span><span>${money(d.subtotal - disc + ship)}</span></div>`;
    return true;
  };
  if (!(await draw())) return;
  $('#sum').addEventListener('click', (e) => { if (e.target.id === 'applyCode') { code = $('#code').value.trim().toUpperCase(); draw().then(() => { if (code && !(s.welcomeCode.active && code === s.welcomeCode.code)) $('#codeE').textContent = 'That code is not valid.'; }); } });
  const f = $('#f');
  const showErrors = (errs) => {
    $$('[data-e]').forEach((e) => { e.textContent = errs[e.dataset.e] || ''; const i = f.elements[e.dataset.e]; i && i.setAttribute && i.setAttribute('aria-invalid', !!errs[e.dataset.e]); });
    const first = Object.keys(errs)[0]; if (first && f.elements[first] && f.elements[first].focus) f.elements[first].focus();
  };
  f.addEventListener('submit', async (e) => {
    e.preventDefault(); const top = $('#top'); top.hidden = true;
    const body = { customer: Object.fromEntries(['name', 'phone', 'email', 'province', 'city', 'address', 'notes'].map((k) => [k, f.elements[k].value])), payment: (f.querySelector('[name=payment]:checked') || {}).value || '', items: A.cart.items(), code };
    // client-side check mirrors the server rules (the server is authoritative)
    const errs = {}; const ph = body.customer.phone.replace(/[\s\-()]/g, '');
    if (body.customer.name.trim().length < 2) errs.name = 'Please enter your full name.';
    if (!/^(\+92|0092|0)?3\d{9}$/.test(ph)) errs.phone = 'Enter a valid mobile number, e.g. 03XX XXXXXXX.';
    if (body.customer.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(body.customer.email)) errs.email = 'Enter a valid email address.';
    if (!body.customer.province) errs.province = 'Select your province.';
    if (body.customer.city.trim().length < 2) errs.city = 'Please enter your city.';
    if (body.customer.address.trim().length < 10) errs.address = 'Please enter your complete delivery address.';
    if (!body.payment) errs.payment = 'Select a payment method.';
    showErrors(errs); if (Object.keys(errs).length) return;
    const btn = $('#place'); btn.disabled = true; btn.textContent = 'Placing order…';
    try {
      const r = await api('/api/orders', { method: 'POST', body });
      A.cart.clear(); $('#co').hidden = true; $('.page-h').hidden = true;
      const done = $('#done'); done.hidden = false;
      done.innerHTML = `<div class="box" style="padding:32px;max-width:640px;margin:0 auto 60px;text-align:center"><span class="eyebrow">Thank you</span><h1 style="font-size:2.2rem;margin:8px 0">Order received</h1>
        <p>Your order number is <strong>${esc(r.number)}</strong>.</p><p style="color:var(--ink-2)">Total payable: <strong>${money(r.total)}</strong>${r.payment === 'cod' ? ' in cash on delivery' : ''}. Keep your order number and phone number to track your order.</p>
        <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap"><a class="btn" href="/track?n=${esc(r.number)}">Track order</a><a class="btn ghost" href="/shop">Continue shopping</a></div></div>`;
      scrollTo({ top: 0 }); done.setAttribute('tabindex', '-1'); done.focus();
    } catch (err) {
      btn.disabled = false; btn.textContent = 'Place order';
      if (err.data && err.data.errors) showErrors(err.data.errors);
      top.textContent = err.message; top.hidden = false; top.scrollIntoView({ block: 'center' });
      if (err.status === 409) draw();
    }
  });
});
