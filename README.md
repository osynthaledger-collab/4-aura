# 4 AURA COSMATICE storefront

Node + Express backend with JSON-file storage, and a fast no-framework storefront (vanilla JS, one CSS file).

## Run
    npm install
    ADMIN_TOKEN=choose-a-long-secret npm start     # http://localhost:3000
Admin (orders, tracking, stock): /admin  (enter the ADMIN_TOKEN)

## What is real
Catalogue + variants + stock, search, filters/sort/load-more, wishlist (per device), persistent cart + drawer,
server-validated checkout (Cash on Delivery), stock decrement, order numbers, order tracking (order no. + phone/email),
newsletter and contact capture, admin order/stock management, security headers, CSP, rate limiting.

## What is placeholder (replace before launch)
- Product data, prices, discounts in `data/products.json` (seeded by `seed.js`). All marked placeholder.
- Product/hero/category imagery: generated placeholder artwork. Upload real photography.
- Brand story, FAQ extras, shipping/returns/refund/privacy/terms text (pages show "not supplied" notices).
- Contact details and social links: `data/settings.json` (empty until you add them; footer hides empty ones).
- Payments: only Cash on Delivery is enabled. Bank transfer and card are disabled until integrated (settings.payments).
- Shipping fee and free-shipping threshold (Rs. 250 / Rs. 3000) are placeholders in settings.
- Reviews and testimonials: none shown until real ones exist. Social gallery omitted until genuine assets are supplied.

## Not built yet
Customer accounts/login, email confirmations, online payment gateway, image upload in admin,
full product editor UI (API exists: PUT /api/admin/products/:slug), webfonts (system serif/sans used), sitemap.xml/robots.txt.
For production, move JSON storage to a database and serve behind HTTPS.
