"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useInView, useMotionValue, useSpring, useTransform, type MotionValue } from "motion/react";
import { EASE } from "./motion";

export type FloatImage = { src: string; w: number; h: number };
export type CategoryRow = { slug: string; title: string; kicker: string; count: number; images: FloatImage[]; audience: string };

// Scattered "board" positions (percent of the section) — depth drives size, drift and parallax.
const SLOTS = [
  { x: 46, y: 21, w: 12, d: 0.8, t: 13 },
  { x: 62, y: 17, w: 17, d: 1.2, t: 17 },
  { x: 84, y: 23, w: 11, d: 0.7, t: 15 },
  { x: 37, y: 45, w: 8, d: 0.55, t: 19 },
  { x: 54, y: 43, w: 20, d: 1.35, t: 21 },
  { x: 79, y: 48, w: 15, d: 1, t: 16 },
  { x: 45, y: 72, w: 11, d: 0.75, t: 18 },
  { x: 62, y: 76, w: 14, d: 1.1, t: 14 },
  { x: 83, y: 78, w: 11, d: 0.65, t: 20 },
];

/** Category list over a floating, slowly drifting board of that category's photos. */
export function CategoryIndex({ rows, total }: { rows: CategoryRow[]; total: number }) {
  const [active, setActive] = useState(0);
  const [hovering, setHovering] = useState(false);
  const ref = useRef<HTMLElement>(null);
  const inView = useInView(ref, { margin: "-25% 0px -25% 0px" });
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const spx = useSpring(px, { stiffness: 50, damping: 18 });
  const spy = useSpring(py, { stiffness: 50, damping: 18 });

  useEffect(() => {
    if (hovering || !inView) return;
    const t = setInterval(() => setActive((a) => (a + 1) % rows.length), 4200);
    return () => clearInterval(t);
  }, [hovering, inView, rows.length]);

  const row = rows[active];

  return (
    <section
      ref={ref}
      className="relative isolate overflow-hidden bg-ink"
      onMouseLeave={() => setHovering(false)}
      onPointerMove={(e) => {
        if (e.pointerType !== "mouse") return;
        const r = ref.current!.getBoundingClientRect();
        px.set(((e.clientX - r.left) / r.width) * 2 - 1);
        py.set(((e.clientY - r.top) / r.height) * 2 - 1);
      }}
    >
      {/* floating board */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 [--k:2.3] md:[--k:1]">
        {SLOTS.map((slot, i) => (
          <Slot key={i} slot={slot} index={i} img={row.images[i % row.images.length]} rowKey={row.slug} px={spx} py={spy} />
        ))}
      </div>
      <div className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-r from-ink via-ink/85 to-ink/10 md:via-ink/70 md:to-transparent" />
      <div className="pointer-events-none absolute inset-0 -z-10 bg-ink/40 md:hidden" />

      <div className="container-x flex min-h-[100svh] flex-col py-20 md:py-24">
        <div className="flex items-baseline justify-between gap-6">
          <h2 className="display text-[10vw] md:text-[4.2vw]">
            Photographed <span className="serif-i">experiences</span>
          </h2>
          <p className="label hidden text-mute sm:block">
            ({String(rows.length).padStart(2, "0")}) · {total.toLocaleString()} images
          </p>
        </div>

        <ul className="mt-auto max-w-full pt-14 md:max-w-[52%]">
          {rows.map((r, n) => (
            <li key={r.slug} className="border-t border-bone/10 last:border-b">
              <Link
                href={`/work/${r.slug}`}
                onMouseEnter={() => {
                  setHovering(true);
                  setActive(n);
                }}
                onFocus={() => setActive(n)}
                className="group grid grid-cols-[2rem_1fr_auto] items-center gap-2 py-2.5 md:grid-cols-[2.6rem_1fr_auto] md:py-2"
                data-cursor="View"
              >
                <span className={`label transition-colors ${active === n ? "text-accent-2" : "text-mute"}`}>{String(n + 1).padStart(2, "0")}</span>
                <span
                  className={`min-w-0 truncate text-[6.4vw] leading-[1.05] transition-all duration-500 ease-[cubic-bezier(.16,1,.3,1)] sm:text-[4.4vw] lg:text-[min(2.5vw,4.6vh)] ${
                    active === n ? "serif-i translate-x-2 text-bone" : "display !leading-[1.05] text-bone/45"
                  }`}
                >
                  {r.title}
                </span>
                <span className="label text-right tabular-nums text-mute">({r.count})</span>
              </Link>
            </li>
          ))}
        </ul>

        <div className="mt-6 flex items-center justify-between gap-4">
          <AnimatePresence mode="wait">
            <motion.p
              key={row.slug}
              className="label text-bone/70"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.4 }}
            >
              {row.audience}
            </motion.p>
          </AnimatePresence>
          <Link href={`/work/${row.slug}`} className="label shrink-0 text-accent-2 link-u" data-cursor="">
            View {row.title.split(" ")[0].toLowerCase()} →
          </Link>
        </div>
      </div>
    </section>
  );
}

function Slot({
  slot,
  index,
  img,
  rowKey,
  px,
  py,
}: {
  slot: (typeof SLOTS)[number];
  index: number;
  img: FloatImage;
  rowKey: string;
  px: MotionValue<number>;
  py: MotionValue<number>;
}) {
  const tx = useTransform(px, (v) => v * -26 * slot.d);
  const ty = useTransform(py, (v) => v * -18 * slot.d);
  const ratio = img ? img.w / img.h : 1.4;
  return (
    <motion.div
      className="absolute"
      style={{
        left: `${slot.x}%`,
        top: `${slot.y}%`,
        width: `calc(var(--k) * ${slot.w}vw)`,
        aspectRatio: `${ratio}`,
        x: tx,
        y: ty,
        zIndex: Math.round(slot.d * 10),
      }}
    >
      <div className="absolute inset-0" style={{ animation: `drift ${slot.t}s ease-in-out ${-index * 1.7}s infinite alternate` }}>
      <AnimatePresence initial={false}>
        {img && (
          <motion.img
            key={rowKey + img.src}
            src={img.src}
            alt=""
            loading="lazy"
            className="absolute inset-0 h-full w-full object-cover shadow-[0_30px_80px_-30px_rgba(0,0,0,.9)]"
            style={{ filter: slot.d < 0.7 ? "brightness(.65)" : undefined }}
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: slot.d < 0.7 ? 0.7 : 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.03 }}
            transition={{ duration: 0.9, ease: EASE, delay: index * 0.05 }}
          />
        )}
      </AnimatePresence>
      </div>
    </motion.div>
  );
}
