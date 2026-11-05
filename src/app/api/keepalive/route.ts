import { NextResponse } from "next/server";
import { one } from "@/lib/db";

export const dynamic = "force-dynamic";

/**
 * Vercel Cron calls this once a day (vercel.json). Supabase pauses free projects after
 * a week without database activity, and the public pages are cached, so a quiet week
 * would otherwise take the admin (and the next build) down.
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret && req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }
  await one("SELECT 1 AS ok");
  return NextResponse.json({ ok: true });
}
