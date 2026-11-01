import { Card, PageHeader } from "@/components/admin/ui";
import { SubmitButton } from "@/components/admin/submit-button";
import { readLinks } from "@/lib/content";
import { saveLinksAction } from "../../actions";

export const metadata = { title: "Settings" };

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  const { saved } = await searchParams;
  const links = await readLinks();
  const L = ({ children }: { children: React.ReactNode }) => <span className="mb-1.5 block text-[12px] font-medium text-mute-2">{children}</span>;

  return (
    <>
      <PageHeader title="Settings" sub="Where the website sends people. Changes go live as soon as you save." />
      {saved && <div className="mb-6 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-900">Saved.</div>}
      <form action={saveLinksAction} className="max-w-3xl">
        <Card title="Links" action={<SubmitButton pendingText="Saving…">Save</SubmitButton>}>
          <div className="space-y-4">
            <label className="block">
              <L>HoneyBook link (every “Get in touch” button on the website)</L>
              <input name="honeybook" type="url" defaultValue={links.honeybook} className="field" />
            </label>
            <label className="block">
              <L>Zenfolio client gallery link (the “Client gallery access” links on the website)</L>
              <input name="clientGalleries" type="url" defaultValue={links.clientGalleries} className="field" />
            </label>
          </div>
        </Card>
      </form>
    </>
  );
}
