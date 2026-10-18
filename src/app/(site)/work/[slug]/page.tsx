import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { categories, categoryBySlug, type CategorySlug } from "@/data/categories";
import { photo, photosIn, toClient } from "@/lib/photos";
import { CategoryHero } from "@/components/site/category-hero";
import { FieldCanvas } from "@/components/site/field-canvas";
import { Gallery } from "@/components/site/gallery";
import { ImageReveal, Reveal, RevealWords } from "@/components/site/motion";
import { getPricing } from "@/lib/repo";
import { defaultPricing, money, startingAt } from "@/lib/pricing";
import { site } from "@/lib/site";

export function generateStaticParams() {
  return categories.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const c = categoryBySlug[slug as CategorySlug];
  if (!c) return {};
  return { title: c.title, description: c.intro, openGraph: { images: [photo(c.covers[0]).src] } };
}

export default async function CategoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const cat = categoryBySlug[slug as CategorySlug];
  if (!cat) notFound();

  const photos = photosIn(cat.slug).map(toClient);
  const filters = cat.filters ? Object.entries(cat.filters).map(([key, label]) => ({ key, label })) : undefined;
  // prerendered at build; fall back to default prices if the database isn't connected yet
  const pricing = await getPricing().catch(() => defaultPricing);
  const service = pricing.services.find((s) => s.key === cat.service);
  const idx = categories.findIndex((c) => c.slug === cat.slug);
  const next = categories[(idx + 1) % categories.length];
  const isSports = cat.slug === "sports";

  return (
    <>
      {isSports ? (
        <FieldCanvas photos={photos} filters={filters} title={cat.title} kicker={cat.kicker} count={photos.length} />
      ) : (
        <CategoryHero src={photo(cat.covers[0]).src} title={cat.title} kicker={cat.kicker} count={photos.length} audience={cat.audience} />
      )}

      {/* intro */}
      <section data-theme="light" className="bg-paper text-ink">
        <div className="container-x grid gap-14 py-24 md:grid-cols-[1.2fr_1fr] md:gap-20 md:py-36">
          <div>
            <p className="label mb-8 text-mute-2">({String(idx + 1).padStart(2, "0")}) {cat.short}</p>
            <h2 className="text-[9vw] font-medium leading-[1] tracking-[-0.035em] md:text-[3.6vw]">
              <RevealWords text={cat.intro.split(". ")[0] + "."} stagger={0.025} />
            </h2>
            <div className="mt-14 grid grid-cols-2 gap-3">
              <ImageReveal src={photo(cat.covers[1] ?? cat.covers[0]).src} alt="" className="aspect-[4/5]" />
              <ImageReveal src={photo(cat.covers[2] ?? cat.covers[0]).src} alt="" className="mt-16 aspect-[4/5]" />
            </div>
          </div>
          <div className="flex flex-col justify-end">
            <Reveal>
              <p className="text-lg leading-relaxed text-ink/80">{cat.intro.split(". ").slice(1).join(". ")}</p>
              <ul className="mt-10 border-t border-ink/15">
                {cat.bullets.map((b, n) => (
                  <li key={b} className="flex items-center gap-4 border-b border-ink/15 py-4">
                    <span className="label w-6 text-mute-2">{String(n + 1).padStart(2, "0")}</span>
                    <span className="text-lg tracking-[-0.01em]">{b}</span>
                  </li>
                ))}
              </ul>
              {service && (
                <p className="label mt-8 text-mute-2">
                  {service.label} coverage from <span className="text-ink">{money(startingAt(service))}</span>
                </p>
              )}
              <div className="mt-6 flex flex-wrap gap-3">
                <Link href={`/estimate?service=${cat.service}`} className="label rounded-full bg-ink px-6 py-4 text-bone transition-colors hover:bg-accent" data-cursor="">
                  Get an instant estimate →
                </Link>
                <a
                  href={site.honeybook}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="label rounded-full border border-ink/25 px-6 py-4 transition-colors hover:border-ink"
                  data-cursor=""
                >
                  Book a date
                </a>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {cat.process && (
        <section className="border-t border-bone/10 bg-ink py-24 md:py-32">
          <div className="container-x">
            <h2 className="display mb-14 text-[11vw] md:text-[5vw]">
              How it <span className="serif-i">works</span>
            </h2>
            <div className="grid gap-px overflow-hidden border border-bone/10 bg-bone/10 md:grid-cols-4">
              {cat.process.map((s, n) => (
                <Reveal key={s.title} delay={n * 0.08} className="flex min-h-[260px] flex-col justify-between bg-ink p-6 md:p-8">
                  <span className="display text-6xl text-bone/15">{String(n + 1).padStart(2, "0")}</span>
                  <div>
                    <h3 className="mb-3 text-xl font-medium tracking-[-0.02em]">{s.title}</h3>
                    <p className="text-sm leading-relaxed text-bone/60">{s.body}</p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}

      <Gallery photos={photos} filters={filters} title={cat.title} />

      {cat.faq && (
        <section data-theme="light" className="bg-paper py-24 text-ink md:py-32">
          <div className="container-x grid gap-12 md:grid-cols-[1fr_1.4fr]">
            <h2 className="display text-[11vw] md:text-[5vw]">
              Good <span className="serif-i">questions</span>
            </h2>
            <div className="border-t border-ink/15">
              {cat.faq.map((f) => (
                <details key={f.q} className="group border-b border-ink/15 py-5">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-6 text-xl tracking-[-0.015em] md:text-2xl">
                    {f.q}
                    <span className="text-2xl transition-transform duration-500 group-open:rotate-45">+</span>
                  </summary>
                  <p className="mt-4 max-w-[60ch] leading-relaxed text-ink/70">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* next category */}
      <Link href={`/work/${next.slug}`} className="group relative block overflow-hidden bg-ink" data-cursor="Next">
        <img
          src={photo(next.covers[0]).src}
          alt=""
          loading="lazy"
          className="absolute inset-0 h-full w-full object-cover opacity-0 transition-all duration-[1.2s] ease-[cubic-bezier(.16,1,.3,1)] group-hover:scale-100 group-hover:opacity-60 md:scale-110"
        />
        <div className="container-x relative flex min-h-[60vh] flex-col justify-between py-12 md:py-16">
          <span className="label text-mute">Next — ({String(((idx + 1) % categories.length) + 1).padStart(2, "0")})</span>
          <span className="display text-[14vw] transition-all duration-700 group-hover:translate-x-4 md:text-[9vw]">{next.title}</span>
        </div>
      </Link>
    </>
  );
}
