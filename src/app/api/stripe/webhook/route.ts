import { NextResponse } from "next/server";
import { fulfillSession, stripe, stripeEnabled, webhookSecret } from "@/lib/stripe";

export const runtime = "nodejs";

// Registered automatically from Admin → Settings ("Connect Stripe webhook"), or set
// STRIPE_WEBHOOK_SECRET yourself. Listens for `checkout.session.completed`.
export async function POST(req: Request) {
  const secret = stripeEnabled() ? await webhookSecret() : null;
  if (!secret) return NextResponse.json({ error: "Stripe webhook not configured" }, { status: 503 });
  const sig = req.headers.get("stripe-signature");
  const body = await req.text();
  let event;
  try {
    event = stripe().webhooks.constructEvent(body, sig ?? "", secret);
  } catch (e) {
    return NextResponse.json({ error: `Invalid signature: ${(e as Error).message}` }, { status: 400 });
  }
  if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
    await fulfillSession(event.data.object.id);
  }
  return NextResponse.json({ received: true });
}
