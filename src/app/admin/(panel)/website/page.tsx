import Link from "next/link";
import { Card, PageHeader } from "@/components/admin/ui";
import { SubmitButton } from "@/components/admin/submit-button";
import { categories } from "@/data/categories";
import { missionPlaces } from "@/data/mission";
import { HERO_FILL, missionKey, photoSection, readContent, type SiteContent } from "@/lib/content";
import { readLibrary, type Library } from "@/lib/photos";
import { saveClientsAction } from "../../actions";

export const metadata = { title: "Website" };

function Section({ sectionKey, label, note, content, lib }: { sectionKey: string; label: string; note?: string; content: SiteContent; lib: Library }) {
  const picks = photoSection(sectionKey, content, lib)!.selected.flatMap((id) => lib.find(id) ?? []);
  return (
    <Link href={`/admin/website/${sectionKey}`} className="flex items-center gap-4 py-3 hover:opacity-80">
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium">{label}</span>
        <span className="block text-sm text-mute-2">
          {picks.length} photo{picks.length === 1 ? "" : "s"} chosen{note && picks.length < HERO_FILL ? note : ""}
        </span>
      </span>
      <span className="hidden gap-1 sm:flex">
        {picks.slice(0, 6).map((p) => (
          <img key={p.id} src={p.thumb} alt="" loading="lazy" className="h-12 w-[4.5rem] rounded object-cover" style={{ backgroundColor: p.color }} />
        ))}
      </span>
      <span className="shrink-0 text-[13px] text-mute-2">Change →</span>
    </Link>
  );
}

export default async function WebsitePage({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  const { saved } = await searchParams;
  const [content, lib] = await Promise.all([readContent(), readLibrary()]);
  const L = ({ children }: { children: React.ReactNode }) => <span className="mb-1.5 block text-[12px] font-medium text-mute-2">{children}</span>;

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
      {saved && <div className="mb-6 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-900">Saved.</div>}

      <div className="space-y-6">
        <Card title="Landing page">
          <Section sectionKey="hero" label="Floating gallery" note={` · the rest of the ${HERO_FILL} are filled in from your portfolios`} content={content} lib={lib} />
        </Card>

        <Card title="Portfolios">
          <div className="divide-y divide-[#eeebe5]">
            {categories.map((c) => (
              <Section key={c.slug} sectionKey={c.slug} label={c.title} content={content} lib={lib} />
            ))}
          </div>
        </Card>

        <Card title="Mission work">
          <div className="divide-y divide-[#eeebe5]">
            {missionPlaces.map((m) => (
              <Section key={m.key} sectionKey={missionKey(m.key)} label={m.place} content={content} lib={lib} />
            ))}
          </div>
        </Card>

        <form action={saveClientsAction}>
          <Card title="Companies & schools" action={<SubmitButton pendingText="Saving…">Save</SubmitButton>}>
            <p className="mb-4 text-sm text-mute-2">One name per line, in the order you want them. Leave both empty to hide this section.</p>
            <div className="grid gap-4 sm:grid-cols-2">
              <label>
                <L>Companies</L>
                <textarea name="companies" rows={9} defaultValue={content.companies.join("\n")} className="field" />
              </label>
              <label>
                <L>Schools</L>
                <textarea name="schools" rows={9} defaultValue={content.schools.join("\n")} className="field" />
              </label>
            </div>
          </Card>
        </form>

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
