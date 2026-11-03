import type { Metadata } from "next";
import { WorkIndex } from "@/components/site/work-index";
import { categories } from "@/data/categories";
import { getContent } from "@/lib/content";
import { getLibrary } from "@/lib/photos";

export const metadata: Metadata = { title: "Portfolio", description: "Weddings, seniors, sports, events, portraits, theater, music and mission work." };

export default async function WorkPage() {
  const [content, lib] = await Promise.all([getContent(), getLibrary()]);
  const rows = categories.map((c) => {
    const [cover, ...more] = lib.in(c.slug, content.portfolios[c.slug]);
    return {
      slug: c.slug,
      title: c.title,
      kicker: c.kicker,
      audience: c.audience,
      cover: cover.src,
      strip: more.slice(0, 4).map((p) => p.thumb),
    };
  });
  return <WorkIndex rows={rows} />;
}
