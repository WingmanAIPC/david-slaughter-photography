import "server-only";
import nodemailer from "nodemailer";
import { differenceInCalendarDays, parseISO } from "date-fns";
import {
  amountDue,
  getBusiness,
  getPricing,
  getTemplate,
  logEmail,
  type Booking,
  type Invoice,
  type Payment,
} from "./repo";
import { money, type Estimate } from "./pricing";
import { audienceLabels, firstName, fmtDate } from "./format";
import { siteUrl } from "./site";

type Attachment = { filename: string; content: Buffer; contentType: string };

export type EmailProvider = "resend" | "smtp" | "log";

/** EMAIL_FROM if set; otherwise the domain Resend's Vercel integration provisioned */
export function defaultFrom() {
  if (process.env.EMAIL_FROM) return process.env.EMAIL_FROM;
  if (process.env.RESEND_EMAIL_DOMAIN) return `David Slaughter Photography <bookings@${process.env.RESEND_EMAIL_DOMAIN}>`;
  return "David Slaughter Photography <onboarding@resend.dev>";
}

export function emailProvider(): EmailProvider {
  if (process.env.RESEND_API_KEY) return "resend";
  if (process.env.SMTP_HOST) return "smtp";
  return "log";
}

// ── Rendering ───────────────────────────────────────────────────────

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function estimateTableHtml(est: Estimate | null) {
  if (!est) return "";
  const rows = est.items
    .map(
      (i) =>
        `<tr><td style="padding:10px 0;border-bottom:1px solid #e7e4dd;color:#1a1a1a">${esc(i.description)}</td><td style="padding:10px 0;border-bottom:1px solid #e7e4dd;text-align:right;color:#1a1a1a;white-space:nowrap">${money(i.amount)}</td></tr>`
    )
    .join("");
  const tax = est.tax ? `<tr><td style="padding:8px 0;color:#6b6b6b">Tax</td><td style="padding:8px 0;text-align:right;color:#6b6b6b">${money(est.tax)}</td></tr>` : "";
  const travel = est.customTravel
    ? `<tr><td colspan="2" style="padding:8px 0;color:#6b6b6b;font-size:13px">Travel for destination work is quoted separately.</td></tr>`
    : "";
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin:8px 0 22px;font-size:15px">${rows}${tax}${travel}
<tr><td style="padding:14px 0 0;font-weight:600;color:#0b0b0c">Estimated total</td><td style="padding:14px 0 0;text-align:right;font-weight:600;color:#0b0b0c;font-size:18px">${money(est.total)}</td></tr></table>`;
}

function bodyToHtml(body: string, vars: Record<string, string>) {
  const merged = body.replace(/\{\{(\w+)\}\}/g, (_, k) => (k === "estimate_table" ? "\u0000EST\u0000" : vars[k] ?? ""));
  const paragraphs = merged.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
  return paragraphs
    .map((p) => {
      if (p === "\u0000EST\u0000") return vars.estimate_table ?? "";
      const btn = p.match(/^\[\[(.+?)\|(.+?)\]\]$/);
      if (btn) {
        return `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:22px 0"><tr><td style="background:#0b0b0c;border-radius:999px"><a href="${esc(btn[2])}" style="display:inline-block;padding:14px 26px;color:#ffffff;text-decoration:none;font-size:14px;letter-spacing:.04em;text-transform:uppercase;font-weight:600">${esc(btn[1])} &rarr;</a></td></tr></table>`;
      }
      const html = esc(p)
        .replace(/\u0000EST\u0000/g, vars.estimate_table ?? "")
        .replace(/\[\[(.+?)\|(.+?)\]\]/g, (_, l, u) => `<a href="${u}" style="color:#2f3dff">${l}</a>`)
        .replace(/\n/g, "<br>");
      return `<p style="margin:0 0 16px;line-height:1.6;color:#2a2a2a;font-size:15px">${html}</p>`;
    })
    .join("");
}

function bodyToText(body: string, vars: Record<string, string>, est: Estimate | null) {
  const estText = est
    ? est.items.map((i) => `  ${i.description} — ${money(i.amount)}`).join("\n") + `\n  Estimated total — ${money(est.total)}`
    : "";
  return body
    .replace(/\{\{estimate_table\}\}/g, estText)
    .replace(/\{\{(\w+)\}\}/g, (_, k) => vars[k] ?? "")
    .replace(/\[\[(.+?)\|(.+?)\]\]/g, "$1: $2");
}

