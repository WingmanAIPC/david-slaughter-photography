# David Slaughter Photography

Portfolio site + client studio for davidslaughter.net. Next.js 15, Tailwind 4, Motion, Lenis, libSQL, Stripe and React-PDF.

## What's in it

**Public site**

| Page | What it does |
| --- | --- |
| `/` | Preloader, signature logo over a hero slideshow David picks, "Photographed experiences" category index, companies & schools, client gallery access, about teaser with behind-the-scenes marquee, testimonials |
| `/work` | Portfolio index — hover a category to swap the preview |
| `/work/sports` | Draggable floating photo canvas (auto-drifts on phones), David's picks start mid-canvas; process, FAQ, full portfolio |
| `/work/[category]` | Hero, intro, process/FAQ where relevant, masonry portfolio with filters, lightbox and progressive loading |
| `/about` | Bio, stats, 40+ behind-the-scenes photos, mission work with photos of each place |
| `/i/[token]` | Private invoice link — view, download PDF, pay deposit or balance with Stripe |

There's no public pricing, estimator or booking form. Every "Get in touch" button goes to HoneyBook, and "Client gallery access" goes to Zenfolio. `/book` and `/estimate` redirect to HoneyBook, and `/explore` and `/work/projects` redirect to `/work`.

**Admin (`/admin`)**

- **Dashboard** — new requests, upcoming shoots, outstanding and recent payments, latest emails
- **Website** — what the public site shows, live on save:
  - the landing page slideshow (up to 10 photos)
  - the photos shown first in each portfolio (the first is its cover, and it also appears on the home page board and in the menu)
  - the photos under each mission place on the About page
  - the companies & schools lists
- **Bookings** — filled by hand now that inquiries come through HoneyBook: a pipeline (new → contacted → quoted → booked → completed / declined), details, private notes, estimate, email history and one-click "send email"
- **Calendar** — month view of shoots, holds and blocked days. Blocked days are greyed out on the public date picker. A private iCal feed syncs to Google or Apple Calendar.
- **Invoices & quotes** — create one from a booking's estimate or from scratch. Each has a copyable client link, a PDF, a deposit %, and payments recorded manually or through Stripe.
- **Emails & automations** — nine editable templates with on/off toggles, delays and brochure attachments, plus a live preview and an outbox:
  - auto-reply with brochure (sent when you add a booking and tick the box)
  - new-inquiry alert (no longer fires: inquiries come through HoneyBook)
  - 3-day follow-up
  - booking confirmation
  - shoot reminder
  - invoice sent
  - invoice reminder
  - payment receipt
  - thank-you
- **Pricing** — edit packages, add-ons, travel zones, deposit and tax. Changes flow into the brochure and the invoice line-item picker. Prices aren't shown on the public site, and `/brochure.pdf` only opens for a signed-in admin.
- **Settings** — business details, the HoneyBook and Zenfolio links used across the site, and connection status for email, Stripe, the database and cron

> The starting prices are placeholders. Set real prices in **Admin → Pricing** before sending quotes.

## Run it locally

```bash
npm install
cp .env.example .env.local   # then set ADMIN_PASSWORD and SESSION_SECRET
npm run dev                  # http://localhost:3000, admin at /admin
```

Locally, a SQLite database (`data/studio.db`) is created and seeded on first request. Delete the file to start fresh.

Without an email provider, emails are saved to the admin **Outbox** as "simulated" so you can preview them. Without Stripe, invoices still work but the Pay buttons are hidden.

## Live deployment

**URL:** https://david-slaughter-photography.vercel.app. Vercel project `david-slaughter-photography`, team JAKEO's projects.

Every push to `main` on GitHub (`WingmanAIPC/david-slaughter-photography`, private) deploys automatically. Services come from the Vercel Marketplace, which sets their environment variables for you:

| Service | Vercel resource | Env vars it provides |
| --- | --- | --- |
| Turso (database, free Starter) | `database-aero-clock` | `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN` |
| Resend (email) | `david-slaughter-email` | `RESEND_API_KEY`, `RESEND_EMAIL_DOMAIN` |
| Stripe (sandbox / test mode) | `david-slaughter-payments` | `STRIPE_SECRET_KEY`, `STRIPE_PUBLISHABLE_KEY` |

These are set by hand, Production only:
- `ADMIN_PASSWORD`: visible in Vercel → Settings → Environment Variables.
- `SESSION_SECRET` and `CRON_SECRET`: random secrets.

**Before launch:**

1. **Email DNS.** Add the three records in [DNS_SETUP.md](DNS_SETUP.md) at Network Solutions, then click *Check again* in Admin → Settings.
2. **Real payments.** Claim the Stripe sandbox into David's Stripe account to go live:

   ```bash
   vercel integration resource claim david-slaughter-payments
   ```

   Alternatively, swap `STRIPE_SECRET_KEY` for a live key. The webhook registers itself on the first checkout.
3. **Prices.** Set real prices in Admin → Pricing. The defaults are placeholders.
4. **Companies & schools.** The list in Admin → Website is a starter built from names in David's photo files. David needs to confirm or replace it.
5. **Client galleries, before the domain moves.** The Zenfolio link currently redirects to `davidslaughter.net/find-your-event`, because davidslaughter.net is Zenfolio's custom domain. Once that domain points at Vercel, that redirect lands on this site instead of the gallery sign-in. Before switching DNS, move Zenfolio to a subdomain such as `galleries.davidslaughter.net`, or remove its custom domain, then update the link in Admin → Settings and test a client sign-in.
6. **Domain.** Point davidslaughter.net at Vercel when ready (see DNS_SETUP.md).

Other providers also work: any SMTP inbox (`SMTP_HOST` / `SMTP_USER` / `SMTP_PASS`) or Postgres/Supabase (`DATABASE_URL=postgres://…`, using the transaction pooler).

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
- `src/lib/seed.ts` — default email templates (after first run, edit them in the admin instead)
