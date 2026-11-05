# David Slaughter Photography

Portfolio site and photo admin for davidslaughter.net. Next.js 15, Tailwind 4, Motion, Lenis, Supabase Postgres and Vercel Blob.

## What's in it

**Public site**

| Page | What it does |
| --- | --- |
| `/` | Intro (once per browser tab; add `?intro` to replay): photos from every portfolio float in depth while the counter runs, then the center photo opens out into the first slide. Then the signature logo over a hero slideshow David picks, "Photographed experiences" category index, client gallery access, about teaser with behind-the-scenes marquee, testimonials |
| `/work` | Portfolio index — hover a category to swap the preview |
| `/work/[category]` | Every portfolio opens with a draggable floating photo canvas (auto-drifts on phones) with David's featured photos front and center; then intro, process/FAQ where relevant, masonry portfolio with filters, lightbox and progressive loading |
| `/about` | Bio, stats, 40+ behind-the-scenes photos, mission work with photos of each place |

There's no public pricing, estimator or booking form. Bookings, contracts and invoices run in HoneyBook: every "Get in touch" button goes there, and "Client gallery access" goes to Zenfolio. `/book` and `/estimate` redirect to HoneyBook, and `/explore` and `/work/projects` redirect to `/work`.

**Admin (`/admin`)**

David signs in with his email (davidslaughternet@live.com, or `ADMIN_EMAIL` if set) and `ADMIN_PASSWORD`.

- **Photos** — every photo on the site, grouped by portfolio in the order the site shows them. David can:
  - upload photos (button or drag and drop, many at once) into any portfolio or behind the scenes
  - click a photo to see it large, or tick several to change them together
  - ★ feature them at the top of their portfolio page, ▶ add them to the landing page slideshow, move them to another portfolio, hide them from the site, and delete ones he uploaded (the original photos can only be hidden)
  - every portfolio keeps at least 3 photos, so a page can't end up empty
- **Website** — what the public site shows, live on save:
  - each portfolio's featured photos, in order: they float front and center in its opening canvas and lead the grid, and the first is its cover on the home page board and in the menu (a portfolio always keeps at least one)
  - the landing page slideshow (up to 10 photos)
  - the photos under each mission place on the About page
- **Settings** — the HoneyBook and Zenfolio links used across the site

## Run it locally

```bash
npm install
cp .env.example .env.local   # then set ADMIN_PASSWORD and SESSION_SECRET (sign in with David's email)
npm run dev                  # http://localhost:3000, admin at /admin
```

Locally, a SQLite database (`data/studio.db`) is created on first request. Delete the file to start fresh.

## Live deployment

**URL:** https://davidslaughter.net (www.davidslaughter.net; the apex redirects to www), also https://david-slaughter-photography.vercel.app. Vercel project `david-slaughter-photography`, team JAKEO's projects.

Every push to `main` on GitHub (`WingmanAIPC/david-slaughter-photography`, private) deploys automatically.

**Database: Supabase** project `david-slaughter-photography` (ref `xnjqorwahylrdbghvunx`, us-east-1, free plan). It holds what David saves in the admin: the `settings` table (photo choices, links, and hide/move changes to the original photos in the `library` row) and the `photos` table (photos he uploads).
- The site connects through the session pooler (port 5432, not the transaction pooler: postgres.js pipelining hangs there) as the `site_app` role (`DATABASE_URL`, sensitive, Production and Preview). That role can only read and write those two tables. Row level security keeps them out of Supabase's public REST API.
- To change its password: run `alter role site_app password '…'` in the Supabase SQL editor, then update `DATABASE_URL` in Vercel and redeploy.
- Supabase pauses free projects after a week without database activity, so Vercel Cron calls `/api/keepalive` once a day (`vercel.json`).
- Turso is no longer used. Its Vercel resource `database-aero-clock` (`TURSO_*` vars) can be removed.

**Photo files: Vercel Blob**, public store `david-slaughter-photos`, connected to the project (`BLOB_READ_WRITE_TOKEN`, Production and Preview). Locally, uploads are saved to `public/uploads`.

These are set by hand, Production only:
- `ADMIN_PASSWORD`: David's admin password.
- `SESSION_SECRET`: a random secret.
- `ADMIN_EMAIL` (optional): overrides the sign-in email.

**Before launch:**

1. **Client galleries, before the domain moves.** The Zenfolio link currently redirects to `davidslaughter.net/find-your-event`, because davidslaughter.net is Zenfolio's custom domain. Once that domain points at Vercel, that redirect lands on this site instead of the gallery sign-in. Before switching DNS, move Zenfolio to a subdomain such as `galleries.davidslaughter.net`, or remove its custom domain, then update the link in Admin → Settings and test a client sign-in.
2. **Domain.** Point davidslaughter.net at Vercel when ready (see [DNS_SETUP.md](DNS_SETUP.md)).

## Images

All 1,954 images were pulled from davidslaughter.net's public pages and galleries. They are converted to WebP (1600px full size plus 720px thumbnails) in `public/work/<category>/`. The manifest is `src/data/photos.json`. Password- and email-gated client galleries were not downloaded.

To re-process a fresh export:

```bash
node scripts/process-images.mjs <folder-of-jpgs> <manifest.json>
```

Photos David uploads in the admin get the same treatment on the server (1600px WebP plus a 720px thumbnail, with sharp) and are stored in Vercel Blob. The browser shrinks each photo to 2400px first so it fits Vercel's 4.5 MB request limit.

## Where to edit content

- **Admin → Photos** — uploads, hiding, moving between portfolios, and quick picks for featured photos and the slideshow.
- **Admin → Website** — each portfolio's featured photos and their order, the landing page slideshow, mission photos. Stored in the `site_content` setting; defaults are in `src/lib/content.ts`.
- `src/data/categories.ts` — category order, titles, intros, bullets, process steps, FAQs and default cover photos (by photo ID prefix)
- `src/data/mission.ts` — mission places, their copy and the photos of each place
- `src/components/site/signature-strokes.ts` with `public/logo-letters.png` and `public/logo-underline.png` — the landing page writes the signature on by revealing these two layers of the logo along its traced pen strokes. They were traced from `public/logo.png`, so if the logo ever changes they need tracing again (until then the hero keeps writing the old one).
- `src/lib/site.ts` — name, email, Instagram and stats, plus the default HoneyBook and Zenfolio links (the live ones are in Admin → Settings)
