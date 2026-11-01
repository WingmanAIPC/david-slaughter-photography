import Link from "next/link";
import { Badge, Card, Empty, PageHeader } from "@/components/admin/ui";
import { SubmitButton } from "@/components/admin/confirm-button";
import { listEmails, listTemplates } from "@/lib/repo";
import { emailProvider } from "@/lib/email";
import { ago } from "@/lib/format";
import { runAutomationsAction, toggleTemplateAction } from "../../actions";

export const metadata = { title: "Emails & automations" };

const triggerText: Record<string, (d: number) => string> = {
  "inquiry.created": () => "When you add a booking and tick the email box",
  "inquiry.admin": () => "Not sent automatically: new inquiries come through HoneyBook",
  "inquiry.followup": (d) => `${d} day${d === 1 ? "" : "s"} after an inquiry that’s still New or Quoted`,
  "booking.confirmed": () => "When you mark a booking as Booked",
  "booking.reminder": (d) => `${d} day${d === 1 ? "" : "s"} before a booked shoot`,
  "booking.after": (d) => `${d} day${d === 1 ? "" : "s"} after a booked shoot`,
  "invoice.sent": () => "When you email an invoice",
  "invoice.reminder": (d) => `${d} day${d === 1 ? "" : "s"} before the due date, and again if overdue`,
  "invoice.paid": () => "When a payment is recorded (Stripe or manual)",
};

export default async function EmailsPage({ searchParams }: { searchParams: Promise<{ ran?: string }> }) {
  const { ran } = await searchParams;
  const [templates, log] = await Promise.all([listTemplates(), listEmails({ limit: 60 })]);
  const provider = emailProvider();
  const summary = ran ? (JSON.parse(ran) as Record<string, number>) : null;

  return (
    <>
      <PageHeader
        title="Emails & automations"
        sub="Automatic emails that go out on their own — edit the wording, timing and brochure attachment."
        actions={
          <form action={runAutomationsAction}>
            <SubmitButton className="btn btn-ghost" pendingText="Running…">
              Run scheduled emails now
            </SubmitButton>
          </form>
        }
      />

      {provider === "log" && (
        <div className="mb-6 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <strong>Outbox mode:</strong> no email provider is connected yet, so emails are saved below (marked “simulated”) instead of being delivered.
          Add a <code>RESEND_API_KEY</code> or SMTP settings to send for real. <Link href="/admin/settings" className="underline">Setup guide</Link>
        </div>
      )}
      {summary && (
        <div className="mb-6 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          Scheduled run complete — {summary.followups} follow-ups, {summary.reminders} shoot reminders, {summary.thankYous} thank-yous, {summary.invoiceReminders} invoice
          reminders sent. (This also runs automatically every morning.)
        </div>
      )}

      <div className="mb-8 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {templates.map((t) => (
          <div key={t.key} className={`flex flex-col rounded-2xl border bg-white p-5 ${t.enabled ? "border-[#e2ded6]" : "border-dashed border-[#d6d2ca] opacity-70"}`}>
            <div className="flex items-start justify-between gap-3">
              <h3 className="font-medium">{t.name}</h3>
              <form action={toggleTemplateAction.bind(null, t.key, !t.enabled)}>
                <button
                  className={`relative h-6 w-10 shrink-0 rounded-full transition-colors ${t.enabled ? "bg-emerald-500" : "bg-neutral-300"}`}
                  aria-label={t.enabled ? "Turn off" : "Turn on"}
                  title={t.enabled ? "On — click to turn off" : "Off — click to turn on"}
                >
                  <span className={`absolute top-1 h-4 w-4 rounded-full bg-white transition-all ${t.enabled ? "left-5" : "left-1"}`} />
                </button>
              </form>
            </div>
            <p className="mt-1 text-[13px] text-mute-2">{triggerText[t.trigger]?.(t.delay_days) ?? t.trigger}</p>
            <p className="mt-3 line-clamp-2 rounded-lg bg-paper px-3 py-2 text-[13px]">“{t.subject}”</p>
            <div className="mt-auto flex items-center justify-between pt-4 text-[12px]">
              <span className="text-mute-2">{t.attach_brochure ? "📎 Brochure attached" : ""}</span>
              <Link href={`/admin/emails/${t.key}`} className="font-medium hover:underline">
                Edit & preview →
              </Link>
            </div>
          </div>
        ))}
      </div>

      <Card title="Outbox" action={<span className="text-[12px] text-mute-2">Last 60 emails</span>}>
        {log.length === 0 ? (
          <Empty>Nothing sent yet.</Empty>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <tbody>
                {log.map((e) => (
                  <tr key={e.id} className="border-b border-[#f1eee9] last:border-0">
                    <td className="py-2.5 pr-3">
                      <Link href={`/admin/emails/log/${e.id}`} className="font-medium hover:underline">
                        {e.subject}
                      </Link>
                      {e.attachments && <span className="ml-1 text-mute-2">📎</span>}
                    </td>
                    <td className="py-2.5 pr-3 text-mute-2">{e.to_email}</td>
                    <td className="py-2.5 pr-3 text-mute-2">{ago(e.created_at)}</td>
                    <td className="py-2.5 text-right">
                      <Badge status={e.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  );
}
