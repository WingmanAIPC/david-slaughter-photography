import "server-only";
import { cache } from "react";
import raw from "@/data/photos.json";
import { categories } from "@/data/categories";
import { all } from "./db";
import { getSetting } from "./repo";
import type { ClientPhoto } from "./photo-types";

export type Photo = {
  id: string;
  category: string;
  src: string;
  thumb: string;
  w: number;
  h: number;
  color: string;
  gallery: string | null;
  order: number;
  file: string;
  pages: string[];
  /** when David uploaded it from the admin; unset for photos that came with the site */
  added?: string;
  /** hidden from the public site in Admin → Photos */
  hidden?: boolean;
};

const builtIn = raw as Photo[];
const builtInById = new Map(builtIn.map((p) => [p.id, p]));

/** A photo that came with the site, by ID or ID prefix: portraits, logos and other fixed images */
export function findPhoto(prefix: string): Photo | undefined {
  return builtInById.get(prefix) ?? builtIn.find((p) => p.id.startsWith(prefix));
}

export function photo(prefix: string): Photo {
  const found = findPhoto(prefix);
  if (!found) throw new Error(`photo ${prefix} not found`);
  return found;
}

/** Where a photo can live: one of the portfolios, or behind the scenes (the About page) */
export const photoHomes = [...categories.map((c) => ({ key: c.slug as string, label: c.title })), { key: "studio", label: "Behind the scenes" }];

export const isBuiltIn = (id: string) => builtInById.has(id);

/** Changes David makes to the photos that came with the site. Stored in the `library` row. */
export type LibraryEdits = { hidden: string[]; moved: Record<string, string> };

export const noEdits: LibraryEdits = { hidden: [], moved: {} };

export type Library = {
  /** every photo, hidden ones included: new uploads first, then the site's photos */
  photos: Photo[];
  /** a photo that's on the website, by ID or ID prefix */
  find(id: string): Photo | undefined;
  /** a category's photos: `first` (David's picks, else the default covers), then new uploads, then the rest in gallery order */
  in(slug: string, first?: string[]): Photo[];
  /** photos that can be picked for the website (not logos or behind-the-scenes shots) */
  portfolio: Photo[];
};

export function buildLibrary(uploads: Photo[], edits: LibraryEdits): Library {
  const hidden = new Set(edits.hidden);
  const photos = [...uploads, ...builtIn].map((p) => {
    const category = edits.moved[p.id] ?? p.category;
    return category === p.category && !hidden.has(p.id) ? p : { ...p, category, hidden: hidden.has(p.id) };
  });
  const visible = photos.filter((p) => !p.hidden);
  const byId = new Map(visible.map((p) => [p.id, p]));
  const find = (id: string) => byId.get(id) ?? visible.find((p) => p.id.startsWith(id));

  return {
    photos,
    find,
    in(slug, first) {
      const list = visible.filter((p) => p.category === slug);
      const cat = categories.find((c) => c.slug === slug);
      if (!cat) return list;
      const lead = (first?.length ? first : cat.covers).flatMap((id) => {
        const p = find(id);
        return p?.category === slug ? [p] : [];
      });
      const leadIds = new Set(lead.map((p) => p.id));
      return [...lead, ...list.filter((p) => !leadIds.has(p.id))];
    },
    portfolio: visible.filter((p) => !["brand", "studio"].includes(p.category)),
  };
}

type UploadRow = { id: string; category: string; src: string; thumb: string; w: number; h: number; color: string; file: string; added_at: string };

export async function readUploads(): Promise<Photo[]> {
  const rows = await all<UploadRow>("SELECT * FROM photos ORDER BY added_at DESC");
  return rows.map((r) => ({
    id: String(r.id),
    category: String(r.category),
    src: String(r.src),
    thumb: String(r.thumb),
    w: Number(r.w),
    h: Number(r.h),
    color: String(r.color),
    gallery: null,
    order: 0,
    file: String(r.file),
    pages: [],
    added: String(r.added_at),
  }));
}

export const readEdits = () => getSetting<LibraryEdits>("library", noEdits);

export async function readLibrary() {
  const [uploads, edits] = await Promise.all([readUploads(), readEdits()]);
  return buildLibrary(uploads, edits);
}

// Public pages are prerendered, so this also runs at build time, before a database may be connected.
export const getLibrary = cache(() => readLibrary().catch(() => buildLibrary([], noEdits)));

export type { ClientPhoto };

export function toClient(p: Photo): ClientPhoto {
  return { id: p.id, src: p.src, thumb: p.thumb, w: p.w, h: p.h, color: p.color, g: p.gallery };
}