export function wrapEmail(inner: string, business: { name: string; instagram: string; email: string }) {
  return `<!doctype html><html><body style="margin:0;background:#efede8;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#efede8;padding:32px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border-radius:4px;overflow:hidden">
<tr><td style="background:#0b0b0c;padding:26px 32px">
<div style="color:#f2f0eb;font-size:13px;letter-spacing:.32em;text-transform:uppercase;font-weight:600">David Slaughter</div>
<div style="color:#8d8b86;font-size:11px;letter-spacing:.2em;text-transform:uppercase;margin-top:6px">Images · Moments · Stories</div>
</td></tr>
<tr><td style="padding:34px 32px 18px">${inner}</td></tr>
<tr><td style="padding:22px 32px 30px;border-top:1px solid #efede8;color:#8d8b86;font-size:12px;line-height:1.6">
${esc(business.name)} · Cincinnati, Ohio<br>${esc(business.email)} · ${esc(business.instagram)}
</td></tr></table></td></tr></table></body></html>`;
}

// ── Variables ───────────────────────────────────────────────────────

export async function buildVars(ctx: { booking?: Booking | null; invoice?: Invoice | null; payment?: Payment | null }) {
  const business = await getBusiness();
  const pricing = await getPricing();
  const v: Record<string, string> = {
    business_name: business.name,
    business_email: business.email,
    business_instagram: business.instagram,
    booking_link: business.honeybook,
    brochure_link: siteUrl("/brochure.pdf"),
    site_link: siteUrl(),
  };
  const b = ctx.booking;
  const inv = ctx.invoice;
  const name = b?.name ?? inv?.client_name ?? "";
  v.name = name;
  v.first_name = firstName(name) || "there";
  v.email = b?.email ?? inv?.client_email ?? "";
  if (b) {
    const service = pricing.services.find((s) => s.key === b.service);
    const pkg = service?.packages.find((p) => p.key === b.package);
    v.service_label = service?.label.toLowerCase() ?? "photography";
    v.package_label = pkg?.label ?? "—";
    v.phone_phrase = b.phone ? ` · ${b.phone}` : "";
    v.organization = b.organization || "—";
    v.audience = audienceLabels[b.audience ?? ""] ?? b.audience ?? "—";
    v.location = b.location || "—";
    v.location_phrase = b.location ? ` at ${b.location}` : "";
    v.message = b.message || "—";
    v.event_date_long = b.event_date ? fmtDate(b.event_date, "EEEE, MMMM d, yyyy") : "your date";
    v.event_date_short = b.event_date ? fmtDate(b.event_date, "MMM d") : "your date";
    v.event_date_phrase = b.event_date ? ` on ${fmtDate(b.event_date, "MMMM d, yyyy")}` : "";
    if (b.event_date) {
      const days = differenceInCalendarDays(parseISO(b.event_date + "T12:00:00"), new Date());
      v.event_date_relative = days <= 0 ? "today" : days === 1 ? "tomorrow" : `in ${days} days`;
    } else v.event_date_relative = "soon";
    v.admin_link = siteUrl(`/admin/bookings/${b.id}`);
    const est = b.estimate_json ? (JSON.parse(b.estimate_json) as Estimate) : null;
    v.estimate_table = estimateTableHtml(est);
    v.estimate_total = est ? money(est.total) : "";
  }
  if (inv) {
    v.invoice_number = inv.number;
    v.invoice_total = money(inv.total);
    v.amount_due = money(amountDue(inv));
    v.invoice_link = siteUrl(`/i/${inv.token}`);
    v.due_date_long = inv.due_date ? fmtDate(inv.due_date, "MMMM d, yyyy") : "on receipt";
    v.due_date_short = inv.due_date ? fmtDate(inv.due_date, "MMM d") : "now";
    v.due_phrase = inv.due_date ? `, due ${fmtDate(inv.due_date, "MMMM d")}` : "";
  }
  if (ctx.payment) v.payment_amount = money(ctx.payment.amount);
  return v;
}

// ── Sending ─────────────────────────────────────────────────────────

