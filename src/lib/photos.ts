import "server-only";
import raw from "@/data/photos.json";
import { categories, type CategorySlug } from "@/data/categories";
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
};

const all = raw as Photo[];
const byId = new Map(all.map((p) => [p.id, p]));

export function photo(prefix: string): Photo {
  const exact = byId.get(prefix);
  if (exact) return exact;
  const found = all.find((p) => p.id.startsWith(prefix));
  if (!found) throw new Error(`photo ${prefix} not found`);
  return found;
}

export function photosIn(slug: CategorySlug | "studio" | "brand"): Photo[] {
  const list = all.filter((p) => p.category === slug);
  const cat = categories.find((c) => c.slug === slug);
  if (!cat) return list;
  // covers first, then the rest in gallery order
  const coverIds = new Set(cat.covers.map((c) => photo(c).id));
  const covers = cat.covers.map((c) => photo(c));
  return [...covers, ...list.filter((p) => !coverIds.has(p.id))];
}

export function countIn(slug: string) {
  return all.filter((p) => p.category === slug).length;
}

export const totalPhotos = all.filter((p) => !["brand", "studio"].includes(p.category)).length;

export type { ClientPhoto };

export function toClient(p: Photo): ClientPhoto {
  return { id: p.id, src: p.src, thumb: p.thumb, w: p.w, h: p.h, color: p.color, g: p.gallery };
}

/** Deterministic shuffle so server/client renders match */
export function seededShuffle<T>(arr: T[], seed = 1): T[] {
  const a = [...arr];
  let s = seed;
  for (let i = a.length - 1; i > 0; i--) {
    s = (s * 9301 + 49297) % 233280;
    const j = Math.floor((s / 233280) * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Categories arranged for the archive explorer's 3×3 board (index 4 = centre, where you start). */
const ARCHIVE_ORDER: CategorySlug[] = ["weddings", "events", "music", "portraits", "sports", "arts", "seniors", "community", "projects"];

export function archiveClusters(perCategory = 54) {
  return ARCHIVE_ORDER.map((slug, n) => {
    const cat = categories.find((c) => c.slug === slug)!;
    const all = photosIn(slug);
    const covers = all.slice(0, cat.covers.length);
    const rest = seededShuffle(all.slice(cat.covers.length), 11 + n);
    return { slug, title: cat.title, short: cat.short, count: all.length, items: [...covers, ...rest].slice(0, perCategory).map(toClient) };
  });
}
