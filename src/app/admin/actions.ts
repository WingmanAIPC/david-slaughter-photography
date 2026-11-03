"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { checkPassword, endSession, requireAdmin, startSession } from "@/lib/auth";
import { run } from "@/lib/db";
import { setSetting } from "@/lib/repo";
import { HERO_MAX, heroPhotos, photoSection, readContent, readLinks, type SiteContent } from "@/lib/content";
import { buildLibrary, findPhoto, isBuiltIn, photoHomes, readEdits, readLibrary, readUploads, type Library } from "@/lib/photos";
import { removeFiles } from "@/lib/storage";
import { categories } from "@/data/categories";

const str = (f: FormData, k: string) => {
  const v = f.get(k);
  return typeof v === "string" && v.trim() !== "" ? v.trim() : null;
};

/** A textarea with one entry per line */
const lines = (f: FormData, k: string) => [...new Set(String(f.get(k) ?? "").split("\n").map((l) => l.trim()).filter(Boolean))];

// ── Auth ────────────────────────────────────────────────────────────

export async function login(_: unknown, form: FormData) {
  const password = String(form.get("password") ?? "");
  if (!process.env.ADMIN_PASSWORD) return { error: "ADMIN_PASSWORD isn’t set in the environment." };
  if (!checkPassword(password)) {
    await new Promise((r) => setTimeout(r, 600));
    return { error: "That password isn’t right." };
  }
  await startSession();
  redirect("/admin");
}

export async function logout() {
  await endSession();
  redirect("/admin/login");
}

// ── Website ─────────────────────────────────────────────────────────

