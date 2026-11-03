import { HomeHero, type FloatPhoto } from "@/components/site/home-hero";
import { CategoryIndex, type CategoryRow } from "@/components/site/category-index";
import { Clients } from "@/components/site/clients";
import { ClientAccess } from "@/components/site/client-access";
import { AboutTeaser, Quotes } from "@/components/site/about-teaser";
import { categories, categoryBySlug, type CategorySlug } from "@/data/categories";
import { floatingPhotos, getContent, getLinks } from "@/lib/content";
import { getLibrary, photo, toClient } from "@/lib/photos";

export default async function Home() {
  const [content, links, lib] = await Promise.all([getContent(), getLinks(), getLibrary()]);

  const floating: FloatPhoto[] = floatingPhotos(lib, content).map((p) => {
    const cat = categoryBySlug[p.category as CategorySlug];
    return { ...toClient(p), label: cat?.title ?? "Behind the scenes", href: cat ? `/work/${cat.slug}` : "/about" };
  });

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

  // the intro loader flips through the photos that are about to float in
  const preload = floating.slice(0, 8).map((p) => p.thumb);

  const bts = lib
    .in("studio")
    .filter((p) => !["090eba58", "d2d3ce9f"].some((x) => p.id.startsWith(x)))
    .slice(0, 28)
    .map((p) => p.thumb);

  return (
    <>
      <HomeHero photos={floating} preload={preload} />

      <CategoryIndex rows={rows} />
      <Clients companies={content.companies} schools={content.schools} />
      <ClientAccess href={links.clientGalleries} image={photo("0a0c9bcc").src} />
      <AboutTeaser portrait={photo("090eba58").src} bts={bts} />
      <Quotes />
    </>
  );
}
