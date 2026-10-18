import "server-only";
import path from "node:path";
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { BROCHURE_COVER, BROCHURE_PORTRAIT, BROCHURE_STRIP } from "./brochure-images";
import sharp from "sharp";
import { renderToBuffer } from "@react-pdf/renderer";
import { BrochureDoc, type PdfImage } from "./brochure-doc";
import { InvoiceDoc } from "./invoice-doc";
import { getBusiness, getPricing, invoiceItems, paymentsFor, type Invoice } from "../repo";
import { photo } from "../photos";
import { categories } from "@/data/categories";
import { serviceForCategory, startingAt } from "../pricing";
import { siteUrl } from "../site";

// Brochure photos are pre-rendered into assets/brochure (scripts/brochure-assets.mjs) so
// serverless functions only bundle those few files, not the whole /public library.
async function jpg(prefix: string, width: 1400 | 900 | 700 | 500): Promise<PdfImage> {
  try {
    return { data: await readFile(path.join(process.cwd(), "assets", "brochure", `${prefix}-${width}.jpg`)), format: "jpg" };
  } catch {
    // photo changed without re-running the script — fetch the public file and convert it
    const source = Buffer.from(await (await fetch(siteUrl(photo(prefix).src))).arrayBuffer());
    const data = await sharp(source).resize({ width, withoutEnlargement: true }).jpeg({ quality: 82 }).toBuffer();
    return { data, format: "jpg" };
  }
}

let brochureCache: { key: string; pdf: Buffer } | null = null;

export async function getBrochurePdf() {
  const [pricing, business] = await Promise.all([getPricing(), getBusiness()]);
  const key = createHash("sha1").update(JSON.stringify([pricing, business, siteUrl()])).digest("hex");
  if (brochureCache?.key === key) return brochureCache.pdf;

  const featured = ["sports", "weddings", "events", "music", "arts", "portraits"] as const;
  const cats = categories.filter((c) => (featured as readonly string[]).includes(c.slug));
  const images = {
    cover: await jpg(BROCHURE_COVER, 1400),
    portrait: await jpg(BROCHURE_PORTRAIT, 900),
    strip: await Promise.all(BROCHURE_STRIP.map((id) => jpg(id, 500))),
    categories: await Promise.all(
      featured.map(async (slug) => {
        const c = cats.find((x) => x.slug === slug)!;
        const svc = serviceForCategory(pricing, slug);
        return { title: c.title, line: c.kicker, from: svc ? startingAt(svc) : null, image: await jpg(c.covers[0], 700) };
      })
    ),
  };
  const pdf = await renderToBuffer(<BrochureDoc pricing={pricing} business={business} images={images} siteUrl={siteUrl()} />);
  brochureCache = { key, pdf };
  return pdf;
}

export async function getInvoicePdf(invoice: Invoice) {
  const [business, payments] = await Promise.all([getBusiness(), paymentsFor(invoice.id)]);
  return renderToBuffer(
    <InvoiceDoc invoice={invoice} items={invoiceItems(invoice)} payments={payments} business={business} payUrl={siteUrl(`/i/${invoice.token}`)} />
  );
}
