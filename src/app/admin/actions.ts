"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { checkPassword, endSession, requireAdmin, startSession } from "@/lib/auth";
import {
  BOOKING_STATUSES,
  createBlock,
  createBooking,
  createInvoice,
  deleteBlock,
  deleteBooking,
  deleteInvoice,
  getBooking,
  getInvoice,
  getPricing,
  recordPayment,
  saveTemplate,
  setInvoiceStatus,
  setSetting,
  updateBooking,
  updateInvoice,
  type BookingStatus,
  type InvoiceInput,
} from "@/lib/repo";
import { onBookingStatus, onInvoiceSent, onPayment, runScheduledAutomations } from "@/lib/automations";
import { sendTemplate } from "@/lib/email";
import { calculateEstimate, type Pricing } from "@/lib/pricing";
import { addDaysISO, todayISO } from "@/lib/format";
import { getBusiness } from "@/lib/repo";
import type { Business } from "@/lib/seed";
import { photoSection, readContent } from "@/lib/content";

const str = (f: FormData, k: string) => {
  const v = f.get(k);
  return typeof v === "string" && v.trim() !== "" ? v.trim() : null;
};

/** A textarea with one entry per line */
const lines = (f: FormData, k: string) => [...new Set(String(f.get(k) ?? "").split("\n").map((l) => l.trim()).filter(Boolean))];

// ── Auth ────────────────────────────────────────────────────────────

export async function login(_: unknown, form: FormData) {
  const password = String(form.get("password") ?? "");
  if (!process.env.ADMIN_PASSWORD) return { error: "ADMIN_PASSWORD isn’t set in the environment." };
  if (!checkPassword(password)) {
    await new Promise((r) => setTimeout(r, 600));
    return { error: "That password isn’t right." };
  }
  await startSession();
  redirect("/admin");
}

export async function logout() {
  await endSession();
  redirect("/admin/login");
}

// ── Bookings ────────────────────────────────────────────────────────

export async function createBookingAction(form: FormData) {
  await requireAdmin();
  const name = str(form, "name");
  const email = str(form, "email");
  if (!name || !email) throw new Error("Name and email are required");
  const pricing = await getPricing();
  const service = str(form, "service");
  const pkg = str(form, "package");
  const estimate = service && pkg ? calculateEstimate(pricing, { service, package: pkg }) : null;
  const b = await createBooking({
    name,
    email,
    phone: str(form, "phone"),
    organization: str(form, "organization"),
    audience: str(form, "audience"),
    service,
    package: pkg,
    event_date: str(form, "event_date"),
    start_time: str(form, "start_time"),
    end_time: str(form, "end_time"),
    location: str(form, "location"),
    message: str(form, "message"),
    estimate,
    source: "admin",
    status: (str(form, "status") as BookingStatus) ?? "new",
  });
  if (form.get("send_autoreply") === "on") await sendTemplate("inquiry_autoreply", { booking: b, force: true });
  redirect(`/admin/bookings/${b.id}`);
}

export async function updateBookingAction(id: string, form: FormData) {
  await requireAdmin();
  const before = await getBooking(id);
  if (!before) throw new Error("Not found");
  await updateBooking(id, {
    name: str(form, "name") ?? before.name,
    email: str(form, "email") ?? before.email,
    phone: str(form, "phone"),
    organization: str(form, "organization"),
    audience: str(form, "audience"),
    service: str(form, "service"),
    package: str(form, "package"),
    event_date: str(form, "event_date"),
    start_time: str(form, "start_time"),
    end_time: str(form, "end_time"),
    location: str(form, "location"),
    notes: str(form, "notes"),
  });
  revalidatePath(`/admin/bookings/${id}`);
}

export async function setBookingStatusAction(id: string, status: string) {
  await requireAdmin();
  if (!BOOKING_STATUSES.includes(status as BookingStatus)) throw new Error("Bad status");
  const before = await getBooking(id);
  if (!before) throw new Error("Not found");
  await updateBooking(id, { status: status as BookingStatus, ...(status === "contacted" ? { last_contacted_at: new Date().toISOString() } : {}) });
  const after = await getBooking(id);
  if (after) await onBookingStatus(after, before.status);
  revalidatePath(`/admin/bookings/${id}`);
  revalidatePath("/admin/bookings");
}

export async function deleteBookingAction(id: string) {
  await requireAdmin();
  await deleteBooking(id);
  redirect("/admin/bookings");
}

