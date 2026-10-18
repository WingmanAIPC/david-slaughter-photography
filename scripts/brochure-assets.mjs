// Pre-renders the brochure photos as JPEGs in assets/brochure so the PDF route
// only bundles these few files. Re-run after changing brochure photos:
//   node scripts/brochure-assets.mjs
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const photos = JSON.parse(fs.readFileSync(path.join(ROOT, "src/data/photos.json"), "utf8"));
const src = fs.readFileSync(path.join(ROOT, "src/lib/pdf/brochure-images.ts"), "utf8");
const ids = [...new Set([...src.matchAll(/"([0-9a-f]{8})"/g)].map((m) => m[1]))];
const WIDTHS = [1400, 900, 700, 500];
const out = path.join(ROOT, "assets/brochure");
fs.mkdirSync(out, { recursive: true });
for (const id of ids) {
  const p = photos.find((x) => x.id.startsWith(id));
  for (const w of WIDTHS) {
    await sharp(path.join(ROOT, "public", p.src)).resize({ width: w, withoutEnlargement: true }).jpeg({ quality: 82 }).toFile(path.join(out, `${id}-${w}.jpg`));
  }
}
console.log(`wrote ${ids.length * WIDTHS.length} files to assets/brochure`);
