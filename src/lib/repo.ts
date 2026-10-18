import "server-only";
import { all, one, run, now, uid, token } from "./db";
import { defaultPricing, type Estimate, type LineItem, type Pricing } from "./pricing";
import { defaultBusiness, type Business } from "./seed";

// ── Types ───────────────────────────────────────────────────────────

export const BOOKING_STATUSES = ["new", "contacted", "quoted", "booked", "completed", "declined"] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];

export type Booking = {
  id: string;
  created_at: string;
  updated_at: string;
  status: BookingStatus;
  name: string;
  email: string;
  phone: string | null;
  organization: string | null;
  audience: string | null;
  service: string | null;
  package: string | null;
  event_date: string | null;
  start_time: string | null;
  end_time: string | null;
  location: string | null;
  message: string | null;
  estimate_json: string | null;
  estimate_total: number | null;
  source: string | null;
  notes: string | null;
  last_contacted_at: string | null;
  followups_sent: number;
};

export const INVOICE_STATUSES = ["draft", "sent", "partial", "paid", "void"] as const;
export type InvoiceStatus = (typeof INVOICE_STATUSES)[number];

export type Invoice = {
  id: string;
  token: string;
  number: string;
  kind: "invoice" | "quote";
  booking_id: string | null;
  client_name: string;
  client_email: string;
  client_org: string | null;
  issue_date: string;
  due_date: string | null;
  items_json: string;
  tax_rate: number;
  discount: number;
  deposit_percent: number;
  notes: string | null;
  status: InvoiceStatus;
  subtotal: number;
  tax: number;
  total: number;
  amount_paid: number;
  sent_at: string | null;
  paid_at: string | null;
  reminders_sent: number;
  created_at: string;
  updated_at: string;
};

export type Payment = { id: string; invoice_id: string; amount: number; method: string; reference: string | null; created_at: string };

export type Block = { id: string; start_date: string; end_date: string; title: string; kind: string; notes: string | null; created_at: string };

export type Template = {
  key: string;
  name: string;
  description: string | null;
  trigger: string;
  subject: string;
  body: string;
  enabled: number;
  delay_days: number;
  attach_brochure: number;
  updated_at: string;
};

export type EmailLog = {
  id: string;
  created_at: string;
  to_email: string;
  subject: string;
  html: string;
  template_key: string | null;
  booking_id: string | null;
  invoice_id: string | null;
  status: "sent" | "simulated" | "failed";
  provider: string | null;
  error: string | null;
  attachments: string | null;
};

// ── Settings ────────────────────────────────────────────────────────

export async function getSetting<T>(key: string, fallback: T): Promise<T> {
  const row = await one<{ value: string }>("SELECT value FROM settings WHERE key = ?", [key]);
  if (!row) return fallback;
  try {
    return { ...fallback, ...JSON.parse(row.value) } as T;
  } catch {
    return fallback;
  }
}

export async function setSetting(key: string, value: unknown) {
  await run("INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value", [
    key,
    JSON.stringify(value),
  ]);
}

export const getPricing = () => getSetting<Pricing>("pricing", defaultPricing);
export const getBusiness = () => getSetting<Business>("business", defaultBusiness);

// ── Bookings ────────────────────────────────────────────────────────

export type NewBooking = {
  name: string;
  email: string;
  phone?: string | null;
  organization?: string | null;
  audience?: string | null;
  service?: string | null;
  package?: string | null;
  event_date?: string | null;
  start_time?: string | null;
  end_time?: string | null;
  location?: string | null;
  message?: string | null;
  estimate?: Estimate | null;
  source?: string;
  status?: BookingStatus;
};

