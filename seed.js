// Seeds the catalogue and site settings. ALL VALUES ARE EDITABLE PLACEHOLDERS (see data/*.json or /admin.html).
const fs = require('fs');
const path = require('path');
const dir = path.join(__dirname, 'data');
fs.mkdirSync(dir, { recursive: true });

const cats = [
  { slug: 'makeup', name: 'Makeup', parent: null, tone: '#d9b3a6' },
  { slug: 'skincare', name: 'Skincare', parent: null, tone: '#e6cfae' },
  { slug: 'face', name: 'Face', parent: 'makeup', tone: '#e0bfa8' },
  { slug: 'eyes', name: 'Eyes', parent: 'makeup', tone: '#c9a58f' },
  { slug: 'lips', name: 'Lips', parent: 'makeup', tone: '#c98b87' },
  { slug: 'body-care', name: 'Body Care', parent: null, tone: '#efe0cf' },
];

const p = (o) => Object.assign({ images: 2, rating: null, reviewCount: 0, sold: 0, featured: false, isNew: false,
  ingredients: '', howTo: '', benefits: [], skinTypes: [], concerns: [], specs: {}, placeholder: true }, o);

const products = [
  p({ slug: 'flawless-foundation', name: '4 AURA Flawless Foundation', category: 'face', type: 'Foundation', price: 3999, compare: null, isNew: true, sold: 140, featured: true, kind: 'bottle', tone: '#d8b08c',
    short: 'Buildable-coverage liquid foundation.', description: 'Placeholder description. Replace with the real product copy.',
    variants: [{ id: 'fl-110', label: 'Ivory 110', swatch: '#f0d9c3', stock: 12 }, { id: 'fl-120', label: 'Beige 120', swatch: '#e3c3a2', stock: 8 }, { id: 'fl-130', label: 'Sand 130', swatch: '#cfa27c', stock: 0 }, { id: 'fl-140', label: 'Honey 140', swatch: '#b98660', stock: 5 }],
    specs: { Size: '30 ml' }, skinTypes: ['Normal', 'Oily'] }),
  p({ slug: 'nude-palette', name: '4 AURA Nude Eyeshadow Palette', category: 'eyes', type: 'Palette', price: 4499, compare: null, isNew: true, sold: 90, featured: true, kind: 'palette', tone: '#b98672',
    short: '12-pan neutral eyeshadow palette.', description: 'Placeholder description. Replace with the real product copy.',
    variants: [{ id: 'np-1', label: 'Nude Edit', swatch: '#c49a84', stock: 20 }], specs: { Pans: '12' } }),
  p({ slug: 'matte-lipstick', name: '4 AURA Matte Lipstick', category: 'lips', type: 'Lipstick', price: 2999, compare: null, isNew: true, sold: 210, kind: 'lipstick', tone: '#a8505a',
    short: 'Comfortable matte lip colour.', description: 'Placeholder description. Replace with the real product copy.',
    variants: [{ id: 'ml-rose', label: 'Rose Petal', swatch: '#c06c70', stock: 15 }, { id: 'ml-brick', label: 'Brick', swatch: '#9a4a40', stock: 9 }, { id: 'ml-nude', label: 'Soft Nude', swatch: '#c4938a', stock: 11 }] }),
  p({ slug: 'glow-serum', name: '4 AURA Glow Serum', category: 'skincare', type: 'Serum', price: 4299, compare: null, isNew: true, sold: 60, kind: 'dropper', tone: '#d9a95f',
    short: 'Lightweight daily serum.', description: 'Placeholder description. Replace with the real product copy.',
    variants: [{ id: 'gs-30', label: '30 ml', swatch: null, stock: 14 }], specs: { Size: '30 ml' }, skinTypes: ['All skin types'], concerns: ['pigmentation', 'dry'] }),
  p({ slug: 'velvet-matte-lipstick', name: '4 AURA Velvet Matte Lipstick', category: 'lips', type: 'Lipstick', price: 2399, compare: 2999, sold: 320, kind: 'lipstick', tone: '#c4687a',
    short: 'Velvet-finish matte lipstick.', description: 'Placeholder description. Replace with the real product copy.',
    variants: [{ id: 'vm-pink', label: 'Berry Pink', swatch: '#c4687a', stock: 18 }, { id: 'vm-red', label: 'Classic Red', swatch: '#a3262f', stock: 6 }] }),
  p({ slug: 'long-stay-foundation', name: '4 AURA Long Stay Foundation', category: 'face', type: 'Foundation', price: 3745, compare: 4499, sold: 280, kind: 'bottle', tone: '#c99f7b',
    short: 'Long-wear liquid foundation.', description: 'Placeholder description. Replace with the real product copy.',
    variants: [{ id: 'ls-n1', label: 'Natural 1', swatch: '#ecd3b8', stock: 10 }, { id: 'ls-n2', label: 'Natural 2', swatch: '#d9b392', stock: 10 }, { id: 'ls-n3', label: 'Natural 3', swatch: '#c08f69', stock: 4 }], specs: { Size: '30 ml' } }),
  p({ slug: 'hydra-moisturizer', name: '4 AURA Hydra Moisturizer', category: 'skincare', type: 'Moisturiser', price: 2999, compare: 3999, sold: 190, kind: 'jar', tone: '#e8d3bc',
    short: 'Everyday hydrating cream.', description: 'Placeholder description. Replace with the real product copy.',
    variants: [{ id: 'hm-50', label: '50 ml', swatch: null, stock: 25 }], specs: { Size: '50 ml' }, skinTypes: ['Dry', 'Normal'], concerns: ['dry', 'sensitive'] }),
  p({ slug: 'eyeshadow-palette', name: '4 AURA Eyeshadow Palette', category: 'eyes', type: 'Palette', price: 3399, compare: 3999, sold: 170, kind: 'palette', tone: '#a46f64',
    short: 'Everyday warm-tone palette.', description: 'Placeholder description. Replace with the real product copy.',
    variants: [{ id: 'ep-w', label: 'Warm', swatch: '#a46f64', stock: 13 }] }),
  p({ slug: 'silk-body-lotion', name: '4 AURA Silk Body Lotion', category: 'body-care', type: 'Body Lotion', price: 1899, compare: null, sold: 45, kind: 'pump', tone: '#f0e2d2',
    short: 'Soft daily body lotion.', description: 'Placeholder description. Replace with the real product copy.',
    variants: [{ id: 'sb-250', label: '250 ml', swatch: null, stock: 30 }], specs: { Size: '250 ml' } }),
  p({ slug: 'volume-mascara', name: '4 AURA Volume Mascara', category: 'eyes', type: 'Mascara', price: 1799, compare: null, sold: 130, kind: 'tube', tone: '#3a2e2a',
    short: 'Defining black mascara.', description: 'Placeholder description. Replace with the real product copy.',
    variants: [{ id: 'vo-bk', label: 'Black', swatch: '#1f1a18', stock: 22 }] }),
  p({ slug: 'setting-powder', name: '4 AURA Compact Powder', category: 'face', type: 'Powder', price: 2199, compare: 2599, sold: 75, kind: 'compact', tone: '#6a4636',
    short: 'Pressed powder compact.', description: 'Placeholder description. Replace with the real product copy.',
    variants: [{ id: 'cp-l', label: 'Light', swatch: '#e5c9aa', stock: 9 }, { id: 'cp-m', label: 'Medium', swatch: '#cfa782', stock: 7 }] }),
  p({ slug: 'sun-shield', name: '4 AURA Daily Sun Shield', category: 'skincare', type: 'Sunscreen', price: 2599, compare: null, isNew: true, sold: 20, kind: 'tube', tone: '#f3e3b8',
    short: 'Daily sunscreen.', description: 'Placeholder description. Replace with the real product copy.',
    variants: [{ id: 'ss-50', label: '50 ml', swatch: null, stock: 16 }], concerns: ['sun-protection'], skinTypes: ['All skin types'] }),
];

const settings = {
  brand: 'Aura',
  announcements: ['Free Shipping on Orders Above Rs. 3000', 'Welcome to 4 AURA COSMATICE', 'Get 10% OFF on Your First Order'],
  freeShippingThreshold: 3000,
  shippingFee: 250,
  contact: { email: '', phone: '', whatsapp: '' },
  social: { instagram: '', facebook: '', whatsapp: '' },
  payments: { cod: true, bankTransfer: false, card: false },
  welcomeCode: { code: 'WELCOME10', percent: 10, active: false },
  provinces: ['Punjab', 'Sindh', 'Khyber Pakhtunkhwa', 'Balochistan', 'Islamabad Capital Territory', 'Azad Jammu & Kashmir', 'Gilgit-Baltistan'],
};

const w = (f, d) => { const fp = path.join(dir, f); if (!fs.existsSync(fp)) fs.writeFileSync(fp, JSON.stringify(d, null, 2)); };
w('categories.json', cats);
w('products.json', products);
w('settings.json', settings);
w('orders.json', []);
w('newsletter.json', []);
w('messages.json', []);
w('reviews.json', []);
console.log('seeded');
