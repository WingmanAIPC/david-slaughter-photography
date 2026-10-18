import Link from "next/link";
import { addMonths, endOfMonth, endOfWeek, format, startOfMonth, startOfWeek, addDays, parseISO } from "date-fns";
import { Card, PageHeader } from "@/components/admin/ui";
import { ConfirmButton, CopyButton, SubmitButton } from "@/components/admin/confirm-button";
import { blocksBetween, bookingsBetween, getPricing } from "@/lib/repo";
import { calendarFeedUrl } from "@/lib/calendar";
import { fmtTime, todayISO } from "@/lib/format";
import { createBlockAction, deleteBlockAction } from "../../actions";

export const metadata = { title: "Calendar" };

const tone: Record<string, string> = {
  booked: "bg-emerald-500 text-white",
  completed: "bg-neutral-400 text-white",
  quoted: "bg-violet-200 text-violet-950",
  contacted: "bg-amber-200 text-amber-950",
  new: "bg-[#2f3dff] text-white",
};

export default async function CalendarPage({ searchParams }: { searchParams: Promise<{ m?: string }> }) {
  const { m } = await searchParams;
  const month = m && /^\d{4}-\d{2}$/.test(m) ? parseISO(m + "-01") : startOfMonth(new Date());
  const gridStart = startOfWeek(startOfMonth(month));
  const gridEnd = endOfWeek(endOfMonth(month));
  const iso = (d: Date) => format(d, "yyyy-MM-dd");
  const [bookings, blocks, pricing] = await Promise.all([bookingsBetween(iso(gridStart), iso(gridEnd)), blocksBetween(iso(gridStart), iso(gridEnd)), getPricing()]);
  const today = todayISO();

  const days: Date[] = [];
  for (let d = gridStart; d <= gridEnd; d = addDays(d, 1)) days.push(d);

  const svc = (k: string | null) => pricing.services.find((s) => s.key === k)?.label ?? "Shoot";
  const prev = format(addMonths(month, -1), "yyyy-MM");
  const next = format(addMonths(month, 1), "yyyy-MM");
  const monthBookings = bookings.filter((b) => b.event_date!.slice(0, 7) === format(month, "yyyy-MM"));

  return (
    <>
      <PageHeader
        title="Calendar"
        sub="Booked shoots, holds and days you’re unavailable. Blocked days are greyed out on the public date picker."
        actions={
          <div className="flex items-center gap-1">
            <Link href={`/admin/calendar?m=${prev}`} className="btn btn-ghost !px-3" aria-label="Previous month">
              ←
            </Link>
            <Link href="/admin/calendar" className="btn btn-ghost">
              Today
            </Link>
            <Link href={`/admin/calendar?m=${next}`} className="btn btn-ghost !px-3" aria-label="Next month">
              →
            </Link>
          </div>
        }
      />

      <div className="grid gap-6 xl:grid-cols-[1fr_320px]">
        <div className="overflow-hidden rounded-2xl border border-[#e2ded6] bg-white">
          <div className="flex items-baseline justify-between border-b border-[#eeebe5] px-5 py-4">
            <h2 className="text-2xl font-medium tracking-[-0.03em]">{format(month, "MMMM yyyy")}</h2>
            <span className="text-sm text-mute-2">
              {monthBookings.filter((b) => b.status === "booked").length} booked · {monthBookings.filter((b) => b.status !== "booked").length} pending
            </span>
          </div>
          <div className="grid grid-cols-7 border-b border-[#eeebe5] text-center text-[11px] font-semibold uppercase tracking-[0.08em] text-mute-2">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
              <div key={d} className="py-2">
                {d}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7">
            {days.map((d) => {
              const key = iso(d);
              const inMonth = d.getMonth() === month.getMonth();
              const dayBookings = bookings.filter((b) => b.event_date === key);
              const dayBlocks = blocks.filter((b) => b.start_date <= key && b.end_date >= key);
              const blocked = dayBlocks.some((b) => b.kind === "blocked");
              return (
                <div
                  key={key}
                  className={`min-h-[92px] border-b border-r border-[#f1eee9] p-1.5 md:min-h-[118px] md:p-2 ${inMonth ? "" : "bg-paper/50 text-mute"} ${
                    blocked ? "bg-[repeating-linear-gradient(135deg,#f3f1ec_0_6px,#fff_6px_12px)]" : ""
                  }`}
                >
                  <div className="mb-1 flex justify-end">
                    <span className={`grid h-6 w-6 place-items-center rounded-full text-[12px] tabular-nums ${key === today ? "bg-ink font-semibold text-white" : ""}`}>
                      {d.getDate()}
                    </span>
                  </div>
                  <div className="space-y-1">
                    {dayBookings.map((b) => (
                      <Link
                        key={b.id}
                        href={`/admin/bookings/${b.id}`}
                        className={`block truncate rounded-md px-1.5 py-1 text-[11px] font-medium leading-tight ${tone[b.status] ?? "bg-neutral-200"}`}
                        title={`${b.name} — ${svc(b.service)} (${b.status})`}
                      >
                        {b.start_time ? `${fmtTime(b.start_time)} ` : ""}
                        {b.name}
                      </Link>
                    ))}
                    {dayBlocks.map((k) => (
                      <div key={k.id} className="truncate rounded-md border border-dashed border-neutral-300 bg-white/80 px-1.5 py-1 text-[11px] text-mute-2" title={k.title}>
                        {k.kind === "hold" ? "Hold: " : "⊘ "}
                        {k.title}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
          <div className="flex flex-wrap gap-4 px-5 py-3 text-[12px] text-mute-2">
            <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-sm bg-emerald-500" /> Booked</span>
            <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-sm bg-violet-200" /> Quoted</span>
            <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-sm bg-amber-200" /> Contacted</span>
            <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-sm bg-[#2f3dff]" /> New request</span>
            <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-sm border border-dashed border-neutral-400" /> Blocked / hold</span>
          </div>
        </div>

        <div className="space-y-6">
          <Card title="Block off dates">
            <form action={createBlockAction} className="space-y-3">
              <input name="title" placeholder="Vacation, personal, other job…" className="field" required />
              <div className="grid grid-cols-2 gap-2">
                <label className="text-[12px] text-mute-2">
                  From
                  <input name="start_date" type="date" required className="field mt-1" />
                </label>
                <label className="text-[12px] text-mute-2">
                  To
                  <input name="end_date" type="date" className="field mt-1" />
                </label>
              </div>
              <select name="kind" className="field" defaultValue="blocked">
                <option value="blocked">Unavailable (hidden from clients)</option>
                <option value="hold">Tentative hold (still bookable)</option>
              </select>
              <SubmitButton className="btn btn-dark w-full">Add to calendar</SubmitButton>
            </form>
          </Card>

          <Card title="This month">
            {blocks.length === 0 && monthBookings.length === 0 ? (
              <p className="text-sm text-mute-2">Nothing scheduled.</p>
            ) : (
              <ul className="space-y-2 text-sm">
                {monthBookings.map((b) => (
                  <li key={b.id} className="flex justify-between gap-2">
                    <Link href={`/admin/bookings/${b.id}`} className="truncate hover:underline">
                      {format(parseISO(b.event_date!), "MMM d")} · {b.name}
                    </Link>
                    <span className="shrink-0 capitalize text-mute-2">{b.status}</span>
                  </li>
                ))}
                {blocks.map((k) => (
                  <li key={k.id} className="flex items-center justify-between gap-2">
                    <span className="truncate text-mute-2">
                      {format(parseISO(k.start_date), "MMM d")}
                      {k.end_date !== k.start_date ? `–${format(parseISO(k.end_date), "MMM d")}` : ""} · {k.title}
                    </span>
                    <form action={deleteBlockAction.bind(null, k.id)}>
                      <ConfirmButton message="Remove this block?" className="text-[12px] text-red-700 hover:underline">
                        Remove
                      </ConfirmButton>
                    </form>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card title="Sync to your phone">
            <p className="mb-3 text-sm text-mute-2">
              Subscribe in Google Calendar (Other calendars → From URL) or Apple Calendar (File → New Calendar Subscription). Keep this link private.
            </p>
            <code className="mb-3 block break-all rounded-lg bg-paper p-2.5 text-[11px]">{calendarFeedUrl()}</code>
            <CopyButton text={calendarFeedUrl()} label="Copy calendar link" />
          </Card>
        </div>
      </div>
    </>
  );
}
