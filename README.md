# David Slaughter Photography

Portfolio site and photo admin for davidslaughter.net. Next.js 15, Tailwind 4, Motion, Lenis and libSQL.

## What's in it

**Public site**

| Page | What it does |
| --- | --- |
| `/` | Preloader, signature logo over a hero slideshow David picks, "Photographed experiences" category index, companies & schools, client gallery access, about teaser with behind-the-scenes marquee, testimonials |
| `/work` | Portfolio index — hover a category to swap the preview |
| `/work/sports` | Draggable floating photo canvas (auto-drifts on phones), David's picks start mid-canvas; process, FAQ, full portfolio |
| `/work/[category]` | Hero, intro, process/FAQ where relevant, masonry portfolio with filters, lightbox and progressive loading |
| `/about` | Bio, stats, 40+ behind-the-scenes photos, mission work with photos of each place |

There's no public pricing, estimator or booking form. Bookings, contracts and invoices run in HoneyBook: every "Get in touch" button goes there, and "Client gallery access" goes to Zenfolio. `/book` and `/estimate` redirect to HoneyBook, and `/explore` and `/work/projects` redirect to `/work`.

**Admin (`/admin`)**

- **Website** — what the public site shows, live on save:
  - the landing page slideshow (up to 10 photos)
  - the photos shown first in each portfolio (the first is its cover, and it also appears on the home page board and in the menu)
  - the photos under each mission place on the About page
  - the companies & schools lists
- **Settings** — the HoneyBook and Zenfolio links used across the site

## Run it locally

```bash
npm install
cp .env.example .env.local   # then set ADMIN_PASSWORD and SESSION_SECRET
npm run dev                  # http://localhost:3000, admin at /admin
```

Locally, a SQLite database (`data/studio.db`) is created on first request. Delete the file to start fresh.

## Live deployment

**URL:** https://david-slaughter-photography.vercel.app. Vercel project `david-slaughter-photography`, team JAKEO's projects.

Every push to `main` on GitHub (`WingmanAIPC/david-slaughter-photography`, private) deploys automatically.

The database is Turso (free Starter), Vercel resource `database-aero-clock`, which provides `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN`. It holds what David saves in the admin, in the `settings` table. Older tables from the removed booking tools are still there, unused.

These are set by hand, Production only:
- `ADMIN_PASSWORD`: visible in Vercel → Settings → Environment Variables.
- `SESSION_SECRET`: a random secret.

**Before launch:**

1. **Companies & schools.** The list in Admin → Website is a starter built from names in David's photo files. David needs to confirm or replace it.
2. **Client galleries, before the domain moves.** The Zenfolio link currently redirects to `davidslaughter.net/find-your-event`, because davidslaughter.net is Zenfolio's custom domain. Once that domain points at Vercel, that redirect lands on this site instead of the gallery sign-in. Before switching DNS, move Zenfolio to a subdomain such as `galleries.davidslaughter.net`, or remove its custom domain, then update the link in Admin → Settings and test a client sign-in.
3. **Domain.** Point davidslaughter.net at Vercel when ready (see [DNS_SETUP.md](DNS_SETUP.md)).

Postgres/Supabase also works in place of Turso (`DATABASE_URL=postgres://…`, using the transaction pooler).

## Images

All 1,954 images were pulled from davidslaughter.net's public pages and galleries. They are converted to WebP (1600px full size plus 720px thumbnails) in `public/work/<category>/`. The manifest is `src/data/photos.json`. Password- and email-gated client galleries were not downloaded.

To re-process a fresh export:

```bash
node scripts/process-images.mjs <folder-of-jpgs> <manifest.json>
```

At about 400 MB, the images are fine for Vercel, but a CDN (Vercel Blob or Cloudinary) is worth considering as the library grows.

## Where to edit content

- **Admin → Website** — hero slideshow, portfolio lead photos, mission photos, companies & schools. Stored in the `site_content` setting; defaults are in `src/lib/content.ts`.
- `src/data/categories.ts` — category order, titles, intros, bullets, process steps, FAQs and default cover photos (by photo ID prefix)
- `src/data/mission.ts` — mission places, their copy and the photos of each place
- `src/lib/site.ts` — name, email, Instagram and stats, plus the default HoneyBook and Zenfolio links (the live ones are in Admin → Settings)
