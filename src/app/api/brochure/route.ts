import { isAdmin } from "@/lib/auth";
import { getBrochurePdf } from "@/lib/pdf/render";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// The brochure lists prices, which are off the public site, so only the admin can open it.
export async function GET(req: Request) {
  if (!(await isAdmin())) return new Response("Not found", { status: 404 });
  const pdf = await getBrochurePdf();
  const download = new URL(req.url).searchParams.has("download");
  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `${download ? "attachment" : "inline"}; filename="David-Slaughter-Photography-Brochure.pdf"`,
      "Cache-Control": "private, no-store",
    },
  });
}
