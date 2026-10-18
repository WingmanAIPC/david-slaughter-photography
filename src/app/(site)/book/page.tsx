import Link from "next/link";
import type { Metadata } from "next";
import { InquiryForm } from "@/components/site/inquiry-form";
import { Magnetic, Reveal, RevealWords } from "@/components/site/motion";
import { getPricing } from "@/lib/repo";
import { photo } from "@/lib/photos";
import { site } from "@/lib/site";

export const metadata: Metadata = { title: "Book", description: "Check availability and book David Slaughter Photography." };
export const dynamic = "force-dynamic";

export default async function BookPage() {
  const pricing = await getPricing();
  return (
    <div data-theme="light" className="bg-paper text-ink">
      <section className="container-x pb-20 pt-28 md:pt-36">
        <div className="grid gap-10 md:grid-cols-[1.3fr_1fr] md:items-end">
          <h1 className="display text-[16vw] md:text-[8.5vw]">
            <RevealWords text="Book" /> <span className="serif-i"><RevealWords text="a date" delay={0.1} /></span>
          </h1>
          <p className="max-w-[42ch] text-lg leading-relaxed text-ink/70">
            Three ways to start. Book directly, get an instant price, or just say hello — every message is read by David personally.
          </p>
        </div>

        <div className="mt-16 grid gap-3 md:grid-cols-3">
          <Reveal>
            <a
              href={site.honeybook}
              target="_blank"
              rel="noopener noreferrer"
              className="group relative flex aspect-[4/5] flex-col justify-between overflow-hidden bg-ink p-6 text-bone md:p-8"
              data-cursor="Book"
            >
              <img src={photo("4bd463c6").src} alt="" className="absolute inset-0 h-full w-full object-cover opacity-50 transition-transform duration-[1.4s] group-hover:scale-105" />
              <span className="label relative">01 — Fastest</span>
              <span className="relative">
                <span className="display block text-5xl md:text-6xl">
                  Check
                  <br />
                  <span className="serif-i">availability</span>
                </span>
                <span className="mt-4 block text-bone/75">Pick your date, sign and pay a deposit online through HoneyBook.</span>
                <span className="label mt-6 inline-flex rounded-full bg-bone px-5 py-3 text-ink">Open booking ↗</span>
              </span>
            </a>
          </Reveal>
          <Reveal delay={0.08}>
            <Link href="/estimate" className="group relative flex aspect-[4/5] flex-col justify-between overflow-hidden bg-ink p-6 text-bone md:p-8" data-cursor="Price">
              <img src={photo("0a0c9bcc").src} alt="" className="absolute inset-0 h-full w-full object-cover opacity-50 transition-transform duration-[1.4s] group-hover:scale-105" />
              <span className="label relative">02 — Get a number</span>
              <span className="relative">
                <span className="display block text-5xl md:text-6xl">
                  Instant
                  <br />
                  <span className="serif-i">estimate</span>
                </span>
                <span className="mt-4 block text-bone/75">Build your coverage and get a price + brochure in your inbox.</span>
                <span className="label mt-6 inline-flex rounded-full border border-bone/40 px-5 py-3">Build estimate →</span>
              </span>
            </Link>
          </Reveal>
          <Reveal delay={0.16}>
            <a href="#inquire" className="group relative flex aspect-[4/5] flex-col justify-between overflow-hidden bg-ink p-6 text-bone md:p-8" data-cursor="Write">
              <img src={photo("25c077a5").src} alt="" className="absolute inset-0 h-full w-full object-cover opacity-50 transition-transform duration-[1.4s] group-hover:scale-105" />
              <span className="label relative">03 — Just ask</span>
              <span className="relative">
                <span className="display block text-5xl md:text-6xl">
                  Say
                  <br />
                  <span className="serif-i">hello</span>
                </span>
                <span className="mt-4 block text-bone/75">Questions about weddings, schools, events or anything else.</span>
                <span className="label mt-6 inline-flex rounded-full border border-bone/40 px-5 py-3">Write to David ↓</span>
              </span>
            </a>
          </Reveal>
        </div>
      </section>

      <section id="inquire" className="container-x border-t border-ink/15 py-20 md:py-28">
        <div className="mb-12 flex flex-wrap items-end justify-between gap-6">
          <h2 className="display text-[12vw] md:text-[5vw]">
            Start the <span className="serif-i">conversation</span>
          </h2>
          <div className="text-sm text-mute-2">
            Prefer email? <a className="link-u text-ink" href={`mailto:${site.email}`}>{site.email}</a>
          </div>
        </div>
        <InquiryForm services={pricing.services.map((s) => ({ key: s.key, label: s.label }))} honeybook={site.honeybook} />
      </section>

      <section className="container-x flex flex-col items-center gap-6 border-t border-ink/15 py-20 text-center">
        <p className="label text-mute-2">Looking for photos from a game, camp or event?</p>
        <Magnetic>
          <a href={site.clientGalleries} target="_blank" rel="noopener noreferrer" className="label rounded-full border border-ink/25 px-7 py-4 hover:border-ink" data-cursor="">
            Find your client gallery ↗
          </a>
        </Magnetic>
      </section>
    </div>
  );
}
