# Lina Nieto · Portfolio

Personal portfolio and services site for photographer Lina María Nieto Gómez (Bogotá): https://linanieto.com, hosted
on Vercel. Juan designs and develops it. A sibling site, Áureo (the studio), lives in its own repo with its own brand.

- Repo: github.com/juanmsl/lina-photography-portfolio
- Figma: file `w3WthJXOQOkFUEW9wKw6Gy`, page "D · Cuarto oscuro" (the design the site implements)

## Read first

- `README.md`: commands, deployment, Resend, Cloudinary, SEO, PWA, theme, cyanotype mode, structure, pending items.
- `docs/PRODUCT.md`: audience, positioning, constraints, product principles.
- `docs/DESIGN.md`: design system (colors, type, components, do's and don'ts).
- `docs/SEO.md`: indexing and link previews.
- `.claude/skills/polpo`: how to use the Polpo UI library. Use it for any React UI work, not shadcn or MUI.

## Stack

React 19, TypeScript, Vite 8, Polpo UI, Tailwind v4, react-router (view transitions). Node 24 and pnpm 11.10.0 are
enforced by `engines`. Lint is ESLint with `polpo-eslint-config`.

## Language

- Code, file names, comments, docs and commits: English.
- Anything the visitor sees or hears (copy, routes, `alt`, `aria-*`, error messages): Spanish (Colombia).

## Workflow

- Every change goes on a new branch from an up-to-date `main`. Check `git branch --show-current` and
  `git status` before every commit, and never overwrite uncommitted changes.
- Commit as Juan: `git -c user.name="Juan" -c user.email="juanmsl.pk@gmail.com" commit`. Short imperative subject in
  English, body when the why is not obvious.
- When a piece of work is done and checked, Claude pushes its branch and opens the PR against `main` (Juan's
  standing instruction since 2026-12-07); Juan reviews and merges.
- Before handing work over, run `pnpm lint`, `pnpm exec tsc -b` and `pnpm build`, and look at the result in a browser
  (screenshots) when the change is visual.
- Never print or commit secrets. `RESEND_API_KEY` lives in `.env.local` and Vercel only. The site has no Cloudinary
  secret any more (`CLOUDINARY_URL` was removed on 2026-12-09).

## Decisions (final unless Juan says otherwise)

Design
- Direction D · Cuarto oscuro (A, B, C were discarded). Dark theme by default, light theme "Cuarto claro" with the
  bulb switch. Colors Lina asked for: blue, sober greens, occasional gold.
- The photograph leads and the interface recedes. No invented proof: no fake clients, testimonials or prices. Photos
  or facts that are not real are labeled provisional.

Routes and navigation
- Routes: `/`, `/categorias`, `/categorias/:slug`, `/proyectos/:slug`, `/proyectos/:slug/foto/:n`, `/servicios`,
  `/cotizar`, `/cotizar/enviada`.
- Category page is a vertical reel (`ProjectReel`). The cover and title travel to the project page through view
  transition names `project-cover` and `project-title`. Those names must exist on one page at a time, so the reel
  drops them with `flushSync(() => setSwitching(true))` before navigating between categories.
- Project hero shade lives inside the transitioning link, so it moves with the cover.

Project gallery (`StaggeredGallery`)
- At most 2 photos per row (7/5 columns), a lone photo is centered; 3 per row from 1800 px; full width below 400 px;
  zigzag widths on mobile. Captions use the photo title, not its number.
- Column gap is `min(5.9%, 5rem)`: a fixed gap overflows around 800 px.
- Scroll parallax only from `md`, only with `prefers-reduced-motion: no-preference` (`.parallax` in `index.css`).

Photo viewer (`PhotoViewerPage`)
- Arrow keys, buttons and swipe/drag (`src/useSwipe.ts`, touch, pen and mouse) change photo; `I` toggles camera data.

