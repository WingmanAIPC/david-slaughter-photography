import { NextResponse } from "next/server";
import { fulfillSession, stripe, stripeEnabled } from "@/lib/stripe";

export const runtime = "nodejs";

// Point a Stripe webhook at /api/stripe/webhook for the `checkout.session.completed` event.
export async function POST(req: Request) {
  if (!stripeEnabled() || !process.env.STRIPE_WEBHOOK_SECRET) {
    return NextResponse.json({ error: "Stripe webhook not configured" }, { status: 503 });
  }
  const sig = req.headers.get("stripe-signature");
  const body = await req.text();
  let event;
  try {
    event = stripe().webhooks.constructEvent(body, sig ?? "", process.env.STRIPE_WEBHOOK_SECRET);
  } catch (e) {
    return NextResponse.json({ error: `Invalid signature: ${(e as Error).message}` }, { status: 400 });
  }
  if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
    await fulfillSession(event.data.object.id);
  }
  return NextResponse.json({ received: true });
}
