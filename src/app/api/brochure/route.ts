import { getBrochurePdf } from "@/lib/pdf/render";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const pdf = await getBrochurePdf();
  const download = new URL(req.url).searchParams.has("download");
  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `${download ? "attachment" : "inline"}; filename="David-Slaughter-Photography-Brochure.pdf"`,
      "Cache-Control": "public, max-age=300",
    },
  });
}
