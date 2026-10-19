# David Slaughter Photography

Portfolio site + booking studio for davidslaughter.net. Next.js 15, Tailwind 4, Motion, Lenis, libSQL, Stripe and React-PDF.

## What's in it

**Public site**

| Page | What it does |
| --- | --- |
| `/` | Preloader, cinematic hero slideshow, scroll-lit approach statement, hover-to-reveal category index, pinned horizontal "Selected work", audience switcher (athletic directors · couples · parents · agencies), about teaser with behind-the-scenes marquee, testimonials, booking CTA |
| `/work` | Category index — hover a category to swap the preview |
| `/work/sports` | Draggable floating photo canvas (auto-drifts on phones), process, FAQ, full gallery |
| `/work/[category]` | Hero, intro, process/FAQ where relevant, masonry gallery with filters, lightbox and progressive loading |
| `/about` | Bio, stats, 40+ behind-the-scenes photos, mission work, projects & press |
| `/estimate` | Instant quote estimator — live total, availability-aware date picker, emails the estimate + brochure |
| `/book` | HoneyBook booking link, estimator, and an inquiry form |
| `/i/[token]` | Private invoice link — view, download PDF, pay deposit or balance with Stripe |
| `/brochure.pdf` | Auto-generated brochure built from current pricing |

**Admin (`/admin`)**

- **Dashboard** — new requests, upcoming shoots, outstanding and recent payments, latest emails
- **Bookings** — a pipeline (new → contacted → quoted → booked → completed / declined), details, private notes, estimate, email history and one-click "send email"
- **Calendar** — month view of shoots, holds and blocked days. Blocked days are greyed out on the public date picker. A private iCal feed syncs to Google or Apple Calendar.
- **Invoices & quotes** — create one from a booking's estimate or from scratch. Each has a copyable client link, a PDF, a deposit %, and payments recorded manually or through Stripe.
- **Emails & automations** — nine editable templates with on/off toggles, delays and brochure attachments, plus a live preview and an outbox:
  - auto-reply with brochure
  - new-inquiry alert
  - 3-day follow-up
  - booking confirmation
  - shoot reminder
  - invoice sent
  - invoice reminder
  - payment receipt
  - thank-you
- **Pricing & estimator** — edit packages, add-ons, travel zones, deposit and tax. Changes flow into the estimator, the brochure and the invoice line-item picker.
- **Settings** — business details plus connection status for email, Stripe, the database and cron

> The starting prices are placeholders. Set real prices in **Admin → Pricing** before launch.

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
4. **Domain.** Point davidslaughter.net at Vercel when ready (see DNS_SETUP.md).

Other providers also work: any SMTP inbox (`SMTP_HOST` / `SMTP_USER` / `SMTP_PASS`) or Postgres/Supabase (`DATABASE_URL=postgres://…`, using the transaction pooler).

## Images

All 2,046 images were pulled from davidslaughter.net's public pages and galleries. They are converted to WebP (1600px full size plus 720px thumbnails) in `public/work/<category>/`. The manifest is `src/data/photos.json`. Password- and email-gated client galleries were not downloaded.

To re-process a fresh export:

```bash
node scripts/process-images.mjs <folder-of-jpgs> <manifest.json>
```

At about 400 MB, the images are fine for Vercel, but a CDN (Vercel Blob or Cloudinary) is worth considering as the library grows.

## Where to edit content

- `src/data/categories.ts` — category titles, intros, bullets, process steps, FAQs and cover photos (by photo ID prefix)
- `src/lib/site.ts` — name, email, Instagram, HoneyBook link and stats
- `src/lib/seed.ts` — default email templates (after first run, edit them in the admin instead)
