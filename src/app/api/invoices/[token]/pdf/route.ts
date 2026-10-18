import { getInvoiceByToken } from "@/lib/repo";
import { getInvoicePdf } from "@/lib/pdf/render";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const invoice = await getInvoiceByToken(token);
  if (!invoice) return new Response("Not found", { status: 404 });
  const pdf = await getInvoicePdf(invoice);
  const inline = new URL(req.url).searchParams.has("inline");
  const name = `${invoice.kind === "quote" ? "Quote" : "Invoice"}-${invoice.number}.pdf`;
  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `${inline ? "inline" : "attachment"}; filename="${name}"`,
      "Cache-Control": "no-store",
    },
  });
}