export async function saveSitePhotosAction(key: string, ids: string[]) {
  await requireAdmin();
  const [content, lib] = await Promise.all([readContent(), readLibrary()]);
  const section = photoSection(key, content, lib);
  if (!section) throw new Error("Unknown section");
  const allowed = new Set(section.library.map((p) => p.id));
  const picked = [...new Set(ids)].filter((id) => allowed.has(id)).slice(0, section.max);
  await setSetting("site_content", section.apply(picked));
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function saveClientsAction(form: FormData) {
  await requireAdmin();
  const content = await readContent();
  await setSetting("site_content", { ...content, companies: lines(form, "companies"), schools: lines(form, "schools") });
  revalidatePath("/", "layout");
  redirect("/admin/website?saved=1");
}

// ── Photos ──────────────────────────────────────────────────────────

export type PhotosResult = { ok: true; note?: string } | { ok: false; error: string };

/** A portfolio page shows a cover and two more photos, so it can't go below this */
const MIN_PER_PORTFOLIO = 3;

function tooFew(lib: Library): PhotosResult | null {
  const thin = categories.find((c) => lib.in(c.slug).length < MIN_PER_PORTFOLIO);
  return thin ? { ok: false, error: `${thin.title} needs at least ${MIN_PER_PORTFOLIO} photos on the website, so nothing was changed.` } : null;
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

/** Removes photos from every list David has picked */
function withoutPhotos(content: SiteContent, ids: Set<string>): SiteContent {
  const strip = (list: string[] = []) => list.filter((id) => !ids.has(id));
  return {
    ...content,
    hero: strip(content.hero),
    portfolios: Object.fromEntries(Object.entries(content.portfolios).map(([slug, list]) => [slug, strip(list)])),
    mission: Object.fromEntries(Object.entries(content.mission).map(([key, list]) => [key, strip(list)])),
  };
}

function saved() {
  revalidatePath("/", "layout");
}

/** Adds photos to, or takes them off, the landing page's floating gallery */
export async function featurePhotosAction(ids: string[], on: boolean): Promise<PhotosResult> {
  await requireAdmin();
  const [content, lib] = await Promise.all([readContent(), readLibrary()]);
  const current = heroPhotos(lib, content).map((p) => p.id);
  if (!on) {
    await setSetting("site_content", { ...content, hero: current.filter((id) => !ids.includes(id)) });
    saved();
    return { ok: true };
  }
  const pickable = new Set(lib.portfolio.map((p) => p.id));
  const add = ids.filter((id) => pickable.has(id) && !current.includes(id));
  const skipped = ids.filter((id) => !pickable.has(id)).length;
  if (!add.length && skipped) return { ok: false, error: "Hidden and behind-the-scenes photos can’t float on the landing page." };
  const room = Math.max(0, HERO_MAX - current.length);
  if (add.length && !room) return { ok: false, error: `The landing page already has ${HERO_MAX} photos. Take some off first.` };
  await setSetting("site_content", { ...content, hero: [...current, ...add.slice(0, room)] });
  saved();
  const notes = [
    add.length > room && `The landing page holds ${HERO_MAX}, so ${plural(add.length - room, "photo")} didn’t fit.`,
    skipped > 0 && `${plural(skipped, "hidden or behind-the-scenes photo")} ${skipped === 1 ? "was" : "were"} left off.`,
  ].filter(Boolean);
  return { ok: true, note: notes.join(" ") || undefined };
}

/** Puts photos at the front of their portfolio, after the ones already there, or takes them out of the front */
export async function showFirstAction(ids: string[], on: boolean): Promise<PhotosResult> {
  await requireAdmin();
  const [content, lib] = await Promise.all([readContent(), readLibrary()]);
  const portfolios = { ...content.portfolios };
  for (const c of categories) {
    const current = photoSection(c.slug, content, lib)!.selected;
    const mine = ids.filter((id) => lib.find(id)?.category === c.slug);
    if (!mine.length) continue;
    const next = on ? [...current, ...mine.filter((id) => !current.includes(id))] : current.filter((id) => !mine.includes(id));
    // with nothing left at the front, the portfolio goes back to its default covers
    portfolios[c.slug] = next;
  }
  await setSetting("site_content", { ...content, portfolios });
  saved();
  return { ok: true };
}

export async function movePhotosAction(ids: string[], to: string): Promise<PhotosResult> {
  await requireAdmin();
  if (!photoHomes.some((h) => h.key === to)) return { ok: false, error: "Choose where these photos go." };
  const [content, uploads, edits] = await Promise.all([readContent(), readUploads(), readEdits()]);
  const pick = new Set(ids);
  const moved = { ...edits.moved };
  for (const id of pick) {
    if (!isBuiltIn(id)) continue;
    if (findPhoto(id)!.category === to) delete moved[id];
    else moved[id] = to;
  }
  const nextEdits = { ...edits, moved };
  const nextUploads = uploads.map((p) => (pick.has(p.id) ? { ...p, category: to } : p));
  const problem = tooFew(buildLibrary(nextUploads, nextEdits));
  if (problem) return problem;

  const movedUploads = uploads.filter((p) => pick.has(p.id)).map((p) => p.id);
  if (movedUploads.length) await run(`UPDATE photos SET category = ? WHERE id IN (${movedUploads.map(() => "?").join(", ")})`, [to, ...movedUploads]);
  await setSetting("library", nextEdits);
  // they no longer belong at the front of the portfolio they left
  const strip = (list: string[] = []) => list.filter((id) => !pick.has(id));
  const portfolios = Object.fromEntries(Object.entries(content.portfolios).map(([slug, list]) => [slug, slug === to ? list : strip(list)]));
  await setSetting("site_content", { ...content, portfolios });
  saved();
  return { ok: true };
}

export async function hidePhotosAction(ids: string[], hide: boolean): Promise<PhotosResult> {
  await requireAdmin();
  const [uploads, edits] = await Promise.all([readUploads(), readEdits()]);
  const hidden = new Set(edits.hidden);
  for (const id of ids) {
    if (hide) hidden.add(id);
    else hidden.delete(id);
  }
  const nextEdits = { ...edits, hidden: [...hidden] };
  const problem = hide && tooFew(buildLibrary(uploads, nextEdits));
  if (problem) return problem;
  await setSetting("library", nextEdits);
  saved();
  return { ok: true };
}

/** Deletes photos David uploaded. The site's original photos can only be hidden. */
export async function deletePhotosAction(ids: string[]): Promise<PhotosResult> {
  await requireAdmin();
  const [content, uploads, edits] = await Promise.all([readContent(), readUploads(), readEdits()]);
  const gone = uploads.filter((p) => ids.includes(p.id));
  if (!gone.length) return { ok: false, error: "Only photos you uploaded can be deleted. Hide the others instead." };
  const goneIds = new Set(gone.map((p) => p.id));
  const nextEdits = { ...edits, hidden: edits.hidden.filter((id) => !goneIds.has(id)) };
  const problem = tooFew(buildLibrary(uploads.filter((p) => !goneIds.has(p.id)), nextEdits));
  if (problem) return problem;

  await run(`DELETE FROM photos WHERE id IN (${gone.map(() => "?").join(", ")})`, [...goneIds]);
  await setSetting("library", nextEdits);
  await setSetting("site_content", withoutPhotos(content, goneIds));
  saved();
  // the photos are already off the site; a file left behind in storage is harmless
  await removeFiles(gone.flatMap((p) => [p.src, p.thumb])).catch(() => {});
  const kept = ids.length - gone.length;
  return { ok: true, note: kept ? `${plural(kept, "photo")} came with the site and can only be hidden, so ${kept === 1 ? "it was" : "they were"} kept.` : undefined };
}

// ── Settings ────────────────────────────────────────────────────────

export async function saveLinksAction(form: FormData) {
  await requireAdmin();
  const current = await readLinks();
  await setSetting("business", {
    ...current,
    honeybook: str(form, "honeybook") ?? current.honeybook,
    clientGalleries: str(form, "clientGalleries") ?? current.clientGalleries,
  });
  revalidatePath("/", "layout"); // the public site reads the HoneyBook and Zenfolio links
  redirect("/admin/settings?saved=1");
}
