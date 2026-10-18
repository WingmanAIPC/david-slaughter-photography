"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useInView } from "motion/react";
import { EASE } from "./motion";

export type CategoryRow = { slug: string; title: string; kicker: string; count: number; images: string[]; audience: string };

/**
 * Full-screen category index: hovering (or auto-cycling) a category swaps the
 * full-bleed background and a floating preview stack.
 */
export function CategoryIndex({ rows, total }: { rows: CategoryRow[]; total: number }) {
  const [active, setActive] = useState(0);
  const [hovering, setHovering] = useState(false);
  const [sub, setSub] = useState(0);
  const ref = useRef<HTMLElement>(null);
  const inView = useInView(ref, { margin: "-30% 0px -30% 0px" });

  // idle auto-cycle through categories
  useEffect(() => {
    if (hovering || !inView) return;
    const t = setInterval(() => setActive((a) => (a + 1) % rows.length), 3200);
    return () => clearInterval(t);
  }, [hovering, inView, rows.length]);

  // flick through a category's images while it's active
  useEffect(() => {
    setSub(0);
    const t = setInterval(() => setSub((s) => s + 1), 1300);
    return () => clearInterval(t);
  }, [active]);

  const row = rows[active];
  const previews = row.images.slice(1);
  const current = previews.length ? sub % previews.length : 0;

  return (
    <section ref={ref} className="relative isolate min-h-[100svh] overflow-hidden bg-ink" onMouseLeave={() => setHovering(false)}>
      {rows.map((r, n) => (
        <img
          key={r.slug}
          src={r.images[0]}
          alt=""
          className="absolute inset-0 -z-20 h-full w-full object-cover transition-[opacity,transform] duration-[1200ms] ease-[cubic-bezier(.16,1,.3,1)]"
          style={{ opacity: n === active ? 1 : 0, transform: `scale(${n === active ? 1 : 1.06})` }}
        />
      ))}
      <div className="absolute inset-0 -z-10 bg-ink/45" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-ink via-ink/75 to-ink/10" />

      <div className="container-x flex min-h-[100svh] flex-col py-20 md:py-24">
        <div className="flex items-start justify-between">
          <div>
            <p className="label text-mute">Choose your experience</p>
            <p className="mt-3 max-w-[38ch] text-sm leading-relaxed text-bone/70">
              An athlete defining their season, a school celebrating its community, a couple beginning their marriage, an event bringing people
              together.
            </p>
          </div>
          <p className="label text-mute">({String(rows.length).padStart(2, "0")}) · {total.toLocaleString()} images</p>
        </div>

        <div className="mt-auto grid items-end gap-10 pt-16 lg:grid-cols-[1fr_auto]">
          <ul className="flex flex-col">
            {rows.map((r, n) => (
              <li key={r.slug} className="border-t border-bone/10 last:border-b">
                <Link
                  href={`/work/${r.slug}`}
                  onMouseEnter={() => {
                    setHovering(true);
                    setActive(n);
                  }}
                  onFocus={() => setActive(n)}
                  className="group grid grid-cols-[2.2rem_1fr_auto] items-center gap-2 py-2 md:grid-cols-[3rem_1fr_14rem_5rem] md:py-2.5"
                  data-cursor="View"
                >
                  <span className={`label transition-colors ${active === n ? "text-accent-2" : "text-mute"}`}>{String(n + 1).padStart(2, "0")}</span>
                  <span
                    className={`min-w-0 text-[7vw] leading-[0.95] sm:whitespace-nowrap transition-all duration-500 ease-[cubic-bezier(.16,1,.3,1)] sm:text-[5.2vw] lg:text-[min(3vw,5.4vh)] ${
                      active === n ? "serif-i translate-x-3 text-bone" : "display !leading-[0.95] text-bone/40"
                    }`}
                  >
                    {r.title}
                  </span>
                  <span className={`label hidden text-right transition-opacity md:block ${active === n ? "text-bone/80 opacity-100" : "opacity-0"}`}>
                    {r.audience}
                  </span>
                  <span className="label text-right tabular-nums text-mute">({r.count})</span>
                </Link>
              </li>
            ))}
          </ul>

          {/* floating preview */}
          <div className="relative mb-8 hidden h-[50vh] w-[26vw] max-w-[360px] lg:block">
            <div key={row.slug} className="absolute inset-0 overflow-hidden">
              {previews.map((src, n) => (
                <img
                  key={src}
                  src={src}
                  alt=""
                  className="absolute inset-0 h-full w-full object-cover transition-[clip-path] duration-700 ease-[cubic-bezier(.76,0,.24,1)]"
                  style={{
                    clipPath: n === current ? "inset(0% 0 0 0)" : n === (current - 1 + previews.length) % previews.length ? "inset(0 0 0 0)" : "inset(100% 0 0 0)",
                    zIndex: n === current ? 2 : 1,
                  }}
                />
              ))}
            </div>
            <div className="absolute -bottom-8 left-0 right-0 flex justify-between">
              <AnimatePresence mode="wait">
                <motion.span
                  key={row.kicker}
                  className="label max-w-[85%] text-bone/80"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.4 }}
                >
                  {row.kicker}
                </motion.span>
              </AnimatePresence>
              <span className="label text-accent-2">View →</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
