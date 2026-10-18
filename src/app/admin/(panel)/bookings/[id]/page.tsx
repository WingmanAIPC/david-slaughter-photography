import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge, Card, Empty, PageHeader } from "@/components/admin/ui";
import { BookingFields } from "@/components/admin/booking-fields";
import { ConfirmButton, SubmitButton } from "@/components/admin/confirm-button";
import { BOOKING_STATUSES, getBooking, getPricing, invoicesForBooking, listEmails, listTemplates } from "@/lib/repo";
import { money, type Estimate } from "@/lib/pricing";
import { ago, audienceLabels, fmtDate } from "@/lib/format";
import {
  createInvoiceFromBookingAction,
  deleteBookingAction,
  sendBookingEmailAction,
  setBookingStatusAction,
  updateBookingAction,
} from "../../../actions";

export const metadata = { title: "Booking" };

export default async function BookingDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const b = await getBooking(id);
  if (!b) notFound();
  const [pricing, invoices, emails, templates] = await Promise.all([getPricing(), invoicesForBooking(id), listEmails({ bookingId: id }), listTemplates()]);
  const est = b.estimate_json ? (JSON.parse(b.estimate_json) as Estimate) : null;
  const svc = pricing.services.find((s) => s.key === b.service);
  const clientTemplates = templates.filter((t) => !["inquiry_admin_alert", "invoice_sent", "invoice_reminder", "payment_receipt"].includes(t.key));

  return (
    <>
      <div className="mb-3 text-sm">
        <Link href="/admin/bookings" className="text-mute-2 hover:text-ink">
          ← Bookings
        </Link>
      </div>
      <PageHeader
        title={b.name}
        sub={
          <>
            {svc?.label ?? "General inquiry"} · received {ago(b.created_at)} via {b.source ?? "form"}
          </>
        }
        actions={
          <>
            <form action={createInvoiceFromBookingAction.bind(null, b.id, "quote")}>
              <SubmitButton className="btn btn-ghost">Create quote</SubmitButton>
            </form>
            <form action={createInvoiceFromBookingAction.bind(null, b.id, "invoice")}>
              <SubmitButton className="btn btn-dark">Create invoice</SubmitButton>
            </form>
          </>
        }
      />

      {/* pipeline */}
      <div className="mb-6 flex flex-wrap items-center gap-1.5 rounded-2xl border border-[#e2ded6] bg-white p-2">
        {BOOKING_STATUSES.map((s, n) => {
          const active = b.status === s;
          return (
            <form key={s} action={setBookingStatusAction.bind(null, b.id, s)}>
              <button
                className={`flex items-center gap-2 rounded-full px-3.5 py-1.5 text-[13px] font-medium capitalize transition-colors ${
                  active ? "bg-ink text-white" : "text-mute-2 hover:bg-paper hover:text-ink"
                }`}
              >
                <span className="tabular-nums opacity-50">{n + 1}</span> {s}
              </button>
            </form>
          );
        })}
        <span className="ml-auto hidden px-2 text-[12px] text-mute-2 md:inline">Marking “booked” emails the client a confirmation.</span>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <div className="space-y-6">
          <form action={updateBookingAction.bind(null, b.id)}>
            <Card title="Details" action={<SubmitButton pendingText="Saving…">Save changes</SubmitButton>}>
              <BookingFields pricing={pricing} d={b} withNotes />
            </Card>
          </form>

          {b.message && (
            <Card title="Their message">
              <p className="whitespace-pre-line leading-relaxed">{b.message}</p>
            </Card>
          )}

          <Card title="Email history">
            {emails.length === 0 ? (
              <Empty>No emails yet.</Empty>
            ) : (
              <ul className="divide-y divide-[#eeebe5] text-sm">
                {emails.map((e) => (
                  <li key={e.id}>
                    <Link href={`/admin/emails/log/${e.id}`} className="flex items-center justify-between gap-3 py-2.5 hover:opacity-80">
                      <span className="min-w-0 truncate">
                        <span className="font-medium">{e.subject}</span>
                        <span className="text-mute-2"> → {e.to_email}</span>
                        {e.attachments && <span className="text-mute-2"> · 📎</span>}
                      </span>
                      <span className="flex shrink-0 items-center gap-2 text-mute-2">
                        {ago(e.created_at)} <Badge status={e.status} />
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <div className="space-y-6">
          <Card title="Client">
            <div className="space-y-1.5 text-sm">
              <p className="flex items-center justify-between gap-3">
                <span className="text-mute-2">Status</span> <Badge status={b.status} />
              </p>
              <p className="flex justify-between gap-3">
                <span className="text-mute-2">Email</span>
                <a href={`mailto:${b.email}`} className="truncate underline">
                  {b.email}
                </a>
              </p>
              {b.phone && (
                <p className="flex justify-between gap-3">
                  <span className="text-mute-2">Phone</span>
                  <a href={`tel:${b.phone}`} className="underline">
                    {b.phone}
                  </a>
                </p>
              )}
              {b.audience && (
                <p className="flex justify-between gap-3">
                  <span className="text-mute-2">Type</span> {audienceLabels[b.audience] ?? b.audience}
                </p>
              )}
              <p className="flex justify-between gap-3">
                <span className="text-mute-2">Date</span> {b.event_date ? fmtDate(b.event_date) : "—"}
              </p>
            </div>
          </Card>

          <Card title="Estimate">
            {est ? (
              <>
                <ul className="space-y-1.5 text-sm">
                  {est.items.map((i) => (
                    <li key={i.description} className="flex justify-between gap-3">
                      <span>{i.description}</span>
                      <span className="tabular-nums">{money(i.amount)}</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-3 flex justify-between border-t border-[#eeebe5] pt-3 font-medium">
                  <span>Total</span>
                  <span className="tabular-nums">{money(est.total)}</span>
                </p>
                {est.customTravel && <p className="mt-2 text-[13px] text-amber-700">Destination travel still needs a quote.</p>}
              </>
            ) : (
              <p className="text-sm text-mute-2">No estimate attached. Create a quote to send one.</p>
            )}
          </Card>

          <Card title="Send an email">
            <form action={sendBookingEmailAction.bind(null, b.id)} className="flex gap-2">
              <select name="template" className="field" defaultValue="inquiry_autoreply">
                {clientTemplates.map((t) => (
                  <option key={t.key} value={t.key}>
                    {t.name}
                  </option>
                ))}
              </select>
              <SubmitButton pendingText="Sending…">Send</SubmitButton>
            </form>
            <p className="mt-2 text-[12px] text-mute-2">
              Uses your saved templates. <Link href="/admin/emails" className="underline">Edit templates</Link>
            </p>
          </Card>

          <Card title="Invoices & quotes">
            {invoices.length === 0 ? (
              <p className="text-sm text-mute-2">None yet.</p>
            ) : (
              <ul className="divide-y divide-[#eeebe5] text-sm">
                {invoices.map((i) => (
                  <li key={i.id}>
                    <Link href={`/admin/invoices/${i.id}`} className="flex items-center justify-between gap-3 py-2.5 hover:opacity-80">
                      <span>
                        {i.kind === "quote" ? "Quote" : "Invoice"} {i.number}
                      </span>
                      <span className="flex items-center gap-2">
                        <span className="tabular-nums">{money(i.total)}</span>
                        <Badge status={i.status} />
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <form action={deleteBookingAction.bind(null, b.id)} className="text-right">
            <ConfirmButton message={`Delete ${b.name}'s booking? This can’t be undone.`}>Delete booking</ConfirmButton>
          </form>
        </div>
      </div>
    </>
  );
}
