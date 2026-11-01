import type { Statement } from "./db";
import { defaultPricing } from "./pricing";
import { site } from "./site";

export type Business = {
  name: string;
  email: string;
  phone: string;
  address: string;
  instagram: string;
  honeybook: string;
  clientGalleries: string;
  invoicePrefix: string;
  paymentTermsDays: number;
  invoiceFooter: string;
  followupDays: number;
};

export const defaultBusiness: Business = {
  name: site.business,
  email: site.email,
  phone: "",
  address: "Cincinnati, Ohio",
  instagram: site.instagramHandle,
  honeybook: site.honeybook,
  clientGalleries: site.clientGalleries,
  invoicePrefix: "DS",
  paymentTermsDays: 14,
  invoiceFooter: "Thank you for trusting me with your story.",
  followupDays: 3,
};

type Template = {
  key: string;
  name: string;
  description: string;
  trigger: string;
  subject: string;
  body: string;
  delay_days?: number;
  attach_brochure?: boolean;
};

// Body syntax: blank line = new paragraph, {{tags}} are merged,
// [[Button label|url]] renders a button, {{estimate_table}} renders the estimate.
export const defaultTemplates: Template[] = [
  {
    key: "inquiry_autoreply",
    name: "Inquiry auto-reply + brochure",
    description: "Sent to the client the moment they submit an inquiry or estimate. Brochure PDF attached.",
    trigger: "inquiry.created",
    attach_brochure: true,
    subject: "Thanks {{first_name}} — your estimate + my brochure",
    body: `Hi {{first_name}},

Thanks for reaching out about {{service_label}} photography{{event_date_phrase}}. I read every inquiry personally and I'll get back to you within one business day.

Here's the estimate you put together:

{{estimate_table}}

I've attached my brochure so you can see the full range of what I do — sports, weddings, events, portraits and more — along with how the process works.

If you're ready to lock in your date, you can book directly here:

[[Check availability & book|{{booking_link}}]]

Talk soon,
David Slaughter
{{business_name}} · {{business_instagram}}`,
  },
  {
    key: "inquiry_admin_alert",
    name: "New inquiry alert (to you)",
    description: "Sent to you whenever a new inquiry comes in.",
    trigger: "inquiry.admin",
    subject: "New inquiry · {{name}} · {{service_label}} · {{event_date_short}}",
    body: `New inquiry from {{name}} ({{email}}{{phone_phrase}}).

Service: {{service_label}} — {{package_label}}
Date: {{event_date_long}}
Location: {{location}}
Organization: {{organization}}
I am a: {{audience}}

Message:
{{message}}

{{estimate_table}}

[[Open in admin|{{admin_link}}]]`,
  },
  {
    key: "inquiry_followup",
    name: "Gentle follow-up",
    description: "Sent if an inquiry is still New or Quoted after the delay. Only sent once per inquiry.",
    trigger: "inquiry.followup",
    delay_days: 3,
    subject: "Still holding {{event_date_short}} for you?",
    body: `Hi {{first_name}},

Just following up on your {{service_label}} inquiry{{event_date_phrase}}. Dates fill up quickly, so I wanted to make sure you had everything you need.

If you have questions about coverage, timing or pricing, just reply to this email — happy to jump on a quick call too.

[[Book your date|{{booking_link}}]]

David`,
  },
  {
    key: "booking_confirmed",
    name: "Booking confirmed",
    description: "Sent when you mark a booking as Booked.",
    trigger: "booking.confirmed",
    subject: "You're booked — {{event_date_long}}",
    body: `Hi {{first_name}},

It's official — {{event_date_long}} is on my calendar for your {{service_label}}. I'm excited to work with you.

What happens next:
• I'll send a short questionnaire about timeline, people and must-have shots
• Two weeks out we'll confirm the schedule and locations
• After the event your online gallery is delivered for viewing, sharing and downloading

Reply anytime with questions.

David`,
  },
  {
    key: "event_reminder",
    name: "Upcoming shoot reminder",
    description: "Sent to booked clients a few days before their date.",
    trigger: "booking.reminder",
    delay_days: 3,
    subject: "See you {{event_date_relative}}!",
    body: `Hi {{first_name}},

Quick reminder that I'll be photographing your {{service_label}} on {{event_date_long}}{{location_phrase}}.

If anything has changed — times, locations, a contact on the day — just reply and let me know.

See you soon,
David`,
  },
  {
    key: "invoice_sent",
    name: "Invoice sent",
    description: "Sent when you send an invoice from the admin.",
    trigger: "invoice.sent",
    subject: "Invoice {{invoice_number}} from {{business_name}}",
    body: `Hi {{first_name}},

Here's invoice {{invoice_number}} for {{invoice_total}}{{due_phrase}}.

You can view it, download a PDF and pay securely online here:

[[View & pay invoice|{{invoice_link}}]]

Thank you!
David`,
  },
  {
    key: "invoice_reminder",
    name: "Invoice reminder",
    description: "Sent before the due date (by the delay) and once more if it becomes overdue.",
    trigger: "invoice.reminder",
    delay_days: 3,
    subject: "Reminder: invoice {{invoice_number}} · {{amount_due}} due {{due_date_short}}",
    body: `Hi {{first_name}},

Friendly reminder that {{amount_due}} is due on invoice {{invoice_number}} ({{due_date_long}}).

[[Pay online|{{invoice_link}}]]

If you've already sent payment, thank you — please ignore this note.

David`,
  },
  {
    key: "payment_receipt",
    name: "Payment receipt",
    description: "Sent automatically when a payment is recorded (Stripe or manual).",
    trigger: "invoice.paid",
    subject: "Payment received — thank you! ({{invoice_number}})",
    body: `Hi {{first_name}},

Thank you! I received your payment of {{payment_amount}} for invoice {{invoice_number}}.

Remaining balance: {{amount_due}}

You can download a receipt anytime:

[[View invoice|{{invoice_link}}]]

David`,
  },
  {
    key: "thank_you",
    name: "Thank you + review",
    description: "Sent the day after a booked event.",
    trigger: "booking.after",
    delay_days: 1,
    subject: "Thank you, {{first_name}}",
    body: `Hi {{first_name}},

Thank you for having me yesterday — it was a privilege to tell your story. I'm working through your images now and will send your gallery as soon as it's ready.

If you enjoyed working together, a quick tag on Instagram ({{business_instagram}}) or a referral means the world.

David`,
  },
];

/** Default settings and templates; never overwrites rows David has already edited. */
export function seedStatements(): Statement[] {
  const now = new Date().toISOString();
  return [
    { sql: "INSERT INTO settings (key, value) VALUES ('pricing', ?) ON CONFLICT (key) DO NOTHING", args: [JSON.stringify(defaultPricing)] },
    { sql: "INSERT INTO settings (key, value) VALUES ('business', ?) ON CONFLICT (key) DO NOTHING", args: [JSON.stringify(defaultBusiness)] },
    ...defaultTemplates.map((t, n) => ({
      sql: `INSERT INTO email_templates (key, name, description, trigger, subject, body, enabled, delay_days, attach_brochure, sort, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?) ON CONFLICT (key) DO NOTHING`,
      args: [t.key, t.name, t.description, t.trigger, t.subject, t.body, t.delay_days ?? 0, t.attach_brochure ? 1 : 0, n, now],
    })),
  ];
}
