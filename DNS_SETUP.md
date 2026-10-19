# Email DNS setup — davidslaughter.net (Network Solutions)

The site sends bookings, estimates, invoices and receipts from **bookings@davidslaughter.net** through Resend.
Resend can't deliver anything until these three records exist in davidslaughter.net's DNS.
The domain is registered and hosted at **Network Solutions**, so they're added there.

Adding them does **not** touch the current website or any existing email. They live on `send.` and `resend._domainkey.`, which aren't used today.

## Where to add them

1. Sign in at networksolutions.com with the account that owns davidslaughter.net.
2. Go to **My Domain Names** → **davidslaughter.net** → **Manage** → **Advanced Tools** → **Advanced DNS Records** (sometimes labelled *Manage DNS*).
3. Add each record below. In the **Host** field, enter only the part shown; Network Solutions adds `.davidslaughter.net` itself.

## Records

| # | Type | Host | Value | Priority | TTL |
|---|------|------|-------|----------|-----|
| 1 | **TXT** | `resend._domainkey` | `p=MIGfMA0GCSqGSIb3DQEBAQUAA4GNADCBiQKBgQDNuFamzyRuK+9Hwc1rE71rivUPc17YO7MofLLrFhkmI4gJqiGqx4GbuG1GbqjYSRtfCyCNmdOAzjMjm2G8HeCmPXTAVP11QyVeUsiGdkhrj2Asrjs3OXakfHlB8WMiFuwwY/951taIjWxOAIh9OyzZJvq8dZIbbMivUjh4onO/SQIDAQAB` | — | default |
| 2 | **MX** | `send` | `feedback-smtp.us-east-1.amazonses.com` | `10` | default |
| 3 | **TXT** | `send` | `v=spf1 include:amazonses.com ~all` | — | default |

**Recommended** (improves inbox placement at Gmail and Yahoo):

| Type | Host | Value |
|------|------|-------|
| TXT | `_dmarc` | `v=DMARC1; p=none;` |

Copy each value exactly, with no surrounding quotes unless the form adds them itself. Record 1 is long, so make sure all of it is pasted.

## After adding them

- Open the site admin → **Settings** → **Email**. The record table shows each record's status. Click **Check again**.
- Changes usually verify within 15–60 minutes and can take up to 24 hours.
- Until the domain verifies, emails still show up in **Admin → Emails → Outbox**, marked *failed*, and bookings are saved as normal.
- After it verifies, send a test (for example, re-send an auto-reply from a booking) to confirm delivery.

Client replies go to **davidslaughternet@live.com**, the reply-to address set in Admin → Settings.

## Later: moving the website itself to davidslaughter.net

The site currently runs at https://david-slaughter-photography.vercel.app, while davidslaughter.net still points to Zenfolio.
When you're ready to switch:

1. Add the domain in Vercel (Project → Settings → Domains).
2. Update the `A`/`CNAME` records Vercel shows, in the same Network Solutions screen.

Keep David's Zenfolio client galleries reachable at their zenfoliosite.com address, which the site already links to.
