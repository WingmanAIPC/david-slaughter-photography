import Link from "next/link";
import { notFound } from "next/navigation";
import { Card, PageHeader } from "@/components/admin/ui";
import { SubmitButton } from "@/components/admin/confirm-button";
import { getTemplate } from "@/lib/repo";
import { previewTemplate } from "@/lib/email-preview";
import { saveTemplateAction } from "../../../actions";

export const metadata = { title: "Edit email" };

const TAGS = [
  "first_name",
  "name",
  "service_label",
  "package_label",
  "event_date_long",
  "event_date_short",
  "location",
  "estimate_table",
  "estimate_total",
  "booking_link",
  "brochure_link",
  "invoice_number",
  "invoice_total",
  "amount_due",
  "invoice_link",
  "due_date_long",
  "business_name",
  "business_instagram",
];

export default async function EditTemplate({ params, searchParams }: { params: Promise<{ key: string }>; searchParams: Promise<{ saved?: string }> }) {
  const { key } = await params;
  const { saved } = await searchParams;
  const t = await getTemplate(key);
  if (!t) notFound();
  const preview = await previewTemplate(key);
  const hasDelay = ["inquiry.followup", "booking.reminder", "booking.after", "invoice.reminder"].includes(t.trigger);

  return (
    <>
      <div className="mb-3 text-sm">
        <Link href="/admin/emails" className="text-mute-2 hover:text-ink">
          ← Emails & automations
        </Link>
      </div>
      <PageHeader title={t.name} sub={t.description} />
      {saved && <div className="mb-6 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-900">Saved — the preview shows the new version.</div>}

      <div className="grid gap-6 xl:grid-cols-2">
        <form action={saveTemplateAction.bind(null, t.key)} className="space-y-6">
          <Card>
            <div className="space-y-4">
              <label className="block">
                <span className="mb-1.5 block text-[12px] font-medium text-mute-2">Subject</span>
                <input name="subject" defaultValue={t.subject} className="field" />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-[12px] font-medium text-mute-2">Message</span>
                <textarea name="body" defaultValue={t.body} rows={18} className="field font-mono !text-[13px] leading-relaxed" />
              </label>
              <p className="text-[12px] leading-relaxed text-mute-2">
                Blank line = new paragraph. <code>[[Button text|{"{{booking_link}}"}]]</code> makes a button. Merge tags:{" "}
                {TAGS.map((x) => (
                  <code key={x} className="mr-1 inline-block rounded bg-paper px-1">{`{{${x}}}`}</code>
                ))}
              </p>
            </div>
          </Card>
          <Card>
            <div className="flex flex-wrap items-center gap-6 text-sm">
              <label className="flex items-center gap-2">
                <input type="checkbox" name="enabled" defaultChecked={!!t.enabled} className="accent-[#2f3dff]" /> Automation on
              </label>
              <label className="flex items-center gap-2">
                <input type="checkbox" name="attach_brochure" defaultChecked={!!t.attach_brochure} className="accent-[#2f3dff]" /> Attach brochure PDF
              </label>
              {hasDelay && (
                <label className="flex items-center gap-2">
                  Days
                  <input type="number" name="delay_days" min={0} max={60} defaultValue={t.delay_days} className="field !w-20 !py-1.5" />
                </label>
              )}
              {!hasDelay && <input type="hidden" name="delay_days" value={t.delay_days} />}
              <SubmitButton className="btn btn-dark ml-auto" pendingText="Saving…">
                Save
              </SubmitButton>
            </div>
          </Card>
        </form>

        <div className="xl:sticky xl:top-6 xl:self-start">
          <p className="mb-2 text-[12px] font-medium text-mute-2">Preview · {preview.subject}</p>
          <iframe title="Email preview" srcDoc={preview.html} className="h-[760px] w-full rounded-2xl border border-[#e2ded6] bg-white" />
        </div>
      </div>
    </>
  );
}
