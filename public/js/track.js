document.addEventListener('aura:ready', () => {
  const { $, esc, api, money } = window.A;
  const n0 = new URLSearchParams(location.search).get('n'); if (n0) $('#n').value = n0;
  const label = { received: 'Order received', confirmed: 'Confirmed', packed: 'Packed', shipped: 'Shipped', delivered: 'Delivered', cancelled: 'Cancelled' };
  const flow = ['received', 'confirmed', 'packed', 'shipped', 'delivered'];
  $('#f').addEventListener('submit', async (e) => {
    e.preventDefault(); const err = $('#err'); err.hidden = true; $('#res').innerHTML = '';
    try {
      const o = await api('/api/orders/track', { method: 'POST', body: { number: $('#n').value, contact: $('#c').value } });
      const reached = o.history.map((h) => h.status);
      const steps = o.status === 'cancelled' ? ['received', 'cancelled'] : flow;
      $('#res').innerHTML = `<div style="margin-top:22px;background:#fff;border:1px solid var(--line);border-radius:4px;padding:20px"><h2 style="font-size:1.5rem">Order ${esc(o.number)}</h2>
        <p style="color:var(--ink-2)">Placed ${new Date(o.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })} · ${money(o.total)} · Payment ${esc(o.paymentStatus)}</p>
        <ol class="steps">${steps.map((s) => `<li class="${reached.includes(s) ? 'done' : ''}">${label[s]}</li>`).join('')}</ol>
        ${o.tracking.number ? `<p><b>${esc(o.tracking.courier || 'Courier')}</b> tracking number: ${esc(o.tracking.number)}</p>` : '<p style="color:var(--ink-2)">Tracking details will appear here once your order ships.</p>'}
        <ul style="padding-left:18px;color:var(--ink-2)">${o.items.map((i) => `<li>${esc(i.name)} (${esc(i.variantLabel)}) × ${i.qty}</li>`).join('')}</ul></div>`;
    } catch (x) { err.textContent = x.message; err.hidden = false; }
  });
  if (n0) $('#c').focus();
});
