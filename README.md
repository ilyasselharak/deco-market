# Deco Casa

A Moroccan home-appliance store, presented by DECOR STYLE, built around one idea: **shop the room**.
The home page shows styled room scenes: modern kitchen, beldi kitchen, laundry, living room and
bedroom. Each appliance in a scene has a dot. Tapping the dot opens a card with the name, price,
"Ajouter au panier" and "Voir le produit". One button adds the whole look to the cart, and each item
can be swapped for another one from the same category that matches the look. French by default,
Arabic under `/ar` (right to left), prices in MAD, cash on delivery.

Stack: Next.js 16 (App Router), React 19, TypeScript strict, Tailwind CSS 4, shadcn/ui, Convex
(database, functions, crons), Better Auth inside Convex, Cloudinary, Zustand, Vitest. The stack is
copied from Market Electro.

## Run it locally

Everything runs on this machine. You need no account and no cloud project.

```bash
npm install

# 1. Local Convex backend (keep it running in its own terminal)
unset CONVEX_DEPLOY_KEY
CONVEX_AGENT_MODE=anonymous npx convex dev      # backend on http://127.0.0.1:3210

# 2. First time only, in another terminal
unset CONVEX_DEPLOY_KEY
npx convex env set BETTER_AUTH_SECRET "$(openssl rand -base64 32)"
npx convex env set SITE_URL http://localhost:3700
npm run seed:demo                               # demo products + 5 demo looks, see below
curl -s http://127.0.0.1:3211/api/auth/convex/jwks > /dev/null   # creates the auth signing key

# 3. The site
npm run dev                                     # http://localhost:3700
# or the production build: npm run build && npm start   (also port 3700)

# 4. Make yourself admin: create an account at /inscription, then
unset CONVEX_DEPLOY_KEY
npm run promote -- you@example.com              # ADMIN by default; STAFF or CUSTOMER also work
```

`.env.local` (not committed) holds `CONVEX_DEPLOYMENT=anonymous:…`,
`NEXT_PUBLIC_CONVEX_URL=http://127.0.0.1:3210`, `NEXT_PUBLIC_CONVEX_SITE_URL=http://127.0.0.1:3211`
and `NEXT_PUBLIC_SITE_URL=http://localhost:3700`. `npx convex dev` writes the Convex lines itself.

Checks:

```bash
npm run typecheck   # app + convex
npm test            # hotspot/look validation, decor extraction, landing texts, role guard
npm run build
node scripts/screenshots.mjs http://localhost:3700 ../.playwright-mcp   # optional screenshots
#   (set ADMIN_EMAIL and ADMIN_PASSWORD to also capture the admin looks editor)
```

### Demo products and looks

`npm run seed:demo` reads Electro Darna's **public** catalog query (read only) and adds the products
as ACTIVE demo products (`DEMO-…` SKU, `demoSeed: true`, images loaded from Electro Darna's servers).
It then builds 5 demo looks from those products. The seed refuses to run unless `SITE_URL` is
localhost (or `ALLOW_DEMO_SEED=1`). Demo stock is 10 for products shown as available there and 0
for the others. The storefront never shows stock numbers.

Remove everything from the demo in one command: `npm run seed:remove-demo`. This deletes the demo
products and the demo looks, and removes points that pointed to deleted products.

## How it works

- **Looks** (`convex/looks.ts`, table `looks`): a title, a style, an optional finish, FR/AR texts, a
  background, and up to 12 points. The background is either one of the 5 built-in illustrations
  (`src/components/looks/rooms.tsx`, original SVG) or an uploaded photo. Each point has x/y in % of a
  4:3 scene, a product, and an optional width for the product cut-out drawn in the illustration
  (0 = dot only, for a real photo that already shows the appliance).
- **Accessible dots**: every dot is a button with a label and a 44 px touch target. On narrow screens
  the dots are pushed apart so they never overlap (`spreadHotspots` in `convex/lib/looks.ts`). Under
  each scene there is a plain list of the same products, which works without the picture.
- **Swap**: other products from the same category, in stock, with the look's finish (or a shared
  finish), closest in price.
- **Decor data** (`convex/lib/decor.ts`): finish (Inox, Blanc, Noir, Silver, Gris, Rouge, Chrome)
  and installation (built-in or free-standing) are read only from the product name and its
  colour/installation specs. When unsure, the field stays empty. Admin → product → **Déco** lets you
  correct them, and also set the **style** (Moderne, Classique, Beldi, Minimal), which is the
  owner's choice and is never guessed. A product also counts for a style when it appears in an active
  look of that style.
- **Filters**: finish, style and installation, on every listing.
- **Product page**: "Dans ces ambiances" (looks that use the product) and "Assorti avec" (same finish,
  other categories).
- **SEO landing pages**:
  - `/ambiance/<slug>`: one page per look.
  - `/deco/<scope>-<finish>[-encastrable]`, for example `/deco/cuisine-inox` and
    `/deco/fours-noir-encastrable`: one page per finish × category.
  - Each page has its own title, meta description, canonical and FR/AR hreflang.
  - A page is indexed and listed in the sitemap only when it shows 2 or more products. Otherwise it
    is `noindex`.
  - Admin → **Pages déco (textes)** lets you replace the generated texts.
