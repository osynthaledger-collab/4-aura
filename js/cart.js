document.addEventListener('aura:ready', () => {
  const { $, esc, money } = window.A; const A = window.A;
  const draw = async () => {
    let d; try { d = await A.cart.detailed(); } catch { $('#lines').innerHTML = '<div class="alert err" style="margin:16px">We could not load your bag. Please refresh.</div>'; return; }
    if (!d.lines.length) {
      $('#lines').innerHTML = '<div class="none"><h2>Your bag is empty</h2><p style="color:var(--ink-2)">Discover something you will love.</p><a class="btn" href="shop.html">Continue shopping</a></div>';
      $('#sum').hidden = true; return;
    }
    $('#sum').hidden = false;
    $('#lines').innerHTML = d.lines.map((l) => A.lineHTML(l)).join('');
    $('#sum').innerHTML = `<h2 style="font-size:1.4rem;margin-bottom:12px">Order summary</h2>
      <div class="row-s t"><span>Subtotal</span><span>${money(d.subtotal)}</span></div>
      <p style="font-size:.78rem;color:var(--ink-2)">${esc(A.shipText(d.subtotal))}.</p>
      ${A.bagActions(d)}<a class="btn ghost block" style="margin-top:8px" href="shop.html">Continue shopping</a>`;
  };
  A.bindLines($('#lines'), () => draw());
  draw();
});
