import { NextResponse } from "next/server";
import { z } from "zod";
import { createBooking, getPricing } from "@/lib/repo";
import { calculateEstimate } from "@/lib/pricing";
import { onInquiry } from "@/lib/automations";

export const runtime = "nodejs";

const schema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(200),
  phone: z.string().trim().max(40).optional().nullable(),
  organization: z.string().trim().max(160).optional().nullable(),
  audience: z.string().max(40).optional().nullable(),
  service: z.string().max(40).optional().nullable(),
  package: z.string().max(40).optional().nullable(),
  quantity: z.number().int().min(0).max(1000).optional().nullable(),
  addons: z.record(z.string(), z.number().int().min(0).max(100)).optional().nullable(),
  travel: z.string().max(40).optional().nullable(),
  event_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional()
    .nullable()
    .or(z.literal("")),
  start_time: z.string().max(10).optional().nullable(),
  location: z.string().trim().max(200).optional().nullable(),
  message: z.string().trim().max(4000).optional().nullable(),
  source: z.enum(["estimator", "form"]).optional(),
  // honeypot — real people never fill this in
  website: z.string().max(0).optional().or(z.literal("")),
});

const hits = new Map<string, number[]>();
function limited(ip: string) {
  const t = Date.now();
  const recent = (hits.get(ip) ?? []).filter((x) => t - x < 10 * 60_000);
  recent.push(t);
  hits.set(ip, recent);
  return recent.length > 8;
}

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  if (limited(ip)) return NextResponse.json({ error: "Too many requests — please try again in a few minutes." }, { status: 429 });

  let data: z.infer<typeof schema>;
  try {
    data = schema.parse(await req.json());
  } catch (e) {
    const msg = e instanceof z.ZodError ? e.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ") : "Invalid request";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
  if (data.website) return NextResponse.json({ ok: true }); // bot

  const pricing = await getPricing();
  const estimate =
    data.service && data.package
      ? calculateEstimate(pricing, {
          service: data.service,
          package: data.package,
          quantity: data.quantity ?? undefined,
          addons: data.addons ?? undefined,
          travel: data.travel ?? undefined,
        })
      : null;

  const booking = await createBooking({
    name: data.name,
    email: data.email,
    phone: data.phone,
    organization: data.organization,
    audience: data.audience,
    service: data.service,
    package: data.package,
    event_date: data.event_date || null,
    start_time: data.start_time,
    location: data.location,
    message: data.message,
    estimate,
    source: data.source ?? (estimate ? "estimator" : "form"),
    status: estimate ? "quoted" : "new",
  });

  const emails = await onInquiry(booking);
  return NextResponse.json({ ok: true, id: booking.id, estimate, emails });
}
