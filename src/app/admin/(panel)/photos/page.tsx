import { PhotoLibrary, type LibraryPhoto } from "@/components/admin/photo-library";
import { categories, type CategorySlug } from "@/data/categories";
import { HERO_MAX, featuredPhotos, heroPhotos, readContent } from "@/lib/content";
import { photoHomes, readLibrary } from "@/lib/photos";
import { storageReady } from "@/lib/storage";

export const metadata = { title: "Photos" };

export default async function PhotosPage() {
  const [content, lib] = await Promise.all([readContent(), readLibrary()]);
  const slideshow = heroPhotos(lib, content).map((p) => p.id);
  const featured = new Set(categories.flatMap((c) => featuredPhotos(lib, content, c.slug).map((p) => p.id)));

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
      featured: featured.has(p.id),
      slideshow: slideshow.indexOf(p.id),
    }));

  return <PhotoLibrary photos={photos} homes={photoHomes} canUpload={storageReady()} slideshowMax={HERO_MAX} />;
}
