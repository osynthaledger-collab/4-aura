const express = require('express');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

require('./seed');
const D = (f) => path.join(__dirname, 'data', f);
const read = (f) => JSON.parse(fs.readFileSync(D(f), 'utf8'));
const write = (f, d) => { const t = D(f) + '.tmp'; fs.writeFileSync(t, JSON.stringify(d, null, 2)); fs.renameSync(t, D(f)); };

const app = express();
const ADMIN_TOKEN = process.env.ADMIN_TOKEN || crypto.randomBytes(12).toString('hex');
if (!process.env.ADMIN_TOKEN) console.log('Admin token (set ADMIN_TOKEN to fix it):', ADMIN_TOKEN);

app.disable('x-powered-by');
app.use((req, res, next) => {
  res.set({
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Content-Security-Policy': "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self'; base-uri 'self'; form-action 'self'",
  });
  next();
});
app.use(express.json({ limit: '50kb' }));

// naive in-memory rate limit for write endpoints
const hits = new Map();
const limit = (n, ms) => (req, res, next) => {
  const k = req.ip + req.path; const now = Date.now();
  const a = (hits.get(k) || []).filter((t) => now - t < ms);
  if (a.length >= n) return res.status(429).json({ error: 'Too many requests. Please try again shortly.' });
  a.push(now); hits.set(k, a); next();
};

const clean = (s, max = 300) => String(s == null ? '' : s).replace(/[<>]/g, '').trim().slice(0, max);
const isEmail = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s);
const normPhone = (s) => String(s || '').replace(/[\s\-()]/g, '');
const isPkPhone = (s) => /^(\+92|0092|0)?3\d{9}$/.test(normPhone(s));

const pub = (p) => {
  const total = p.variants.reduce((a, v) => a + v.stock, 0);
  return { ...p, inStock: total > 0, discount: p.compare && p.compare > p.price ? Math.round((1 - p.price / p.compare) * 100) : 0 };
};

// ---------- catalogue ----------
app.get('/api/settings', (req, res) => { const s = read('settings.json'); res.json(s); });
app.get('/api/categories', (req, res) => res.json(read('categories.json')));

app.get('/api/products', (req, res) => {
  let list = read('products.json').map(pub);
  const q = req.query;
  const cat = q.c || q.category;
  if (cat) {
    const cats = read('categories.json');
    const kids = cats.filter((c) => c.parent === cat).map((c) => c.slug);
    list = list.filter((p) => p.category === cat || kids.includes(p.category));
  }
  if (q.flag === 'new') list = list.filter((p) => p.isNew);
  if (q.flag === 'sale') list = list.filter((p) => p.discount > 0);
  if (q.flag === 'best') list = list.slice().sort((a, b) => b.sold - a.sold).slice(0, 8);
  if (q.concern) list = list.filter((p) => p.concerns.includes(q.concern));
  if (q.type) { const t = q.type.split(','); list = list.filter((p) => t.includes(p.type)); }
  if (q.skin) { const t = q.skin.split(','); list = list.filter((p) => p.skinTypes.some((s) => t.includes(s))); }
  if (q.min) list = list.filter((p) => p.price >= +q.min);
  if (q.max) list = list.filter((p) => p.price <= +q.max);
  if (q.inStock === '1') list = list.filter((p) => p.inStock);
  if (q.q) { const terms = clean(q.q, 60).toLowerCase().split(/\s+/); list = list.filter((p) => { const h = `${p.name} ${p.type} ${p.category} ${p.short}`.toLowerCase(); return terms.every((t) => h.includes(t)); }); }
  if (q.ids) { const ids = q.ids.split(','); list = list.filter((p) => ids.includes(p.slug)); }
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
  res.json({ total: list.length, page, per, facets, items: list.slice((page - 1) * per, page * per) });
});

app.get('/api/products/:slug', (req, res) => {
  const all = read('products.json');
  const p = all.find((x) => x.slug === req.params.slug);
  if (!p) return res.status(404).json({ error: 'Product not found' });
  const related = all.filter((x) => x.slug !== p.slug && x.category === p.category).slice(0, 4).map(pub);
  const reviews = read('reviews.json').filter((r) => r.slug === p.slug && r.approved);
  res.json({ product: pub(p), related, reviews });
});

