import { HomeHero, type HeroSlide } from "@/components/site/home-hero";
import { CategoryIndex, type CategoryRow } from "@/components/site/category-index";
import { Clients } from "@/components/site/clients";
import { ClientAccess } from "@/components/site/client-access";
import { AboutTeaser, Quotes } from "@/components/site/about-teaser";
import { categories, categoryBySlug, type CategorySlug } from "@/data/categories";
import { getContent, getLinks, heroPhotos } from "@/lib/content";
import { photo, photosIn } from "@/lib/photos";

export default async function Home() {
  const [content, links] = await Promise.all([getContent(), getLinks()]);
  const hero = heroPhotos(content);

  const heroSlides: HeroSlide[] = hero.map((p) => ({
    src: p.src,
    label: categoryBySlug[p.category as CategorySlug].title,
    href: `/work/${p.category}`,
    color: p.color,
  }));

  const rows: CategoryRow[] = categories.map((c) => {
    // David's picks first, then more from the category so the floating board always has 9
    const pics = photosIn(c.slug, content.portfolios[c.slug]).slice(0, 9);
    return {
      slug: c.slug,
      title: c.title,
      kicker: c.kicker,
      audience: c.audience,
      images: pics.map((p) => ({ src: p.thumb, w: p.w, h: p.h })),
    };
  });

  // the intro loader flips through the slideshow, then each category's lead photo
  const leads = categories.map((c) => photosIn(c.slug, content.portfolios[c.slug])[0]);
  const preload = [...new Set([...hero, ...leads].map((p) => p.thumb))].slice(0, 8);

  const bts = photosIn("studio")
    .filter((p) => !["090eba58", "d2d3ce9f"].some((x) => p.id.startsWith(x)))
    .slice(0, 28)
    .map((p) => p.thumb);

  return (
    <>
      <HomeHero slides={heroSlides} preload={preload} />

      <CategoryIndex rows={rows} />
      <Clients companies={content.companies} schools={content.schools} />
      <ClientAccess href={links.clientGalleries} image={photo("0a0c9bcc").src} />
      <AboutTeaser portrait={photo("090eba58").src} bts={bts} />
      <Quotes />
    </>
  );
}
