#!/usr/bin/env node
/**
 * Innovax Shop - SEO build script
 *
 * Run from the website folder (the one that contains index.html and shop-catalog.js):
 *
 *     node build-seo.js
 *
 * What it does
 *   1. Reads shop-catalog.js (window.INNOVAX_SHOP_CATALOG).
 *   2. Writes one static, crawlable page per product into /product/<name>-<id>.html
 *      with its own title, description, canonical URL, Product + Breadcrumb schema.
 *   3. Writes all-products.html (a crawlable list linking every product).
 *   4. Fills the first 48 products into index.html between
 *      <!--PRODUCTS_START--> and <!--PRODUCTS_END--> so they exist in the HTML.
 *   5. Writes sitemap.xml (real lastmod dates from file modification times).
 *
 * Optional: product-content.json lets you override text for a product, e.g.
 *     { "763407": { "title": "Oil Sprayer 500ml", "description": "Unique text...", "body": "Longer text..." } }
 *
 * Safe to re-run any time after the catalog changes. No dependencies.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = process.cwd();
const SITE = 'https://www.innovax.pk';
const WHATSAPP = '923139849131';
const PER_HOME = 48;

const LABELS = {
  trends: 'Popular', kitchen: 'Kitchen', cosmetics: 'Beauty', suits: 'Fashion',
  motherbaby: 'Mother & Baby', lights: 'Lights', cameras: 'Cameras', health: 'Health'
};
const CATEGORY_PAGES = {
  trends: '', kitchen: 'KitchenAccessories.html', cosmetics: 'Cosmetics.html', suits: 'ThreePieceSuits.html',
  motherbaby: 'MotherBaby.html', lights: 'lights.html', cameras: 'CamerasAccessories.html', health: 'HealthAccessories.html'
};
const STATIC_PAGES = [
  ['', 'index.html'], ['hmis.html'], ['solutions.html'], ['features.html'], ['about.html'], ['blog.html'],
  ['demo.html'], ['contact.html'], ['jobs.html'], ['classified.html'], ['privacy.html'], ['terms.html'],
  ['HealthAccessories.html'], ['lights.html'], ['ComputerAccessories.html'], ['CamerasAccessories.html'],
  ['KitchenAccessories.html'], ['Cosmetics.html'], ['ThreePieceSuits.html'], ['MotherBaby.html'],
  ['WomenCloths.html'], ['all-products.html']
];

// ---------- helpers (slug() must stay identical to the one in index.html) ----------
function slug(name) {
  return String(name).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60).replace(/-+$/, '') || 'product';
}
const esc = v => String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function cut(text, max, ellipsis = true) {
  text = String(text).replace(/\s+/g, ' ').trim();
  if (text.length <= max) return text;
  const t = text.slice(0, max - (ellipsis ? 1 : 0));
  return t.slice(0, Math.max(t.lastIndexOf(' '), Math.floor(max * 0.6))).replace(/[\s,.;:&–-]+$/, '') + (ellipsis ? '…' : '');
}
const urlOf = p => `product/${slug(p.name)}-${p.id}.html`;
const absImage = src => /^https?:\/\//i.test(src) ? src : `${SITE}/${String(src).replace(/^\/+/, '')}`;
function priceNumber(price) {
  const m = String(price).match(/\d[\d,]*(?:\.\d+)?/);
  const n = m ? parseFloat(m[0].replace(/,/g, '')) : NaN;
  return Number.isFinite(n) && n > 0 ? n : null;
}
function writeIfChanged(file, content) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  if (fs.existsSync(file) && fs.readFileSync(file, 'utf8') === content) return false;
  fs.writeFileSync(file, content, 'utf8');
  return true;
}
function ymd(d) { return d.toISOString().slice(0, 10); }

// ---------- load catalog ----------
const catalogFile = path.join(ROOT, 'shop-catalog.js');
if (!fs.existsSync(catalogFile)) { console.error('shop-catalog.js not found in ' + ROOT); process.exit(1); }
const sandbox = { window: {}, self: {}, globalThis: {} };
vm.runInNewContext(fs.readFileSync(catalogFile, 'utf8'), sandbox);
const catalog = (sandbox.window.INNOVAX_SHOP_CATALOG || sandbox.INNOVAX_SHOP_CATALOG || []).filter(p => p && p.id != null && p.name);
if (!catalog.length) { console.error('Catalog is empty or window.INNOVAX_SHOP_CATALOG is missing.'); process.exit(1); }

let overrides = {};
const ovFile = path.join(ROOT, 'product-content.json');
if (fs.existsSync(ovFile)) overrides = JSON.parse(fs.readFileSync(ovFile, 'utf8'));

// ---------- product pages ----------
function productPage(p) {
  const ov = overrides[p.id] || {};
  const label = LABELS[p.category] || 'Products';
  const catUrl = CATEGORY_PAGES[p.category] ? `${SITE}/${CATEGORY_PAGES[p.category]}` : `${SITE}/#more-products`;
  const url = `${SITE}/${urlOf(p)}`;
  const num = priceNumber(p.price);
  const title = ov.title || `${cut(p.name, 38, false)} Price in Pakistan | Innovax`;
  const desc = ov.description || `Buy ${cut(p.name, 70, false)} online in Pakistan${num ? ' for PKR ' + num.toLocaleString('en-US') : ''}. Order on WhatsApp from Innovax Shop, delivered across Pakistan.`;
  const image = absImage(p.image || '');
  const wa = `https://wa.me/${WHATSAPP}?text=` + encodeURIComponent(`Hello Innovax, I would like to order: ${p.name} (ID ${p.id}) ${url}`);
  const detail = `../ProductDetails.html?id=${encodeURIComponent(p.id)}&category=${encodeURIComponent(p.category || '')}`;

  const schema = [
    {
      '@type': 'Product', '@id': url + '#product', name: p.name, image: [image], sku: String(p.id), category: label,
      description: desc, url,
      ...(num ? { offers: { '@type': 'Offer', url, price: num.toFixed(2), priceCurrency: 'PKR', seller: { '@id': SITE + '/#organization' } } } : {})
    },
    {
      '@type': 'BreadcrumbList', '@id': url + '#breadcrumb', itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Innovax Shop', item: SITE + '/' },
        { '@type': 'ListItem', position: 2, name: label, item: catUrl },
        { '@type': 'ListItem', position: 3, name: p.name, item: url }
      ]
    }
  ];

  const related = catalog.filter(q => q.category === p.category && q.id !== p.id).slice(0, 8);
  const relatedHtml = related.length ? `<section><h2>More in ${esc(label)}</h2><ul class="rel">${related.map(q =>
    `<li><a href="../${esc(urlOf(q))}"><img src="${esc(absImage(q.image || ''))}" alt="" loading="lazy" decoding="async" width="120" height="120"><span>${esc(q.name)}</span><b>${esc(q.price)}</b></a></li>`).join('')}</ul></section>` : '';

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta name="robots" content="index, follow, max-image-preview:large">
<link rel="canonical" href="${esc(url)}">
<meta property="og:type" content="product">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${esc(url)}">
<meta property="og:image" content="${esc(image)}">
<meta property="og:site_name" content="Innovax">
<meta property="og:locale" content="en_PK">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#132b3a">
<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': schema })}</script>
<style>
body{margin:0;font-family:Arial,Helvetica,sans-serif;color:#17212b;background:#f3f5f6}a{color:#285d77}
header{background:#132b3a;padding:16px clamp(14px,3vw,30px)}header a{color:#fff;text-decoration:none;font-size:26px;font-weight:800;letter-spacing:-1px}header em{color:#f6a623;font-style:normal}
main{max-width:1000px;margin:0 auto;padding:18px clamp(14px,3vw,30px) 40px}
nav.crumbs{font-size:13px;margin-bottom:14px;color:#596875}nav.crumbs a{color:#285d77}
.product{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:24px;background:#fff;border:1px solid #d8dfe3;border-radius:14px;padding:20px}
.product img.main{width:100%;height:auto;aspect-ratio:1/1;object-fit:contain;background:#f7f8f8;border-radius:10px}
h1{font-size:24px;line-height:1.25;margin:0 0 10px}.price{font-size:26px;font-weight:800;color:#183f35;margin:6px 0 14px}
.btn{display:inline-block;background:#25d366;color:#fff!important;font-weight:700;text-decoration:none;padding:13px 20px;border-radius:8px;margin:6px 8px 6px 0}
.btn.alt{background:#132b3a}.note{font-size:12.5px;color:#596875;margin-top:12px}
h2{font-size:18px;margin:26px 0 12px}.rel{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}
.rel a{display:block;background:#fff;border:1px solid #e1e6e8;border-radius:10px;padding:8px;text-decoration:none;color:#17212b;font-size:13px;line-height:1.35}
.rel img{width:100%;height:auto;aspect-ratio:1/1;object-fit:contain;background:#f7f8f8;border-radius:6px}.rel span{display:block;margin:6px 0 4px;min-height:35px}.rel b{color:#183f35}
footer{background:#132b3a;color:#e2e9ec;text-align:center;padding:22px 16px;font-size:12px}footer a{color:#e2e9ec;margin:0 8px}
@media(max-width:720px){.product{grid-template-columns:1fr}.rel{grid-template-columns:repeat(2,minmax(0,1fr))}}
</style>
</head>
<body>
<header><a href="../" aria-label="Innovax Shop home">innovax<em>.</em></a></header>
<main>
<nav class="crumbs" aria-label="Breadcrumb"><a href="../">Innovax Shop</a> › <a href="${esc(catUrl)}">${esc(label)}</a> › ${esc(cut(p.name, 60))}</nav>
<article class="product">
  <img class="main" src="${esc(image)}" alt="${esc(p.name)}" width="600" height="600" decoding="async">
  <div>
    <h1>${esc(p.name)}</h1>
    <p class="price">${esc(p.price)}</p>
    <p>${esc(ov.body || `${p.name} is available at Innovax Shop in the ${label} collection, delivered across Pakistan. Message us on WhatsApp to confirm the current price and availability and to place your order.`)}</p>
    <a class="btn" href="${esc(wa)}" rel="noopener noreferrer">Order on WhatsApp</a>
    <a class="btn alt" href="${esc(detail)}">More photos and options</a>
    <p class="note">Prices may change. Please confirm price and availability with Innovax before ordering.</p>
  </div>
</article>
${relatedHtml}
</main>
<footer><a href="../">Shop</a><a href="../all-products.html">All products</a><a href="../about.html">About</a><a href="../contact.html">Contact</a><a href="../privacy.html">Privacy</a><a href="../terms.html">Terms</a><p>© Innovax · Pakistan</p></footer>
</body>
</html>
`;
}

let written = 0;
for (const p of catalog) if (writeIfChanged(path.join(ROOT, urlOf(p)), productPage(p))) written++;

// ---------- all-products.html ----------
const groups = {};
for (const p of catalog) (groups[p.category] = groups[p.category] || []).push(p);
const allHtml = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>All Products | Innovax Shop Pakistan</title>
<meta name="description" content="Browse every product at Innovax Shop: kitchen, beauty, fashion, mother and baby, lights, cameras and health items, delivered across Pakistan.">
<link rel="canonical" href="${SITE}/all-products.html">
<meta name="robots" content="index, follow">
<style>body{font-family:Arial,Helvetica,sans-serif;max-width:1000px;margin:0 auto;padding:20px;color:#17212b}a{color:#285d77}h2{margin-top:28px}ul{columns:2;column-gap:30px;padding-left:18px}li{margin:4px 0;font-size:14px}@media(max-width:640px){ul{columns:1}}</style>
</head>
<body>
<p><a href="./">← Innovax Shop</a></p>
<h1>All products at Innovax Shop</h1>
${Object.keys(groups).map(c => `<h2>${esc(LABELS[c] || c)}</h2>\n<ul>\n${groups[c].map(p => `<li><a href="${esc(urlOf(p))}">${esc(p.name)}</a> — ${esc(p.price)}</li>`).join('\n')}\n</ul>`).join('\n')}
</body>
</html>
`;
writeIfChanged(path.join(ROOT, 'all-products.html'), allHtml);

// ---------- static product grid inside index.html ----------
const indexFile = path.join(ROOT, 'index.html');
if (fs.existsSync(indexFile)) {
  let html = fs.readFileSync(indexFile, 'utf8');
  if (/<!--PRODUCTS_START-->[\s\S]*?<!--PRODUCTS_END-->/.test(html)) {
    const cards = catalog.slice(0, PER_HOME).map(p =>
      `<a class="shop-card" href="${esc(urlOf(p))}" data-search="${esc(p.name + ' ' + p.category + ' ' + (LABELS[p.category] || ''))}"><span class="shop-thumb"><img src="${esc(p.image)}" alt="${esc(p.name)}" loading="lazy" decoding="async"></span><span class="shop-copy"><small>${esc(LABELS[p.category] || 'Product')}</small><strong>${esc(p.name)}</strong><span class="shop-price">${esc(p.price)}</span></span></a>`).join('');
    html = html.replace(/<!--PRODUCTS_START-->[\s\S]*?<!--PRODUCTS_END-->/, () => `<!--PRODUCTS_START-->${cards}<!--PRODUCTS_END-->`);
    fs.writeFileSync(indexFile, html, 'utf8');
  } else console.warn('index.html has no <!--PRODUCTS_START--> marker; static grid not injected.');
}

// ---------- sitemap.xml ----------
const urls = [];
for (const [loc, file] of STATIC_PAGES) {
  const f = path.join(ROOT, file || loc);
  if (!fs.existsSync(f)) { console.warn('skipped (file not found): ' + (file || loc)); continue; }
  urls.push({ loc: `${SITE}/${loc}`, lastmod: ymd(fs.statSync(f).mtime) });
}
for (const p of catalog) {
  const f = path.join(ROOT, urlOf(p));
  urls.push({ loc: `${SITE}/${urlOf(p)}`, lastmod: ymd(fs.statSync(f).mtime) });
}
const xml = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  urls.map(u => `  <url><loc>${esc(u.loc)}</loc><lastmod>${u.lastmod}</lastmod></url>`).join('\n') + '\n</urlset>\n';
fs.writeFileSync(path.join(ROOT, 'sitemap.xml'), xml, 'utf8');

console.log(`Products: ${catalog.length} | product pages written/updated: ${written} | sitemap URLs: ${urls.length}`);
console.log('Upload: index.html, all-products.html, sitemap.xml and the whole /product folder.');
