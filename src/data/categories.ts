export type CategorySlug =
  | "sports"
  | "weddings"
  | "events"
  | "music"
  | "arts"
  | "portraits"
  | "seniors"
  | "community"
  | "projects";

export type Category = {
  slug: CategorySlug;
  title: string;
  short: string;
  kicker: string;
  intro: string;
  audience: string;
  /** photo id prefixes, first is the hero */
  covers: string[];
  /** gallery alias -> filter label, for categories built from multiple galleries */
  filters?: Record<string, string>;
  bullets: string[];
  service: string; // pricing service key
  process?: { title: string; body: string }[];
  faq?: { q: string; a: string }[];
};

export const categories: Category[] = [
  {
    slug: "sports",
    title: "Sports & Athletics",
    short: "Sports",
    kicker: "Every game, every athlete, every moment",
    intro:
      "Dynamic sports photography for teams, schools, athletes and events — telling stories through motion and emotion. Game day action, media days and senior athlete features for athletic departments across Cincinnati.",
    audience: "Athletic directors · Parents · Teams",
    covers: ["8a443324", "222f8c80", "4a450287", "268dda20", "faa7689d", "0a0c9bcc", "81842bcf", "9d7320ed", "74aef698", "2fa32703", "5d909111"],
    filters: { sports: "Game Day", "student--sports": "Schools & Media Day" },
    bullets: [
      "Athletic department team coverage",
      "Action-packed game photography",
      "Senior athlete portraits & highlight galleries",
      "Quick turnaround, print & digital delivery",
    ],
    service: "sports",
    process: [
      { title: "Book your game or season", body: "Fill out the form or build an estimate — single games, full seasons or a whole athletic department." },
      { title: "Tell me your needs", body: "Team photos, season schedule, senior nights and the special moments you can’t miss." },
      { title: "Game day coverage", body: "Professional assignments with sideline access — action, emotion, crowd and bench." },
      { title: "Gallery delivery", body: "Online galleries for families and teams with print and digital download options." },
    ],
    faq: [
      { q: "Do you work with whole athletic departments?", a: "Yes — I cover multi-sport programs for Cincinnati-area schools, billed per game or monthly, with galleries organized by team." },
      { q: "Can parents buy photos?", a: "Every game gets an online gallery with print and digital downloads, so families can order directly." },
      { q: "How fast are photos delivered?", a: "Quick turnaround is standard. 24-hour delivery is available for social media and press." },
    ],
  },
  {
    slug: "weddings",
    title: "Weddings",
    short: "Weddings",
    kicker: "Your wedding isn’t a photoshoot — it’s a story unfolding in real time",
    intro:
      "Natural, unobtrusive coverage focused on emotion and connection. Quiet in-between moments, genuine reactions, and the energy, joy and meaning of the day — told as a story you’ll still love years from now.",
    audience: "Couples",
    covers: ["7432853a", "4bd463c6", "9c1b8e90", "ac65a459", "13715f34", "666a712d", "5d4a7aa5"],
    bullets: [
      "Full-day or custom coverage",
      "Clean, timeless editing",
      "A calm, experienced presence",
      "Story-driven galleries you’ll treasure",
    ],
    service: "weddings",
    process: [
      { title: "Getting ready", body: "Details, anticipation and the candid moments before everything begins." },
      { title: "Ceremony", body: "Unobtrusive coverage of vows and reactions — never in the way." },
      { title: "Portrait time", body: "Relaxed, natural direction. Gentle posing without interrupting real moments." },
      { title: "Reception", body: "Energy, emotion and celebration. I adapt to your timeline — not the other way around." },
    ],
    faq: [
      { q: "Do you pose couples?", a: "Yes — but gently. I give natural direction when needed, without interrupting real moments." },
      { q: "How many photos will we receive?", a: "Every wedding is different, but you’ll receive a complete, carefully curated gallery that tells the full story of your day." },
      { q: "Do you travel?", a: "Yes. I photograph weddings throughout Ohio, Kentucky and Indiana, and travel for destination weddings." },
      { q: "When will we receive our photos?", a: "Turnaround time is shared before booking. I prioritize quality and consistency." },
      { q: "How do we book?", a: "Check availability, build an estimate or start the conversation — then we’ll talk details and make sure we’re a great fit." },
    ],
  },
  {
    slug: "events",
    title: "Events & Brands",
    short: "Events",
    kicker: "Professional coverage for corporate, private and community events",
    intro:
      "Conferences, galas, brand activations, camps and community gatherings. Keynotes, crowds, candids and the details sponsors care about — delivered fast for marketing teams and agencies.",
    audience: "Marketing agencies · Brands · Organizations",
    covers: ["25c077a5", "1c7099f4", "7cfa65a7", "0e8702be", "285212db", "c68fab26", "447322a7", "a33f6036"],
    bullets: [
      "Corporate, private and community events",
      "Keynotes, stage and crowd energy",
      "Brand and sponsor moments",
      "Fast delivery for social and press",
    ],
    service: "events",
    process: [
      { title: "Brief", body: "Send the run of show, shot list and brand guidelines — or let me build the list with you." },
      { title: "Coverage", body: "Stage, speakers, sponsors, crowd and candids, with a second photographer for larger events." },
      { title: "Same-day selects", body: "Optional live edits delivered during the event for social and PR." },
      { title: "Full delivery", body: "A curated, color-graded gallery with commercial usage for your marketing team." },
    ],
  },
  {
    slug: "music",
    title: "Music & Concerts",
    short: "Music",
    kicker: "Light, sound and the crowd that makes it",
    intro:
      "Tour stops, worship nights and arena shows. Comfortable in the pit and the haze — capturing performers, production and the crowd in a way that feels like you were there.",
    audience: "Artists · Venues · Tours",
    covers: ["37020316", "3506ca9d", "745b39fd", "20d9d947", "50deb29b", "0b6228f1", "4b12b76b", "e30c95fe"],
    bullets: ["Live performance & production", "Crowd and atmosphere", "Artist portraits", "Tour & venue content"],
    service: "performance",
  },
  {
    slug: "arts",
    title: "Theater & Arts",
    short: "Theater",
    kicker: "Stage, story and spotlight",
    intro:
      "School musicals, thespian festivals and dance — from opening number to curtain call. Low-light performance work that honors every role on the stage.",
    audience: "Schools · Theater programs · Families",
    covers: ["15a87744", "d2559570", "bd57d9b2", "2d254245", "9a1277c9", "1c1a9baa", "37c0f57d"],
    bullets: ["Musicals & productions", "Dance & recitals", "Cast & headshot days", "Festival coverage"],
    service: "performance",
  },
  {
    slug: "portraits",
    title: "Portraits & Headshots",
    short: "Portraits",
    kicker: "Seniors, headshots, families, content",
    intro:
      "Personal branding, professional headshots and editorial portraits — on location or in studio. Relaxed direction that gets real expression, not stiff poses.",
    audience: "Professionals · Teams · Creators",
    covers: ["9b62d703", "bf3a3e09", "a0e6cd2e", "8010fa88", "26426a5f"],
    filters: { "portrait-portfolio": "Portraits", "business-portfolio": "Headshots" },
    bullets: ["Professional headshots", "Personal branding", "Team & company days", "Editorial portraits"],
    service: "portraits",
  },
  {
    slug: "seniors",
    title: "Seniors & Students",
    short: "Seniors",
    kicker: "+3,000 students and counting",
    intro:
      "Senior portraits that actually look like your kid — athletes, artists, graduates. On location around Cincinnati with wardrobe changes and gentle direction.",
    audience: "Parents · Students · Schools",
    covers: ["2c1f8b55", "51e28afa", "e19165d9", "d8fd583d", "a1803474"],
    bullets: ["Senior portrait sessions", "Athlete features", "Cap & gown", "School picture days"],
    service: "portraits",
  },
  {
    slug: "community",
    title: "Mission & Camps",
    short: "Mission",
    kicker: "14 years of mission photography",
    intro:
      "Guatemala, Nicaragua, Puerto Rico, New Orleans and summer camps at home. Telling the stories of volunteers and communities working side by side.",
    audience: "Churches · Nonprofits · Camps",
    covers: ["56fb8ee6", "9191783f", "7f13861d", "29cbcc7f", "76228ac3", "49a40520"],
    bullets: ["Mission & service trips", "Camps & retreats", "Nonprofit storytelling", "Community events"],
    service: "events",
  },
  {
    slug: "projects",
    title: "The Zoo Project",
    short: "Wildlife",
    kicker: "Personal work",
    intro:
      "Taking time throughout the year to capture images of animals at national zoos. Patience, light and a long lens.",
    audience: "Personal project",
    covers: ["756455c6", "13e729d7", "d27fce5a", "07e30497", "4ab0162f", "b4981472"],
    bullets: ["Wildlife", "Fine art prints"],
    service: "portraits",
  },
];

export const categoryBySlug = Object.fromEntries(categories.map((c) => [c.slug, c])) as Record<
  CategorySlug,
  Category
>;
