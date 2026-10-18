import Link from "next/link";
import { Badge, Card, Empty, PageHeader, Tabs } from "@/components/admin/ui";
import { BOOKING_STATUSES, bookingCounts, getPricing, listBookings } from "@/lib/repo";
import { money } from "@/lib/pricing";
import { ago, audienceLabels, fmtDate } from "@/lib/format";

export const metadata = { title: "Bookings" };

export default async function BookingsPage({ searchParams }: { searchParams: Promise<{ status?: string; q?: string }> }) {
  const { status = "all", q = "" } = await searchParams;
  const [rows, counts, pricing] = await Promise.all([listBookings({ status, q }), bookingCounts(), getPricing()]);
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  const svc = (k: string | null) => pricing.services.find((x) => x.key === k)?.label ?? "—";

  return (
    <>
      <PageHeader
        title="Bookings"
        sub="Every inquiry, estimate and confirmed shoot."
        actions={
          <Link href="/admin/bookings/new" className="btn btn-dark">
            + Add booking
          </Link>
        }
      />
      <Tabs
        active={status}
        items={[
          { key: "all", label: "All", href: "/admin/bookings", count: total },
          ...BOOKING_STATUSES.map((s) => ({ key: s, label: s, href: `/admin/bookings?status=${s}`, count: counts[s] ?? 0 })),
        ]}
      />
      <form className="mb-4" action="/admin/bookings">
        {status !== "all" && <input type="hidden" name="status" value={status} />}
        <input name="q" defaultValue={q} placeholder="Search name, email, school, venue…" className="field max-w-md" />
      </form>

      <Card className="!p-0">
        {rows.length === 0 ? (
          <div className="p-6">
            <Empty>No bookings {status !== "all" ? `marked “${status}”` : "yet"}.</Empty>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-sm">
              <thead>
                <tr className="border-b border-[#eeebe5] text-left text-[12px] uppercase tracking-[0.06em] text-mute-2">
                  <th className="px-5 py-3 font-semibold">Client</th>
                  <th className="px-3 py-3 font-semibold">Service</th>
                  <th className="px-3 py-3 font-semibold">Event date</th>
                  <th className="px-3 py-3 text-right font-semibold">Estimate</th>
                  <th className="px-3 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 text-right font-semibold">Received</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((b) => (
                  <tr key={b.id} className="border-b border-[#f1eee9] last:border-0 hover:bg-paper/50">
                    <td className="px-5 py-3">
                      <Link href={`/admin/bookings/${b.id}`} className="block">
                        <span className="font-medium">{b.name}</span>
                        <span className="block text-[13px] text-mute-2">
                          {b.organization || b.email}
                          {b.audience ? ` · ${audienceLabels[b.audience]?.split(" ")[0] ?? b.audience}` : ""}
                        </span>
                      </Link>
                    </td>
                    <td className="px-3 py-3">{svc(b.service)}</td>
                    <td className="px-3 py-3 tabular-nums">{b.event_date ? fmtDate(b.event_date, "MMM d, yyyy") : <span className="text-mute">—</span>}</td>
                    <td className="px-3 py-3 text-right tabular-nums">{b.estimate_total ? money(b.estimate_total) : <span className="text-mute">—</span>}</td>
                    <td className="px-3 py-3">
                      <Badge status={b.status} />
                    </td>
                    <td className="px-5 py-3 text-right text-mute-2">{ago(b.created_at)}</td>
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
