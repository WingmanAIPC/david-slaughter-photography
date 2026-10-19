import { Card, PageHeader } from "@/components/admin/ui";
import { CopyButton, SubmitButton } from "@/components/admin/confirm-button";
import { getBusiness } from "@/lib/repo";
import { emailProvider } from "@/lib/email";
import { stripeEnabled, webhookStatus } from "@/lib/stripe";
import { calendarFeedUrl } from "@/lib/calendar";
import { siteUrl } from "@/lib/site";
import { connectStripeWebhookAction, saveBusinessAction } from "../../actions";

export const metadata = { title: "Settings" };

function Row({ ok, title, children }: { ok: boolean; title: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-4 border-b border-[#eeebe5] py-4 last:border-0">
      <span className={`mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full text-[12px] ${ok ? "bg-emerald-500 text-white" : "bg-amber-200 text-amber-900"}`}>
        {ok ? "✓" : "!"}
      </span>
      <div className="min-w-0 text-sm">
        <p className="font-medium">{title}</p>
        <div className="mt-1 leading-relaxed text-mute-2">{children}</div>
      </div>
    </div>
  );
}

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  const { saved } = await searchParams;
  const b = await getBusiness();
  const provider = emailProvider();
  const dbUrl = process.env.TURSO_DATABASE_URL || process.env.DATABASE_URL || process.env.POSTGRES_URL || "file:data/studio.db";
  const hook = stripeEnabled() ? await webhookStatus() : { connected: false, url: "" };
  const L = ({ children }: { children: React.ReactNode }) => <span className="mb-1.5 block text-[12px] font-medium text-mute-2">{children}</span>;

  return (
    <>
      <PageHeader title="Settings" sub="Business details used on invoices, emails and the brochure." />
      {saved && <div className="mb-6 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-900">Saved.</div>}
      <div className="grid gap-6 xl:grid-cols-[1.2fr_1fr]">
        <form action={saveBusinessAction}>
          <Card title="Business" action={<SubmitButton pendingText="Saving…">Save</SubmitButton>}>
            <div className="grid gap-4 sm:grid-cols-2">
              <label>
                <L>Business name</L>
                <input name="name" defaultValue={b.name} className="field" />
              </label>
              <label>
                <L>Reply-to email</L>
                <input name="email" type="email" defaultValue={b.email} className="field" />
              </label>
              <label>
                <L>Phone (shown on invoices)</L>
                <input name="phone" defaultValue={b.phone} className="field" />
              </label>
              <label>
                <L>Address / city</L>
                <input name="address" defaultValue={b.address} className="field" />
              </label>
              <label>
                <L>Instagram handle</L>
                <input name="instagram" defaultValue={b.instagram} className="field" />
              </label>
              <label>
                <L>Invoice number prefix</L>
                <input name="invoicePrefix" defaultValue={b.invoicePrefix} className="field" maxLength={6} />
              </label>
              <label>
                <L>Default payment terms (days)</L>
                <input name="paymentTermsDays" type="number" min={0} defaultValue={b.paymentTermsDays} className="field" />
              </label>
              <label className="sm:col-span-2">
                <L>HoneyBook booking link (used in emails, quotes and the brochure)</L>
                <input name="honeybook" defaultValue={b.honeybook} className="field" />
              </label>
              <label className="sm:col-span-2">
                <L>Invoice footer</L>
                <input name="invoiceFooter" defaultValue={b.invoiceFooter} className="field" />
              </label>
            </div>
          </Card>
        </form>

        <div className="space-y-6">
          <Card title="Connections">
            <Row ok={provider !== "log"} title={provider === "resend" ? "Email · Resend" : provider === "smtp" ? "Email · SMTP" : "Email · not connected"}>
              {provider === "log" ? (
                <>
                  Emails are logged to the Outbox but not delivered. Create a free account at resend.com, verify davidslaughter.net and set{" "}
                  <code>RESEND_API_KEY</code> + <code>EMAIL_FROM</code>. Or use any SMTP inbox (<code>SMTP_HOST</code>, <code>SMTP_USER</code>, <code>SMTP_PASS</code>).
                </>
              ) : (
                <>Sending from {process.env.EMAIL_FROM || "the default sender"}. Replies go to {b.email}.</>
              )}
            </Row>
            <Row ok={stripeEnabled() && hook.connected} title={stripeEnabled() ? (hook.connected ? "Stripe · connected" : "Stripe · webhook not connected") : "Stripe · not connected"}>
              {stripeEnabled() ? (
                hook.connected ? (
                  <>
                    Clients can pay deposits and balances by card. Payments are confirmed by the webhook at{" "}
                    <code className="break-all">{hook.url}</code>
                    {process.env.STRIPE_SECRET_KEY?.startsWith("sk_test_") ? " — test mode: use card 4242 4242 4242 4242." : "."}
                  </>
                ) : (
                  <div className="space-y-3">
                    <p>Card payments work. Connect the webhook so payments are confirmed even if a client closes the tab before returning.</p>
                    <form action={connectStripeWebhookAction}>
                      <SubmitButton className="btn btn-dark" pendingText="Connecting…">
                        Connect Stripe webhook
                      </SubmitButton>
                    </form>
                  </div>
                )
              ) : (
                <>
                  Add Stripe from the Vercel Marketplace (or set <code>STRIPE_SECRET_KEY</code>, starting with a <code>sk_test_</code> key) to show
                  “Pay” buttons on invoice links.
                </>
              )}
            </Row>
            <Row ok={!dbUrl.startsWith("file:") || process.env.NODE_ENV !== "production"} title={dbUrl.startsWith("file:") ? "Database · local file" : "Database · hosted"}>
              {dbUrl.startsWith("file:")
                ? "Data is stored in data/studio.db on this computer. On Vercel, connect Turso (Storage → Turso)."
                : dbUrl.startsWith("postgres") ? "Connected to Postgres." : "Connected to Turso."}
            </Row>
            <Row ok={!!process.env.CRON_SECRET} title="Daily automations">
              Follow-ups, reminders and thank-yous run every morning via <code>/api/cron/automations</code> (scheduled in vercel.json).
            </Row>
          </Card>

          <Card title="Handy links">
            <div className="space-y-3 text-sm">
              <div className="flex items-center justify-between gap-3">
                <span>Calendar feed (private)</span>
                <CopyButton text={calendarFeedUrl()} label="Copy" />
              </div>
              <div className="flex items-center justify-between gap-3">
                <span>Brochure PDF</span>
                <a href="/brochure.pdf" target="_blank" className="btn btn-ghost">
                  Open ↗
                </a>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span>Public estimator</span>
                <CopyButton text={siteUrl("/estimate")} label="Copy" />
              </div>
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
