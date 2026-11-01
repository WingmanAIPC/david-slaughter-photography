"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { checkPassword, endSession, requireAdmin, startSession } from "@/lib/auth";
import { setSetting } from "@/lib/repo";
import { photoSection, readContent, readLinks } from "@/lib/content";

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
  const section = photoSection(key, await readContent());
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
