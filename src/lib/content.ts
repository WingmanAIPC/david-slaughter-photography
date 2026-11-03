import "server-only";
import { cache } from "react";
import { categories, categoryBySlug, type CategorySlug } from "@/data/categories";
import { MISSION_DEFAULT_COUNT, missionPlaces } from "@/data/mission";
import type { Library, Photo } from "./photos";
import { getSetting } from "./repo";
import { site } from "./site";

/** What David controls from Admin → Website. Stored as one row in `settings`. */
export type SiteContent = {
  /** photos floating on the landing page; the first ones float closest */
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

const resolve = (lib: Library, ids: string[]) => ids.flatMap((id) => lib.find(id) ?? []);

export function heroPhotos(lib: Library, content: SiteContent) {
  const picked = resolve(lib, content.hero);
  return picked.length ? picked : resolve(lib, defaultContent.hero);
}

/** What floats on the landing page: David's picks, topped up from the start of each portfolio */
export function floatingPhotos(lib: Library, content: SiteContent) {
  const out = heroPhotos(lib, content);
  const seen = new Set(out.map((p) => p.id));
  const leads = categories.map((c) => lib.in(c.slug, content.portfolios[c.slug]));
  for (let i = 0; out.length < HERO_FILL && leads.some((l) => i < l.length); i++) {
    for (const list of leads) {
      const p = list[i];
      if (!p || seen.has(p.id) || out.length >= HERO_FILL) continue;
      out.push(p);
      seen.add(p.id);
    }
  }
  return out;
}

export function missionPhotos(lib: Library, content: SiteContent, key: string) {
  const place = missionPlaces.find((m) => m.key === key);
  const picked = resolve(lib, content.mission[key] ?? []);
  return picked.length ? picked : resolve(lib, place?.photos.slice(0, MISSION_DEFAULT_COUNT) ?? []);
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

export const HERO_MAX = 40;
/** below this many picks, the landing page fills in from the portfolios so it never looks sparse */
export const HERO_FILL = 24;

export const missionKey = (place: string) => `mission-${place}`;

function missionLibrary(lib: Library) {
  const placed = missionPlaces.flatMap((m) => resolve(lib, m.photos).map((p) => ({ ...p, group: m.key })));
  const ids = new Set(placed.map((p) => p.id));
  const camps = lib.in("community").filter((p) => !ids.has(p.id));
  return [...placed, ...camps.map((p) => ({ ...p, group: "camps" }))];
}

export function photoSection(key: string, content: SiteContent, lib: Library): PhotoSection | null {
  if (key === "hero") {
    return {
      key,
      title: "Landing page floating gallery",
      hint: `These float up the landing page, and visitors can click any of them to see it large. Your first picks float closest and largest. Choose up to ${HERO_MAX}; with fewer than ${HERO_FILL}, the rest are filled in from the start of each portfolio.`,
      library: lib.portfolio.map((p) => ({ ...p, group: p.category })),
      groups: categories.map((c) => ({ key: c.slug, label: c.title })),
      startGroup: categories[0].slug,
      selected: heroPhotos(lib, content).map((p) => p.id),
      max: HERO_MAX,
      apply: (ids) => ({ ...content, hero: ids }),
    };
  }

  const slug = key as CategorySlug;
  const cat = categoryBySlug[slug];
  if (cat) {
    const library = lib.in(slug, content.portfolios[slug]);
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
      library: missionLibrary(lib),
      groups: [...missionPlaces.map((m) => ({ key: m.key, label: m.place })), { key: "camps", label: "Camps & more" }],
      startGroup: place.key,
      selected: missionPhotos(lib, content, place.key).map((p) => p.id),
      apply: (ids) => ({ ...content, mission: { ...content.mission, [place.key]: ids } }),
    };
  }

  return null;
}
