import { format, formatDistanceToNowStrict, parseISO } from "date-fns";

export function fmtDate(iso: string | null | undefined, pattern = "EEE, MMM d, yyyy") {
  if (!iso) return "—";
  const d = iso.length === 10 ? parseISO(iso + "T12:00:00") : parseISO(iso);
  return format(d, pattern);
}

export function fmtShort(iso: string | null | undefined) {
  return fmtDate(iso, "MMM d");
}

export function ago(iso: string | null | undefined) {
  if (!iso) return "—";
  return formatDistanceToNowStrict(parseISO(iso), { addSuffix: true });
}

export function fmtTime(t: string | null | undefined) {
  if (!t) return "";
  const [h, m] = t.split(":").map(Number);
  const d = new Date(2000, 0, 1, h, m);
  return format(d, m ? "h:mm a" : "h a");
}

export function firstName(name: string) {
  return name.trim().split(/\s+/)[0] ?? name;
}

export function todayISO() {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

export function addDaysISO(iso: string, days: number) {
  const d = new Date(iso + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export const statusTone: Record<string, string> = {
  new: "bg-[#2f3dff] text-white",
  contacted: "bg-amber-200 text-amber-950",
  quoted: "bg-violet-200 text-violet-950",
  booked: "bg-emerald-300 text-emerald-950",
  completed: "bg-neutral-300 text-neutral-900",
  declined: "bg-neutral-200 text-neutral-500 line-through",
  draft: "bg-neutral-200 text-neutral-700",
  sent: "bg-[#2f3dff] text-white",
  partial: "bg-amber-200 text-amber-950",
  paid: "bg-emerald-300 text-emerald-950",
  void: "bg-neutral-200 text-neutral-500 line-through",
  simulated: "bg-amber-100 text-amber-900",
  failed: "bg-red-200 text-red-900",
};

export const audienceLabels: Record<string, string> = {
  "athletic-director": "Athletic director / school",
  couple: "Couple getting married",
  parent: "Parent / family",
  agency: "Marketing agency / brand",
  organization: "Church / nonprofit / organization",
  other: "Something else",
};
