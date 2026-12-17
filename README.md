# wearemadcreative.com

React + Vite + TypeScript, prerendered to static HTML at build time and deployed to Cloudflare Pages.
Built from `handoff/BRIEF.md` (design R3 B "Soft Power").

## Pages

| URL | What it is |
|---|---|
| `/` | Home page |
| `/journal/` | Journal: articles, projects, and the Design and Marketing approach |
| `/journal/<slug>/` | One page per article (20) |
| `/work/<slug>/` | One page per client project (11) |
| `/privacy/` | Privacy policy |

Every page is listed in `src/routes.tsx`, which also sets its title, description and social image.

## Commands

| Command | What it does |
|---|---|
| `npm install` | Install dependencies (Node 22, see `.node-version`) |
| `npm run dev` | Local dev server at http://localhost:5173 |
| `npm run build` | Type-check, build, and prerender the page into `dist/` |
| `npm run preview` | Serve `dist/` locally |
| `npm test` | Check the built site in `dist/` (Client login, the `/site-config.json` CORS rule, noindex on test addresses, site-config matching the portal's copy) |
| `npm run check` | Build, then `npm test`. Run before every push |
| `npm run import-content` | Re-import the journal from `content/` (see below) |
| `npm run og` | Re-render `public/og-image.png` (1200×630) from `handoff/graphics/hero-composition.svg` |

## Where things live

- `public/site-config.json`: the **single source of truth** for prices, hours, email and policies. The home
  page imports it at build time (the Mentoring price and the contact email), and it's served at
  `/site-config.json` for the customer portal. Edit it, then rebuild.
- `src/links.ts`: every link target on the page, including the portal's address for "Client login"
  (`portal.madcreative.online`, switched on in P1-11), discovery-call booking and the Journal/service/project
  routes. If the portal moves, change `clientLogin` and the `/site-config.json` CORS rule in `public/_headers`
  together; `npm test` fails if they differ.
- `src/lib/floatingShapes.ts`: hero physics, copied unchanged from the handoff. Wired up in
  `src/components/ShapeStage.tsx`, which scales the shapes to the stage.
- `src/styles/design-tokens.css`: design tokens, unchanged from the handoff. Responsive sizes are in
  `src/styles/global.css`.
- `scripts/prerender.mjs`: writes every route's server-rendered HTML into `dist/`, plus `sitemap.xml`, so
  pages work and paint without JavaScript. The home page (`index.html`) hydrates fully; every other page
  uses `page.html` and only hydrates the header (for the mobile menu).

## Journal content

The articles, projects and Design/Marketing copy were moved from the old WordPress site in December 2026.

- `content/`: the source, as copied from WordPress (`content/wordpress/`) plus `projects.json` and
  `approach.json`, which hold the project write-ups, alt text and image lists.
- `scripts/import-content.mjs` turns that into `src/content/*.json` (clean HTML, excerpts, reading time),
  `public/media/**` (WebP images at 640 and 1280px) and `public/_redirects` (old WordPress URLs → new
  pages). Edit `content/`, then run `npm run import-content`. Don't edit the generated files by hand.
- The images are committed, because the old site's copies disappear when the domain moves over.

## Cloudflare Pages

- Build command: `npm run build`
- Output directory: `dist`
- Production branch: `main`
- Environment variable (optional): `CF_BEACON_TOKEN`, the Cloudflare Web Analytics site token. When it's
  set, the cookieless beacon is added to the page. Alternatively, enable Web Analytics on the Pages
  project in the Cloudflare dashboard, which injects it automatically; use one or the other, not both.
- `public/_headers` sets long-lived caching for hashed assets and fonts, plus basic security headers.
  `public/404.html` is served for unknown routes.
