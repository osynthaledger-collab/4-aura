# 4 AURA COSMATICE storefront (static site)

A static catalogue website: plain HTML, CSS and vanilla JavaScript. There is no server, no database,
no build step and no `npm`. It is published directly by GitHub Pages.

## Deploy on GitHub Pages

1. Put the contents of this folder at the **root of your repository, on the `main` branch**
   (`index.html` must sit at the top level, next to `css/`, `js/`, `data/`, `img/`).
2. On GitHub open **Settings, Pages**.
3. Under **Build and deployment, Source** choose **Deploy from a branch**.
4. Set **Branch** to `main` and the folder to **`/ (root)`**, then click **Save**.
5. Wait for the first deployment (usually 1 to 3 minutes; the Actions tab shows a "pages build and deployment" run).
   The site is then at `https://YOUR-USERNAME.github.io/YOUR-REPOSITORY/`.

No GitHub Actions workflow is needed. The `.nojekyll` file tells GitHub Pages to publish the files as they are.
GitHub Pages is free for public repositories. If the Pages source is currently set to "GitHub Actions", switch it to "Deploy from a branch".

All links and asset paths are relative, so the same files work under `/YOUR-REPOSITORY/` and on a custom domain.
`404.html` works out which path it is served from (see the comment inside it). If you ever publish as a
`USERNAME.github.io` user site, set `project` to `false` in that one script.

## Local preview

Opening `index.html` by double-clicking it (a `file://` address) will **not** load the catalogue: browsers block
`fetch()` of local files. Use any static file server, for example `python3 -m http.server` in this folder, then open
`http://localhost:8000`. This is only for previewing; deployment needs nothing.

## Editing content

| What | Where |
|---|---|
| Products, prices, variants, availability | `data/products.json` |
| Categories | `data/categories.json` |
| Announcement bar, free-shipping threshold, contact details, social links | `data/settings.json` |
| Reviews (shown on product pages when `approved: true`) | `data/reviews.json` |
| Product photos | see "Images" below |
| Styling | `css/main.css` |

Edit, commit and push; GitHub Pages republishes automatically.

Availability: a variant with `"stock": 0` is shown as sold out. Any number above 0 simply means available.
There are no live stock counts, because a static site cannot update them.

Contact details: if you fill in `contact.whatsapp` (a `https://wa.me/...` link) or `contact.email`, the bag shows
a "Send enquiry" button that opens WhatsApp or the email app with the bag contents pre-filled for the visitor to send.
Nothing is sent or stored by the website.

## Images

All photography is WebP, resized and compressed (the whole `img/` folder is about 2.5 MB). Nothing in it contains text, so headlines, buttons and prices stay sharp and editable in HTML.

| Where | Files | Notes |
|---|---|---|
| Hero | `img/hero/hero-desktop.webp` (wide), `hero-mobile.webp` (portrait) | Chosen per screen size with `<picture>`; the headline sits on the empty silk |
| Category cards | `img/categories/<category-slug>.webp` | 4:5 portrait, 480x600 |
| Banners (new arrivals, sale, best sellers, collections, story) | `img/banners/<name>-1000.webp` and `-1600.webp` | Wide photo on the right; on phones the banner stacks (photo above, text below). Keep the left 40% of any replacement photo empty |
| Skin concerns | `img/concerns/<name>.webp` | Square, shown in a circle |
| Products | `img/products/<slug>-<n>-640.webp` (cards) and `-1200.webp` (gallery) | Square. Listed per product by `photos` and `images` in `data/products.json` |

Products without a `photos` entry still show the SVG placeholder from `img/p/<slug>/`, and the product page labels it as a placeholder.
Currently these six have no photo yet: `long-stay-foundation`, `hydra-moisturizer`, `silk-body-lotion`, `volume-mascara`, `setting-powder`, `sun-shield`.

To add a photo to one of them: export two square WebP files (`<slug>-0-640.webp` at 640 px and `<slug>-0-1200.webp` at 1200 px) into `img/products/`, then add `"photos": "img/products/<slug>"` and set `"images"` to the number of photos in that product's entry in `data/products.json`.

The current photos are AI-generated. Packaging in them is generic with blank labels, so they do not show the exact items you sell. Replace them with your real product photography before selling real products.

## What this site does and does not do

Works, entirely in the visitor's browser: catalogue, search, filters, sorting, product pages, wishlist and
shopping bag (both saved in the browser's `localStorage`, on that device only).

Not possible on GitHub Pages, and therefore not included:

- Checkout, orders, order numbers, order tracking, payments
- Admin dashboard and live stock management (a static site cannot have a secure login)
- Newsletter sign-up and a contact form (nothing can receive or store submissions)

To take orders you would need a backend or a hosted service (a payment provider, an e-commerce platform or a form service).
This site collects no passwords, payment details or personal data.

## Content that is still placeholder

Product copy, prices, imagery (generated placeholder artwork), brand story and policy pages are marked as placeholders in the site itself.
Please also review the announcement texts in `data/settings.json` ("Get 10% OFF on Your First Order", "Free Shipping...")
and the "Delivery across Pakistan" line on the home page: they describe an ordering service this static site does not provide by itself.
