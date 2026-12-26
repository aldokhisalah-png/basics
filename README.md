# basics.

Online store for basics. Plain HTML, CSS and JavaScript, no build step. GitHub Pages serves the `gh-pages` branch, so push every change to both `main` and `gh-pages`.

- **Prices, names, descriptions, sizes, hiding a product:** edit the `basics_products` table in Supabase. The site picks it up on the next visit.
- **Orders:** `basics_orders` (customer, phone, address, total, status) and `basics_order_items` (what they bought) in Supabase.
- **Colours:** `DYES` in `data.js`. Every garment is one greyscale image that is dyed in the browser, so a new colour needs no new pictures. Add its key to the `colours` column in `basics_products` too.
- **Measurements:** `CUT` in `data.js`.

Typeface: Mona Sans, SIL Open Font License (`fonts/OFL.txt`).
