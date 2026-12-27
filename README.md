# basics.

Online store for basics. Plain HTML, CSS and JavaScript, no build step. GitHub Pages serves the `gh-pages` branch, so push every change to both `main` and `gh-pages`.

- **Prices, names, descriptions, sizes, hiding a product:** edit the `basics_products` table in Supabase. The site picks it up on the next visit.
- **Orders:** `basics_orders` (customer, phone, address, total, status) and `basics_order_items` (what they bought) in Supabase.
- **Colours:** `DYES` in `data.js`. Every garment is one greyscale image that is dyed in the browser, so a new colour needs no new pictures. Add its key to the `colours` column in `basics_products` too.
- **Measurements:** the `cut` of each product in `data.js`.
- **New product:** it needs a row in `basics_products`, an entry in `data.js` and two pictures in `g/`. A row alone will not show on the site.
- **The store tab (the rack):** `rack.js` draws it. Each product has a hanging 3D shape in `h/<id>.bin` with its surface detail in `h/<id>.webp`, listed in `h/index.json`.
- **Languages:** English and Arabic, in `i18n.js`. Arabic product names and descriptions are kept there by product id, so renaming a product in Supabase changes the English only.
- **Home page pictures:** `img/`. They are renders of the same 3D clothes.

Typefaces: Mona Sans and Alexandria, SIL Open Font License (`fonts/OFL.txt`, `fonts/OFL-Alexandria.txt`).
