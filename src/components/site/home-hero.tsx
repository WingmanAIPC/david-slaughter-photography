"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useScroll, useTransform } from "motion/react";
import { Preloader } from "./preloader";
import { EASE } from "./motion";
import { site } from "@/lib/site";

export type HeroSlide = { src: string; label: string; href: string; color: string };

const DURATION = 5200;

export function HomeHero({ slides, preload }: { slides: HeroSlide[]; preload: string[] }) {
  const [ready, setReady] = useState(false);
  const [i, setI] = useState(0);
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const imgScale = useTransform(scrollYProgress, [0, 1], [1, 1.18]);
  const textY = useTransform(scrollYProgress, [0, 1], ["0%", "-35%"]);
  const fade = useTransform(scrollYProgress, [0, 0.7], [1, 0]);

  useEffect(() => {
    if (!ready) return;
    const t = setTimeout(() => setI((n) => (n + 1) % slides.length), DURATION);
    return () => clearTimeout(t);
  }, [i, ready, slides.length]);

  const slide = slides[i];

  return (
    <section ref={ref} className="relative h-[100svh] min-h-[560px] overflow-hidden bg-ink">
      <Preloader images={preload} onDone={() => setReady(true)} />

      <motion.div className="absolute inset-0" style={{ scale: imgScale }}>
        <AnimatePresence initial={false}>
          <motion.div
            key={slide.src}
            className="absolute inset-0"
            initial={{ opacity: 0, clipPath: "inset(0 0 0 100%)" }}
            animate={{ opacity: 1, clipPath: "inset(0 0 0 0%)" }}
            exit={{ opacity: 0.4 }}
            transition={{ duration: 1.4, ease: [0.76, 0, 0.24, 1] }}
          >
            <motion.img
              src={slide.src}
              alt=""
              className="h-full w-full object-cover"
              initial={{ scale: 1.15 }}
              animate={{ scale: 1.02 }}
              transition={{ duration: DURATION / 1000 + 1.6, ease: "linear" }}
            />
          </motion.div>
        </AnimatePresence>
      </motion.div>
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-ink/50 via-transparent to-ink/90" />
      <div className="grain pointer-events-none absolute inset-0 overflow-hidden" />

      <motion.div className="container-x relative flex h-full flex-col justify-between pb-6 pt-24 md:pb-8 md:pt-28" style={{ y: textY, opacity: fade }}>
        {/* staggered tagline, UNCOMMON-style */}
        <div className="flex justify-end">
          <div className="label grid w-[min(60vw,420px)] grid-cols-3 gap-y-6 text-bone/85">
            {["Images", "Moments", "Stories"].map((w, n) => (
              <motion.span
                key={w}
                className="block"
                style={{ gridColumn: n + 1, gridRow: n + 1 }}
                initial={{ opacity: 0, y: 12 }}
                animate={ready ? { opacity: 1, y: 0 } : {}}
                transition={{ duration: 1, ease: EASE, delay: 0.5 + n * 0.12 }}
              >
                {w}
              </motion.span>
            ))}
          </div>
        </div>

        <div>
          <div className="mb-5 flex flex-wrap items-end justify-between gap-6 md:mb-7">
            <motion.p
              className="max-w-[30ch] text-lg leading-snug text-bone/90 md:text-2xl"
              initial={{ opacity: 0, y: 20 }}
              animate={ready ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 1.1, ease: EASE, delay: 0.35 }}
            >
              Sports, weddings &amp; events — <span className="serif-i">real moments, captured with purpose.</span>
            </motion.p>

            <motion.div
              className="flex items-center gap-5"
              initial={{ opacity: 0 }}
              animate={ready ? { opacity: 1 } : {}}
              transition={{ duration: 1, delay: 0.6 }}
            >
              <Link href={slide.href} className="label group flex items-center gap-3" data-cursor="View">
                <span className="text-mute">{String(i + 1).padStart(2, "0")}</span>
                <AnimatePresence mode="wait">
                  <motion.span
                    key={slide.label}
                    initial={{ y: 10, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={{ y: -10, opacity: 0 }}
                    transition={{ duration: 0.45, ease: EASE }}
                    className="link-u"
                  >
                    {slide.label}
                  </motion.span>
                </AnimatePresence>
              </Link>
              <div className="flex gap-1.5">
                {slides.map((s, n) => (
                  <button
                    key={s.src}
                    onClick={() => setI(n)}
                    className="relative h-[2px] w-6 overflow-hidden bg-bone/25 md:w-9"
                    aria-label={`Show ${s.label}`}
                  >
                    {n === i && ready && (
                      <motion.span
                        className="absolute inset-y-0 left-0 bg-bone"
                        initial={{ width: "0%" }}
                        animate={{ width: "100%" }}
                        transition={{ duration: DURATION / 1000, ease: "linear" }}
                      />
                    )}
                    {n < i && <span className="absolute inset-0 bg-bone/70" />}
                  </button>
                ))}
              </div>
            </motion.div>
          </div>

          <h1 className="display select-none text-bone" aria-label="David Slaughter">
            <span className="block overflow-hidden text-[7vw] leading-[0.9] md:text-[5.2vw]">
              <motion.span
                className="block"
                initial={{ y: "100%" }}
                animate={ready ? { y: "0%" } : {}}
                transition={{ duration: 1.2, ease: EASE, delay: 0.05 }}
              >
                David
              </motion.span>
            </span>
            <span className="-ml-[0.04em] flex overflow-hidden text-[16.6vw] leading-[0.8]">
              {"Slaughter".split("").map((ch, n) => (
                <motion.span
                  key={n}
                  className="inline-block"
                  initial={{ y: "102%" }}
                  animate={ready ? { y: "0%" } : {}}
                  transition={{ duration: 1.25, ease: EASE, delay: 0.1 + n * 0.045 }}
                >
                  {ch}
                </motion.span>
              ))}
            </span>
          </h1>

          <div className="mt-4 flex items-center justify-between border-t border-bone/20 pt-4 text-bone/70">
            <span className="label">{site.location}</span>
            <span className="label hidden sm:inline">{site.serviceArea}</span>
            <span className="label flex items-center gap-2">
              Scroll <span className="animate-blink">↓</span>
            </span>
          </div>
        </div>
      </motion.div>
    </section>
  );
}
