import { blocksBetween, bookingsBetween, getPricing } from "@/lib/repo";
import { addDaysISO, todayISO } from "@/lib/format";
import { siteUrl } from "@/lib/site";
import { calendarKey } from "@/lib/calendar";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const esc = (s: string) => s.replace(/[\\;,]/g, (m) => "\\" + m).replace(/\n/g, "\\n");
const dt = (d: string) => d.replace(/-/g, "");
const stamp = () => new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");

export async function GET(req: Request) {
  if (new URL(req.url).searchParams.get("key") !== calendarKey()) return new Response("Forbidden", { status: 403 });
  const from = addDaysISO(todayISO(), -180);
  const to = addDaysISO(todayISO(), 730);
  const [bookings, blocks, pricing] = await Promise.all([bookingsBetween(from, to), blocksBetween(from, to), getPricing()]);

  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//David Slaughter Photography//Bookings//EN", "X-WR-CALNAME:DS Photography Bookings"];
  for (const b of bookings) {
    const svc = pricing.services.find((s) => s.key === b.service)?.label ?? "Shoot";
    const title = `${b.status === "booked" ? "" : `[${b.status.toUpperCase()}] `}${svc} — ${b.name}`;
    lines.push("BEGIN:VEVENT", `UID:${b.id}@davidslaughter`, `DTSTAMP:${stamp()}`);
    if (b.start_time) {
      const start = `${dt(b.event_date!)}T${b.start_time.replace(":", "")}00`;
      const endTime = b.end_time || `${String(Math.min(23, Number(b.start_time.slice(0, 2)) + 3)).padStart(2, "0")}${b.start_time.slice(2)}`;
      lines.push(`DTSTART:${start}`, `DTEND:${dt(b.event_date!)}T${endTime.replace(":", "")}00`);
    } else {
      lines.push(`DTSTART;VALUE=DATE:${dt(b.event_date!)}`, `DTEND;VALUE=DATE:${dt(addDaysISO(b.event_date!, 1))}`);
    }
    lines.push(`SUMMARY:${esc(title)}`);
    if (b.location) lines.push(`LOCATION:${esc(b.location)}`);
    lines.push(`DESCRIPTION:${esc(`${b.email}${b.phone ? " · " + b.phone : ""}\n${siteUrl(`/admin/bookings/${b.id}`)}`)}`, "END:VEVENT");
  }
  for (const k of blocks) {
    lines.push(
      "BEGIN:VEVENT",
      `UID:${k.id}@davidslaughter`,
      `DTSTAMP:${stamp()}`,
      `DTSTART;VALUE=DATE:${dt(k.start_date)}`,
      `DTEND;VALUE=DATE:${dt(addDaysISO(k.end_date, 1))}`,
      `SUMMARY:${esc(`${k.kind === "blocked" ? "Unavailable" : "Hold"}: ${k.title}`)}`,
      "END:VEVENT"
    );
  }
  lines.push("END:VCALENDAR");
  return new Response(lines.join("\r\n"), { headers: { "Content-Type": "text/calendar; charset=utf-8" } });
}
