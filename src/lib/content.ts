import "server-only";
import { cache } from "react";
import { categories, categoryBySlug, type CategorySlug } from "@/data/categories";
import { MISSION_DEFAULT_COUNT, missionPlaces } from "@/data/mission";
import type { Library, Photo } from "./photos";
import { getSetting } from "./repo";
import { site } from "./site";

/** What David controls from Admin → Website. Stored as one row in `settings`. */
export type SiteContent = {
  /** landing page slideshow, in order */
  hero: string[];
  /** each portfolio's featured photos: they float front and center at the top of its page, and the first is its cover */
  portfolios: Partial<Record<CategorySlug, string[]>>;
  /** photos under each mission place on the About page */
  mission: Record<string, string[]>;
};

export const defaultContent: SiteContent = {
  hero: ["7432853a", "8a443324", "25c077a5", "15a87744", "37020316", "222f8c80"],
  portfolios: {},
  mission: {},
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

/** The slideshow's photos; each slide links to its portfolio, so only portfolio photos count */
export function heroPhotos(lib: Library, content: SiteContent) {
  const inPortfolio = (ids: string[]) => resolve(lib, ids).filter((p) => p.category in categoryBySlug);
  const picked = inPortfolio(content.hero);
  return (picked.length ? picked : inPortfolio(defaultContent.hero)).slice(0, HERO_MAX);
}

/** A portfolio's featured photos: David's picks, else its default covers */
export function featuredPhotos(lib: Library, content: SiteContent, slug: CategorySlug) {
  const picks = content.portfolios[slug];
  return resolve(lib, picks?.length ? picks : categoryBySlug[slug].covers).filter((p) => p.category === slug);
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
  /** what the chosen photos are called in the picker */
  chosenTitle: string;
  /** the public page they show on */
  page: string;
  library: (Photo & { group: string | null })[];
  groups?: PhotoGroup[];
  startGroup?: string;
  selected: string[];
  max?: number;
  apply: (ids: string[]) => SiteContent;
};

export const HERO_MAX = 10;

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
      title: "Landing page slideshow",
      hint: "These play in order when someone opens the site. Wide photos fill the screen best.",
      chosenTitle: "In the slideshow",
      page: "/",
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
      title: `${cat.title} · featured photos`,
      hint: `Your featured photos float front and center in the gallery at the top of the ${cat.title} page, and lead the grid below it. The rest of the portfolio fills in around them. The first one is also its cover on the home page and in the menu. Six to twelve work best.`,
      chosenTitle: "Featured",
      page: `/work/${slug}`,
      library: library.map((p) => ({ ...p, group: p.gallery })),
      groups: cat.filters ? Object.entries(cat.filters).map(([k, label]) => ({ key: k, label })) : undefined,
      selected: featuredPhotos(lib, content, slug).map((p) => p.id),
      apply: (ids) => ({ ...content, portfolios: { ...content.portfolios, [slug]: ids } }),
    };
  }

  const place = missionPlaces.find((m) => missionKey(m.key) === key);
  if (place) {
    return {
      key,
      title: `Mission work · ${place.place}`,
      hint: "These show under this place on the About page. Three or six photos fit the layout best.",
      chosenTitle: "Shown on the About page",
      page: "/about",
      library: missionLibrary(lib),
      groups: [...missionPlaces.map((m) => ({ key: m.key, label: m.place })), { key: "camps", label: "Camps & more" }],
      startGroup: place.key,
      selected: missionPhotos(lib, content, place.key).map((p) => p.id),
      apply: (ids) => ({ ...content, mission: { ...content.mission, [place.key]: ids } }),
    };
  }

  return null;
}
