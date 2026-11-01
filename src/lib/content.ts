import "server-only";
import { cache } from "react";
import { categories, categoryBySlug, type CategorySlug } from "@/data/categories";
import { MISSION_DEFAULT_COUNT, missionPlaces } from "@/data/mission";
import { findPhoto, photosIn, portfolioPhotos, type Photo } from "./photos";
import { getSetting } from "./repo";
import { site } from "./site";

/** What David controls from Admin → Website. Stored as one row in `settings`. */
export type SiteContent = {
  /** landing page slideshow, in order */
  hero: string[];
  /** photos shown first in each portfolio; the first is its cover */
  portfolios: Partial<Record<CategorySlug, string[]>>;
  /** photos under each mission place on the About page */
  mission: Record<string, string[]>;
  companies: string[];
  schools: string[];
};

export const defaultContent: SiteContent = {
  hero: ["7432853a", "8a443324", "25c077a5", "15a87744", "37020316", "222f8c80"],
  portfolios: {},
  mission: {},
  // starter list from names in David's photo files and press links, for him to confirm
  companies: ["Kroger", "Crossroads", "City Gospel Mission", "Educational Theatre Association", "Leadercast", "Catalyst"],
  schools: ["Withrow", "Finneytown", "St. Bernard", "Beechwood", "Wilmington", "Clinton-Massie"],
};

/** Where the site sends people, from Admin → Settings. Stored in the `business` row. */
export type Links = { honeybook: string; clientGalleries: string };

export const defaultLinks: Links = { honeybook: site.honeybook, clientGalleries: site.clientGalleries };

export const readContent = () => getSetting<SiteContent>("site_content", defaultContent);
export const readLinks = () => getSetting<Links>("business", defaultLinks);

// Public pages are prerendered, so these also run at build time, before a database may be connected.
export const getContent = cache(() => readContent().catch(() => defaultContent));
export const getLinks = cache(() => readLinks().catch(() => defaultLinks));

const resolve = (ids: string[]) => ids.flatMap((id) => findPhoto(id) ?? []);

export function heroPhotos(content: SiteContent) {
  const picked = resolve(content.hero);
  return picked.length ? picked : resolve(defaultContent.hero);
}

export function missionPhotos(content: SiteContent, key: string) {
  const place = missionPlaces.find((m) => m.key === key);
  const picked = resolve(content.mission[key] ?? []);
  return picked.length ? picked : resolve(place?.photos.slice(0, MISSION_DEFAULT_COUNT) ?? []);
}

export type PhotoGroup = { key: string; label: string };

/** One editable photo list in the admin: what it's called, what can be picked and how a save is stored */
export type PhotoSection = {
  key: string;
  title: string;
  hint: string;
  library: (Photo & { group: string | null })[];
  groups?: PhotoGroup[];
  startGroup?: string;
  selected: string[];
  max?: number;
  apply: (ids: string[]) => SiteContent;
};

export const HERO_MAX = 10;

export const missionKey = (place: string) => `mission-${place}`;

function missionLibrary() {
  const placed = missionPlaces.flatMap((m) => resolve(m.photos).map((p) => ({ ...p, group: m.key })));
  const ids = new Set(placed.map((p) => p.id));
  const camps = photosIn("community").filter((p) => !ids.has(p.id));
  return [...placed, ...camps.map((p) => ({ ...p, group: "camps" }))];
}

export function photoSection(key: string, content: SiteContent): PhotoSection | null {
  if (key === "hero") {
    return {
      key,
      title: "Landing page slideshow",
      hint: "These play in order when someone opens the site. Wide photos fill the screen best.",
      library: portfolioPhotos.map((p) => ({ ...p, group: p.category })),
      groups: categories.map((c) => ({ key: c.slug, label: c.title })),
      startGroup: categories[0].slug,
      selected: heroPhotos(content).map((p) => p.id),
      max: HERO_MAX,
      apply: (ids) => ({ ...content, hero: ids }),
    };
  }

  const slug = key as CategorySlug;
  const cat = categoryBySlug[slug];
  if (cat) {
    const library = photosIn(slug, content.portfolios[slug]);
    return {
      key,
      title: cat.title,
      hint: "These show first in this portfolio, in this order. The first one is its cover, and the rest of the portfolio follows.",
      library: library.map((p) => ({ ...p, group: p.gallery })),
      groups: cat.filters ? Object.entries(cat.filters).map(([k, label]) => ({ key: k, label })) : undefined,
      selected: library.slice(0, content.portfolios[slug]?.length || cat.covers.length).map((p) => p.id),
      apply: (ids) => ({ ...content, portfolios: { ...content.portfolios, [slug]: ids } }),
    };
  }

  const place = missionPlaces.find((m) => missionKey(m.key) === key);
  if (place) {
    return {
      key,
      title: `Mission work · ${place.place}`,
      hint: "These show under this place on the About page. Three or six photos fit the layout best.",
      library: missionLibrary(),
      groups: [...missionPlaces.map((m) => ({ key: m.key, label: m.place })), { key: "camps", label: "Camps & more" }],
      startGroup: place.key,
      selected: missionPhotos(content, place.key).map((p) => p.id),
      apply: (ids) => ({ ...content, mission: { ...content.mission, [place.key]: ids } }),
    };
  }

  return null;
}
