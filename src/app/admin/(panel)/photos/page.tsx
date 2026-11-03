import { PhotoLibrary, type LibraryPhoto } from "@/components/admin/photo-library";
import { categories, type CategorySlug } from "@/data/categories";
import { HERO_MAX, heroPhotos, photoSection, readContent } from "@/lib/content";
import { photoHomes, readLibrary } from "@/lib/photos";
import { storageReady } from "@/lib/storage";

export const metadata = { title: "Photos" };

export default async function PhotosPage() {
  const [content, lib] = await Promise.all([readContent(), readLibrary()]);
  const featured = heroPhotos(lib, content).map((p) => p.id);
  const first = new Set(categories.flatMap((c) => photoSection(c.slug, content, lib)!.selected));

  // each portfolio in the order the website shows it, with hidden photos at the end
  const homeIndex = new Map(photoHomes.map((h, i) => [h.key, i]));
  const order = new Map<string, number>();
  for (const h of photoHomes) lib.in(h.key, content.portfolios[h.key as CategorySlug]).forEach((p, i) => order.set(p.id, i));

  const photos: LibraryPhoto[] = lib.photos
    .filter((p) => homeIndex.has(p.category))
    .sort((a, b) => homeIndex.get(a.category)! - homeIndex.get(b.category)! || (order.get(a.id) ?? 1e6) - (order.get(b.id) ?? 1e6))
    .map((p) => ({
      id: p.id,
      thumb: p.thumb,
      src: p.src,
      color: p.color,
      w: p.w,
      h: p.h,
      home: p.category,
      file: p.file,
      added: p.added ?? null,
      hidden: Boolean(p.hidden),
      featured: featured.indexOf(p.id),
      first: first.has(p.id),
    }));

  return <PhotoLibrary photos={photos} homes={photoHomes} canUpload={storageReady()} featureMax={HERO_MAX} />;
}
