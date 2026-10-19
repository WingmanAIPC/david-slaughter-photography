import { Nav, type MenuItem } from "@/components/site/nav";
import { Footer } from "@/components/site/footer";
import { SmoothScroll } from "@/components/site/smooth-scroll";
import { Cursor } from "@/components/site/cursor";
import { photo } from "@/lib/photos";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  const items: MenuItem[] = [
    { href: "/work", label: "All work", image: photo("4a450287").thumb },
    { href: "/work/sports", label: "Sports", image: photo("8a443324").thumb },
    { href: "/work/weddings", label: "Weddings", image: photo("7432853a").thumb },
    { href: "/work/events", label: "Events", image: photo("25c077a5").thumb },
    { href: "/explore", label: "Archive", image: photo("268dda20").thumb },
    { href: "/about", label: "About", image: photo("090eba58").thumb },
    { href: "/estimate", label: "Estimate", image: photo("37020316").thumb },
    { href: "/book", label: "Book", image: photo("4bd463c6").thumb },
  ];
  return (
    <>
      <SmoothScroll />
      <Cursor />
      <Nav items={items} />
      <main>{children}</main>
      <Footer ctaImage={photo("4a450287").src} />
    </>
  );
}
