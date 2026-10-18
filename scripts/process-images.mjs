// Converts the raw images scraped from davidslaughter.net (Zenfolio) into
// optimized WebP files grouped by category, and writes src/data/photos.json.
//
// Usage: node scripts/process-images.mjs <rawDir> <manifest_raw.json>
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { fileURLToPath } from "node:url";

const [, , RAW_DIR, MANIFEST] = process.argv;
if (!RAW_DIR || !MANIFEST) {
  console.error("usage: node scripts/process-images.mjs <rawDir> <manifest_raw.json>");
  process.exit(1);
}

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "public", "work");
const DATA = path.join(ROOT, "src", "data", "photos.json");

// Zenfolio gallery alias -> site category
const GALLERY_TO_CATEGORY = {
  marriage: "weddings",
  sports: "sports",
  "student--sports": "sports",
  "event-portfolio": "events",
  "music-portfolio": "music",
  "the-arts-portfolio": "arts",
  "portrait-portfolio": "portraits",
  "business-portfolio": "portraits",
  "student-portfolio": "seniors",
  "2025-highschool-camp": "community",
  "2024-zoo-project": "projects",
};

// Zenfolio page -> site category, for images placed directly on pages
const PAGE_TO_CATEGORY = {
  weddings: "weddings",
  athletics: "sports",
  "mission-work": "community",
  "find-your-event": "community",
  about: "studio",
};

// Specific page images with a known home
const OVERRIDES = {
  "7432853a-a9ca-4628-ba99-ccff8c87423b": "weddings",
  "76a3b538-8059-4fdf-9f80-6db4981a7419": "sports",
  "aaacdd6b-bfcf-4b2b-8ac8-2c5d597d7648": "music",
  "090eba58": "studio",
  "7cf7e6b1-2b4d-430f-8e38-bc561a570c87": "brand",
  "d37d44b9": "brand",
};

function categoryFor(item) {
  const byPrefix = Object.entries(OVERRIDES).find(([k]) => item.id.startsWith(k));
  if (byPrefix) return byPrefix[1];
  if (item.gallery) return GALLERY_TO_CATEGORY[item.gallery] ?? "projects";
  for (const p of item.pages ?? []) if (PAGE_TO_CATEGORY[p]) return PAGE_TO_CATEGORY[p];
  return "projects";
}

function toHex({ r, g, b }) {
  return "#" + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");
}

const raw = JSON.parse(fs.readFileSync(MANIFEST, "utf8"));
const results = [];
let done = 0;
let skipped = 0;

async function processOne(item) {
  const src = path.join(RAW_DIR, `${item.id}.jpg`);
  if (!fs.existsSync(src)) return skipped++;
  const cat = categoryFor(item);
  const isBrand = cat === "brand";
  const dir = path.join(OUT, cat);
  fs.mkdirSync(path.join(dir, "thumb"), { recursive: true });
  try {
    const img = sharp(src, { failOn: "none" }).rotate();
    const meta = await img.metadata();
    if (!meta.width || !meta.height) return skipped++;
    const ext = isBrand ? "png" : "webp";
    const full = path.join(dir, `${item.id}.${ext}`);
    const thumb = path.join(dir, "thumb", `${item.id}.webp`);
    if (!fs.existsSync(full)) {
      const pipe = sharp(src, { failOn: "none" }).rotate().resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true });
      await (isBrand ? pipe.png() : pipe.webp({ quality: 80 })).toFile(full);
    }
    if (!fs.existsSync(thumb)) {
      await sharp(src, { failOn: "none" }).rotate().resize({ width: 720, height: 720, fit: "inside", withoutEnlargement: true }).webp({ quality: 70 }).toFile(thumb);
    }
    const out = await sharp(full).metadata();
    let color = item.color;
    if (!color) {
      const { dominant } = await sharp(thumb).stats();
      color = toHex(dominant);
    }
    results.push({
      id: item.id,
      category: cat,
      src: `/work/${cat}/${item.id}.${ext}`,
      thumb: `/work/${cat}/thumb/${item.id}.webp`,
      w: out.width,
      h: out.height,
      color,
      gallery: item.gallery ?? null,
      order: item.order ?? 9999,
      file: item.fileName,
      pages: item.pages ?? [],
    });
  } catch (e) {
    skipped++;
    console.warn("skip", item.id, e.message);
  }
  done++;
  if (done % 200 === 0) console.log(`${done}/${raw.length}`);
}

const queue = [...raw];
await Promise.all(
  Array.from({ length: 8 }, async () => {
    while (queue.length) await processOne(queue.shift());
  })
);

results.sort((a, b) => a.category.localeCompare(b.category) || (a.gallery ?? "").localeCompare(b.gallery ?? "") || a.order - b.order);
fs.mkdirSync(path.dirname(DATA), { recursive: true });
fs.writeFileSync(DATA, JSON.stringify(results));
const counts = results.reduce((m, r) => ((m[r.category] = (m[r.category] ?? 0) + 1), m), {});
console.log("done", results.length, "skipped", skipped, counts);
