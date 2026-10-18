import type { Metadata } from "next";
import { WorkIndex } from "@/components/site/work-index";
import { categories } from "@/data/categories";
import { countIn, photo, totalPhotos } from "@/lib/photos";

export const metadata: Metadata = { title: "Work", description: "Sports, weddings, events, music, theater, portraits, seniors, mission work and wildlife." };

export default function WorkPage() {
  const rows = categories.map((c) => ({
    slug: c.slug,
    title: c.title,
    kicker: c.kicker,
    audience: c.audience,
    count: countIn(c.slug),
    cover: photo(c.covers[0]).src,
    strip: c.covers.slice(1, 5).map((id) => photo(id).thumb),
  }));
  return <WorkIndex rows={rows} total={totalPhotos} />;
}
