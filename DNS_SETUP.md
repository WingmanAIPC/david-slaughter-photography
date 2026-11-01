# Moving davidslaughter.net to this site

The site runs at https://david-slaughter-photography.vercel.app. davidslaughter.net is registered at **Network Solutions** and currently points to Zenfolio.

## 1. Move the client galleries first

Zenfolio uses davidslaughter.net as its custom domain, so the client gallery link redirects to `davidslaughter.net/find-your-event`. If the domain moves first, clients land on this site instead of the gallery sign-in.

1. In Zenfolio, move the custom domain to a subdomain such as `galleries.davidslaughter.net`, or remove it.
2. Update the Zenfolio link in **Admin → Settings**.
3. Test a client sign-in from the site.

## 2. Point the domain at Vercel

1. Add davidslaughter.net in Vercel (Project → Settings → Domains).
2. Sign in at networksolutions.com with the account that owns the domain.
3. Go to **My Domain Names** → **davidslaughter.net** → **Manage** → **Advanced Tools** → **Advanced DNS Records** (sometimes labelled *Manage DNS*).
4. Update the `A` and `CNAME` records Vercel shows. Leave any `MX` or other mail records as they are.

## 3. Finish up

If `NEXT_PUBLIC_SITE_URL` is set in Vercel, change it to `https://davidslaughter.net`. Then redeploy, so that link previews use the real domain.
