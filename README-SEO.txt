INNOVAX SEO FIXES - what to upload and in what order
====================================================
1. Back up your current site folder (D:\Innovax _Shop).
2. Copy these into the site folder (replace existing):
     index.html  hmis.html  robots.txt  sitemap.xml  build-seo.js
3. In the folder WomenCloths, make a copy of the photo
     "WhatsApp Image 2026-11-17 at 01.15.42 (1).jpeg"
   named   womens-unstitched-suit.jpeg   (in the WomenCloths folder, not WomenCloths\1).
   Windows Command Prompt, from D:\Innovax _Shop:
     copy "WomenCloths\1\WhatsApp Image 2026-11-17 at 01.15.42 (1).jpeg" "WomenCloths\womens-unstitched-suit.jpeg"
4. Install Node.js (nodejs.org, LTS) if you do not have it, then in Command Prompt:
     cd /d "D:\Innovax _Shop"
     node build-seo.js
   This creates the \product folder, all-products.html, a full sitemap.xml and fills the product grid in index.html.
   Re-run it whenever shop-catalog.js changes.
5. Upload to your host: index.html, hmis.html, robots.txt, sitemap.xml, all-products.html and the whole \product folder.
6. In classified-admin.html add inside <head>:  <meta name="robots" content="noindex, nofollow">
   (it is also better to protect that page with a login).
7. Google Search Console: submit https://www.innovax.pk/sitemap.xml, then use URL Inspection on / and /hmis.html and click Request indexing.
