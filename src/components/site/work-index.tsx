"use client";

import Link from "next/link";
import { useState } from "react";
import { motion } from "motion/react";
import { EASE } from "./motion";

export type WorkRow = { slug: string; title: string; kicker: string; count: number; cover: string; audience: string; strip: string[] };

/** Light "projects" index: list on the right, sticky preview on the left that follows hover. */
export function WorkIndex({ rows, total }: { rows: WorkRow[]; total: number }) {
  const [active, setActive] = useState(0);
  return (
    <section data-theme="light" className="min-h-screen bg-paper pt-28 text-ink md:pt-36">
      <div className="container-x">
        <div className="flex items-baseline justify-between border-b border-ink/15 pb-6">
          <h1 className="display text-[15vw] md:text-[8vw]">Work</h1>
          <span className="serif-i text-3xl md:text-5xl">({rows.length})</span>
        </div>

        <div className="grid gap-10 py-10 md:grid-cols-[1fr_1.1fr] md:gap-16">
          <div className="hidden md:block">
            <div className="sticky top-28 aspect-[4/5] overflow-hidden bg-paper-2">
              {rows.map((r, n) => (
                <img
                  key={r.slug}
                  src={r.cover}
                  alt=""
                  className="absolute inset-0 h-full w-full object-cover transition-[clip-path,transform] duration-[900ms] ease-[cubic-bezier(.76,0,.24,1)]"
                  style={{
                    clipPath: n === active ? "inset(0 0 0 0)" : "inset(0 0 100% 0)",
                    transform: n === active ? "scale(1)" : "scale(1.1)",
                    zIndex: n === active ? 2 : 1,
                  }}
                />
              ))}
              <div className="absolute bottom-0 left-0 right-0 z-10 flex justify-between bg-gradient-to-t from-ink/70 to-transparent p-5 text-bone">
                <span className="label">{rows[active].kicker}</span>
                <span className="label">{rows[active].count} images</span>
              </div>
            </div>
          </div>

          <ul>
            {rows.map((r, n) => (
              <motion.li
                key={r.slug}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.9, ease: EASE, delay: 0.1 + n * 0.05 }}
                className="border-b border-ink/15"
              >
                <Link
                  href={`/work/${r.slug}`}
                  onMouseEnter={() => setActive(n)}
                  onFocus={() => setActive(n)}
                  className="group block py-5 md:py-6"
                  data-cursor="Open"
                >
                  <div className="flex items-baseline justify-between gap-4">
                    <span className="flex items-baseline gap-4">
                      <span className="label w-6 text-mute-2">{String(n + 1).padStart(2, "0")}</span>
                      <span
                        className={`text-[8vw] leading-none tracking-[-0.035em] transition-all duration-500 md:text-[3vw] ${
                          active === n ? "serif-i text-ink" : "font-medium uppercase text-ink/70"
                        }`}
                      >
                        {r.title}
                      </span>
                    </span>
                    <span className="label text-mute-2">({r.count})</span>
                  </div>
                  <div className="mt-2 flex justify-between pl-10">
                    <span className="text-sm text-mute-2">{r.audience}</span>
                    <span className={`label transition-opacity ${active === n ? "opacity-100" : "opacity-0"}`}>View →</span>
                  </div>
                  {/* mobile strip */}
                  <div className="mt-4 flex gap-1.5 overflow-hidden pl-10 md:hidden">
                    {r.strip.map((s) => (
                      <img key={s} src={s} alt="" className="h-20 w-16 shrink-0 object-cover" loading="lazy" />
                    ))}
                  </div>
                </Link>
              </motion.li>
            ))}
          </ul>
        </div>
        <p className="label border-t border-ink/15 py-8 text-mute-2">{total.toLocaleString()} images across every category</p>
      </div>
    </section>
  );
}
