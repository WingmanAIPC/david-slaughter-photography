import Link from "next/link";
import { site } from "@/lib/site";
import { categories } from "@/data/categories";
import { Magnetic, RevealWords } from "./motion";

export function Footer({ ctaImage }: { ctaImage: string }) {
  return (
    <footer className="relative overflow-hidden bg-ink text-bone">
      {/* CTA */}
      <section className="relative isolate border-t border-bone/10">
        <img src={ctaImage} alt="" className="absolute inset-0 -z-10 h-full w-full object-cover opacity-30" loading="lazy" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-ink via-ink/60 to-ink" />
        <div className="container-x flex flex-col items-start gap-10 py-28 md:py-40">
          <p className="label text-mute">Now booking 2026 – 2027</p>
          <h2 className="display text-[15vw] md:text-[10.5vw]">
            <RevealWords text="Let’s tell" />
            <br />
            <span className="serif-i inline-block pr-4 text-[0.95em]">
              <RevealWords text="your story." delay={0.15} />
            </span>
          </h2>
          <div className="flex flex-wrap items-center gap-3">
            <Magnetic>
              <a
                href={site.honeybook}
                target="_blank"
                rel="noopener noreferrer"
                className="label group flex items-center gap-3 rounded-full bg-bone px-7 py-5 text-ink transition-colors duration-300 hover:bg-accent hover:text-white"
                data-cursor=""
              >
                Check availability & book
                <span className="transition-transform duration-500 group-hover:translate-x-1">→</span>
              </a>
            </Magnetic>
            <Magnetic>
              <Link
                href="/estimate"
                className="label flex items-center gap-3 rounded-full border border-bone/30 px-7 py-5 transition-colors hover:border-bone"
                data-cursor=""
              >
                Instant estimate
              </Link>
            </Magnetic>
          </div>
        </div>
      </section>

      <div className="container-x grid grid-cols-2 gap-10 border-t border-bone/10 py-14 md:grid-cols-4">
        <div>
          <p className="label mb-4 text-mute">Work</p>
          <ul className="space-y-2 text-sm">
            {categories.slice(0, 7).map((c) => (
              <li key={c.slug}>
                <Link href={`/work/${c.slug}`} className="link-u text-bone/80 hover:text-bone">
                  {c.title}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="label mb-4 text-mute">Studio</p>
          <ul className="space-y-2 text-sm">
            <li><Link href="/about" className="link-u text-bone/80 hover:text-bone">About David</Link></li>
            <li><Link href="/estimate" className="link-u text-bone/80 hover:text-bone">Quote estimator</Link></li>
            <li><Link href="/book" className="link-u text-bone/80 hover:text-bone">Book / inquire</Link></li>
            <li><a href="/brochure.pdf" target="_blank" className="link-u text-bone/80 hover:text-bone">Brochure (PDF)</a></li>
          </ul>
        </div>
        <div>
          <p className="label mb-4 text-mute">Contact</p>
          <ul className="space-y-2 text-sm">
            <li><a href={`mailto:${site.email}`} className="link-u text-bone/80 hover:text-bone">{site.email}</a></li>
            <li><a href={site.instagram} target="_blank" rel="noopener noreferrer" className="link-u text-bone/80 hover:text-bone">{site.instagramHandle}</a></li>
            <li className="text-bone/60">{site.location}</li>
            <li className="text-bone/60">{site.serviceArea}</li>
          </ul>
        </div>
        <div>
          <p className="label mb-4 text-mute">Clients</p>
          <ul className="space-y-2 text-sm">
            <li><a href={site.clientGalleries} target="_blank" rel="noopener noreferrer" className="link-u text-bone/80 hover:text-bone">Find your event gallery ↗</a></li>
            <li className="text-bone/60">Member, Professional Photographers of America</li>
          </ul>
        </div>
      </div>

      <div className="container-x pb-6">
        <p className="display select-none whitespace-nowrap text-[16.2vw] leading-[0.78] text-bone/[0.07]" aria-hidden>
          Slaughter
        </p>
        <div className="mt-4 flex flex-col justify-between gap-2 border-t border-bone/10 pt-5 text-xs text-mute sm:flex-row">
          <span>© {new Date().getFullYear()} {site.business}. All images © David Slaughter.</span>
          <span>Images · Moments · Stories</span>
        </div>
      </div>
    </footer>
  );
}
