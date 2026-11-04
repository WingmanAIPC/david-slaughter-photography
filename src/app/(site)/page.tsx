import { HomeHero, type HeroSlide } from "@/components/site/home-hero";
import type { IntroPhoto } from "@/components/site/preloader";
import { CategoryIndex, type CategoryRow } from "@/components/site/category-index";
import { ClientAccess } from "@/components/site/client-access";
import { AboutTeaser, Quotes } from "@/components/site/about-teaser";
import { categories, categoryBySlug, type CategorySlug } from "@/data/categories";
import { featuredPhotos, getContent, getLinks, heroPhotos } from "@/lib/content";
import { getLibrary, photo } from "@/lib/photos";

export default async function Home() {
  const [content, links, lib] = await Promise.all([getContent(), getLinks(), getLibrary()]);
  const hero = heroPhotos(lib, content);

  const heroSlides: HeroSlide[] = hero.map((p) => ({
    src: p.src,
    label: categoryBySlug[p.category as CategorySlug].title,
    href: `/work/${p.category}`,
    color: p.color,
  }));

  const rows: CategoryRow[] = categories.map((c) => {
    // David's picks first, then more from the category so the floating board always has 9
    const pics = lib.in(c.slug, content.portfolios[c.slug]).slice(0, 9);
    return {
      slug: c.slug,
      title: c.title,
      kicker: c.kicker,
      audience: c.audience,
      images: pics.map((p) => ({ src: p.thumb, w: p.w, h: p.h })),
    };
  });

  // the intro: each portfolio's featured photos float in depth around a centre photo that flips
  // through the slideshow and each category's cover, then opens out into the first slide
  const leads = categories.map((c) => lib.in(c.slug, content.portfolios[c.slug])[0]);
  const flips = [...new Set([...hero.slice(1), ...leads].map((p) => p.thumb))];
  const featured = categories.map((c) => featuredPhotos(lib, content, c.slug));
  // the centre frame's photos stay out of the field, so nothing shows twice at once
  const seen = new Set([...hero, ...leads].map((p) => p.id));
  const intro: IntroPhoto[] = [];
  for (let i = 0; featured.some((list) => i < list.length); i++) {
    for (const list of featured) {
      const p = list[i];
      if (!p || seen.has(p.id)) continue;
      seen.add(p.id);
      intro.push({ thumb: p.thumb, w: p.w, h: p.h, color: p.color });
    }
  }

  const bts = lib
    .in("studio")
    .filter((p) => !["090eba58", "d2d3ce9f"].some((x) => p.id.startsWith(x)))
    .slice(0, 28)
    .map((p) => p.thumb);

  return (
    <>
      <HomeHero slides={heroSlides} intro={intro.slice(0, 24)} flips={flips} />

      <CategoryIndex rows={rows} />
      <ClientAccess href={links.clientGalleries} image={photo("0a0c9bcc").src} />
      <AboutTeaser portrait={photo("090eba58").src} bts={bts} />
      <Quotes />
    </>
  );
}