export async function sendEmail(opts: {
  to: string;
  subject: string;
  html: string;
  text?: string;
  attachments?: Attachment[];
  templateKey?: string | null;
  bookingId?: string | null;
  invoiceId?: string | null;
  /** prevents duplicate sends if a request is retried within 24h */
  idempotencyKey?: string;
}) {
  const provider = emailProvider();
  const from = defaultFrom();
  const business = await getBusiness();
  let status: "sent" | "simulated" | "failed" = "simulated";
  let error: string | null = null;

  try {
    if (provider === "resend") {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
          "Content-Type": "application/json",
          ...(opts.idempotencyKey ? { "Idempotency-Key": opts.idempotencyKey.slice(0, 256) } : {}),
        },
        body: JSON.stringify({
          from,
          to: [opts.to],
          reply_to: business.email,
          subject: opts.subject,
          html: opts.html,
          text: opts.text,
          attachments: opts.attachments?.map((a) => ({ filename: a.filename, content: a.content.toString("base64") })),
        }),
      });
      if (!res.ok) throw new Error(`Resend ${res.status}: ${await res.text()}`);
      status = "sent";
    } else if (provider === "smtp") {
      const transport = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT || 587),
        secure: Number(process.env.SMTP_PORT) === 465,
        auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
      });
      await transport.sendMail({
        from,
        to: opts.to,
        replyTo: business.email,
        subject: opts.subject,
        html: opts.html,
        text: opts.text,
        attachments: opts.attachments,
      });
      status = "sent";
    }
  } catch (e) {
    status = "failed";
    error = e instanceof Error ? e.message : String(e);
    console.error("[email] send failed", error);
  }

  await logEmail({
    to_email: opts.to,
    subject: opts.subject,
    html: opts.html,
    template_key: opts.templateKey ?? null,
    booking_id: opts.bookingId ?? null,
    invoice_id: opts.invoiceId ?? null,
    status,
    provider,
    error,
    attachments: opts.attachments?.length ? JSON.stringify(opts.attachments.map((a) => a.filename)) : null,
  });
  return { status, error };
}

export async function renderTemplate(
  key: string,
  ctx: { booking?: Booking | null; invoice?: Invoice | null; payment?: Payment | null },
  override?: { subject: string; body: string }
) {
  const tpl = await getTemplate(key);
  if (!tpl) throw new Error(`Unknown template ${key}`);
  const business = await getBusiness();
  const vars = await buildVars(ctx);
  const subject = (override?.subject ?? tpl.subject).replace(/\{\{(\w+)\}\}/g, (_, k) => vars[k] ?? "");
  const body = override?.body ?? tpl.body;
  const est = ctx.booking?.estimate_json ? (JSON.parse(ctx.booking.estimate_json) as Estimate) : null;
  return {
    tpl,
    subject,
    html: wrapEmail(bodyToHtml(body, vars), business),
    text: bodyToText(body, vars, est),
  };
}

/** Sends a template if it's enabled. `to` defaults to the client on the booking/invoice. */
export async function sendTemplate(
  key: string,
  ctx: { booking?: Booking | null; invoice?: Invoice | null; payment?: Payment | null; to?: string; force?: boolean }
) {
  const { tpl, subject, html, text } = await renderTemplate(key, ctx);
  if (!tpl.enabled && !ctx.force) return { status: "disabled" as const };
  const to = ctx.to ?? ctx.booking?.email ?? ctx.invoice?.client_email;
  if (!to) return { status: "no-recipient" as const };
  const attachments: Attachment[] = [];
  if (tpl.attach_brochure) {
    const { getBrochurePdf } = await import("./pdf/render");
    attachments.push({ filename: "David-Slaughter-Photography-Brochure.pdf", content: await getBrochurePdf(), contentType: "application/pdf" });
  }
  return sendEmail({
    to,
    subject,
    html,
    text,
    attachments,
    templateKey: key,
    bookingId: ctx.booking?.id ?? ctx.invoice?.booking_id ?? null,
    invoiceId: ctx.invoice?.id ?? null,
    // automated sends are once-per-record; manual "send again" (force) is allowed to repeat
    idempotencyKey: ctx.force ? undefined : [key, ctx.booking?.id ?? ctx.invoice?.id, ctx.payment?.id].filter(Boolean).join("/"),
  });
}