- Sitemaps, robots, JSON-LD (Organization, Product, ItemList, BreadcrumbList), IndexNow ready.

## Admin

- **Ambiances / Looks**:
  - Create a look.
  - Pick a built-in illustration or upload a photo.
  - Click the picture to add a point. Drag a point (or use the arrow keys) to move it.
  - Link each point to a product with the search box, and set the cut-out width.
  - Write the FR/AR title, intro and meta texts, then turn the look on or off.
- **Pages déco (textes)**: your own texts for any finish landing page.
- Products, categories, brands, stock, orders, delivery and payment, FAQ, SEO, customers, settings
  and the Electro Darna import all work as in Market Electro.

## Security

- The user role can never be set by the browser. Better Auth has `role` set to `input: false`, and a
  before-hook (`convex/lib/roleGuard.ts`) refuses `role`, `emailVerified` and `banned` on sign-up and
  on profile updates (403).
- Every admin Convex function calls `requireAdmin` / `requireStaff`, and every admin server action
  checks the session again.
- Trusted origins are built from `SITE_URL` plus `EXTRA_TRUSTED_ORIGINS`. **In production
  `SITE_URL` must be the real public domain**, or every sign-up and sign-in will be refused.
- Rate limits: 10 sign-in attempts per email per 15 minutes and 30 sign-ups per hour, stored in the
  database.
- The only way to promote a user is the terminal script `npm run promote`, which uses an internal
  Convex function.

## Electro Darna import (real products)

With `ELECTRODARNA_API_URL` and `ELECTRODARNA_API_KEY` set in the Convex env, Admin → **Electro Darna**
lists the remote catalog.

- Imported products always arrive as **DRAFT**, with finish and installation pre-filled from the
  name and specs. You check them and publish them yourself.
- The import never creates categories. It matches existing ones through `convex/lib/categoryRules.ts`.
- A cron syncs stock every 15 minutes and never changes your prices.

## Orders sent to Electro Darna

With `ELECTRODARNA_ORDERS_URL` and `ELECTRODARNA_ORDERS_KEY` set in the Convex env, every new order is
also sent to the Electro Darna admin (`convex/darnaOrders.ts`), with new tries for about 39 hours if it cannot
be reached. For orders placed before the keys were set (safe to repeat, `since` in milliseconds):
`npx convex run --prod darnaOrders:resend '{"since": 1798250000000}'`.

## Production environment variables

Next.js side (hosting provider):

| Name | Value |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | the real https domain, e.g. `https://www.deco-casa.ma` |
| `NEXT_PUBLIC_CONVEX_URL` / `NEXT_PUBLIC_CONVEX_SITE_URL` | from your production Convex deployment |
| `CONVEX_DEPLOY_KEY` | only for the build step that runs `convex deploy` |
| `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Cloudinary account (look photos and product images) |
| `INDEXNOW_KEY` | optional, 8–128 letters, digits or dashes |

`vercel.json` already sets `"framework": "nextjs"` and the build command
`npx convex deploy --cmd 'npm run build'`.

Convex side (`npx convex env set --prod NAME value`):

| Name | Value |
| --- | --- |
| `BETTER_AUTH_SECRET` | a new random secret (`openssl rand -base64 32`), never the local one |
| `SITE_URL` | the real public origin, same as `NEXT_PUBLIC_SITE_URL` |
| `EXTRA_TRUSTED_ORIGINS` | optional, comma-separated (e.g. the domain without `www`) |
| `ELECTRODARNA_API_URL` | Electro Darna's `https://<deployment>.convex.site` |
| `ELECTRODARNA_API_KEY` | the catalog share key, from the Electro Darna owner |
| `ELECTRODARNA_ORDERS_URL` | full URL that receives new orders: `https://<deployment>.convex.site/api/site-orders` |
| `ELECTRODARNA_ORDERS_KEY` | this shop's own orders key, from the Electro Darna owner |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | same as above |

Never set `ALLOW_DEMO_SEED` in production.

## Go-live checklist

1. Create the production Convex deployment and the hosting project. This was not done: this repo is
   local only and has no remote.
2. Set every variable above. Check that `SITE_URL` is the real domain.
3. Do not run the demo seed in production. If data was copied from a demo, run
   `npx convex run --prod catalogImport:removeDemo`. This also deletes the demo looks.
4. Import real products from Electro Darna (they arrive as drafts). Check prices, photos, finish,
   installation and style, then publish them.
5. Build the real looks in Admin → **Ambiances / Looks**, ideally with your own room photos. Products
   with a clean white background give the best cut-outs on the illustrations.
6. Admin → **Livraison & paiement**: set delivery zones and fees per city if you want them shown.
   Until a fee is set, the checkout says the delivery fee is confirmed by phone.
7. Admin → **Paramètres**: the shop's phone, WhatsApp, email and address.
8. Fill in the legal identity (company name, ICE/RC, address) in `src/lib/content/pages.ts` (CGV,
   privacy, about). Check the return and warranty texts against what the shop really offers.
9. Admin → **SEO**: turn on the shipping or return policy in structured data only if the shop
   really offers it (both are off by default).
10. Create the owner account on the live site, then run `npm run promote -- owner@email --prod`.
11. Add the site to Google Search Console and submit `/sitemap.xml`.
