import Link from "next/link";
import type { Metadata } from "next";
import { ImageReveal, Parallax, Reveal, RevealWords } from "@/components/site/motion";
import { Stats } from "@/components/site/about-teaser";
import { MissionPhotos } from "@/components/site/mission-photos";
import { missionPlaces } from "@/data/mission";
import { getContent, getLinks, missionPhotos } from "@/lib/content";
import { getLibrary, photo, toClient } from "@/lib/photos";

export const metadata: Metadata = {
  title: "About David",
  description: "David Slaughter is a Cincinnati photographer specializing in sports, weddings, events and portraits — and 14 years of mission photography.",
};

export default async function AboutPage() {
  const [content, links, lib] = await Promise.all([getContent(), getLinks(), getLibrary()]);
  const bts = lib.in("studio").filter((p) => !["090eba58", "d2d3ce9f", "d90c91b9"].some((x) => p.id.startsWith(x)));
  return (
    <>
      {/* hero */}
      <section className="relative overflow-hidden bg-ink">
        <div className="container-x grid min-h-[100svh] gap-10 pb-12 pt-28 md:grid-cols-[1.2fr_1fr] md:items-end md:pt-32">
          <div>
            <p className="label mb-8 text-mute">About — Photographer, Cincinnati</p>
            <h1 className="display text-[17vw] md:text-[9vw]">
              <RevealWords text="I’m" />
              <br />
              <span className="serif-i">
                <RevealWords text="David" delay={0.1} />
              </span>
              <br />
              <RevealWords text="Slaughter." delay={0.2} />
            </h1>
            <Reveal delay={0.4}>
              <p className="mt-10 max-w-[44ch] text-xl leading-snug text-bone/80">
                Dedicated to capturing life’s most compelling moments — and telling stories that leave a lasting impression.
              </p>
            </Reveal>
          </div>
          <ImageReveal src={photo("d2d3ce9f").src} alt="Portrait of David Slaughter" className="aspect-square w-full md:mb-2" />
        </div>
      </section>

      {/* bio */}
      <section data-theme="light" className="bg-paper text-ink">
        <div className="container-x grid gap-14 py-24 md:grid-cols-[1fr_1.2fr] md:py-36">
          <Parallax amount={40} className="aspect-[4/5]">
            <img src={photo("090eba58").src} alt="David Slaughter with his camera" className="h-full w-full object-cover object-[24%_50%]" loading="lazy" />
          </Parallax>
          <div className="flex flex-col justify-center">
            <Reveal>
              <p className="text-3xl font-medium leading-[1.1] tracking-[-0.03em] md:text-[2.6vw]">
                Photography, for me, is more than taking pictures — it’s <span className="serif-i">authentic storytelling</span> and real moments,
                captured with purpose.
              </p>
            </Reveal>
            <Reveal delay={0.1}>
              <div className="mt-10 space-y-5 text-lg leading-relaxed text-ink/75">
                <p>
                  With years of experience in the field I specialize in wedding, event, sports, portrait, theater and school photography. Based in
                  Cincinnati, I’m available for local and destination projects throughout Ohio, Kentucky, Indiana and beyond.
                </p>
                <p>
                  That’s twelve years of portraits, sports and business photography, fourteen years of mission photography, more than 3,000 students,
                  1,000 events and 400 weddings. In addition to delivering high-quality images, I prioritize exceptional customer service and a flexible
                  approach to every client’s needs.
                </p>
                <p>If you’re looking for a photographer who values quality, storytelling, capturing the moment and attention to detail — let’s connect.</p>
              </div>
            </Reveal>
            <div className="mt-10 flex items-center gap-6">
              <img src={photo("d37d44b9").src} alt="Proud member of the Professional Photographers of America" className="h-14 w-auto mix-blend-multiply" />
              <a href={links.honeybook} target="_blank" rel="noopener noreferrer" className="label rounded-full bg-ink px-6 py-4 text-bone hover:bg-accent" data-cursor="">
                Get in touch →
              </a>
            </div>
          </div>
        </div>
        <div className="container-x pb-24">
          <Stats light />
        </div>
      </section>

      {/* behind the lens */}
      <section className="bg-ink py-24 md:py-32">
        <div className="container-x mb-12 flex flex-wrap items-end justify-between gap-6">
          <h2 className="display text-[12vw] md:text-[6vw]">
            Behind the <span className="serif-i">lens</span>
          </h2>
        </div>
        <div className="container-x columns-3 gap-2 md:columns-5 lg:columns-7">
          {bts.map((p, n) => (
            <Reveal key={p.id} delay={(n % 7) * 0.04} y={20} className="mb-2 break-inside-avoid">
              <img
                src={p.thumb}
                alt=""
                loading="lazy"
                className="w-full grayscale transition duration-700 hover:grayscale-0"
                style={{ aspectRatio: `${p.w}/${p.h}`, backgroundColor: p.color }}
              />
            </Reveal>
          ))}
        </div>
      </section>

      {/* mission */}
      <section className="border-t border-bone/10 bg-ink py-24 md:py-32">
        <div className="container-x">
          <p className="label mb-6 text-mute">14 years of mission photography</p>
          <h2 className="display text-[12vw] md:text-[5.5vw]">
            Mission <span className="serif-i">work</span>
          </h2>
          <ul className="mt-12 border-t border-bone/15">
            {missionPlaces.map((m, n) => (
              <li key={m.key} className="grid gap-6 border-b border-bone/15 py-10 md:grid-cols-[1fr_1.7fr] md:gap-14">
                <Reveal delay={0.05} className="grid gap-3 md:grid-cols-[3rem_1fr] md:content-start">
                  <span className="label text-mute">{String(n + 1).padStart(2, "0")}</span>
                  <div>
                    <h3 className="text-3xl font-medium tracking-[-0.03em] md:text-4xl">{m.place}</h3>
                    <p className="mt-3 max-w-[46ch] leading-relaxed text-bone/65">{m.body}</p>
                  </div>
                </Reveal>
                <MissionPhotos photos={missionPhotos(lib, content, m.key).map(toClient)} title={m.place} />
              </li>
            ))}
          </ul>
          <Link href="/work/community" className="label link-u mt-8 inline-block" data-cursor="">
            See mission & camp photography →
          </Link>
        </div>
      </section>
    </>
  );
}
