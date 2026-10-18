import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge, Card, PageHeader } from "@/components/admin/ui";
import { InvoiceEditor } from "@/components/admin/invoice-editor";
import { ConfirmButton, CopyButton, SubmitButton } from "@/components/admin/confirm-button";
import { amountDue, getInvoice, getPricing, invoiceItems, listEmails, paymentsFor } from "@/lib/repo";
import { stripeEnabled } from "@/lib/stripe";
import { money } from "@/lib/pricing";
import { ago, fmtDate } from "@/lib/format";
import { siteUrl } from "@/lib/site";
import {
  deleteInvoiceAction,
  markInvoiceSentAction,
  recordPaymentAction,
  saveInvoiceAction,
  sendInvoiceAction,
  voidInvoiceAction,
} from "../../../actions";

export const metadata = { title: "Invoice" };

export default async function InvoiceDetail({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ sent?: string; saved?: string }> }) {
  const { id } = await params;
  const { sent, saved } = await searchParams;
  const inv = await getInvoice(id);
  if (!inv) notFound();
  const [pricing, payments, emails] = await Promise.all([getPricing(), paymentsFor(id), listEmails({ invoiceId: id })]);
  const link = siteUrl(`/i/${inv.token}`);
  const due = amountDue(inv);
  const isQuote = inv.kind === "quote";

  return (
    <>
      <div className="mb-3 text-sm">
        <Link href="/admin/invoices" className="text-mute-2 hover:text-ink">
          ← Invoices
        </Link>
        {inv.booking_id && (
          <Link href={`/admin/bookings/${inv.booking_id}`} className="ml-4 text-mute-2 hover:text-ink">
            View booking →
          </Link>
        )}
      </div>
      <PageHeader
        title={`${isQuote ? "Quote" : "Invoice"} ${inv.number}`}
        sub={
          <span className="flex items-center gap-2">
            <Badge status={inv.status} /> {inv.client_name} · {money(inv.total, { cents: true })}
            {inv.sent_at && <span>· sent {ago(inv.sent_at)}</span>}
          </span>
        }
        actions={
          <>
            <CopyButton text={link} label="Copy client link" />
            <a href={link} target="_blank" className="btn btn-ghost">
              Client view ↗
            </a>
            <a href={`/api/invoices/${inv.token}/pdf`} className="btn btn-ghost">
              PDF ↓
            </a>
            <form action={sendInvoiceAction.bind(null, inv.id)}>
              <SubmitButton className="btn btn-accent" pendingText="Sending…">
                {inv.sent_at ? "Email again" : "Email to client"}
              </SubmitButton>
            </form>
          </>
        }
      />

      {(sent || saved) && (
        <div className="mb-6 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          {sent ? `Emailed to ${inv.client_email}. The client can view, download and pay at the link.` : "Saved."}
        </div>
      )}
      {inv.status === "draft" && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <span>Draft — the client link won’t open until you send it or mark it as sent.</span>
          <form action={markInvoiceSentAction.bind(null, inv.id)}>
            <button className="font-medium underline">Mark as sent without emailing</button>
          </form>
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-[1fr_320px]">
        <InvoiceEditor
          pricing={pricing}
          action={saveInvoiceAction.bind(null, inv.id)}
          locked={inv.amount_paid > 0}
          draft={{
            kind: inv.kind,
            booking_id: inv.booking_id,
            client_name: inv.client_name,
            client_email: inv.client_email,
            client_org: inv.client_org,
            issue_date: inv.issue_date,
            due_date: inv.due_date,
            items: invoiceItems(inv),
            tax_rate: inv.tax_rate,
            discount: inv.discount,
            deposit_percent: inv.deposit_percent,
            notes: inv.notes,
          }}
        />

        <div className="space-y-6">
          {!isQuote && (
            <Card title="Payments">
              <p className="text-3xl font-medium tracking-[-0.03em] tabular-nums">{money(due, { cents: true })}</p>
              <p className="text-sm text-mute-2">balance due{inv.due_date ? ` · ${fmtDate(inv.due_date, "MMM d")}` : ""}</p>
              {payments.length > 0 && (
                <ul className="mt-4 space-y-1.5 border-t border-[#eeebe5] pt-3 text-sm">
                  {payments.map((p) => (
                    <li key={p.id} className="flex justify-between">
                      <span className="text-mute-2">
                        {fmtDate(p.created_at, "MMM d")} · {p.method}
                      </span>
                      <span className="tabular-nums">{money(p.amount, { cents: true })}</span>
                    </li>
                  ))}
                </ul>
              )}
              {due > 0 && inv.status !== "void" && (
                <form action={recordPaymentAction.bind(null, inv.id)} className="mt-4 space-y-2 border-t border-[#eeebe5] pt-4">
                  <p className="text-[12px] font-medium text-mute-2">Record a payment (cash, check, Venmo…)</p>
                  <div className="flex gap-2">
                    <input name="amount" type="number" step="0.01" min="0.01" defaultValue={(due / 100).toFixed(2)} className="field" />
                    <select name="method" className="field !w-28">
                      <option value="check">Check</option>
                      <option value="cash">Cash</option>
                      <option value="venmo">Venmo</option>
                      <option value="zelle">Zelle</option>
                      <option value="card">Card</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                  <label className="flex items-center gap-2 text-[13px]">
                    <input type="checkbox" name="receipt" defaultChecked className="accent-[#2f3dff]" /> Email a receipt
                  </label>
                  <SubmitButton className="btn btn-dark w-full">Record payment</SubmitButton>
                </form>
              )}
              <p className="mt-4 text-[12px] leading-relaxed text-mute-2">
                {stripeEnabled()
                  ? "Card payments through Stripe are recorded here automatically."
                  : "Add STRIPE_SECRET_KEY to let clients pay by card from their invoice link."}
              </p>
            </Card>
          )}

          <Card title="Emails">
            {emails.length === 0 ? (
              <p className="text-sm text-mute-2">Not emailed yet.</p>
            ) : (
              <ul className="space-y-2 text-sm">
                {emails.map((e) => (
                  <li key={e.id}>
                    <Link href={`/admin/emails/log/${e.id}`} className="flex items-center justify-between gap-2 hover:underline">
                      <span className="truncate">{e.subject}</span>
                      <Badge status={e.status} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <div className="flex justify-end gap-2">
            {inv.status !== "void" && (
              <form action={voidInvoiceAction.bind(null, inv.id)}>
                <ConfirmButton message="Void this invoice? The client will no longer be able to pay it." className="btn btn-ghost">
                  Void
                </ConfirmButton>
              </form>
            )}
            <form action={deleteInvoiceAction.bind(null, inv.id)}>
              <ConfirmButton message="Delete this invoice and its payment records permanently?">Delete</ConfirmButton>
            </form>
          </div>
        </div>
      </div>
    </>
  );
}
