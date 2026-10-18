// Pricing model shared by the public estimator, the brochure and invoices.
// All money is integer cents. Defaults are starting points — David edits them in /admin/pricing.

export type Unit = "flat" | "hour" | "game" | "person";

export type Package = {
  key: string;
  label: string;
  description: string;
  price: number;
  unit: Unit;
  min?: number;
  max?: number;
  /** quantity used when unit is not flat and nothing chosen */
  default?: number;
};

export type Addon = {
  key: string;
  label: string;
  description?: string;
  price: number;
  unit: "flat" | "each" | "hour";
  max?: number;
};

export type Service = {
  key: string;
  label: string;
  blurb: string;
  categories: string[];
  packages: Package[];
  addons: Addon[];
};

export type TravelZone = { key: string; label: string; price: number | null };

export type Pricing = {
  services: Service[];
  travel: TravelZone[];
  depositPercent: number;
  taxRate: number; // percent, e.g. 0 or 7.8
  disclaimer: string;
};

export const unitLabel: Record<Unit | Addon["unit"], string> = {
  flat: "",
  hour: "hr",
  game: "game",
  person: "person",
  each: "ea",
};

export const defaultPricing: Pricing = {
  depositPercent: 30,
  taxRate: 0,
  disclaimer:
    "Estimates are starting prices. Your final quote is confirmed after a quick conversation about your date, timeline and location.",
  travel: [
    { key: "local", label: "Greater Cincinnati (within 40 mi)", price: 0 },
    { key: "regional", label: "Ohio · Kentucky · Indiana", price: 15000 },
    { key: "destination", label: "Destination / out of region", price: null },
  ],
  services: [
    {
      key: "weddings",
      label: "Wedding",
      blurb: "Story-driven coverage from getting ready to send-off.",
      categories: ["weddings"],
      packages: [
        { key: "elopement", label: "Elopement", description: "Up to 2 hours · ceremony + portraits", price: 95000, unit: "flat" },
        { key: "essentials", label: "Essentials", description: "4 hours · ceremony, portraits, first hour of reception", price: 180000, unit: "flat" },
        { key: "classic", label: "Classic", description: "6 hours · getting ready through first dances", price: 280000, unit: "flat" },
        { key: "full-story", label: "Full Story", description: "9 hours · the whole day, start to send-off", price: 380000, unit: "flat" },
      ],
      addons: [
        { key: "second-shooter", label: "Second photographer", description: "Two angles on every big moment", price: 60000, unit: "flat" },
        { key: "engagement", label: "Engagement session", description: "1 hour, one location", price: 45000, unit: "flat" },
        { key: "extra-hour", label: "Additional hour", price: 30000, unit: "each", max: 6 },
        { key: "rehearsal", label: "Rehearsal dinner coverage", price: 50000, unit: "flat" },
        { key: "album", label: "Heirloom album", description: "10×10 linen, 30 spreads", price: 85000, unit: "flat" },
      ],
    },
    {
      key: "sports",
      label: "Sports & Athletics",
      blurb: "Game day, season coverage and media days for schools and teams.",
      categories: ["sports"],
      packages: [
        { key: "game", label: "Game coverage", description: "Per game · up to 2.5 hours", price: 25000, unit: "game", min: 1, max: 30, default: 1 },
        { key: "season", label: "Season package", description: "8 games + online team gallery", price: 180000, unit: "flat" },
        { key: "media-day", label: "Media day / team portraits", description: "Team + individual portraits, composite-ready", price: 65000, unit: "flat" },
        { key: "department", label: "Athletic department (multi-sport)", description: "Per game across all programs, billed monthly", price: 22500, unit: "game", min: 10, max: 120, default: 20 },
      ],
      addons: [
        { key: "rush", label: "24-hour delivery", description: "Selects next day for social", price: 15000, unit: "flat" },
        { key: "social-pack", label: "Social highlight pack", description: "Cropped vertical selects for IG/TikTok", price: 20000, unit: "flat" },
        { key: "senior-night", label: "Senior night portraits", price: 35000, unit: "flat" },
        { key: "print-store", label: "Parent print store", description: "Families order prints directly", price: 0, unit: "flat" },
      ],
    },
    {
      key: "events",
      label: "Events & Brands",
      blurb: "Corporate events, conferences, activations and community gatherings.",
      categories: ["events", "community"],
      packages: [
        { key: "hourly", label: "Event coverage", description: "Hourly, 2-hour minimum", price: 22500, unit: "hour", min: 2, max: 14, default: 3 },
        { key: "half-day", label: "Half day", description: "Up to 4 hours", price: 80000, unit: "flat" },
        { key: "full-day", label: "Full day", description: "Up to 9 hours", price: 160000, unit: "flat" },
      ],
      addons: [
        { key: "second-photographer", label: "Second photographer", price: 12500, unit: "hour", max: 14 },
        { key: "same-day", label: "Same-day social edits", description: "20 selects delivered during the event", price: 30000, unit: "flat" },
        { key: "headshot-station", label: "Headshot station", description: "Lit backdrop for attendees", price: 45000, unit: "flat" },
        { key: "rush", label: "24-hour full delivery", price: 20000, unit: "flat" },
      ],
    },
    {
      key: "performance",
      label: "Music & Theater",
      blurb: "Concerts, musicals, recitals and festivals.",
      categories: ["music", "arts"],
      packages: [
        { key: "show", label: "Performance", description: "One show, up to 3 hours", price: 45000, unit: "flat" },
        { key: "dress-show", label: "Dress rehearsal + show", description: "Two calls, every scene covered", price: 70000, unit: "flat" },
        { key: "tour", label: "Tour / multi-night", description: "Per night", price: 40000, unit: "game", min: 2, max: 20, default: 2 },
      ],
      addons: [
        { key: "cast", label: "Cast & crew portraits", price: 20000, unit: "flat" },
        { key: "rush", label: "24-hour delivery", price: 15000, unit: "flat" },
        { key: "second-angle", label: "Second photographer", price: 30000, unit: "flat" },
      ],
    },
    {
      key: "portraits",
      label: "Portraits & Headshots",
      blurb: "Seniors, headshots, personal branding and teams.",
      categories: ["portraits", "seniors", "projects"],
      packages: [
        { key: "headshot", label: "Headshot session", description: "30 minutes · 3 retouched images", price: 17500, unit: "flat" },
        { key: "senior", label: "Senior portraits", description: "90 minutes · 2 locations · 3 outfits", price: 37500, unit: "flat" },
        { key: "branding", label: "Personal branding", description: "2 hours · on location", price: 65000, unit: "flat" },
        { key: "team", label: "Team headshots", description: "On-site, per person (5 min.)", price: 4500, unit: "person", min: 5, max: 300, default: 10 },
      ],
      addons: [
        { key: "outfit", label: "Extra outfit / location", price: 7500, unit: "each", max: 4 },
        { key: "hmua", label: "Hair & makeup artist", price: 15000, unit: "flat" },
        { key: "retouch", label: "Additional retouched image", price: 2500, unit: "each", max: 50 },
      ],
    },
  ],
};

