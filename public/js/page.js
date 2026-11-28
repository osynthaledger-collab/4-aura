document.addEventListener('aura:ready', () => {
  const { $, esc, api, money } = window.A; const A = window.A; const s = A.settings;
  const key = new URLSearchParams(location.search).get('p') || 'about';
  const todo = (t) => `<div class="todo">${t} This text has not been supplied by the business yet. Please add the approved wording before launch.</div>`;
  const pages = {
    about: ['Our story', () => `<p>4 AURA COSMATICE is a beauty brand built around confidence and everyday elegance.</p>${todo('Brand story, mission and vision.')}<h2 id="philosophy">Our philosophy</h2>${todo('Brand philosophy and quality commitment.')}`],
    contact: ['Contact us', () => {
      const c = s.contact || {}; const have = c.email || c.phone || c.whatsapp;
      return `${have ? `<ul>${c.email ? `<li>Email: <a class="link" href="mailto:${esc(c.email)}">${esc(c.email)}</a></li>` : ''}${c.phone ? `<li>Phone: ${esc(c.phone)}</li>` : ''}${c.whatsapp ? `<li><a class="link" href="${esc(c.whatsapp)}" rel="noopener" target="_blank">WhatsApp us</a></li>` : ''}</ul>` : todo('Business email, phone and WhatsApp details.')}
      <h2>Send us a message</h2><form id="cf" novalidate><div class="alert" id="ca" hidden></div>
      <div class="fld"><label for="cn">Name</label><input id="cn" name="name" autocomplete="name"><div class="e" data-e="name"></div></div>
      <div class="fld"><label for="ce">Email</label><input id="ce" name="email" type="email" autocomplete="email"><div class="e" data-e="email"></div></div>
      <div class="fld"><label for="cm">Message</label><textarea id="cm" name="message"></textarea><div class="e" data-e="message"></div></div><button class="btn">Send message</button></form>`;
    }],
    faq: ['Frequently asked questions', () => `<div class="faq">${[
      ['How do I place an order?', 'Add products to your bag, go to checkout and enter your delivery details. No account is needed.'],
      ['Which payment methods are available?', `${s.payments.cod ? 'Cash on Delivery is available. ' : ''}${s.payments.bankTransfer ? 'Bank transfer is available. ' : ''}${s.payments.card ? 'Card payment is available. ' : ''}Other methods will be listed here when they are added.`],
      ['How much is shipping?', `Shipping is ${money(s.shippingFee)}${s.freeShippingThreshold ? `, free on orders of ${money(s.freeShippingThreshold)} or more` : ''}.`],
      ['How do I track my order?', 'Use the Track your order page with your order number and the phone number or email you used.'],
    ].map(([q, a]) => `<details><summary>${q}</summary><p style="color:var(--ink-2)">${a}</p></details>`).join('')}</div><p style="margin-top:18px">Delivery times, returns and product questions: see the shipping and returns pages, or <a class="link" href="/page?p=contact">contact us</a>.</p>`],
    shipping: ['Shipping information', () => `<p>Shipping is ${money(s.shippingFee)}${s.freeShippingThreshold ? `, and free on orders of ${money(s.freeShippingThreshold)} or more` : ''}.</p>${todo('Delivery timeframes, couriers and covered areas.')}`],
    returns: ['Returns & exchange', () => todo('Returns and exchange policy.')],
    refund: ['Refund policy', () => todo('Refund policy.')],
    privacy: ['Privacy policy', () => todo('Privacy policy, reviewed by the business or a legal adviser.')],
    terms: ['Terms & conditions', () => todo('Terms and conditions, reviewed by the business or a legal adviser.')],
  };
  const pg = pages[key] || pages.about;
  $('#h').textContent = pg[0]; $('#bc').textContent = pg[0]; document.title = pg[0] + ' | 4 AURA COSMATICE';
  $('#body').innerHTML = pg[1]();
  const f = $('#cf');
  if (f) f.addEventListener('submit', async (e) => {
    e.preventDefault(); const a = $('#ca'); a.hidden = true;
    document.querySelectorAll('[data-e]').forEach((x) => (x.textContent = ''));
    try { await api('/api/contact', { method: 'POST', body: Object.fromEntries(new FormData(f)) }); f.reset(); a.className = 'alert ok'; a.textContent = 'Thank you. Your message has been sent.'; a.hidden = false; }
    catch (x) { a.className = 'alert err'; a.textContent = x.message; a.hidden = false; const er = (x.data && x.data.errors) || {}; Object.keys(er).forEach((k) => { const el = document.querySelector(`[data-e=${k}]`); if (el) el.textContent = er[k]; }); }
  });
});
