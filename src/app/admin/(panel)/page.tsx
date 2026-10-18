import Link from "next/link";
import { Badge, Card, Empty, PageHeader, Stat } from "@/components/admin/ui";
import { dashboardStats, getPricing, listEmails } from "@/lib/repo";
import { money } from "@/lib/pricing";
import { ago, fmtDate, fmtTime } from "@/lib/format";

export default async function Dashboard() {
  const [s, pricing, emails] = await Promise.all([dashboardStats(), getPricing(), listEmails({ limit: 6 })]);
  const svc = (k: string | null) => pricing.services.find((x) => x.key === k)?.label ?? "General inquiry";
  const hour = new Date().getHours();
  const greet = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

  return (
    <>
      <PageHeader
        title={`${greet}, David.`}
        sub="Here’s what’s happening with your bookings."
        actions={
          <>
            <Link href="/admin/bookings/new" className="btn btn-ghost">
              + Add booking
            </Link>
            <Link href="/admin/invoices/new" className="btn btn-dark">
              + New invoice
            </Link>
          </>
        }
      />

      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="New requests" value={s.counts.new ?? 0} hint={`${s.counts.quoted ?? 0} quoted · ${s.counts.contacted ?? 0} contacted`} href="/admin/bookings?status=new" />
        <Stat label="Booked" value={s.counts.booked ?? 0} hint="upcoming & confirmed" href="/admin/bookings?status=booked" />
        <Stat label="Outstanding" value={money(s.outstanding.amount)} hint={`${s.outstanding.count} open invoice${s.outstanding.count === 1 ? "" : "s"}`} href="/admin/invoices?status=sent" />
        <Stat label="Paid · 30 days" value={money(s.paid30)} hint="via Stripe & manual" href="/admin/invoices?status=paid" />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.3fr_1fr]">
        <Card title="Coming up" action={<Link href="/admin/calendar" className="text-[13px] text-mute-2 hover:text-ink">Calendar →</Link>}>
          {s.upcoming.length === 0 ? (
            <Empty>No upcoming shoots yet. New inquiries with dates will show here.</Empty>
          ) : (
            <ul className="divide-y divide-[#eeebe5]">
              {s.upcoming.map((b) => (
                <li key={b.id}>
                  <Link href={`/admin/bookings/${b.id}`} className="flex items-center gap-4 py-3 hover:opacity-80">
                    <div className="w-14 shrink-0 rounded-lg bg-paper py-1.5 text-center">
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-mute-2">{fmtDate(b.event_date, "MMM")}</p>
                      <p className="text-xl font-medium tabular-nums leading-none">{fmtDate(b.event_date, "d")}</p>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">{b.name}</p>
                      <p className="truncate text-sm text-mute-2">
                        {svc(b.service)}
                        {b.start_time ? ` · ${fmtTime(b.start_time)}` : ""}
                        {b.location ? ` · ${b.location}` : ""}
                      </p>
                    </div>
                    <Badge status={b.status} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card title="Latest requests" action={<Link href="/admin/bookings" className="text-[13px] text-mute-2 hover:text-ink">All →</Link>}>
          {s.recent.length === 0 ? (
            <Empty>
              No requests yet. Share your <Link href="/estimate" className="underline" target="_blank">estimator</Link> or{" "}
              <Link href="/book" className="underline" target="_blank">booking page</Link>.
            </Empty>
          ) : (
            <ul className="divide-y divide-[#eeebe5]">
              {s.recent.map((b) => (
                <li key={b.id}>
                  <Link href={`/admin/bookings/${b.id}`} className="flex items-center justify-between gap-3 py-3 hover:opacity-80">
                    <div className="min-w-0">
                      <p className="truncate font-medium">{b.name}</p>
                      <p className="truncate text-sm text-mute-2">
                        {svc(b.service)} · {ago(b.created_at)}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-3">
                      {b.estimate_total ? <span className="text-sm tabular-nums">{money(b.estimate_total)}</span> : null}
                      <Badge status={b.status} />
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Card title="Recent emails" className="mt-6" action={<Link href="/admin/emails" className="text-[13px] text-mute-2 hover:text-ink">Automations →</Link>}>
        {emails.length === 0 ? (
          <Empty>Automated emails you send will be logged here.</Empty>
        ) : (
          <ul className="divide-y divide-[#eeebe5] text-sm">
            {emails.map((e) => (
              <li key={e.id}>
                <Link href={`/admin/emails/log/${e.id}`} className="flex items-center justify-between gap-4 py-2.5 hover:opacity-80">
                  <span className="min-w-0 truncate">
                    <span className="font-medium">{e.subject}</span> <span className="text-mute-2">→ {e.to_email}</span>
                  </span>
                  <span className="flex shrink-0 items-center gap-3 text-mute-2">
                    {ago(e.created_at)} <Badge status={e.status} />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
