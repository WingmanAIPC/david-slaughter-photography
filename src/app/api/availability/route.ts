import { NextResponse } from "next/server";
import { unavailableDates } from "@/lib/repo";
import { addDaysISO, todayISO } from "@/lib/format";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const from = todayISO();
  const dates = await unavailableDates(from, addDaysISO(from, 540));
  return NextResponse.json({ unavailable: dates }, { headers: { "Cache-Control": "public, max-age=60" } });
}
