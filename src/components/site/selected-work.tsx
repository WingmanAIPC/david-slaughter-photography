"use client";

import Link from "next/link";
import { useLayoutEffect, useRef, useState } from "react";
import { motion, useScroll, useSpring, useTransform } from "motion/react";

export type WorkItem = { src: string; w: number; h: number; category: string; href: string; caption: string };

/** Pinned section that scrolls a strip of images horizontally (native swipe on touch). */
export function SelectedWork({ items }: { items: WorkItem[] }) {
  const section = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const [distance, setDistance] = useState(0);
  const { scrollYProgress } = useScroll({ target: section, offset: ["start start", "end end"] });
  const x = useTransform(scrollYProgress, [0, 1], [0, -distance]);
  const smooth = useSpring(x, { stiffness: 120, damping: 30, mass: 0.3 });
  const progress = useTransform(scrollYProgress, [0, 1], ["0%", "100%"]);

  useLayoutEffect(() => {
    const measure = () => {
      if (!track.current) return;
      setDistance(Math.max(0, track.current.scrollWidth - window.innerWidth));
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (track.current) ro.observe(track.current);
    window.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);

  return (
    <>
      {/* desktop: pinned horizontal scroll */}
      <section ref={section} data-theme="light" className="relative hidden bg-paper text-ink md:block" style={{ height: `calc(100vh + ${Math.round(distance * 0.7)}px)` }}>
        <div className="sticky top-0 flex h-screen flex-col justify-center overflow-hidden">
          <div className="container-x mb-8 flex items-end justify-between">
            <h2 className="display text-[6vw]">
              Selected <span className="serif-i">work</span>
            </h2>
            <div className="mb-3 w-56">
              <div className="label mb-2 flex justify-between text-mute-2">
                <span>Scroll</span>
                <span>({String(items.length).padStart(2, "0")})</span>
              </div>
              <div className="h-px w-full bg-ink/15">
                <motion.div className="h-px bg-ink" style={{ width: progress }} />
              </div>
            </div>
          </div>
          <motion.div ref={track} className="container-x flex w-max items-end gap-5" style={{ x: smooth }}>
            {items.map((it, n) => (
              <Card key={it.src} it={it} n={n} />
            ))}
            <Link
              href="/work"
              className="group flex h-[56vh] w-[34vh] shrink-0 flex-col justify-between border border-ink/15 p-6 transition-colors hover:bg-ink hover:text-bone"
              data-cursor="Open"
            >
              <span className="label">All categories</span>
              <span className="display text-6xl">
                View
                <br />
                <span className="serif-i">all</span> work
                <br />→
              </span>
            </Link>
          </motion.div>
        </div>
      </section>

      {/* mobile: native swipe */}
      <section data-theme="light" className="bg-paper py-20 text-ink md:hidden">
        <h2 className="display container-x mb-8 text-[13vw]">
          Selected <span className="serif-i">work</span>
        </h2>
        <div className="container-x flex snap-x snap-mandatory gap-3 overflow-x-auto pb-4 [scrollbar-width:none]">
          {items.map((it, n) => (
            <Card key={it.src} it={it} n={n} mobile />
          ))}
        </div>
      </section>
    </>
  );
}

function Card({ it, n, mobile }: { it: WorkItem; n: number; mobile?: boolean }) {
  const ratio = it.w / it.h;
  const h = mobile ? "58vh" : n % 3 === 1 ? "44vh" : "56vh";
  return (
    <Link
      href={it.href}
      className="group shrink-0 snap-start"
      style={{ width: mobile ? `min(82vw, calc(58vh * ${ratio}))` : `calc(${h} * ${ratio})` }}
      data-cursor="View"
    >
      <div className="relative overflow-hidden bg-paper-2" style={{ height: mobile ? undefined : h, aspectRatio: mobile ? `${ratio}` : undefined }}>
        <img
          src={it.src}
          alt={it.caption}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-[1.4s] ease-[cubic-bezier(.16,1,.3,1)] group-hover:scale-[1.05]"
        />
      </div>
      <div className="mt-3 flex items-baseline justify-between gap-4">
        <span className="label">{it.category}</span>
        <span className="text-sm text-mute-2">{it.caption}</span>
      </div>
    </Link>
  );
}
