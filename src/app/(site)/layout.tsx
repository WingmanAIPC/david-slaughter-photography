import { Nav, type MenuItem } from "@/components/site/nav";
import { Footer } from "@/components/site/footer";
import { SmoothScroll } from "@/components/site/smooth-scroll";
import { Cursor } from "@/components/site/cursor";
import { categories } from "@/data/categories";
import { getContent, getLinks } from "@/lib/content";
import { getLibrary, photo } from "@/lib/photos";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [content, links, lib] = await Promise.all([getContent(), getLinks(), getLibrary()]);
  // the menu lists the same selections as "Photographed experiences"
  const items: MenuItem[] = categories.map((c) => ({
    href: `/work/${c.slug}`,
    label: c.title,
    image: lib.in(c.slug, content.portfolios[c.slug])[0].thumb,
  }));
  return (
    <>
      <SmoothScroll />
      <Cursor />
      <Nav items={items} links={links} />
      <main>{children}</main>
      <Footer ctaImage={photo("4a450287").src} links={links} />
    </>
  );
}
