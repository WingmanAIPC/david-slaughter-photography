import "server-only";
import { all } from "./db";
import { renderTemplate } from "./email";
import { calculateEstimate } from "./pricing";
import { getPricing, type Booking, type Invoice, type Payment } from "./repo";
import { addDaysISO, todayISO } from "./format";

/** Renders a template with the most recent real record, or sample data if there isn't one yet. */
export async function previewTemplate(key: string) {
  const pricing = await getPricing();
  const [latestBooking] = await all<Booking>("SELECT * FROM bookings ORDER BY created_at DESC LIMIT 1");
  const [latestInvoice] = await all<Invoice>("SELECT * FROM invoices WHERE status != 'draft' ORDER BY created_at DESC LIMIT 1");
  const now = new Date().toISOString();
  const est = calculateEstimate(pricing, { service: "weddings", package: "classic", addons: { "second-shooter": 1 } });
  const booking: Booking =
    latestBooking ??
    ({
      id: "sample",
      created_at: now,
      updated_at: now,
      status: "quoted",
      name: "Jordan Taylor",
      email: "jordan@example.com",
      phone: "(513) 555-0142",
      organization: null,
      audience: "couple",
      service: "weddings",
      package: "classic",
      event_date: addDaysISO(todayISO(), 120),
      start_time: "15:00",
      end_time: "22:00",
      location: "Cincinnati Art Museum",
      message: "We’d love coverage from getting ready through the sparkler exit!",
      estimate_json: JSON.stringify(est),
      estimate_total: est?.total ?? 0,
      source: "estimator",
      notes: null,
      last_contacted_at: null,
      followups_sent: 0,
    } satisfies Booking);
  const invoice: Invoice =
    latestInvoice ??
    ({
      id: "sample",
      token: "sample",
      number: "DS-2026-001",
      kind: "invoice",
      booking_id: null,
      client_name: booking.name,
      client_email: booking.email,
      client_org: null,
      issue_date: todayISO(),
      due_date: addDaysISO(todayISO(), 14),
      items_json: JSON.stringify(est?.items ?? []),
      tax_rate: 0,
      discount: 0,
      deposit_percent: 30,
      notes: null,
      status: "sent",
      subtotal: est?.total ?? 0,
      tax: 0,
      total: est?.total ?? 0,
      amount_paid: 0,
      sent_at: now,
      paid_at: null,
      reminders_sent: 0,
      created_at: now,
      updated_at: now,
    } satisfies Invoice);
  const payment: Payment = { id: "sample", invoice_id: invoice.id, amount: Math.round(invoice.total * 0.3), method: "stripe", reference: null, created_at: now };
  return renderTemplate(key, { booking, invoice, payment });
}