Contact
- Quote form posts to `api/contact.ts` (Vercel Function, Resend). Requests go to linamanigo@gmail.com, sent from
  contacto@linanieto.com. Honeypot field plus 3 s minimum fill time. WhatsApp button has a prefilled message.
- Contact data lives in `src/content/contact.ts`. The site shows contacto@linanieto.com.
  Instagram `@soylinanieto`. TikTok is hidden for now (Juan, 2027-01-01).

Content (Sanity, see README → Content in Sanity)
- Categories, projects and photo details live in Sanity. `pnpm content` downloads them into
  `src/content/generated/content.json` (gitignored), which `photos.ts` and `projects.ts` read; dev, build and Vercel
  run it first. Edit content in Sanity (from the desktop app), never in the code. There is no Sanity Studio.
- The "Fotos" fact on the project page is counted from the project's unique photos, cover included (`projectPhotos`).
  The content query skips the one the first import stored in Sanity.
- /servicios lists the services turned on in Revelado: each category has a list (`services`: title, description and
  photo; before 2026-12-22 only one, in `service`, which is still read). In alphabetical order, whatever
  their category (Juan, 2026-12-23); `pnpm content` fails without any or with a repeated title. The tiles on /cotizar are the same services.
- `PhotoId` is a string (the photo's `key`); the pull step validates every reference instead of the type checker.
- Watermark is decided per photo (`watermark`); without it the photo only exists as `page` (`lina_page`).
- The desktop app Revelado (repo `lina-revelado-app`) is the content editor. When it publishes it saves each photo's
  signed URLs in `urls` and calls the Vercel Deploy Hook; the site only serves those URLs and never signs anything.
- Photos are deleted from Revelado: it first removes the photo from every project (choosing a new cover if needed),
  then its Sanity document, then its files in Cloudinary. A project must always have a cover: `pnpm content` fails
  the build on a missing cover or a reference to a deleted photo.

Photos (Cloudinary, see README)
- Everything in Cloudinary (uploads, named transformations, the watermark, versions, signing) is done by Revelado;
  this repo has no Cloudinary scripts or dependency (removed 2026-12-09). Originals are `authenticated`; only named
  transformations (`lina_*` in Cloudinary) are served.
- Sizes: `page` (no watermark; photos marked without watermark, today only Lina's portrait), the watermarked ladder
  `tiny`/`small`/`thumb`/`large`/`full`, and `view` (enlarged view). Lina's watermark is the white LN monogram.
- New, changed or deleted photos: from Revelado, then "Publicar" there. Nothing to run in this repo.
- A production build fails if any photo has no `urls` (build/photos-plugin.ts lists them); publish from Revelado.
  The build always drops `public/photos` from the output.

## Gotchas

- Tailwind v4: class names must be literal (no string-built classes). `scale-*` and `translate-*` use the CSS
  `scale` and `translate` properties, so keyframes that animate `translate` override `-translate-*` classes.
- Promote photo and shade to a single always-composited layer; promoting only the image on hover leaves a 1px strip.
- A fixed inline `gridRow` creates an implicit column when the grid stacks; use a CSS variable with an `md:` utility.
- `vite build` needs the content from Sanity with published `urls`; with the seed content (no `SANITY_PROJECT_ID`)
  only `pnpm dev` works, using the local files in `public/photos` if there are any (none are committed).
- Run `pnpm content` before a bare `vite`, `tsc` or `eslint` on a fresh clone: they need the generated content file.
- SEO: `src/seo.ts` is the single source; `build/seo-plugin.ts` writes one HTML per indexable route, `404.html` and
  `sitemap.xml`. The service worker must keep excluding `.xml`, `.txt` and `/api/`.

## Keeping this file current

When a decision is made or changed in a session (design, behavior, content rules, tooling), update the matching
section above in the same branch and say so in the PR. Put long explanations in `docs/` or the README and link them
here; keep this file short enough to read in one minute. Remove a line when the decision is reversed.
