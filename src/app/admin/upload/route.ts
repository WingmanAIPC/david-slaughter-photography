import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import sharp, { type OutputInfo } from "sharp";
import { isAdmin } from "@/lib/auth";
import { run } from "@/lib/db";
import { photoHomes } from "@/lib/photos";
import { storageReady, storeFile } from "@/lib/storage";

export const runtime = "nodejs";
export const maxDuration = 60;

const fail = (error: string, status = 400) => NextResponse.json({ error }, { status });

function toHex({ r, g, b }: { r: number; g: number; b: number }) {
  return "#" + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");
}

/**
 * One photo from Admin → Photos. The browser shrinks it first (Vercel caps a request
 * at 4.5 MB); here it becomes the same 1600px WebP + 720px thumbnail as the original import.
 */
export async function POST(req: Request) {
  if (!(await isAdmin())) return fail("You’ve been signed out. Sign in again and retry.", 401);
  if (!storageReady()) return fail("Photo storage isn’t connected yet, so uploads can’t be saved.", 503);

  const form = await req.formData();
  const file = form.get("file");
  const category = String(form.get("category") ?? "");
  const name = String(form.get("name") ?? "photo").slice(0, 200);
  if (!(file instanceof Blob) || file.size === 0) return fail("No photo was received.");
  if (!photoHomes.some((h) => h.key === category)) return fail("Choose where these photos go.");

  const input = Buffer.from(await file.arrayBuffer());
  const id = randomUUID();
  let full: { data: Buffer; info: OutputInfo };
  let thumb: Buffer;
  try {
    full = await sharp(input, { failOn: "none" }).rotate().resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true }).webp({ quality: 80 }).toBuffer({ resolveWithObject: true });
    thumb = await sharp(input, { failOn: "none" }).rotate().resize({ width: 720, height: 720, fit: "inside", withoutEnlargement: true }).webp({ quality: 72 }).toBuffer();
  } catch {
    return fail("That file couldn’t be opened as a photo.", 422);
  }
  const { dominant } = await sharp(thumb).stats();

  const [src, thumbUrl] = await Promise.all([
    storeFile(`photos/${id}.webp`, full.data, "image/webp"),
    storeFile(`photos/thumb/${id}.webp`, thumb, "image/webp"),
  ]);
  const added = new Date().toISOString();
  const photo = { id, category, src, thumb: thumbUrl, w: full.info.width, h: full.info.height, color: toHex(dominant), file: name, added };
  await run("INSERT INTO photos (id, category, src, thumb, w, h, color, file, added_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)", [
    id,
    category,
    src,
    thumbUrl,
    photo.w,
    photo.h,
    photo.color,
    name,
    added,
  ]);
  revalidatePath("/", "layout");
  return NextResponse.json({ photo });
}
