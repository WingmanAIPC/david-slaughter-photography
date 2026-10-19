import Link from "next/link";
import { CountUp, ImageReveal, Reveal, RevealWords } from "./motion";
import { site } from "@/lib/site";

// Explicit per-cell padding so numbers never touch the divider lines
// (mobile is a 2×2 grid; desktop is one row of four).
const STAT_CELL = [
  "pr-4 md:pr-8",
  "border-l pl-5 pr-4 md:pl-8 md:pr-8",
  "pr-4 md:border-l md:pl-8 md:pr-8",
  "border-l pl-5 pr-4 md:pl-8",
];

export function Stats({ light = false }: { light?: boolean }) {
  const line = light ? "border-ink/15" : "border-bone/15";
  return (
    <div className={`grid grid-cols-2 border-t md:grid-cols-4 ${line}`}>
      {site.stats.map((s, n) => (
        <Reveal key={s.label} delay={n * 0.08} className={`py-8 ${n < 2 ? "border-b md:border-b-0" : ""} ${line} ${STAT_CELL[n]}`}>
          <CountUp value={s.value} suffix={s.suffix} className="display block text-[12vw] tabular-nums md:text-[5vw]" />
          <p className={`label mt-3 ${light ? "text-mute-2" : "text-mute"}`}>{s.label}</p>
        </Reveal>
      ))}
    </div>
  );
}

export function AboutTeaser({ portrait, bts }: { portrait: string; bts: string[] }) {
  return (
    <section data-theme="light" className="bg-paper text-ink">
      <div className="container-x py-24 md:py-32">
        {/* The photo is shown at its natural 3:2 shape (never cropped) and sized to fit the
            screen; the intro sits in the open space on the right of the frame. */}
        <div className="relative mx-auto w-full overflow-hidden bg-ink md:w-[min(100%,138vh)]">
          <ImageReveal src={portrait} alt="David Slaughter with his camera" className="aspect-[3/2] w-full" />
          <div className="pointer-events-none absolute inset-0 hidden bg-gradient-to-l from-ink/90 via-ink/45 to-transparent md:block" />
          <div className="relative bg-ink px-6 py-10 text-bone md:absolute md:inset-y-0 md:right-0 md:flex md:w-[46%] md:flex-col md:justify-center md:bg-transparent md:px-10 lg:px-14">
            <p className="label text-bone/60">Hello —</p>
            <h2 className="display mt-3 text-[13vw] md:text-[4.4vw]">
              <RevealWords text="I am" />{" "}
              <span className="serif-i">
                <RevealWords text="David." delay={0.1} />
              </span>
            </h2>
            <Reveal delay={0.15}>
              <p className="mt-6 max-w-[40ch] text-lg leading-snug tracking-[-0.01em] text-bone/90 md:text-xl">
                A professional photographer based in Cincinnati, capturing life’s most compelling moments — on the sideline, down the aisle, in
                the pit and on the mission field.
              </p>
              <p className="mt-4 max-w-[46ch] text-sm leading-relaxed text-bone/60">
                Twelve years of portraits, sports and business photography, fourteen years of mission photography, and a member of the Professional
                Photographers of America.
              </p>
              <Link href="/about" className="label link-u mt-7 inline-block text-bone" data-cursor="">
                More about David →
              </Link>
            </Reveal>
          </div>
        </div>

        <div className="mt-16 md:mt-20">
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
