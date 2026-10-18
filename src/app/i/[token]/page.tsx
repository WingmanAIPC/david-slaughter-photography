import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getBusiness, getInvoiceByToken, invoiceItems, paymentsFor, amountDue } from "@/lib/repo";
import { fulfillSession, payOptions, stripeEnabled } from "@/lib/stripe";
import { isAdmin } from "@/lib/auth";
import { money } from "@/lib/pricing";
import { fmtDate } from "@/lib/format";
import { site } from "@/lib/site";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Invoice", robots: { index: false, follow: false } };

export default async function InvoicePublicPage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ paid?: string; session_id?: string }>;
}) {
  const { token } = await params;
  const { paid, session_id } = await searchParams;
  let invoice = await getInvoiceByToken(token);
  if (!invoice) notFound();
  const admin = await isAdmin();
  if (invoice.status === "draft" && !admin) notFound();

  let justPaid = false;
  if (paid && session_id && stripeEnabled()) {
    try {
      await fulfillSession(session_id);
      justPaid = true;
      invoice = (await getInvoiceByToken(token))!;
    } catch (e) {
      console.error("[invoice] verify session failed", e);
    }
  }

  const [business, payments] = await Promise.all([getBusiness(), paymentsFor(invoice.id)]);
  const items = invoiceItems(invoice);
  const due = amountDue(invoice);
  const isQuote = invoice.kind === "quote";
  const options = !isQuote && invoice.status !== "void" ? payOptions(invoice) : [];
  const canPay = stripeEnabled() && options.length > 0;

  const statusLabel: Record<string, string> = { draft: "Draft", sent: "Awaiting payment", partial: "Partially paid", paid: "Paid in full", void: "Void" };

  return (
    <div className="min-h-screen bg-paper text-ink">
      <header className="container-x flex h-16 items-center justify-between border-b border-ink/10 md:h-20">
        <a href="/" className="label flex items-center gap-2 !tracking-[0.3em]">
          <span className="h-1.5 w-1.5 rounded-full bg-accent" /> David Slaughter
        </a>
        <span className="label text-mute-2">{isQuote ? "Quote" : "Invoice"} {invoice.number}</span>
      </header>

      <main className="container-x mx-auto max-w-5xl py-10 md:py-16">
        {admin && invoice.status === "draft" && (
          <p className="mb-6 rounded-xl bg-amber-100 px-4 py-3 text-sm text-amber-900">Preview — this invoice is still a draft and isn’t visible to the client yet.</p>
        )}
        {justPaid && (
          <div className="mb-8 rounded-2xl bg-emerald-600 p-6 text-white">
            <p className="label opacity-80">Payment received</p>
            <p className="mt-2 text-2xl font-medium tracking-[-0.02em]">Thank you, {invoice.client_name.split(" ")[0]}! A receipt is on its way to your inbox.</p>
          </div>
        )}

        <div className="grid gap-8 md:grid-cols-[1fr_320px]">
          <section className="rounded-2xl bg-white p-6 shadow-[0_1px_0_rgba(0,0,0,.04),0_30px_60px_-30px_rgba(0,0,0,.15)] md:p-10">
            <div className="flex flex-wrap items-start justify-between gap-6">
              <div>
                <p className="label text-mute-2">{isQuote ? "Quote" : "Invoice"}</p>
                <h1 className="mt-2 text-4xl font-medium tracking-[-0.035em] md:text-5xl">{invoice.number}</h1>
              </div>
              <span
                className={`label rounded-full px-3 py-1.5 ${
                  invoice.status === "paid" ? "bg-emerald-100 text-emerald-800" : invoice.status === "void" ? "bg-neutral-200 text-neutral-600" : "bg-[#e9ebff] text-accent"
                }`}
              >
                {isQuote ? "Quote" : statusLabel[invoice.status]}
              </span>
            </div>

            <div className="mt-10 grid gap-6 text-sm sm:grid-cols-3">
              <div>
                <p className="label mb-2 text-mute-2">Billed to</p>
                <p className="font-medium">{invoice.client_name}</p>
                {invoice.client_org && <p>{invoice.client_org}</p>}
                <p className="text-mute-2">{invoice.client_email}</p>
              </div>
              <div>
                <p className="label mb-2 text-mute-2">Issued</p>
                <p>{fmtDate(invoice.issue_date, "MMMM d, yyyy")}</p>
              </div>
              <div>
                <p className="label mb-2 text-mute-2">{isQuote ? "Valid until" : "Due"}</p>
                <p>{invoice.due_date ? fmtDate(invoice.due_date, "MMMM d, yyyy") : "On receipt"}</p>
              </div>
            </div>

            <table className="mt-10 w-full text-sm">
              <thead>
                <tr className="border-b border-ink text-left">
                  <th className="label pb-3 font-medium">Description</th>
                  <th className="label hidden pb-3 text-right font-medium sm:table-cell">Qty</th>
                  <th className="label hidden pb-3 text-right font-medium sm:table-cell">Rate</th>
                  <th className="label pb-3 text-right font-medium">Amount</th>
                </tr>
              </thead>
              <tbody>
                {items.map((i, n) => (
                  <tr key={n} className="border-b border-ink/10">
                    <td className="py-4 pr-4">
                      {i.description}
                      <span className="block text-xs text-mute-2 sm:hidden">
                        {i.quantity} × {money(i.unitPrice, { cents: true })}
                      </span>
                    </td>
                    <td className="hidden py-4 text-right tabular-nums sm:table-cell">{i.quantity}</td>
                    <td className="hidden py-4 text-right tabular-nums sm:table-cell">{money(i.unitPrice, { cents: true })}</td>
                    <td className="py-4 text-right tabular-nums">{money(i.amount, { cents: true })}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <dl className="ml-auto mt-6 max-w-xs space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-mute-2">Subtotal</dt>
                <dd className="tabular-nums">{money(invoice.subtotal, { cents: true })}</dd>
              </div>
              {invoice.discount > 0 && (
                <div className="flex justify-between">
                  <dt className="text-mute-2">Discount</dt>
                  <dd className="tabular-nums">−{money(invoice.discount, { cents: true })}</dd>
                </div>
              )}
              {invoice.tax > 0 && (
                <div className="flex justify-between">
                  <dt className="text-mute-2">Tax ({invoice.tax_rate}%)</dt>
                  <dd className="tabular-nums">{money(invoice.tax, { cents: true })}</dd>
                </div>
              )}
              <div className="flex justify-between border-t border-ink pt-3 text-base font-medium">
                <dt>Total</dt>
                <dd className="tabular-nums">{money(invoice.total, { cents: true })}</dd>
              </div>
              {payments.map((p) => (
                <div key={p.id} className="flex justify-between text-mute-2">
                  <dt>
                    Paid {fmtDate(p.created_at, "MMM d")} · {p.method}
                  </dt>
                  <dd className="tabular-nums">−{money(p.amount, { cents: true })}</dd>
                </div>
              ))}
              {!isQuote && (
                <div className="flex justify-between border-t border-ink/15 pt-3 text-base font-medium">
                  <dt>Balance due</dt>
                  <dd className="tabular-nums">{money(due, { cents: true })}</dd>
                </div>
              )}
            </dl>

            {invoice.notes && (
              <div className="mt-10 border-t border-ink/10 pt-6">
                <p className="label mb-2 text-mute-2">Notes</p>
                <p className="whitespace-pre-line text-sm leading-relaxed text-ink/80">{invoice.notes}</p>
              </div>
            )}
          </section>

          <aside className="space-y-4 md:sticky md:top-8 md:self-start">
            <div className="rounded-2xl bg-ink p-6 text-bone">
              <p className="label text-bone/60">{isQuote ? "Quote total" : due > 0 ? "Amount due" : "Paid in full"}</p>
              <p className="mt-2 text-5xl font-medium tracking-[-0.04em] tabular-nums">{money(isQuote ? invoice.total : due, { cents: true })}</p>
              {invoice.due_date && due > 0 && !isQuote && <p className="mt-1 text-sm text-bone/60">Due {fmtDate(invoice.due_date, "MMMM d")}</p>}

              {canPay && (
                <div className="mt-6 space-y-2">
                  {options.map((o) => (
                    <form key={o.key} action={`/api/invoices/${invoice.token}/checkout`} method="post">
                      <input type="hidden" name="option" value={o.key} />
                      <button
                        className={`label w-full rounded-full px-5 py-4 transition-colors ${
                          o.key === "deposit" ? "bg-bone text-ink hover:bg-accent hover:text-white" : options.length > 1 ? "border border-bone/30 hover:border-bone" : "bg-bone text-ink hover:bg-accent hover:text-white"
                        }`}
                      >
                        {o.label} · {money(o.amount, { cents: true })}
                      </button>
                    </form>
                  ))}
                  <p className="pt-2 text-center text-xs text-bone/50">Secure card payment by Stripe</p>
                </div>
              )}
              {!canPay && due > 0 && !isQuote && invoice.status !== "void" && (
                <p className="mt-6 text-sm leading-relaxed text-bone/70">
                  To pay by check or bank transfer, reply to your invoice email or write to{" "}
                  <a href={`mailto:${business.email}`} className="underline">
                    {business.email}
                  </a>
                  .
                </p>
              )}
              {isQuote && (
                <a href={site.honeybook} target="_blank" rel="noopener noreferrer" className="label mt-6 block rounded-full bg-bone px-5 py-4 text-center text-ink hover:bg-accent hover:text-white">
                  Book this date ↗
                </a>
              )}
            </div>

            <a
              href={`/api/invoices/${invoice.token}/pdf`}
              className="label flex items-center justify-between rounded-2xl border border-ink/15 bg-white px-6 py-5 transition-colors hover:border-ink"
            >
              Download PDF <span>↓</span>
            </a>
            <p className="px-2 text-xs leading-relaxed text-mute-2">
              Questions? <a className="underline" href={`mailto:${business.email}`}>{business.email}</a>
              <br />
              {business.name} · {business.address}
            </p>
          </aside>
        </div>
      </main>
    </div>
  );
}
