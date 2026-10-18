import { NextResponse } from "next/server";
import { getInvoiceByToken } from "@/lib/repo";
import { createCheckout, stripeEnabled } from "@/lib/stripe";

export const runtime = "nodejs";

export async function POST(req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const invoice = await getInvoiceByToken(token);
  if (!invoice || invoice.kind !== "invoice" || invoice.status === "void" || invoice.status === "draft") {
    return NextResponse.json({ error: "This invoice can’t be paid online." }, { status: 404 });
  }
  if (!stripeEnabled()) return NextResponse.json({ error: "Online payments aren’t set up yet." }, { status: 503 });
  const form = await req.formData().catch(() => null);
  const option = form?.get("option") === "deposit" ? "deposit" : "balance";
  try {
    const url = await createCheckout(invoice, option);
    return NextResponse.redirect(url, 303);
  } catch (e) {
    console.error("[stripe] checkout failed", e);
    return NextResponse.json({ error: "Couldn’t start checkout. Please try again." }, { status: 500 });
  }
}
