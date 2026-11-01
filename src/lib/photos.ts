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

export function findPhoto(prefix: string): Photo | undefined {
  return byId.get(prefix) ?? all.find((p) => p.id.startsWith(prefix));
}

export function photo(prefix: string): Photo {
  const found = findPhoto(prefix);
  if (!found) throw new Error(`photo ${prefix} not found`);
  return found;
}

/** Photos that can be picked in Admin → Website (not logos or behind-the-scenes shots) */
export const portfolioPhotos = all.filter((p) => !["brand", "studio"].includes(p.category));

/** A category's photos: `first` (David's picks, else the default covers), then the rest in gallery order */
export function photosIn(slug: CategorySlug | "studio" | "brand", first?: string[]): Photo[] {
  const list = all.filter((p) => p.category === slug);
  const cat = categories.find((c) => c.slug === slug);
  if (!cat) return list;
  const lead = (first?.length ? first : cat.covers).flatMap((id) => findPhoto(id) ?? []);
  const leadIds = new Set(lead.map((p) => p.id));
  return [...lead, ...list.filter((p) => !leadIds.has(p.id))];
}

export type { ClientPhoto };

export function toClient(p: Photo): ClientPhoto {
  return { id: p.id, src: p.src, thumb: p.thumb, w: p.w, h: p.h, color: p.color, g: p.gallery };
}