export async function createBooking(b: NewBooking) {
  const id = uid("bk_");
  const t = now();
  await run(
    `INSERT INTO bookings (id, created_at, updated_at, status, name, email, phone, organization, audience, service, package,
      event_date, start_time, end_time, location, message, estimate_json, estimate_total, source)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      t,
      t,
      b.status ?? "new",
      b.name,
      b.email,
      b.phone ?? null,
      b.organization ?? null,
      b.audience ?? null,
      b.service ?? null,
      b.package ?? null,
      b.event_date ?? null,
      b.start_time ?? null,
      b.end_time ?? null,
      b.location ?? null,
      b.message ?? null,
      b.estimate ? JSON.stringify(b.estimate) : null,
      b.estimate?.total ?? null,
      b.source ?? "form",
    ]
  );
  return (await getBooking(id))!;
}

export const getBooking = (id: string) => one<Booking>("SELECT * FROM bookings WHERE id = ?", [id]);

export async function listBookings(opts: { status?: string; q?: string } = {}) {
  const where: string[] = [];
  const args: string[] = [];
  if (opts.status && opts.status !== "all") {
    where.push("status = ?");
    args.push(opts.status);
  }
  if (opts.q) {
    where.push("(LOWER(name) LIKE ? OR LOWER(email) LIKE ? OR LOWER(organization) LIKE ? OR LOWER(location) LIKE ?)");
    const like = `%${opts.q.toLowerCase()}%`;
    args.push(like, like, like, like);
  }
  return all<Booking>(
    `SELECT * FROM bookings ${where.length ? "WHERE " + where.join(" AND ") : ""} ORDER BY created_at DESC`,
    args
  );
}

export async function updateBooking(id: string, patch: Partial<Omit<Booking, "id" | "created_at">>) {
  const keys = Object.keys(patch) as (keyof typeof patch)[];
  if (!keys.length) return;
  const sets = keys.map((k) => `${String(k)} = ?`).join(", ");
  await run(`UPDATE bookings SET ${sets}, updated_at = ? WHERE id = ?`, [
    ...keys.map((k) => (patch[k] ?? null) as string | number | null),
    now(),
    id,
  ]);
}

export async function deleteBooking(id: string) {
  await run("DELETE FROM bookings WHERE id = ?", [id]);
}

export async function bookingCounts() {
  const rows = await all<{ status: string; n: number }>("SELECT status, COUNT(*) as n FROM bookings GROUP BY status");
  return Object.fromEntries(rows.map((r) => [r.status, Number(r.n)])) as Record<string, number>;
}

export function bookingsBetween(start: string, end: string) {
  return all<Booking>(
    "SELECT * FROM bookings WHERE event_date IS NOT NULL AND event_date >= ? AND event_date <= ? AND status NOT IN ('declined') ORDER BY event_date, start_time",
    [start, end]
  );
}

// ── Calendar blocks ─────────────────────────────────────────────────

export function blocksBetween(start: string, end: string) {
  return all<Block>("SELECT * FROM calendar_blocks WHERE end_date >= ? AND start_date <= ? ORDER BY start_date", [start, end]);
}

export async function createBlock(b: { start_date: string; end_date: string; title: string; kind: string; notes?: string }) {
  await run("INSERT INTO calendar_blocks (id, start_date, end_date, title, kind, notes, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)", [
    uid("blk_"),
    b.start_date,
    b.end_date < b.start_date ? b.start_date : b.end_date,
    b.title,
    b.kind,
    b.notes ?? null,
    now(),
  ]);
}

export const deleteBlock = (id: string) => run("DELETE FROM calendar_blocks WHERE id = ?", [id]);

/** Dates (YYYY-MM-DD) that are unavailable for new bookings, for the public date picker */
export async function unavailableDates(fromISO: string, toISO: string) {
  const booked = await all<{ event_date: string }>(
    "SELECT event_date FROM bookings WHERE status IN ('booked','completed') AND event_date >= ? AND event_date <= ?",
    [fromISO, toISO]
  );
  const blocks = await all<Block>("SELECT * FROM calendar_blocks WHERE kind = 'blocked' AND end_date >= ? AND start_date <= ?", [
    fromISO,
    toISO,
  ]);
  const set = new Set(booked.map((b) => b.event_date));
  for (const b of blocks) {
    const d = new Date(b.start_date + "T12:00:00Z");
    const end = new Date(b.end_date + "T12:00:00Z");
    while (d <= end) {
      set.add(d.toISOString().slice(0, 10));
      d.setUTCDate(d.getUTCDate() + 1);
    }
  }
  return [...set].sort();
}

// ── Invoices ────────────────────────────────────────────────────────

export type InvoiceInput = {
  kind?: "invoice" | "quote";
  booking_id?: string | null;
  client_name: string;
  client_email: string;
  client_org?: string | null;
  issue_date: string;
  due_date?: string | null;
  items: LineItem[];
  tax_rate?: number;
  discount?: number;
  deposit_percent?: number;
  notes?: string | null;
};

export function computeTotals(items: LineItem[], taxRate = 0, discount = 0) {
  const subtotal = items.reduce((s, i) => s + Math.round(i.quantity * i.unitPrice), 0);
  const taxable = Math.max(0, subtotal - discount);
  const tax = Math.round((taxable * taxRate) / 100);
  return { subtotal, tax, total: taxable + tax };
}

async function nextInvoiceNumber(prefix: string) {
  const year = new Date().getFullYear();
  const row = await one<{ n: number }>("SELECT COUNT(*) as n FROM invoices WHERE number LIKE ?", [`${prefix}-${year}-%`]);
  return `${prefix}-${year}-${String(Number(row?.n ?? 0) + 1).padStart(3, "0")}`;
}

export async function createInvoice(input: InvoiceInput) {
  const business = await getBusiness();
  const id = uid("inv_");
  const t = now();
  const items = input.items.map((i) => ({ ...i, amount: Math.round(i.quantity * i.unitPrice) }));
  const totals = computeTotals(items, input.tax_rate ?? 0, input.discount ?? 0);
  const number = await nextInvoiceNumber(input.kind === "quote" ? "Q" : business.invoicePrefix || "INV");
  await run(
    `INSERT INTO invoices (id, token, number, kind, booking_id, client_name, client_email, client_org, issue_date, due_date, items_json,
      tax_rate, discount, deposit_percent, notes, status, subtotal, tax, total, amount_paid, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'draft', ?, ?, ?, 0, ?, ?)`,
    [
      id,
      token(),
      number,
      input.kind ?? "invoice",
      input.booking_id ?? null,
      input.client_name,
      input.client_email,
      input.client_org ?? null,
      input.issue_date,
      input.due_date ?? null,
      JSON.stringify(items),
      input.tax_rate ?? 0,
      input.discount ?? 0,
      input.deposit_percent ?? 0,
      input.notes ?? null,
      totals.subtotal,
      totals.tax,
      totals.total,
      t,
      t,
    ]
  );
  return (await getInvoice(id))!;
}

export async function updateInvoice(id: string, input: InvoiceInput) {
  const items = input.items.map((i) => ({ ...i, amount: Math.round(i.quantity * i.unitPrice) }));
  const totals = computeTotals(items, input.tax_rate ?? 0, input.discount ?? 0);
  await run(
    `UPDATE invoices SET client_name = ?, client_email = ?, client_org = ?, issue_date = ?, due_date = ?, items_json = ?, tax_rate = ?,
      discount = ?, deposit_percent = ?, notes = ?, subtotal = ?, tax = ?, total = ?, kind = ?, updated_at = ? WHERE id = ?`,
    [
      input.client_name,
      input.client_email,
      input.client_org ?? null,
      input.issue_date,
      input.due_date ?? null,
      JSON.stringify(items),
      input.tax_rate ?? 0,
      input.discount ?? 0,
      input.deposit_percent ?? 0,
      input.notes ?? null,
      totals.subtotal,
      totals.tax,
      totals.total,
      input.kind ?? "invoice",
      now(),
      id,
    ]
  );
  await refreshInvoiceStatus(id);
}

export const getInvoice = (id: string) => one<Invoice>("SELECT * FROM invoices WHERE id = ?", [id]);
export const getInvoiceByToken = (t: string) => one<Invoice>("SELECT * FROM invoices WHERE token = ?", [t]);

export function listInvoices(status?: string) {
  if (status && status !== "all") return all<Invoice>("SELECT * FROM invoices WHERE status = ? ORDER BY created_at DESC", [status]);
  return all<Invoice>("SELECT * FROM invoices ORDER BY created_at DESC");
}

export const invoicesForBooking = (bookingId: string) =>
  all<Invoice>("SELECT * FROM invoices WHERE booking_id = ? ORDER BY created_at DESC", [bookingId]);

export async function setInvoiceStatus(id: string, status: InvoiceStatus, extra: Partial<Invoice> = {}) {
  const fields: Record<string, unknown> = { status, ...extra };
  const keys = Object.keys(fields);
  await run(`UPDATE invoices SET ${keys.map((k) => `${k} = ?`).join(", ")}, updated_at = ? WHERE id = ?`, [
    ...keys.map((k) => fields[k] as string | number | null),
    now(),
    id,
  ]);
}

export async function deleteInvoice(id: string) {
  await run("DELETE FROM payments WHERE invoice_id = ?", [id]);
  await run("DELETE FROM invoices WHERE id = ?", [id]);
}

export const paymentsFor = (invoiceId: string) =>
  all<Payment>("SELECT * FROM payments WHERE invoice_id = ? ORDER BY created_at", [invoiceId]);

/** Records a payment once per reference (Stripe session id). Returns the payment or null if duplicate. */
export async function recordPayment(invoiceId: string, amount: number, method: string, reference?: string | null) {
  if (reference) {
    const dup = await one("SELECT id FROM payments WHERE reference = ?", [reference]);
    if (dup) return null;
  }
  const p: Payment = { id: uid("pay_"), invoice_id: invoiceId, amount, method, reference: reference ?? null, created_at: now() };
  await run("INSERT INTO payments (id, invoice_id, amount, method, reference, created_at) VALUES (?, ?, ?, ?, ?, ?)", [
    p.id,
    p.invoice_id,
    p.amount,
    p.method,
    p.reference,
    p.created_at,
  ]);
  await refreshInvoiceStatus(invoiceId);
  return p;
}

export async function refreshInvoiceStatus(id: string) {
  const inv = await getInvoice(id);
  if (!inv) return;
  const paid = await one<{ s: number }>("SELECT COALESCE(SUM(amount),0) as s FROM payments WHERE invoice_id = ?", [id]);
  const amountPaid = Number(paid?.s ?? 0);
  let status: InvoiceStatus = inv.status;
  if (inv.status !== "void") {
    if (amountPaid >= inv.total && inv.total > 0) status = "paid";
    else if (amountPaid > 0) status = "partial";
    else status = inv.sent_at ? "sent" : "draft";
  }
  await run("UPDATE invoices SET amount_paid = ?, status = ?, paid_at = ?, updated_at = ? WHERE id = ?", [
    amountPaid,
    status,
    status === "paid" ? inv.paid_at ?? now() : null,
    now(),
    id,
  ]);
}

export function invoiceItems(inv: Invoice): LineItem[] {
  try {
    return JSON.parse(inv.items_json);
  } catch {
    return [];
  }
}

export function amountDue(inv: Invoice) {
  return Math.max(0, inv.total - inv.amount_paid);
}

// ── Email templates & log ───────────────────────────────────────────

export const listTemplates = () => all<Template>("SELECT * FROM email_templates ORDER BY sort, key");
export const getTemplate = (key: string) => one<Template>("SELECT * FROM email_templates WHERE key = ?", [key]);

export async function saveTemplate(key: string, t: Pick<Template, "subject" | "body" | "enabled" | "delay_days" | "attach_brochure">) {
  await run("UPDATE email_templates SET subject = ?, body = ?, enabled = ?, delay_days = ?, attach_brochure = ?, updated_at = ? WHERE key = ?", [
    t.subject,
    t.body,
    t.enabled,
    t.delay_days,
    t.attach_brochure,
    now(),
    key,
  ]);
}

export async function logEmail(e: Omit<EmailLog, "id" | "created_at">) {
  const id = uid("em_");
  await run(
    `INSERT INTO email_log (id, created_at, to_email, subject, html, template_key, booking_id, invoice_id, status, provider, error, attachments)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [id, now(), e.to_email, e.subject, e.html, e.template_key, e.booking_id, e.invoice_id, e.status, e.provider, e.error, e.attachments]
  );
  return id;
}

