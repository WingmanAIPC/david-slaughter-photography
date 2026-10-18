export const site = {
  name: "David Slaughter",
  business: "David Slaughter Photography Network",
  tagline: "Images | Moments | Stories",
  headline: "Photography that captures moments people care about.",
  location: "Cincinnati, Ohio",
  serviceArea: "Ohio · Kentucky · Indiana · Destination",
  email: "davidslaughternet@live.com",
  instagram: "https://www.instagram.com/davidslaughternet/",
  instagramHandle: "@davidslaughternet",
  honeybook:
    "https://www.honeybook.com/widget/david_slaughter_photography_network_289068/cf_id/67ddff0ec74cba001947a03a",
  // Client galleries still live on Zenfolio
  clientGalleries: "https://davidslaughterphotographynetwork.zenfoliosite.com/find-your-event",
  url: baseUrl(),
  stats: [
    { value: 3000, suffix: "+", label: "Students photographed" },
    { value: 1000, suffix: "+", label: "Events covered" },
    { value: 400, suffix: "+", label: "Weddings" },
    { value: 14, suffix: " yrs", label: "Of mission photography" },
  ],
} as const;

/** Public base URL: explicit setting, else the Vercel production domain, else localhost */
function baseUrl() {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL;
  if (explicit) return explicit.replace(/\/$/, "");
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (vercel) return `https://${vercel}`;
  return "http://localhost:3000";
}

export function siteUrl(path = "") {
  return baseUrl() + path;
}
