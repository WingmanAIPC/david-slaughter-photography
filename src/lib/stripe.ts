import "server-only";
import Stripe from "stripe";
import { amountDue, getInvoice, getSetting, recordPayment, setSetting, type Invoice } from "./repo";
import { onPayment } from "./automations";
import { siteUrl } from "./site";

let client: Stripe | null = null;

export function stripeEnabled() {
  return !!process.env.STRIPE_SECRET_KEY;
}

export function stripe() {
  if (!process.env.STRIPE_SECRET_KEY) throw new Error("STRIPE_SECRET_KEY is not set");
  client ??= new Stripe(process.env.STRIPE_SECRET_KEY);
  return client;
}

type WebhookSetting = { id: string; url: string; secret: string } | null;
const WEBHOOK_EVENTS: Stripe.WebhookEndpointCreateParams.EnabledEvent[] = ["checkout.session.completed", "checkout.session.async_payment_succeeded"];

/** Signing secret: env var if set, otherwise the one saved by connectWebhook() */
export async function webhookSecret() {
  if (process.env.STRIPE_WEBHOOK_SECRET) return process.env.STRIPE_WEBHOOK_SECRET;
  const saved = await getSetting<{ secret?: string }>("stripe_webhook", {});
  return saved.secret || null;
}

export async function webhookStatus() {
  if (process.env.STRIPE_WEBHOOK_SECRET) return { connected: true, url: siteUrl("/api/stripe/webhook"), source: "env" as const };
  const saved = await getSetting<{ url?: string; secret?: string }>("stripe_webhook", {});
  return { connected: !!saved.secret, url: saved.url ?? siteUrl("/api/stripe/webhook"), source: "admin" as const };
}

/** Registers this site's webhook endpoint with Stripe and stores its signing secret. */
export async function connectWebhook() {
  const url = siteUrl("/api/stripe/webhook");
  const saved = await getSetting<WebhookSetting>("stripe_webhook", null);
  if (saved?.secret && saved.url === url) return saved;
  if (saved?.id) await stripe().webhookEndpoints.del(saved.id).catch(() => {});
  const endpoint = await stripe().webhookEndpoints.create({
    url,
    enabled_events: WEBHOOK_EVENTS,
    description: "David Slaughter Photography — invoice payments",
  });
  const next = { id: endpoint.id, url, secret: endpoint.secret! };
  await setSetting("stripe_webhook", next);
  return next;
}

/** What the client can pay right now: the deposit (if none paid yet) or the full balance */
export function payOptions(inv: Invoice) {
  const due = amountDue(inv);
  const options: { key: "deposit" | "balance"; label: string; amount: number }[] = [];
  if (inv.deposit_percent > 0 && inv.amount_paid === 0) {
    const deposit = Math.round((inv.total * inv.deposit_percent) / 100);
    if (deposit > 0 && deposit < due) options.push({ key: "deposit", label: `Pay ${inv.deposit_percent}% deposit`, amount: deposit });
  }
  if (due > 0) options.push({ key: "balance", label: inv.amount_paid > 0 ? "Pay remaining balance" : "Pay in full", amount: due });
  return options;
}

export async function createCheckout(inv: Invoice, option: "deposit" | "balance") {
  const opt = payOptions(inv).find((o) => o.key === option);
  if (!opt) throw new Error("Nothing to pay");
  // make sure Stripe knows where to confirm payments (no-op once registered for this URL)
  if (!process.env.STRIPE_WEBHOOK_SECRET && siteUrl().startsWith("https://")) {
    await connectWebhook().catch((e) => console.error("[stripe] webhook auto-connect failed", e));
  }
  const session = await stripe().checkout.sessions.create({
    mode: "payment",
    customer_email: inv.client_email,
    client_reference_id: inv.id,
    metadata: { invoice_id: inv.id, option },
    payment_intent_data: { metadata: { invoice_id: inv.id, invoice_number: inv.number } },
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: "usd",
          unit_amount: opt.amount,
          product_data: {
            name: `${inv.number} — ${option === "deposit" ? "Deposit" : "Payment"}`,
            description: `David Slaughter Photography · ${inv.client_org || inv.client_name}`,
          },
        },
      },
    ],
    success_url: siteUrl(`/i/${inv.token}?paid=1&session_id={CHECKOUT_SESSION_ID}`),
    cancel_url: siteUrl(`/i/${inv.token}`),
  });
  return session.url!;
}

/** Idempotently records a completed Checkout Session against its invoice. */
export async function fulfillSession(sessionId: string) {
  const session = await stripe().checkout.sessions.retrieve(sessionId);
  if (session.payment_status !== "paid") return null;
  const invoiceId = session.metadata?.invoice_id || session.client_reference_id;
  if (!invoiceId) return null;
  const payment = await recordPayment(invoiceId, session.amount_total ?? 0, "stripe", session.id);
  if (payment) {
    const inv = await getInvoice(invoiceId);
    if (inv) await onPayment(inv, payment);
  }
  return payment;
}
