document.addEventListener('aura:ready', () => {
  const { $, esc, money } = window.A; const A = window.A; const s = A.settings;
  const key = new URLSearchParams(location.search).get('p') || 'about';
  const todo = (t) => `<div class="todo">${t} This text has not been supplied by the business yet. Please add the approved wording before launch.</div>`;
  const pages = {
    about: ['Our story', () => `<p>4 AURA COSMATICE is a beauty brand built around confidence and everyday elegance.</p>${todo('Brand story, mission and vision.')}<h2 id="philosophy">Our philosophy</h2>${todo('Brand philosophy and quality commitment.')}`],
    contact: ['Contact us', () => {
      const c = s.contact || {}; const have = c.email || c.phone || c.whatsapp;
      return have ? `<ul>${c.email ? `<li>Email: <a class="link" href="mailto:${esc(c.email)}">${esc(c.email)}</a></li>` : ''}${c.phone ? `<li>Phone: ${esc(c.phone)}</li>` : ''}${c.whatsapp ? `<li><a class="link" href="${esc(c.whatsapp)}" rel="noopener" target="_blank">WhatsApp us</a></li>` : ''}</ul>` : todo('Business email, phone and WhatsApp details.');
    }],
    faq: ['Frequently asked questions', () => `<div class="faq">${[
      ['Can I order on this website?', 'No. This website is a catalogue showcase. It has no checkout, no payment and no order system.'],
      ['What do the wishlist and bag do?', 'They save your selections in this browser on this device only. Nothing is sent to us or stored on a server.'],
      ['Are prices and availability up to date?', 'Prices and availability are those listed in the catalogue and may change. Please confirm with us before relying on them.'],
    ].map(([q, a]) => `<details><summary>${q}</summary><p style="color:var(--ink-2)">${a}</p></details>`).join('')}</div><p style="margin-top:18px">For anything else, see the shipping and returns pages or <a class="link" href="page.html?p=contact">contact us</a>.</p>`],
    shipping: ['Shipping information', () => `<p>Shipping is ${money(s.shippingFee)}${s.freeShippingThreshold ? `, and free on orders of ${money(s.freeShippingThreshold)} or more` : ''}.</p>${todo('Delivery timeframes, couriers and covered areas.')}`],
    returns: ['Returns & exchange', () => todo('Returns and exchange policy.')],
    refund: ['Refund policy', () => todo('Refund policy.')],
    privacy: ['Privacy policy', () => todo('Privacy policy, reviewed by the business or a legal adviser.')],
    terms: ['Terms & conditions', () => todo('Terms and conditions, reviewed by the business or a legal adviser.')],
  };
  const pg = pages[key] || pages.about;
  $('#h').textContent = pg[0]; $('#bc').textContent = pg[0]; document.title = pg[0] + ' | 4 AURA COSMATICE';
  $('#body').innerHTML = pg[1]();
});
