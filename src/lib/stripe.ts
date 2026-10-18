import "server-only";
import Stripe from "stripe";
import { amountDue, getInvoice, recordPayment, type Invoice } from "./repo";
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
