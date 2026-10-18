import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge, PageHeader } from "@/components/admin/ui";
import { getEmail } from "@/lib/repo";
import { fmtDate } from "@/lib/format";

export const metadata = { title: "Email" };

export default async function EmailLogView({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const e = await getEmail(id);
  if (!e) notFound();
  const files: string[] = e.attachments ? JSON.parse(e.attachments) : [];
  return (
    <>
      <div className="mb-3 flex gap-4 text-sm">
        <Link href="/admin/emails" className="text-mute-2 hover:text-ink">
          ← Outbox
        </Link>
        {e.booking_id && (
          <Link href={`/admin/bookings/${e.booking_id}`} className="text-mute-2 hover:text-ink">
            Booking →
          </Link>
        )}
        {e.invoice_id && (
          <Link href={`/admin/invoices/${e.invoice_id}`} className="text-mute-2 hover:text-ink">
            Invoice →
          </Link>
        )}
      </div>
      <PageHeader
        title={e.subject}
        sub={
          <span className="flex flex-wrap items-center gap-2">
            <Badge status={e.status} /> to {e.to_email} · {fmtDate(e.created_at, "MMM d, yyyy h:mm a")} · via {e.provider}
            {files.length > 0 && <span>· 📎 {files.join(", ")}</span>}
          </span>
        }
      />
      {e.error && <p className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">{e.error}</p>}
      {e.status === "simulated" && (
        <p className="mb-4 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900">Not delivered — connect an email provider in Settings to send for real.</p>
      )}
      <iframe title="Email" srcDoc={e.html} className="h-[80vh] w-full max-w-3xl rounded-2xl border border-[#e2ded6] bg-white" />
    </>
  );
}