app.get('/api/search', (req, res) => {
  const q = clean(req.query.q, 60).toLowerCase();
  if (!q) return res.json({ products: [], categories: [] });
  const terms = q.split(/\s+/);
  const prods = read('products.json').map(pub).filter((p) => {
    const hay = `${p.name} ${p.type} ${p.category} ${p.short}`.toLowerCase();
    return terms.every((t) => hay.includes(t));
  }).slice(0, 6);
  const categories = read('categories.json').filter((c) => c.name.toLowerCase().includes(q));
  res.json({ products: prods, categories });
});

// ---------- placeholder packshots (replace by uploading real photography) ----------
app.get('/img/p/:slug/:n.svg', (req, res) => {
  const p = read('products.json').find((x) => x.slug === req.params.slug);
  if (!p) return res.status(404).end();
  const n = +req.params.n || 0; const t = p.tone;
  const shapes = {
    bottle: `<rect x="170" y="80" width="60" height="40" rx="6" fill="#2b2320"/><rect x="150" y="120" width="100" height="200" rx="16" fill="${t}"/><rect x="150" y="120" width="26" height="200" rx="12" fill="#fff" opacity=".18"/>`,
    lipstick: `<rect x="165" y="210" width="70" height="110" rx="6" fill="#2b2320"/><rect x="172" y="120" width="56" height="90" rx="4" fill="${t}"/><path d="M172 120 L228 120 L214 82 Q200 70 186 82Z" fill="${t}"/>`,
    palette: `<rect x="90" y="140" width="220" height="150" rx="10" fill="#2b2320"/>${[0, 1, 2, 3].map((i) => [0, 1, 2].map((j) => `<rect x="${104 + i * 52}" y="${154 + j * 44}" width="42" height="36" rx="4" fill="${t}" opacity="${0.55 + ((i + j) % 4) * 0.12}"/>`).join('')).join('')}`,
    dropper: `<rect x="185" y="70" width="30" height="60" rx="14" fill="#2b2320"/><rect x="175" y="126" width="50" height="22" fill="#c5a879"/><rect x="150" y="148" width="100" height="170" rx="18" fill="${t}" opacity=".9"/>`,
    jar: `<rect x="120" y="150" width="160" height="40" rx="8" fill="#c5a879"/><rect x="120" y="190" width="160" height="110" rx="14" fill="${t}"/>`,
    pump: `<rect x="190" y="60" width="50" height="14" rx="5" fill="#2b2320"/><rect x="190" y="70" width="16" height="50" fill="#2b2320"/><rect x="150" y="116" width="100" height="205" rx="16" fill="${t}"/>`,
    tube: `<path d="M160 90 H240 L232 310 H168Z" fill="${t}"/><rect x="170" y="70" width="60" height="26" rx="4" fill="#2b2320"/>`,
    compact: `<circle cx="200" cy="210" r="95" fill="#2b2320"/><circle cx="200" cy="210" r="72" fill="${t}"/>`,
  };
  const bg = n === 0 ? '#f3ece3' : '#ebe0d3';
  const label = n === 0 ? '' : `<text x="200" y="372" text-anchor="middle" font-family="sans-serif" font-size="11" fill="#8a7f78">view ${n + 1}</text>`;
  res.type('image/svg+xml').set('Cache-Control', 'public, max-age=3600').send(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><rect width="400" height="400" fill="${bg}"/><ellipse cx="200" cy="332" rx="92" ry="10" fill="#000" opacity=".1"/><g transform="${n % 2 ? 'translate(400 0) scale(-1 1)' : ''}">${shapes[p.kind] || shapes.jar}</g><text x="200" y="392" text-anchor="middle" font-family="sans-serif" font-size="9" fill="#a99e95" letter-spacing="2">PLACEHOLDER IMAGE</text>${label}</svg>`);
});

// ---------- orders ----------
const priceCart = (items, settings) => {
  const products = read('products.json');
  const lines = []; let subtotal = 0;
  for (const it of items) {
    const p = products.find((x) => x.slug === it.slug);
    const v = p && p.variants.find((x) => x.id === it.variant);
    const qty = Math.floor(+it.qty);
    if (!p || !v || !(qty >= 1 && qty <= 20)) return { error: 'One of the items in your bag is no longer available.' };
    if (v.stock < qty) return { error: `Only ${v.stock} of ${p.name} (${v.label}) in stock.` };
    lines.push({ slug: p.slug, name: p.name, variant: v.id, variantLabel: v.label, price: p.price, qty });
    subtotal += p.price * qty;
  }
  let discount = 0;
  const wc = settings.welcomeCode;
  const code = clean(items.code || '', 20).toUpperCase();
  return { lines, subtotal, discount, wc, code };
};

app.post('/api/orders', limit(10, 60000), (req, res) => {
  const b = req.body || {};
  const settings = read('settings.json');
  if (!Array.isArray(b.items) || !b.items.length) return res.status(400).json({ error: 'Your bag is empty.' });
  const errors = {};
  const c = b.customer || {};
  const name = clean(c.name, 80), email = clean(c.email, 120), phone = normPhone(clean(c.phone, 20));
  const province = clean(c.province, 40), city = clean(c.city, 60), address = clean(c.address, 250), notes = clean(c.notes, 250);
  if (name.length < 2) errors.name = 'Please enter your full name.';
  if (!isPkPhone(phone)) errors.phone = 'Enter a valid mobile number, e.g. 03XX XXXXXXX.';
  if (email && !isEmail(email)) errors.email = 'Enter a valid email address.';
  if (!settings.provinces.includes(province)) errors.province = 'Select your province.';
  if (city.length < 2) errors.city = 'Please enter your city.';
  if (address.length < 10) errors.address = 'Please enter your complete delivery address.';
  const method = clean(b.payment, 20);
  const enabled = { cod: settings.payments.cod, 'bank-transfer': settings.payments.bankTransfer, card: settings.payments.card };
  if (!enabled[method]) errors.payment = 'Select an available payment method.';
  if (Object.keys(errors).length) return res.status(422).json({ error: 'Please check the highlighted fields.', errors });

  const priced = priceCart(b.items, settings);
  if (priced.error) return res.status(409).json({ error: priced.error });
  let discount = 0;
  const code = clean(b.code, 20).toUpperCase();
  if (code) {
    if (settings.welcomeCode.active && code === settings.welcomeCode.code) discount = Math.round(priced.subtotal * settings.welcomeCode.percent / 100);
    else return res.status(422).json({ error: 'That discount code is not valid.', errors: { code: 'Invalid code' } });
  }
  const shipping = priced.subtotal - discount >= settings.freeShippingThreshold ? 0 : settings.shippingFee;
  const total = priced.subtotal - discount + shipping;

  // decrement stock
  const products = read('products.json');
  for (const l of priced.lines) { const v = products.find((p) => p.slug === l.slug).variants.find((x) => x.id === l.variant); v.stock -= l.qty; }
  write('products.json', products);

  const orders = read('orders.json');
  const number = 'AU' + (10000 + orders.length + 1);
  const order = { number, createdAt: new Date().toISOString(), customer: { name, email, phone, province, city, address, notes },
    items: priced.lines, subtotal: priced.subtotal, discount, shipping, total, payment: method,
    paymentStatus: 'pending', status: 'received', tracking: { courier: '', number: '' }, history: [{ status: 'received', at: new Date().toISOString() }] };
  orders.push(order); write('orders.json', orders);
  res.status(201).json({ number, total, payment: method });
});

app.post('/api/orders/track', limit(20, 60000), (req, res) => {
  const num = clean(req.body.number, 20).toUpperCase();
  const contact = clean(req.body.contact, 120).toLowerCase();
  const o = read('orders.json').find((x) => x.number === num);
  const ok = o && contact && (normPhone(contact) === normPhone(o.customer.phone) || contact === (o.customer.email || '').toLowerCase());
  if (!ok) return res.status(404).json({ error: 'We could not find an order matching those details.' });
  res.json({ number: o.number, status: o.status, paymentStatus: o.paymentStatus, createdAt: o.createdAt, total: o.total, tracking: o.tracking, history: o.history, items: o.items.map((i) => ({ name: i.name, variantLabel: i.variantLabel, qty: i.qty })) });
});

app.post('/api/shipping-quote', (req, res) => {
  const s = read('settings.json'); const p = priceCart(req.body.items || [], s);
  if (p.error) return res.status(409).json({ error: p.error });
  const sub = p.subtotal; res.json({ subtotal: sub, shipping: sub >= s.freeShippingThreshold ? 0 : s.shippingFee });
});

// ---------- newsletter + contact ----------
app.post('/api/newsletter', limit(5, 60000), (req, res) => {
  const email = clean(req.body.email, 120).toLowerCase();
  if (!isEmail(email)) return res.status(422).json({ error: 'Please enter a valid email address.' });
  const list = read('newsletter.json');
  if (!list.find((x) => x.email === email)) { list.push({ email, at: new Date().toISOString() }); write('newsletter.json', list); }
  res.status(201).json({ ok: true });
});

app.post('/api/contact', limit(5, 60000), (req, res) => {
  const b = req.body || {}; const errors = {};
  const name = clean(b.name, 80), email = clean(b.email, 120), message = clean(b.message, 2000);
  if (name.length < 2) errors.name = 'Please enter your name.';
  if (!isEmail(email)) errors.email = 'Enter a valid email address.';
  if (message.length < 10) errors.message = 'Please write a little more.';
  if (Object.keys(errors).length) return res.status(422).json({ error: 'Please check the highlighted fields.', errors });
  const list = read('messages.json'); list.push({ name, email, message, at: new Date().toISOString() }); write('messages.json', list);
  res.status(201).json({ ok: true });
});

// ---------- admin (token protected) ----------
const auth = (req, res, next) => {
  const t = Buffer.from(String(req.get('x-admin-token') || ''));
  const a = Buffer.from(ADMIN_TOKEN);
  if (t.length === a.length && crypto.timingSafeEqual(t, a)) return next();
  res.status(401).json({ error: 'Unauthorised' });
};
app.get('/api/admin/orders', limit(60, 60000), auth, (req, res) => res.json(read('orders.json').slice().reverse()));
app.patch('/api/admin/orders/:number', auth, (req, res) => {
  const orders = read('orders.json'); const o = orders.find((x) => x.number === req.params.number);
  if (!o) return res.status(404).json({ error: 'Not found' });
  const st = ['received', 'confirmed', 'packed', 'shipped', 'delivered', 'cancelled'];
  if (req.body.status && st.includes(req.body.status) && req.body.status !== o.status) { o.status = req.body.status; o.history.push({ status: o.status, at: new Date().toISOString() }); }
  if (['pending', 'paid', 'refunded'].includes(req.body.paymentStatus)) o.paymentStatus = req.body.paymentStatus;
  if (req.body.tracking) o.tracking = { courier: clean(req.body.tracking.courier, 40), number: clean(req.body.tracking.number, 60) };
  write('orders.json', orders); res.json(o);
});
app.get('/api/admin/products', limit(60, 60000), auth, (req, res) => res.json(read('products.json')));
app.put('/api/admin/products/:slug', auth, (req, res) => {
  const all = read('products.json'); const i = all.findIndex((x) => x.slug === req.params.slug);
  const b = req.body || {};
  if (!clean(b.name) || !(+b.price > 0) || !Array.isArray(b.variants) || !b.variants.length) return res.status(422).json({ error: 'Name, price and at least one variant are required.' });
  const prev = i >= 0 ? all[i] : { images: 1, sold: 0, rating: null, reviewCount: 0, benefits: [], skinTypes: [], concerns: [], specs: {}, kind: 'jar', tone: '#e8d3bc', placeholder: true };
  const next = { ...prev, ...b, slug: req.params.slug, price: +b.price, compare: b.compare ? +b.compare : null };
  if (i >= 0) all[i] = next; else all.push(next);
  write('products.json', all); res.json(next);
});
app.get('/api/admin/stats', auth, (req, res) => res.json({ orders: read('orders.json').length, subscribers: read('newsletter.json').length, messages: read('messages.json').length }));
app.put('/api/admin/settings', auth, (req, res) => { write('settings.json', { ...read('settings.json'), ...req.body }); res.json({ ok: true }); });

// ---------- static + pages ----------
app.use(express.static(path.join(__dirname, 'public'), { extensions: ['html'], maxAge: '1h' }));
app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));
app.use((req, res) => res.status(404).sendFile(path.join(__dirname, 'public', '404.html')));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log('4 AURA running on http://localhost:' + PORT));
