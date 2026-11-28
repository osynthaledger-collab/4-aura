(() => {
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let tok = sessionStorage.getItem('au_admin') || '';
  const call = async (url, method = 'GET', body) => {
    const r = await fetch(url, { method, headers: { 'Content-Type': 'application/json', 'x-admin-token': tok }, body: body ? JSON.stringify(body) : undefined });
    const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || 'Request failed'); return j;
  };
  const STAT = ['received', 'confirmed', 'packed', 'shipped', 'delivered', 'cancelled'];
  const load = async () => {
    const [orders, prods] = await Promise.all([call('/api/admin/orders'), call('/api/admin/products')]);
    $('#login').hidden = true; $('#app').hidden = false;
    $('#orders').innerHTML = orders.length ? `<table style="width:100%;border-collapse:collapse;font-size:.85rem;min-width:760px"><tr style="text-align:left"><th>Order</th><th>Customer</th><th>Total</th><th>Payment</th><th>Status</th><th>Courier / tracking</th><th></th></tr>${orders.map((o) => `<tr data-n="${esc(o.number)}" style="border-top:1px solid var(--line);vertical-align:top"><td>${esc(o.number)}<br><small>${new Date(o.createdAt).toLocaleString()}</small></td><td>${esc(o.customer.name)}<br><small>${esc(o.customer.phone)} · ${esc(o.customer.city)}</small><br><small>${esc(o.customer.address)}</small></td><td>Rs. ${o.total}<br><small>${esc(o.payment)}</small></td>
      <td><select class="sel" data-f="pay">${['pending', 'paid', 'refunded'].map((s) => `<option ${s === o.paymentStatus ? 'selected' : ''}>${s}</option>`).join('')}</select></td>
      <td><select class="sel" data-f="st">${STAT.map((s) => `<option ${s === o.status ? 'selected' : ''}>${s}</option>`).join('')}</select></td>
      <td><input class="sel" data-f="co" placeholder="Courier" value="${esc(o.tracking.courier)}" style="width:110px"> <input class="sel" data-f="tn" placeholder="Tracking no." value="${esc(o.tracking.number)}" style="width:130px"></td><td><button class="btn" data-save style="min-height:40px;padding:0 14px">Save</button></td></tr>`).join('')}</table>` : '<p>No orders yet.</p>';
    $('#stock').innerHTML = `<table style="width:100%;border-collapse:collapse;font-size:.85rem;min-width:520px"><tr style="text-align:left"><th>Product</th><th>Variant</th><th>Stock</th><th></th></tr>${prods.flatMap((p) => p.variants.map((v) => `<tr data-s="${esc(p.slug)}" data-v="${esc(v.id)}" style="border-top:1px solid var(--line)"><td>${esc(p.name)}</td><td>${esc(v.label)}</td><td><input class="sel" type="number" min="0" value="${v.stock}" style="width:90px"></td><td><button class="btn ghost" data-stock style="min-height:40px;padding:0 14px">Update</button></td></tr>`)).join('')}</table>`;
    window._prods = prods;
  };
  $('#login').addEventListener('submit', async (e) => { e.preventDefault(); tok = $('#tk').value.trim(); try { await load(); sessionStorage.setItem('au_admin', tok); } catch (x) { $('#le').textContent = 'Sign-in failed.'; $('#le').hidden = false; } });
  $('#out').addEventListener('click', () => { sessionStorage.removeItem('au_admin'); location.reload(); });
  document.addEventListener('click', async (e) => {
    const sv = e.target.closest('[data-save]');
    if (sv) { const tr = sv.closest('tr'); try { await call('/api/admin/orders/' + tr.dataset.n, 'PATCH', { status: tr.querySelector('[data-f=st]').value, paymentStatus: tr.querySelector('[data-f=pay]').value, tracking: { courier: tr.querySelector('[data-f=co]').value, number: tr.querySelector('[data-f=tn]').value } }); sv.textContent = 'Saved'; setTimeout(() => (sv.textContent = 'Save'), 1200); } catch (x) { alert(x.message); } }
    const st = e.target.closest('[data-stock]');
    if (st) { const tr = st.closest('tr'); const p = JSON.parse(JSON.stringify(window._prods.find((x) => x.slug === tr.dataset.s))); p.variants.find((v) => v.id === tr.dataset.v).stock = Math.max(0, +tr.querySelector('input').value || 0);
      try { await call('/api/admin/products/' + p.slug, 'PUT', p); window._prods = window._prods.map((x) => (x.slug === p.slug ? p : x)); st.textContent = 'Saved'; setTimeout(() => (st.textContent = 'Update'), 1200); } catch (x) { alert(x.message); } }
  });
  if (tok) load().catch(() => {});
})();