export async function sendBookingEmailAction(id: string, form: FormData) {
  await requireAdmin();
  const b = await getBooking(id);
  const key = str(form, "template");
  if (!b || !key) return;
  await sendTemplate(key, { booking: b, force: true });
  if (b.status === "new") await updateBooking(id, { status: "contacted", last_contacted_at: new Date().toISOString() });
  revalidatePath(`/admin/bookings/${id}`);
}

// ── Calendar ────────────────────────────────────────────────────────

export async function createBlockAction(form: FormData) {
  await requireAdmin();
  const start = str(form, "start_date");
  if (!start) return;
  await createBlock({
    start_date: start,
    end_date: str(form, "end_date") ?? start,
    title: str(form, "title") ?? "Unavailable",
    kind: str(form, "kind") ?? "blocked",
    notes: str(form, "notes") ?? undefined,
  });
  revalidatePath("/admin/calendar");
}

export async function deleteBlockAction(id: string) {
  await requireAdmin();
  await deleteBlock(id);
  revalidatePath("/admin/calendar");
}

// ── Invoices ────────────────────────────────────────────────────────

function parseInvoiceForm(form: FormData): InvoiceInput {
  const items = JSON.parse(String(form.get("items") ?? "[]")) as { description: string; quantity: number; unitPrice: number }[];
  return {
    kind: form.get("kind") === "quote" ? "quote" : "invoice",
    booking_id: str(form, "booking_id"),
    client_name: str(form, "client_name") ?? "Client",
    client_email: str(form, "client_email") ?? "",
    client_org: str(form, "client_org"),
    issue_date: str(form, "issue_date") ?? todayISO(),
    due_date: str(form, "due_date"),
    items: items
      .filter((i) => i.description?.trim())
      .map((i) => ({ description: i.description.trim(), quantity: Number(i.quantity) || 1, unitPrice: Math.round(Number(i.unitPrice) || 0), amount: 0 })),
    tax_rate: Number(form.get("tax_rate") ?? 0) || 0,
    discount: Math.round(Number(form.get("discount") ?? 0) * 100) || 0,
    deposit_percent: Number(form.get("deposit_percent") ?? 0) || 0,
    notes: str(form, "notes"),
  };
}

export async function saveInvoiceAction(id: string | null, form: FormData) {
  await requireAdmin();
  const input = parseInvoiceForm(form);
  if (!input.client_email) throw new Error("Client email is required");
  const intent = String(form.get("intent") ?? "save");
  let invoiceId = id;
  if (id) await updateInvoice(id, input);
  else invoiceId = (await createInvoice(input)).id;
  if (intent === "send") await sendInvoice(invoiceId!);
  revalidatePath("/admin/invoices");
  redirect(`/admin/invoices/${invoiceId}${intent === "send" ? "?sent=1" : "?saved=1"}`);
}

async function sendInvoice(id: string) {
  const inv = await getInvoice(id);
  if (!inv) return;
  if (inv.status === "draft") await setInvoiceStatus(id, "sent", { sent_at: new Date().toISOString() });
  else await setInvoiceStatus(id, inv.status, { sent_at: new Date().toISOString() });
  const fresh = await getInvoice(id);
  await onInvoiceSent(fresh!);
}

export async function sendInvoiceAction(id: string) {
  await requireAdmin();
  await sendInvoice(id);
  revalidatePath(`/admin/invoices/${id}`);
}

export async function markInvoiceSentAction(id: string) {
  await requireAdmin();
  const inv = await getInvoice(id);
  if (inv?.status === "draft") await setInvoiceStatus(id, "sent", { sent_at: new Date().toISOString() });
  revalidatePath(`/admin/invoices/${id}`);
}

export async function recordPaymentAction(id: string, form: FormData) {
  await requireAdmin();
  const amount = Math.round(Number(form.get("amount") ?? 0) * 100);
  if (amount <= 0) return;
  const payment = await recordPayment(id, amount, str(form, "method") ?? "other", null);
  const inv = await getInvoice(id);
  if (payment && inv && form.get("receipt") === "on") await onPayment(inv, payment);
  revalidatePath(`/admin/invoices/${id}`);
}

export async function voidInvoiceAction(id: string) {
  await requireAdmin();
  await setInvoiceStatus(id, "void");
  revalidatePath(`/admin/invoices/${id}`);
}

export async function deleteInvoiceAction(id: string) {
  await requireAdmin();
  await deleteInvoice(id);
  redirect("/admin/invoices");
}

