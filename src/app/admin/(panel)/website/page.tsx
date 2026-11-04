import Link from "next/link";
import { Card, PageHeader } from "@/components/admin/ui";
import { categories } from "@/data/categories";
import { missionPlaces } from "@/data/mission";
import { missionKey, photoSection, readContent, type SiteContent } from "@/lib/content";
import { readLibrary, type Library } from "@/lib/photos";

export const metadata = { title: "Website" };

function Section({ sectionKey, label, count, content, lib }: { sectionKey: string; label: string; count: (n: number) => string; content: SiteContent; lib: Library }) {
  const picks = photoSection(sectionKey, content, lib)!.selected.flatMap((id) => lib.find(id) ?? []);
  return (
    <Link href={`/admin/website/${sectionKey}`} className="flex items-center gap-4 py-3 hover:opacity-80">
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium">{label}</span>
        <span className="block text-sm text-mute-2">{count(picks.length)}</span>
      </span>
      <span className="hidden gap-1 sm:flex">
        {picks.slice(0, 6).map((p, i) => (
          <img key={p.id} src={p.thumb} alt="" loading="lazy" className={`h-12 w-[4.5rem] rounded object-cover ${i >= 3 ? "hidden xl:block" : ""}`} style={{ backgroundColor: p.color }} />
        ))}
      </span>
      <span className="shrink-0 text-[13px] text-mute-2">Change →</span>
    </Link>
  );
}

const photos = (n: number) => `${n} photo${n === 1 ? "" : "s"}`;

export default async function WebsitePage() {
  const [content, lib] = await Promise.all([readContent(), readLibrary()]);

  return (
    <>
      <PageHeader
        title="Website"
        sub="Choose the photos people see first. Changes go live as soon as you save. To upload new photos, hide or move them, use Photos."
        actions={
          <a href="/" target="_blank" className="btn btn-ghost">
            View website ↗
          </a>
        }
      />

      <div className="space-y-6">
        <Card title="Portfolio pages">
          <p className="mb-2 text-sm text-mute-2">
            Each portfolio page opens with a floating gallery. Its featured photos float front and center, and the rest of the portfolio fills in around them. The first
            featured photo is also the portfolio’s cover on the home page and in the menu.
          </p>
          <div className="divide-y divide-[#eeebe5]">
            {categories.map((c) => (
              <Section key={c.slug} sectionKey={c.slug} label={c.title} count={(n) => `${photos(n)} featured`} content={content} lib={lib} />
            ))}
          </div>
        </Card>

        <Card title="Landing page">
          <Section sectionKey="hero" label="Slideshow" count={(n) => `${photos(n)} in the slideshow`} content={content} lib={lib} />
        </Card>

        <Card title="Mission work">
          <div className="divide-y divide-[#eeebe5]">
            {missionPlaces.map((m) => (
              <Section key={m.key} sectionKey={missionKey(m.key)} label={m.place} count={(n) => `${photos(n)} on the About page`} content={content} lib={lib} />
            ))}
          </div>
        </Card>

        <p className="text-sm text-mute-2">
          The HoneyBook and Zenfolio links are in{" "}
          <Link href="/admin/settings" className="underline">
            Settings
          </Link>
          .
        </p>
      </div>
    </>
  );
}
