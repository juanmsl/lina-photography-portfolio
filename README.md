# Lina Nieto · Portfolio

Portfolio site for Lina María Nieto Gómez, built from direction **D · Cuarto oscuro** in Figma file
`w3WthJXOQOkFUEW9wKw6Gy`. React 19 + TypeScript + Vite, with the [Polpo](https://ui.juanmsl.com) UI library and
Tailwind CSS v4.

Design system in `docs/DESIGN.md` and product context in `docs/PRODUCT.md`.

**Language convention:** code, file names, comments and docs are in English; everything the visitor sees
(copy, URLs, aria labels, alt text) is in Spanish.

## Commands

Requires Node 24 (`.nvmrc`) and pnpm 11.10.0 (`packageManager`; `corepack enable` activates it). `engines` in
`package.json` plus `engineStrict` in `pnpm-workspace.yaml` make `pnpm install` refuse to run on other versions.

```sh
pnpm install
pnpm dev       # dev server
pnpm dev:lan   # dev server reachable from other devices on the same network (http://<your-ip>:5173)
pnpm build     # type check + build to dist/
pnpm lint      # ESLint (polpo-eslint-config)
pnpm lint:fix  # ESLint with automatic fixes
pnpm preview   # serve dist/
```

## Deployment (Vercel)

The site is deployed on Vercel from the GitHub repository. `vercel.json` holds the whole configuration:

- **Build:** `pnpm install --frozen-lockfile`, then `pnpm lint && pnpm build`; output in `dist/`.
- **Clean URLs:** `servicios.html` is served at `/servicios`, with no trailing slash.
- **Routes without their own HTML** (enlarged photos, example projects, "Solicitud enviada") are rewritten to
  `404.html`, which loads the app with `noindex`. Any other unknown URL gets that same page with a real 404 status.
- **Cache:** hashed files in `/assets` are cached for a year; `sw.js` is always revalidated so the PWA updates.

Every push to `main` deploys to production, and every PR gets its own preview URL (Vercel marks previews
`noindex`).

GitHub Actions also runs ESLint and TypeScript on every PR (`.github/workflows/checks.yml`). It uses the seed content, not Sanity's.

### One-time setup

1. In Vercel: **Add New → Project → Import** `juanmsl/lina-photography-portfolio`. Vercel reads `vercel.json`, so
   the build settings need no changes.
2. **Settings → Environment Variables:** `ENABLE_EXPERIMENTAL_COREPACK` = `1` (all environments). With it Vercel uses
   the pnpm version from `packageManager` (11.10.0); without it, it picks an older pnpm and the install fails because
   of `engines`. Node comes from `engines` (24.x).
3. **Settings → Domains:** add `linanieto.com` and `www.linanieto.com` (redirect `www` to the apex). Vercel shows the
   DNS records to use: replace the GitHub Pages `A` records and the `www` CNAME at the DNS provider with them. Keep
   the `google-site-verification` TXT record.
4. In GitHub: **Settings → Pages → Source: None** (or unpublish) so GitHub Pages stops serving the old copy.

## Quote form (Resend)

The quote page posts to `api/contact.ts`, a Vercel Function that emails the request to Lina with Resend. The Resend
key stays on the server; the browser only calls `/api/contact` (`src/sendQuote.ts`).

- **Variables** (Vercel → Settings → Environment Variables; `.env.example` lists them): `RESEND_API_KEY` (required),
  `CONTACT_TO` (default `linamanigo@gmail.com`) and `CONTACT_FROM` (default `Lina Nieto <contacto@linanieto.com>`).
- **Sender domain:** in Resend → Domains, add `linanieto.com` and create the DNS records it shows (SPF and DKIM).
  Until the domain is verified, Resend only delivers to the account's own email.
- **Replying:** the email carries `Reply-To` with the visitor's address, so Lina answers straight to them.
- **Spam:** a hidden field and a minimum fill time (3 s) drop bots without telling them; the function only accepts
  posts from the site itself and validates every field. Free plan: 100 emails a day, 3,000 a month.
- **Locally:** `pnpm dev` does not run the function, so the form just logs the request. Use `vercel dev` (with the
  variables in `.env.local`) to send a real email.

## Analytics

`@vercel/analytics` (Web Analytics: visits and page views, without cookies) and `@vercel/speed-insights` (Core Web
Vitals from real visitors) are rendered once in `AppLayout` (`src/App.tsx`). Speed Insights receives the route
pattern (for example `/proyectos/:slug`) so dynamic pages are grouped. They only send data from a Vercel deployment:
locally the `/_vercel/*` scripts answer 404, which is expected.

One-time setup in Vercel: **Project → Analytics → Enable** and **Project → Speed Insights → Enable**.

Google Analytics 4 (`G-SM836X1959`) is the inline script in the head of `index.html`, which the build copies to every
route. It only loads on linanieto.com, so local and Vercel preview visits are not counted. Unlike Vercel's, it uses
cookies. Navigation inside the site is counted by GA4's enhanced measurement ("Page changes based on browser history
events", on by default in the web stream): keep it on, the code sends no page views of its own.

Two events (`src/analytics.ts`), without personal data: `generate_lead` when a quote request is sent and
`whatsapp_click` when a WhatsApp button is pressed. To use them in Google Ads, mark them as key events in GA4.
The Google tag also has an `ads_conversion_Solicitud_de_presupuest_1` event, set up in Google (not in this repo), that
fires on /cotizar/enviada: use that one or `generate_lead` as the quote conversion, never both, or each counts twice.

## Content in Sanity

The categories, projects and photo details (title, description, place, coordinates, camera data, watermark) live
in [Sanity](https://www.sanity.io), not in the code. They are edited from the desktop app Revelado
([lina-revelado-app](https://github.com/juanmsl/lina-revelado-app)), which writes to the same dataset. The services of
/servicios and /cotizar come from there too: each category has a list, and the ones that are on show. The site never calls Sanity while it runs:

- **`pnpm content`** (`scripts/sanity/pull.mjs`) downloads everything that is *published*, checks it (every project
  has a category and a cover, every photo it uses exists, at least one service is on
  and no two have the same title…) and writes `src/content/generated/content.json` (ignored by git).
  `src/content/photos.ts` and `projects.ts` import that file and keep their helpers and types.
  `pnpm dev` and `pnpm build` run it first, and so does the Vercel build, so **publishing in Sanity is not enough:
  the site changes on the next deploy** (a push, or a Deploy Hook, which Revelado calls).
- If the content has errors, the build stops with the list instead of publishing a broken page.
- **Without `SANITY_PROJECT_ID`** it uses `scripts/sanity/seed-content.json`, the content as it was before the move,
  so `pnpm dev` still runs with the local photos. It has no published URLs, so a production build fails with it.
- The query and the conversion between Sanity documents and the site's format are in `scripts/sanity/content.mjs`;
  `toDocuments` there is also the reference for the document fields (there is no Studio schema).
  Document IDs are stable: `category-<id>`, `photo-<key>` and `project-<slug>`. A photo's `key` (`riverHouses`) is
  what projects and the code use; its `file` is the name of its original in Cloudinary.
- **Signed URLs from Revelado:** when the desktop app publishes, it signs every size of every photo in Cloudinary
  and saves them in the photo's `urls` field; the site only serves those (see Photos on Cloudinary). "Publicar" in
  the app first lists every change since the last publication (each one can be discarded), then calls a Vercel
  Deploy Hook (Settings → Git → Deploy Hooks, branch `main`).
- **Watermark per photo:** `watermark` (on by default). A photo without it only exists as `page` (`lina_page`) (Lina's
  portrait), and no unwatermarked URL is ever signed for a watermarked photo.

### Setup

1. Create a project at [sanity.io/manage](https://www.sanity.io/manage) (free plan) with a **public** dataset
   `production` (public: the site reads it without a token; drafts stay private).
2. In `.env.local`: `SANITY_PROJECT_ID=<id>`. The site only reads, so it needs no token; Revelado keeps its own
   write token in the macOS Keychain. (The first content was imported once from `scripts/sanity/seed-content.json`
   with a script that no longer exists.)
3. Run `pnpm content`: it should say `Content from Sanity`.
4. In Vercel: **Settings → Environment Variables → `SANITY_PROJECT_ID`** (and `SANITY_DATASET` if it is not
   `production`).

## Photos on Cloudinary

The photos are served from Cloudinary, never as originals. **Everything in Cloudinary is managed from the desktop app
Revelado** (repo `lina-revelado-app`): it uploads the photos, creates the named transformations and the watermark,
generates the versions and signs the URLs. This repo has no Cloudinary scripts and no Cloudinary secret.

- **Originals** are `authenticated` assets (`lina/photos/<name>`): they have no public URL.
- **Only named transformations can be delivered** (Strict transformations is on). The site uses seven sizes:
  - `page` (`lina_page`, up to 1600 px, no watermark): the only version of the photos marked without watermark in
    Sanity (today only Lina's portrait in the hero). Every size of such a photo points to it.
  - `tiny`, `small`, `thumb`, `large` and `full` (480, 900, 1600 and 2400 px, and the uploaded resolution, all
    watermarked): every photo of her work on the pages (galleries, covers, services, quote tiles, "next project",
    "Solicitud enviada"). They work like a `srcset`: `Photo` takes the lightest size that is sharp for its box on
    that screen (box size, the crop of `object-cover` and the pixel density; `sizeFor` in `src/photoLoader.ts`) and
    moves up if the box grows. Meanwhile it shows `tiny` blurred, which arrives first, and fades to the sharp one. A
    real `<picture>`/`srcset` is not used because the browser would request the Cloudinary URLs directly, and they
    would show again in the inspector instead of the `blob:` URL.
  - `view` (up to 2560 px, watermarked): the enlarged photo on `/proyectos/:slug/foto/:n`.

  The transformations in Cloudinary keep the `lina_` prefix (`lina_page`, `lina_thumb`…), which keeps them apart
  from Áureo's in the same account. The watermark (`lina/watermark`) is the LN monogram with the name, in white,
  repeated as a grid over the whole photo; its settings (width, gap, angle, opacity) are edited in Revelado →
  Configuración → Marca de agua.
- **Signed URLs**: when Revelado publishes, it signs every size of every photo and saves them in the photo's `urls`
  field in Sanity. `build/photos-plugin.ts` takes those (read by `pnpm content`) and exposes them as
  `virtual:lina-photos`; the site never signs anything, and editing an URL (bigger size, no watermark) breaks the
  signature. **A production build fails if any photo has no `urls`** and lists them: publish from Revelado and
  build again (Vercel keeps the previous deployment meanwhile). The build also drops `public/photos` from the
  output, so nothing in that folder is ever published, and the photos in link previews and structured data
  (`src/seo.ts`) use the signed URLs too.
- **`pnpm dev` without published URLs** (for example with the seed content, without `SANITY_PROJECT_ID`) uses the
  local files in `public/photos/`. A photo missing there shows the dark placeholder.
- `Photo` downloads each photo with `fetch` once it gets close to the screen and shows it through a `blob:` URL, so
  the `<img>` in the inspector does not point to Cloudinary (if the download fails it falls back to the direct
  URL). It also disables right click, dragging and the iOS long-press menu.
- **Loading speed** (`src/photoLoader.ts`): each photo is downloaded once per visit and kept in memory, so it is
  never fetched twice. Until the right size arrives, a photo shows the sharpest size of it already downloaded, or
  the tiny one blurred. The enlarged view first shows the gallery version if it is already loaded and swaps to the
  big one when it arrives; it also preloads the previous and next photos, and a gallery photo starts loading its
  big version on hover. Revelado generates every version at upload time (eager), so no visitor waits for Cloudinary
  to create one. All of this only discourages: the request is still visible in the network tab and anything shown
  on screen can be captured, which is why only reduced versions are public and every photo of her work is
  watermarked.

### Adding or changing photos

Everything happens in Revelado: "03 · Sin organizar" imports a web copy of each photo (JPEG, at most 3000 px on the
long side, under 10 MB), names it, assigns it to a project and uploads it; "02 · Detalle de la foto" edits it and
regenerates its versions; "05 · Eliminar foto" deletes it. Then "Publicar" in Revelado shows the changes since the last
publication (any of them can be discarded), signs the URLs and calls the Vercel Deploy Hook. Nothing to run here.

`public/photos/` is ignored by git and is only an optional local fallback for `pnpm dev`; it can be empty or missing.
No photo lives in this repository (Lina's portrait, `lina.jpg`, was removed on 2026-12-09).

## Search engines and link previews

- `src/seo.ts`: title, description, robots, canonical, link-preview image and structured data (JSON-LD) for every
  route. It is the single source: `PageMeta` applies it while navigating, and the build writes it into the HTML.
  Photo URLs come from a resolver (`PhotoUrl`), so with Cloudinary they are the signed URLs.
- `build/seo-plugin.ts` (Vite plugin): writes one HTML file per indexable route (`servicios.html`,
  `proyectos/rio.html`…) with its own head, plus `404.html` (`noindex`) and `sitemap.xml`. Every page then
  answers 200 with the right tags, even for crawlers and link previews that do not run JavaScript.
- Not indexed (`noindex, follow`, out of the sitemap): example projects (`isExample`), enlarged photos, "Solicitud
  enviada" and the 404 page.
- `public/robots.txt` points to the sitemap. If the domain changes, update `SITE_URL` in `src/content/contact.ts`,
  `index.html` and `robots.txt`.

Search Console setup and next steps: `docs/SEO.md`.

## Structure

```
src/
  content/      Copy and data: services, contact, quote; photos.ts and projects.ts read generated/content.json (from Sanity)
  components/   Design D pieces (Navigation, DualTitle, FactSheet, Photo, Gallery, PlateFrame, ServiceTilePicker…) and PageMeta (title and canonical URL per route)
  pages/        PortfolioPage, ProjectPage, PhotoViewerPage, ServicesPage, QuotePage, QuoteSentPage, NotFoundPage
  index.css     Polpo theme with the D/ tokens (colors, typefaces, sizes)
.claude/skills/polpo   Polpo instructions for agents (npx polpo init-ai --claude)
docs/                  DESIGN.md (design system), PRODUCT.md (product context) and SEO.md
scripts/sanity/        pnpm content (download), the query and checks, and the seed content (dev fallback)
```

Routes (kept in Spanish because visitors see them): `/`, `/categorias`, `/categorias/:slug`, `/proyectos/:slug`,
`/proyectos/:slug/foto/:n`, `/servicios`, `/cotizar`, `/cotizar/enviada`.

Each category with projects (its `slug` in Sanity) gets a page at `/categorias/:slug`;
the portfolio dividers link to it. The page is a vertical reel (`ProjectReel`): the selected project in the middle with
its title over the edge of the photo, the previous and next peeking above and below, and the categories at the bottom
left. The mouse wheel, ↑ ↓, a swipe, the dots and the arrow move it (it is circular); the selected project is kept in
the address as `?p=<slug>`. Clicking the photo or the title opens `/proyectos/:slug`: the cover and the title travel
there (view transition names `project-cover` and `project-title`, see index.css). The project page opens with the cover
full screen, then text, facts, the photos two by two (`StaggeredGallery`) and the previous and next project links;
"← Category · Resumen" goes back to the reel on that project.

`/categorias` (in the main navigation) shows every category's photos in a carousel, with chips to switch category
(kept in the address as `?c=<slug>`); the middle photo opens the photo viewer and the caption links to its project.

## Logo and logotype

The brand is the LN monogram (script "LN" inside a broken circle with a viewfinder corner) plus the "Lina Nieto"
logotype in script. Both are single-colour SVGs that take the text color (`currentColor`):

- `src/components/Logo.tsx` (monogram) and `src/components/Logotype.tsx` (logotype). In the navigation and the
  mobile menu they go together, monogram first; the footer uses the monogram alone before the copyright.
- `public/logo-ln.svg` and `public/logotipo.svg` (source files), `public/favicon.svg` (bone monogram on an ink
  square), `public/apple-touch-icon.png` (180×180) and `public/og.jpg` (link preview with monogram and logotype).

Use them in bone on dark backgrounds and in ink on light ones; never in color, outlined or distorted. Keep the
monogram at least 24 px tall and the logotype at least 20 px tall so the script stays legible.

## Light and dark theme

The site opens in the dark theme, always, unless the visitor turns the light on. The system preference
(`prefers-color-scheme`) is ignored on purpose.

- **Switch:** `src/components/ThemeToggle.tsx`, a light bulb in the navigation (off = dark, on = light). The change is
  animated like a camera flash when the light turns on and dims when it turns off (`theme-to-light` /
  `theme-to-dark` view transitions in `src/index.css`).
- **Memory:** `src/theme.ts` stores the choice in `localStorage` (`lina-theme`). An inline script in `index.html`
  applies it before the first paint (also to the loader) so there is no flash of the wrong theme.
- **Tokens:** the light theme overrides the same color variables on `:root[data-theme='light']` in `src/index.css`:
  bone becomes the paper (`#F2EFEA`), black becomes the ink, and gray, lines, surfaces and the Polpo `primary` scale
  change accordingly. Components keep using `text-bone`, `bg-ink`, etc. Text that sits on a photo uses
  `text-on-photo` / `text-on-photo-ink`, which never change; Prussian blue and gold are not overridden.
- Figma: page "D · Cuarto claro" with every screen in the light theme and the `D Claro/` paint styles.

## Cyanotype mode

A second switch next to the light bulb (`src/components/CyanotypeToggle.tsx`, a drop that turns Prussian blue when
on) shows every photo of Lina's work as a cyanotype; each one goes back to color under the pointer, and turning
the switch off brings all of them back. Her own portrait in the hero is left out.

- **State:** `src/cyanotype.ts` sets `data-cyanotype="on"` on `<html>` and stores the choice in `localStorage`
  (`lina-cyanotype`); the inline script in `index.html` applies it before the first paint.
- **Styles:** the `cyano:` variant (`@custom-variant` in `src/index.css`) applies only while that attribute is set.
  `Photo` uses it to add the grayscale filter and the Prussian blue color layer, and removes both on hover of the
  photo (`group/photo`), with the same 0.7 s fade. Nothing re-renders when the switch changes.
- On touch screens there is no hover, so the photos stay blue until the switch is turned off.

## Loader and page transitions

- **Initial loader:** `#splash` in `index.html` (inline CSS, so it shows before the JS arrives): the LN monogram
  pulsing over ink with a thin progress line. `src/splash.ts` fades it out once the fonts and the hero photo are
  ready (3 s at most) and removes it.
- **Transitions between pages:** the router is a data router (`createBrowserRouter` in `src/App.tsx`) so `Link` and
  `navigate` can use `viewTransition`. The animation lives in `src/index.css` (`::view-transition-*`): the old page
  fades out, the new one rises in, and the header stays still. Browsers without the View Transitions API change the
  page without animation. Every new link or `navigate` call should pass `viewTransition`.
- Both respect `prefers-reduced-motion`.

## Installable app (PWA)

`vite-plugin-pwa` (in `vite.config.ts`) turns the site into an installable app:

- **Manifest:** name, short name, colors and icons are set in `VitePWA({ manifest })`. The build writes
  `manifest.webmanifest` and links it from `index.html`. `start_url` and `scope` follow `base`.
- **Icons:** `public/pwa-192x192.png`, `public/pwa-512x512.png` and `public/maskable-icon-512x512.png` (LN monogram
  on ink; the maskable one leaves the safe margin Android needs). iOS uses `apple-touch-icon.png` and the
  `apple-mobile-web-app-*` tags in `index.html`.
- **Service worker:** generated by Workbox. It precaches the app shell (HTML, JS, CSS, SVG), caches fonts and photos
  the first time they load, and updates itself on the next visit (`registerType: 'autoUpdate'`). The site keeps
  working offline with what was already visited.

On Android (Chrome) the browser offers "Instalar app"; on iPhone, Safari → Compartir → "Agregar a inicio". The
service worker only runs in `pnpm build` + `pnpm preview` or in production, not in `pnpm dev`.

## Theme

`src/index.css` overrides Polpo's variables: `ink` background `#0A0A0B`, `bone` text `#F2EFEA`, `graphite` rules
`#2A2A2E`, `ash` secondary text `#A3A3A8`, `prussian` blue `#5B8FC0` and `gold` `#C49A4E`; `primary` is bone (filled
primary button, outlined secondary). Self-hosted Fontsource typefaces: Bricolage Grotesque ExtraBold (headings),
Instrument Serif italic (second voice), Hanken Grotesk (text) and Geist Mono (coordinates).

Custom components (Polpo does not ship them): ServiceTilePicker (photo tile selector, uses react-hook-form),
PlateFrame, the cyanotype → color reveal and the row Gallery. Everything else uses Polpo.

## Pending before launch

- **Project details**: the six projects (`src/content/projects.ts`) only describe what the photos show. Lina still
  has to confirm or add the place, client and year of each one (for example, where the river series was taken and
  which restaurants appear in Interiores), and optionally the region and coordinates of each photo
  (`src/content/photos.ts`), which the enlarged view shows.
- **Camera settings**: the enlarged view has a switch (aperture icon, or the I key) that shows the ISO, exposure
  time, aperture and focal length on the photo. It only appears for photos with a `camera` field in
  `src/content/photos.ts`, e.g. `camera: { iso: 100, exposure: '1/250', aperture: 5.6, focalLength: 18 }`; every
  value is optional. Today only "Geografía de un hogar" has it (read from its EXIF); the other exports have no
  camera data, so Lina has to add the values by hand or export again with metadata. The visitor's choice is
  remembered (`src/cameraData.ts`).
- **Quote form**: set the Resend variables in Vercel and verify `linanieto.com` in Resend (see "Quote form (Resend)").
