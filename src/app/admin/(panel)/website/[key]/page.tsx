import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/admin/ui";
import { PhotoPicker } from "@/components/admin/photo-picker";
import { categoryBySlug } from "@/data/categories";
import { photoSection, readContent } from "@/lib/content";
import { readLibrary } from "@/lib/photos";
import { saveSitePhotosAction } from "../../../actions";

export const metadata = { title: "Website photos" };

export default async function WebsitePhotosPage({ params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  const [content, lib] = await Promise.all([readContent(), readLibrary()]);
  const section = photoSection(key, content, lib);
  if (!section) notFound();

  return (
    <>
      <PageHeader
        title={section.title}
        sub={section.hint}
        actions={
          <>
            <Link href="/admin/website" className="btn btn-ghost">
              ← Website
            </Link>
            <a href={section.page} target="_blank" className="btn btn-ghost">
              See it on the website ↗
            </a>
          </>
        }
      />
      <PhotoPicker
        photos={section.library.map(({ id, thumb, color, group }) => ({ id, thumb, color, group }))}
        groups={section.groups}
        startGroup={section.startGroup}
        initial={section.selected}
        max={section.max}
        chosenTitle={section.chosenTitle}
        firstLabel={section.key in categoryBySlug ? "Cover" : undefined}
        save={saveSitePhotosAction.bind(null, key)}
      />
    </>
  );
}
