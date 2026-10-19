"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { useAnimationFrame, useMotionValue, useScroll, useSpring, useTransform, useVelocity, motion, type MotionValue } from "motion/react";

export type WorkItem = { src: string; thumb: string; w: number; h: number; category: string; href: string; caption: string };

/**
 * Two rows of work drifting in opposite directions. Nothing is pinned — the page
 * scrolls past normally; scrolling nudges the rows faster, hovering slows them.
 */
export function SelectedWork({ items }: { items: WorkItem[] }) {
  const half = Math.ceil(items.length / 2);
  const rows = [items.slice(0, half), items.slice(half)];
  const { scrollY } = useScroll();
  const velocity = useVelocity(scrollY);
  const smooth = useSpring(velocity, { damping: 50, stiffness: 300 });
  const boost = useTransform(smooth, (v) => Math.min(5, Math.abs(v) / 450));

  return (
    <section data-theme="light" className="overflow-hidden bg-paper py-20 text-ink md:py-28">
      <div className="container-x mb-10 flex items-end justify-between gap-6 md:mb-14">
        <h2 className="display text-[12vw] md:text-[5.4vw]">
          Selected <span className="serif-i">work</span>
        </h2>
        <Link href="/work" className="label link-u mb-2 shrink-0" data-cursor="">
          All work →
        </Link>
      </div>
      <div className="space-y-2.5 md:space-y-3">
        {rows.map((row, n) => (
          <Row key={n} items={row} direction={n === 0 ? -1 : 1} boost={boost} />
        ))}
      </div>
    </section>
  );
}

function Row({ items, direction, boost }: { items: WorkItem[]; direction: -1 | 1; boost: MotionValue<number> }) {
  const track = useRef<HTMLDivElement>(null);
  const x = useMotionValue(0);
  const width = useRef(0);
  const hover = useRef(false);
  const factor = useRef(1);
  const reduced = useRef(false);

  useEffect(() => {
    reduced.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const measure = () => {
      width.current = (track.current?.scrollWidth ?? 0) / 2; // items are rendered twice
      if (direction === 1 && x.get() === 0) x.set(-width.current);
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (track.current) ro.observe(track.current);
    return () => ro.disconnect();
  }, [direction, x]);

  useAnimationFrame((_, delta) => {
    if (!width.current || reduced.current) return;
    const target = hover.current ? 0.12 : 1;
    factor.current += (target - factor.current) * 0.06;
    const speed = (window.innerWidth < 768 ? 28 : 42) * (1 + boost.get()) * factor.current;
    let next = x.get() + direction * speed * (delta / 1000);
    if (next <= -width.current) next += width.current;
    if (next > 0) next -= width.current;
    x.set(next);
  });

  return (
    <motion.div
      ref={track}
      className="flex w-max gap-2.5 md:gap-3"
      style={{ x }}
      onPointerEnter={(e) => e.pointerType === "mouse" && (hover.current = true)}
      onPointerLeave={() => (hover.current = false)}
    >
      {[...items, ...items].map((it, i) => (
        <Link
          key={i}
          href={it.href}
          className="group relative block h-[clamp(150px,24vh,230px)] shrink-0 overflow-hidden bg-paper-2 md:h-[clamp(200px,31vh,380px)]"
          style={{ aspectRatio: `${it.w} / ${it.h}` }}
          data-cursor="View"
          aria-hidden={i >= items.length}
          tabIndex={i >= items.length ? -1 : undefined}
        >
          <img
            src={it.thumb}
            srcSet={`${it.thumb} 720w, ${it.src} 1600w`}
            sizes="(min-width: 768px) 45vw, 50vw"
            alt={i < items.length ? it.caption : ""}
            loading="lazy"
            draggable={false}
            className="h-full w-full object-cover transition-transform duration-[1.2s] ease-[cubic-bezier(.16,1,.3,1)] group-hover:scale-[1.05]"
          />
          <span className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 bg-gradient-to-t from-ink/70 to-transparent p-3 text-bone opacity-0 transition-opacity duration-500 group-hover:opacity-100">
            <span className="label">{it.category}</span>
            <span className="text-xs text-bone/80">{it.caption}</span>
          </span>
        </Link>
      ))}
    </motion.div>
  );
}
