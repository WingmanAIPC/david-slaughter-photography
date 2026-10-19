import Link from "next/link";
import type { Metadata } from "next";
import { ImageReveal, Parallax, Reveal, RevealWords } from "@/components/site/motion";
import { Stats } from "@/components/site/about-teaser";
import { photo, photosIn } from "@/lib/photos";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "About David",
  description: "David Slaughter is a Cincinnati photographer specializing in sports, weddings, events and portraits — and 14 years of mission photography.",
};

const missions = [
  {
    place: "Guatemala",
    body: "Captured moments with middle and high schoolers working community service projects — side by side with neighbors to improve quality of life and build skills for a brighter future.",
  },
  {
    place: "Nicaragua",
    body: "Told the story of working alongside partners building water systems, schools and relationships with the Nicaraguan people.",
  },
  {
    place: "New Orleans",
    body: "Volunteers, friends and community transforming lives through relationships and hard work — including rebuilding family photos lost to Hurricane Katrina.",
  },
  {
    place: "Puerto Rico",
    body: "Volunteers rebuilding homes and supporting communities after devastating hurricanes, bringing hope to families whose lives were forever changed.",
  },
  {
    place: "Step Forward",
    body: "Ten years documenting men and women in addiction recovery at City Gospel Mission as they train for and run the Flying Pig Marathon and Queen Bee Half.",
  },
];

const projects: { title: string; body: string; href?: string }[] = [
  { title: "Clayton Kershaw", body: "Angels vs. Dodgers — published in the Orange County Tribune", href: "https://orangecountytribune.com/2022/04/19/angels-fall-but-the-dodgers-roll/" },
  { title: "Social Justice", body: "Kroger used the images to spread awareness — Ragan Video & Visual Awards winner", href: "https://www.ragan.com/awards/video-visual-virtual-awards/2020/winners/#writeup-social-justice-video-13" },
  { title: "International Thespian Festival", body: "How theatre fuels passion — Educational Theatre Association", href: "https://schooltheatre.org/how-theatre-fuels-passions/" },
  { title: "Awaited Show", body: "Crossroads’ popular Christmas show returns — Cincinnati Business Courier", href: "https://www.bizjournals.com/cincinnati/news/2018/12/10/crossroads-popular-christmas-show-is-coming-back.html" },
  { title: "One City", body: "Gala proceeds provide hope for addiction recovery", href: "https://www.cdomagazine.tech/comspark/venuecincinnati/gala-proceeds-provide-hope-for-addiction-recovery/article_ba60b020-a4c4-11ea-9dc9-d75e50ced8a9.html" },
  { title: "Video featuring Michael James Scott", body: "Broadway performer, shot for social", href: "https://www.instagram.com/tv/CBDpvj6H4I3/" },
  { title: "Crossroads Uptown", body: "The transformation of Old Saint George into Crossroads Uptown, Cincinnati" },
  { title: "Angelman", body: "Racing to raise funds at the Chicago Marathon" },
  { title: "Focus", body: "A community of photographers using their gifts to serve others" },
];

export default function AboutPage() {
  const bts = photosIn("studio").filter((p) => !["090eba58", "d2d3ce9f", "d90c91b9"].some((x) => p.id.startsWith(x)));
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
              <Link href="/book" className="label rounded-full bg-ink px-6 py-4 text-bone hover:bg-accent" data-cursor="">
                Work with me →
              </Link>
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
          <p className="max-w-[40ch] text-sm leading-relaxed text-bone/60">
            Sidelines, gyms, stages, mission fields and media days — the people I’ve had the privilege of photographing.
          </p>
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
        <div className="container-x grid gap-14 md:grid-cols-[1fr_1.2fr]">
          <div className="md:sticky md:top-28 md:self-start">
            <p className="label mb-6 text-mute">14 years of mission photography</p>
            <h2 className="display text-[12vw] md:text-[5.5vw]">
              Mission <span className="serif-i">work</span>
            </h2>
            <div className="mt-10 grid grid-cols-2 gap-2">
              <ImageReveal src={photo("56fb8ee6").src} alt="Lake Atitlán, Guatemala" className="aspect-[4/5]" />
              <ImageReveal src={photo("9191783f").src} alt="Weaver in Guatemala" className="mt-10 aspect-[4/5]" />
            </div>
            <p className="label mt-4 text-mute">Guatemala</p>
          </div>
          <ul className="border-t border-bone/15">
            {missions.map((m, n) => (
              <Reveal key={m.place} delay={n * 0.05}>
                <li className="grid gap-3 border-b border-bone/15 py-8 md:grid-cols-[3rem_1fr]">
                  <span className="label text-mute">{String(n + 1).padStart(2, "0")}</span>
                  <div>
                    <h3 className="text-3xl font-medium tracking-[-0.03em] md:text-4xl">{m.place}</h3>
                    <p className="mt-3 max-w-[55ch] leading-relaxed text-bone/65">{m.body}</p>
                  </div>
                </li>
              </Reveal>
            ))}
            <li className="pt-8">
              <Link href="/work/community" className="label link-u" data-cursor="">
                See mission & camp photography →
              </Link>
            </li>
          </ul>
        </div>
      </section>

      {/* projects */}
      <section data-theme="light" className="bg-paper py-24 text-ink md:py-32">
        <div className="container-x">
          <h2 className="display mb-12 text-[12vw] md:text-[5.5vw]">
            Projects & <span className="serif-i">press</span>
          </h2>
          <ul className="border-t border-ink/15">
            {projects.map((p) => {
              const inner = (
                <>
                  <span className="text-2xl font-medium tracking-[-0.025em] transition-all duration-500 group-hover:translate-x-2 md:text-3xl">{p.title}</span>
                  <span className="text-mute-2 md:text-right">{p.body}</span>
                  <span className="label hidden text-right md:block">{p.href ? "Read ↗" : ""}</span>
                </>
              );
              return (
                <li key={p.title} className="border-b border-ink/15">
                  {p.href ? (
                    <a href={p.href} target="_blank" rel="noopener noreferrer" className="group grid gap-2 py-6 md:grid-cols-[1fr_1.2fr_5rem] md:items-baseline" data-cursor="Read">
                      {inner}
                    </a>
                  ) : (
                    <div className="group grid gap-2 py-6 md:grid-cols-[1fr_1.2fr_5rem] md:items-baseline">{inner}</div>
                  )}
                </li>
              );
            })}
          </ul>
          <div className="mt-12 flex flex-wrap gap-3">
            <a href={site.instagram} target="_blank" rel="noopener noreferrer" className="label rounded-full border border-ink/25 px-6 py-4 hover:border-ink">
              Follow {site.instagramHandle} ↗
            </a>
            <Link href="/work/projects" className="label rounded-full border border-ink/25 px-6 py-4 hover:border-ink">
              The Zoo Project →
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