export function listEmails(opts: { bookingId?: string; invoiceId?: string; limit?: number } = {}) {
  if (opts.bookingId) return all<EmailLog>("SELECT * FROM email_log WHERE booking_id = ? ORDER BY created_at DESC", [opts.bookingId]);
  if (opts.invoiceId) return all<EmailLog>("SELECT * FROM email_log WHERE invoice_id = ? ORDER BY created_at DESC", [opts.invoiceId]);
  return all<EmailLog>(`SELECT * FROM email_log ORDER BY created_at DESC LIMIT ${Number(opts.limit ?? 100)}`);
}

export const getEmail = (id: string) => one<EmailLog>("SELECT * FROM email_log WHERE id = ?", [id]);

export async function wasSent(templateKey: string, ref: { bookingId?: string; invoiceId?: string }) {
  const row = ref.bookingId
    ? await one("SELECT id FROM email_log WHERE template_key = ? AND booking_id = ? AND status != 'failed'", [templateKey, ref.bookingId])
    : await one("SELECT id FROM email_log WHERE template_key = ? AND invoice_id = ? AND status != 'failed'", [templateKey, ref.invoiceId!]);
  return !!row;
}

// ── Dashboard ───────────────────────────────────────────────────────

export async function dashboardStats() {
  const today = new Date().toISOString().slice(0, 10);
  const [counts, upcoming, outstanding, paid30, recent] = await Promise.all([
    bookingCounts(),
    all<Booking>(
      "SELECT * FROM bookings WHERE status IN ('booked','quoted','contacted','new') AND event_date >= ? ORDER BY event_date LIMIT 8",
      [today]
    ),
    one<{ s: number; n: number }>(
      "SELECT COALESCE(SUM(total - amount_paid),0) as s, COUNT(*) as n FROM invoices WHERE status IN ('sent','partial')"
    ),
    one<{ s: number }>("SELECT COALESCE(SUM(amount),0) as s FROM payments WHERE created_at >= ?", [
      new Date(Date.now() - 30 * 864e5).toISOString(),
    ]),
    all<Booking>("SELECT * FROM bookings ORDER BY created_at DESC LIMIT 6"),
  ]);
  return {
    counts,
    upcoming,
    outstanding: { amount: Number(outstanding?.s ?? 0), count: Number(outstanding?.n ?? 0) },
    paid30: Number(paid30?.s ?? 0),
    recent,
  };
}