export async function createInvoiceFromBookingAction(bookingId: string, kind: "invoice" | "quote") {
  await requireAdmin();
  const b = await getBooking(bookingId);
  if (!b) throw new Error("Not found");
  const business = await getBusiness();
  const pricing = await getPricing();
  const est = b.estimate_json ? JSON.parse(b.estimate_json) : null;
  const inv = await createInvoice({
    kind,
    booking_id: b.id,
    client_name: b.name,
    client_email: b.email,
    client_org: b.organization,
    issue_date: todayISO(),
    due_date: kind === "quote" ? addDaysISO(todayISO(), 30) : addDaysISO(todayISO(), business.paymentTermsDays),
    items: est?.items ?? [{ description: "Photography coverage", quantity: 1, unitPrice: 0, amount: 0 }],
    tax_rate: pricing.taxRate,
    deposit_percent: pricing.depositPercent,
    notes: b.event_date ? `Event date: ${b.event_date}${b.location ? ` · ${b.location}` : ""}` : null,
  });
  redirect(`/admin/invoices/${inv.id}`);
}

// ── Emails & automations ────────────────────────────────────────────

export async function saveTemplateAction(key: string, form: FormData) {
  await requireAdmin();
  await saveTemplate(key, {
    subject: String(form.get("subject") ?? ""),
    body: String(form.get("body") ?? ""),
    enabled: form.get("enabled") === "on" ? 1 : 0,
    delay_days: Math.max(0, Number(form.get("delay_days") ?? 0) || 0),
    attach_brochure: form.get("attach_brochure") === "on" ? 1 : 0,
  });
  revalidatePath("/admin/emails");
  redirect(`/admin/emails/${key}?saved=1`);
}

export async function toggleTemplateAction(key: string, enabled: boolean) {
  await requireAdmin();
  const { getTemplate } = await import("@/lib/repo");
  const t = await getTemplate(key);
  if (!t) return;
  await saveTemplate(key, { ...t, enabled: enabled ? 1 : 0 });
  revalidatePath("/admin/emails");
}

export async function runAutomationsAction() {
  await requireAdmin();
  const summary = await runScheduledAutomations();
  revalidatePath("/admin/emails");
  redirect(`/admin/emails?ran=${encodeURIComponent(JSON.stringify(summary))}`);
}

// ── Website ─────────────────────────────────────────────────────────

export async function saveSitePhotosAction(key: string, ids: string[]) {
  await requireAdmin();
  const section = photoSection(key, await readContent());
  if (!section) throw new Error("Unknown section");
  const allowed = new Set(section.library.map((p) => p.id));
  const picked = [...new Set(ids)].filter((id) => allowed.has(id)).slice(0, section.max);
  await setSetting("site_content", section.apply(picked));
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function saveClientsAction(form: FormData) {
  await requireAdmin();
  const content = await readContent();
  await setSetting("site_content", { ...content, companies: lines(form, "companies"), schools: lines(form, "schools") });
  revalidatePath("/", "layout");
  redirect("/admin/website?saved=1");
}

// ── Settings & pricing ──────────────────────────────────────────────

export async function savePricingAction(json: string) {
  await requireAdmin();
  const pricing = JSON.parse(json) as Pricing;
  if (!Array.isArray(pricing.services)) throw new Error("Invalid pricing");
  await setSetting("pricing", pricing);
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function saveBusinessAction(form: FormData) {
  await requireAdmin();
  const current = await getBusiness();
  const next: Business = {
    ...current,
    name: str(form, "name") ?? current.name,
    email: str(form, "email") ?? current.email,
    phone: str(form, "phone") ?? "",
    address: str(form, "address") ?? current.address,
    instagram: str(form, "instagram") ?? current.instagram,
    honeybook: str(form, "honeybook") ?? current.honeybook,
    clientGalleries: str(form, "clientGalleries") ?? current.clientGalleries,
    invoicePrefix: (str(form, "invoicePrefix") ?? current.invoicePrefix).toUpperCase(),
    paymentTermsDays: Number(form.get("paymentTermsDays") ?? current.paymentTermsDays) || 14,
    invoiceFooter: str(form, "invoiceFooter") ?? current.invoiceFooter,
    followupDays: Number(form.get("followupDays") ?? current.followupDays) || 3,
  };
  await setSetting("business", next);
  revalidatePath("/", "layout"); // the public site reads the HoneyBook and Zenfolio links
  redirect("/admin/settings?saved=1");
}

export async function connectStripeWebhookAction() {
  await requireAdmin();
  const { connectWebhook } = await import("@/lib/stripe");
  await connectWebhook();
  revalidatePath("/admin/settings");
  redirect("/admin/settings?saved=1");
}

export async function checkEmailDomainAction(id: string) {
  await requireAdmin();
  const { verifyDomain } = await import("@/lib/resend-domain");
  await verifyDomain(id);
  await new Promise((r) => setTimeout(r, 2500));
  revalidatePath("/admin/settings");
  redirect("/admin/settings");
}