export type EstimateInput = {
  service: string;
  package: string;
  quantity?: number;
  addons?: Record<string, number>;
  travel?: string;
};

export type LineItem = { description: string; quantity: number; unitPrice: number; amount: number };

export type Estimate = {
  service: string;
  serviceLabel: string;
  packageLabel: string;
  items: LineItem[];
  subtotal: number;
  tax: number;
  total: number;
  deposit: number;
  customTravel: boolean;
};

export function calculateEstimate(pricing: Pricing, input: EstimateInput): Estimate | null {
  const service = pricing.services.find((s) => s.key === input.service);
  const pkg = service?.packages.find((p) => p.key === input.package);
  if (!service || !pkg) return null;

  const items: LineItem[] = [];
  const qty = pkg.unit === "flat" ? 1 : clamp(input.quantity ?? pkg.default ?? pkg.min ?? 1, pkg.min ?? 1, pkg.max ?? 999);
  const pkgDesc =
    pkg.unit === "flat" ? `${service.label} — ${pkg.label}` : `${service.label} — ${pkg.label} (${qty} ${unitLabel[pkg.unit]}${qty === 1 ? "" : "s"})`;
  items.push({ description: pkgDesc, quantity: qty, unitPrice: pkg.price, amount: pkg.price * qty });

  for (const addon of service.addons) {
    const n = input.addons?.[addon.key] ?? 0;
    if (!n) continue;
    const q = addon.unit === "flat" ? 1 : clamp(n, 1, addon.max ?? 99);
    items.push({ description: addon.label, quantity: q, unitPrice: addon.price, amount: addon.price * q });
  }

  const zone = pricing.travel.find((t) => t.key === input.travel) ?? pricing.travel[0];
  let customTravel = false;
  if (zone) {
    if (zone.price === null) customTravel = true;
    else if (zone.price > 0) items.push({ description: `Travel — ${zone.label}`, quantity: 1, unitPrice: zone.price, amount: zone.price });
  }

  const subtotal = items.reduce((s, i) => s + i.amount, 0);
  const tax = Math.round((subtotal * (pricing.taxRate || 0)) / 100);
  const total = subtotal + tax;
  return {
    service: service.key,
    serviceLabel: service.label,
    packageLabel: pkg.label,
    items,
    subtotal,
    tax,
    total,
    deposit: Math.round((total * pricing.depositPercent) / 100),
    customTravel,
  };
}

/** Lowest package price for a service, used for "from $X" labels */
export function startingAt(service: Service) {
  return Math.min(...service.packages.map((p) => p.price * (p.unit === "flat" ? 1 : p.min ?? 1)));
}

export function serviceForCategory(pricing: Pricing, category: string) {
  return pricing.services.find((s) => s.categories.includes(category)) ?? pricing.services[0];
}

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, Math.round(n)));
}

export function money(cents: number, opts: { cents?: boolean } = {}) {
  const showCents = opts.cents ?? cents % 100 !== 0;
  return (cents / 100).toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: showCents ? 2 : 0,
    maximumFractionDigits: showCents ? 2 : 0,
  });
}
