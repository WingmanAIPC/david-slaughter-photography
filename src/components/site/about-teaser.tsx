import Link from "next/link";
import { CountUp, Parallax, Reveal, RevealWords } from "./motion";
import { site } from "@/lib/site";

export function Stats({ light = false }: { light?: boolean }) {
  return (
    <div className={`grid grid-cols-2 border-t md:grid-cols-4 ${light ? "border-ink/15" : "border-bone/15"}`}>
      {site.stats.map((s, n) => (
        <Reveal key={s.label} delay={n * 0.08} className={`border-b py-8 pr-4 md:border-b-0 ${n < 3 ? "md:border-r" : ""} ${light ? "border-ink/15" : "border-bone/15"} ${n % 2 === 0 ? "" : "pl-4 md:pl-0"} md:px-6 md:first:pl-0`}>
          <CountUp value={s.value} suffix={s.suffix} className="display block text-[13vw] tabular-nums md:text-[5.4vw]" />
          <p className={`label mt-3 ${light ? "text-mute-2" : "text-mute"}`}>{s.label}</p>
        </Reveal>
      ))}
    </div>
  );
}

export function AboutTeaser({ portrait, bts }: { portrait: string; bts: string[] }) {
  return (
    <section data-theme="light" className="bg-paper text-ink">
      <div className="container-x py-24 md:py-36">
        <div className="grid gap-12 md:grid-cols-[0.9fr_1.1fr] md:gap-20">
          <Parallax amount={50} className="aspect-[4/5] md:aspect-auto md:h-[78vh]">
            <img src={portrait} alt="David Slaughter with his camera" className="h-full w-full object-cover" loading="lazy" />
          </Parallax>
          <div className="flex flex-col justify-between gap-10">
            <div>
              <p className="label text-mute-2">Hello —</p>
              <h2 className="display mt-4 text-[14vw] md:text-[7vw]">
                <RevealWords text="I am" />{" "}
                <span className="serif-i">
                  <RevealWords text="David." delay={0.1} />
                </span>
              </h2>
            </div>
            <Reveal>
              <p className="max-w-[46ch] text-xl leading-snug tracking-[-0.01em] md:text-2xl">
                A professional photographer based in Cincinnati, capturing life’s most compelling moments — on the sideline, down the aisle, in
                the pit and on the mission field.
              </p>
              <p className="mt-5 max-w-[52ch] leading-relaxed text-mute-2">
                Twelve years of portraits, sports and business photography, fourteen years of mission photography and a member of the
                Professional Photographers of America. Beyond the images, I prioritize exceptional customer service and a flexible approach to
                every client’s needs.
              </p>
              <Link href="/about" className="label link-u mt-8 inline-block" data-cursor="">
                More about David →
              </Link>
            </Reveal>
          </div>
        </div>

        <div className="mt-24">
          <Stats light />
        </div>
      </div>

      {/* behind-the-scenes marquee */}
      <div className="overflow-hidden border-t border-ink/10 py-10">
        <div className="container-x mb-6 flex items-baseline justify-between">
          <p className="label text-mute-2">On the sideline, in the pit, in the field</p>
          <a href={site.instagram} target="_blank" rel="noopener noreferrer" className="label link-u">
            {site.instagramHandle} ↗
          </a>
        </div>
        <div className="flex w-max animate-marquee gap-3 [--marquee-duration:90s] hover:[animation-play-state:paused]">
          {[...bts, ...bts].map((src, n) => (
            <img key={n} src={src} alt="" loading="lazy" className="h-44 w-36 shrink-0 object-cover grayscale transition duration-500 hover:grayscale-0 md:h-60 md:w-48" />
          ))}
        </div>
      </div>
    </section>
  );
}

export function Quotes() {
  const quotes = [
    { q: "It felt like you knew exactly where to be.", by: "A couple, after their wedding" },
    { q: "The photos brought us right back to the emotions of the day.", by: "Wedding clients" },
  ];
  return (
    <section className="bg-ink py-24 md:py-32">
      <div className="container-x grid gap-14 md:grid-cols-2">
        {quotes.map((x, n) => (
          <Reveal key={n} delay={n * 0.1}>
            <p className="serif-i text-4xl leading-[1.05] md:text-[3.4vw]">“{x.q}”</p>
            <p className="label mt-6 text-mute">— {x.by}</p>
          </Reveal>
        ))}
      </div>
    </section>
  );
}
