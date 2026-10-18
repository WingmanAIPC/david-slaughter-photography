import type { Metadata } from "next";
import { Estimator } from "@/components/site/estimator";
import { RevealWords } from "@/components/site/motion";
import { getPricing } from "@/lib/repo";
import { photo } from "@/lib/photos";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Instant estimate",
  description: "Build an instant photography estimate for sports, weddings, events, performances and portraits.",
};
export const dynamic = "force-dynamic";

export default async function EstimatePage({ searchParams }: { searchParams: Promise<{ service?: string }> }) {
  const { service } = await searchParams;
  const pricing = await getPricing();
  const images: Record<string, string> = {
    weddings: photo("4bd463c6").thumb,
    sports: photo("0a0c9bcc").thumb,
    events: photo("25c077a5").thumb,
    performance: photo("37020316").thumb,
    portraits: photo("9b62d703").thumb,
  };
  for (const s of pricing.services) images[s.key] ??= photo("4a450287").thumb;

  return (
    <div data-theme="light" className="min-h-screen bg-paper text-ink">
      <div className="container-x pb-24 pt-28 md:pt-36">
        <div className="mb-16 grid gap-6 border-b border-ink/15 pb-10 md:grid-cols-[1.4fr_1fr] md:items-end">
          <h1 className="display text-[15vw] md:text-[7.5vw]">
            <RevealWords text="What will" />
            <br />
            <span className="serif-i">
              <RevealWords text="it cost?" delay={0.1} />
            </span>
          </h1>
          <p className="max-w-[44ch] text-lg leading-relaxed text-ink/70">
            Build your coverage and see a starting price instantly. Send it to yourself and you’ll get the estimate plus David’s brochure in your
            inbox — no commitment.
          </p>
        </div>
        <Estimator pricing={pricing} images={images} initialService={service} honeybook={site.honeybook} />
      </div>
    </div>
  );
}
