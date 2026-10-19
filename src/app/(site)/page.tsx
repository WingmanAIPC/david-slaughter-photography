import { HomeHero, type HeroSlide } from "@/components/site/home-hero";
import { CategoryIndex, type CategoryRow } from "@/components/site/category-index";
import { SelectedWork, type WorkItem } from "@/components/site/selected-work";
import { AudienceSwitcher, type Audience } from "@/components/site/audience";
import { AboutTeaser, Quotes } from "@/components/site/about-teaser";
import { ArchiveWindow } from "@/components/site/archive-window";
import { categories, categoryBySlug } from "@/data/categories";
import { archiveClusters, countIn, photo, photosIn, totalPhotos } from "@/lib/photos";

export default function Home() {
  const heroSlides: HeroSlide[] = [
    ["8a443324", "Sports & Athletics", "sports"],
    ["7432853a", "Weddings", "weddings"],
    ["37020316", "Music & Concerts", "music"],
    ["25c077a5", "Events & Brands", "events"],
    ["15a87744", "Theater & Arts", "arts"],
    ["222f8c80", "Sports & Athletics", "sports"],
  ].map(([id, label, slug]) => {
    const p = photo(id);
    return { src: p.src, label, href: `/work/${slug}`, color: p.color };
  });

  const preload = ["4a450287", "9c1b8e90", "745b39fd", "bd57d9b2", "9b62d703", "1c7099f4", "268dda20", "13e729d7"].map((id) => photo(id).thumb);

  const rows: CategoryRow[] = categories.map((c) => {
    // covers first, then more from the category so the floating board always has 9
    const pics = photosIn(c.slug).slice(0, 9);
    return {
      slug: c.slug,
      title: c.title,
      kicker: c.kicker,
      audience: c.audience,
      count: countIn(c.slug),
      images: pics.map((p) => ({ src: p.thumb, w: p.w, h: p.h })),
    };
  });

  const selected: WorkItem[] = (
    [
      ["268dda20", "sports", "Lacrosse, under the lights"],
      ["9c1b8e90", "weddings", "Rooftop first dance"],
      ["3506ca9d", "music", "Arena tour stop"],
      ["d2559570", "arts", "Opening number"],
      ["9b62d703", "portraits", "Executive headshot"],
      ["0a0c9bcc", "sports", "Friday night"],
      ["4bd463c6", "weddings", "String lights"],
      ["9191783f", "community", "Guatemala"],
      ["7cfa65a7", "events", "Worship night crowd"],
      ["222f8c80", "sports", "Senior night"],
      ["2c1f8b55", "seniors", "Class of ’25"],
      ["15a87744", "arts", "Dear Evan Hansen"],
      ["25c077a5", "events", "Keynote"],
      ["d27fce5a", "projects", "The Zoo Project"],
      ["37020316", "music", "Worship tour"],
      ["13715f34", "weddings", "Autumn portraits"],
    ] as const
  ).map(([id, slug, caption]) => {
    const p = photo(id);
    return { src: p.src, thumb: p.thumb, w: p.w, h: p.h, category: categoryBySlug[slug].short, href: `/work/${slug}`, caption };
  });

  const audiences: Audience[] = [
    {
      key: "ad",
      label: "Athletic directors",
      headline: "Season-long coverage your athletes",
      italic: "will remember.",
      bullets: [
        "Athletic department team coverage",
        "Action-packed game photography",
        "Senior athlete portraits & highlight galleries",
        "Easy gallery access for families & teams",
        "Quick turnaround, print & digital delivery",
      ],
      images: [photo("0a0c9bcc").src, photo("9d7320ed").thumb],
      work: { href: "/work/sports", label: "See sports work" },
      service: "sports",
    },
    {
      key: "couples",
      label: "Couples",
      headline: "Your wedding isn’t a photoshoot —",
      italic: "it’s a story unfolding in real time.",
      bullets: [
        "Natural, unobtrusive coverage built around real moments",
        "A calm, experienced presence",
        "Clean, timeless editing",
        "Online gallery for viewing, sharing & downloading",
      ],
      images: [photo("4bd463c6").src, photo("ac65a459").thumb],
      work: { href: "/work/weddings", label: "See weddings" },
      service: "weddings",
    },
    {
      key: "parents",
      label: "Parents",
      headline: "Your athlete, your senior —",
      italic: "captured the way they deserve.",
      bullets: [
        "Senior athlete features & portraits",
        "Game-day galleries with print & digital downloads",
        "Media days and team photos",
        "3,000+ students photographed",
      ],
      images: [photo("2c1f8b55").src, photo("51e28afa").thumb],
      work: { href: "/work/seniors", label: "See seniors" },
      service: "portraits",
    },
    {
      key: "agencies",
      label: "Agencies & brands",
      headline: "Event coverage that’s",
      italic: "ready for the feed.",
      bullets: [
        "Corporate, private & community events",
        "Keynotes, crowds and sponsor moments",
        "Same-day social edits available",
        "1,000+ events covered — professional and easy to brief",
      ],
      images: [photo("25c077a5").src, photo("1c7099f4").thumb],
      work: { href: "/work/events", label: "See events" },
      service: "events",
    },
  ];

  const bts = photosIn("studio")
    .filter((p) => !["090eba58", "d2d3ce9f"].some((x) => p.id.startsWith(x)))
    .slice(0, 28)
    .map((p) => p.thumb);

  return (
    <>
      <HomeHero slides={heroSlides} preload={preload} />

      <CategoryIndex rows={rows} total={totalPhotos} />
      <SelectedWork items={selected} />
      <ArchiveWindow clusters={archiveClusters(30)} total={totalPhotos} />
      <AudienceSwitcher audiences={audiences} />
      <AboutTeaser portrait={photo("090eba58").src} bts={bts} />
      <Quotes />
    </>
  );
}
