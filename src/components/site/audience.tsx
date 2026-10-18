"use client";

import Link from "next/link";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { EASE } from "./motion";

export type Audience = {
  key: string;
  label: string;
  headline: string;
  italic: string;
  bullets: string[];
  images: [string, string];
  work: { href: string; label: string };
  service: string;
};

export function AudienceSwitcher({ audiences }: { audiences: Audience[] }) {
  const [active, setActive] = useState(0);
  const a = audiences[active];
  return (
    <section className="relative bg-ink py-24 md:py-36">
      <div className="container-x">
        <div className="mb-14 flex flex-wrap items-end justify-between gap-6">
          <h2 className="display text-[12vw] md:text-[6vw]">
            Who I <span className="serif-i">work</span> with
          </h2>
          <p className="max-w-[40ch] text-sm leading-relaxed text-bone/60">
            Different clients, same goal — authentic storytelling and real moments, captured with purpose.
          </p>
        </div>

        <div role="tablist" aria-label="Clients" className="mb-10 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] md:gap-3">
          {audiences.map((x, n) => (
            <button
              key={x.key}
              role="tab"
              aria-selected={active === n}
              onClick={() => setActive(n)}
              className={`label relative shrink-0 rounded-full border px-5 py-3 transition-colors duration-300 ${
                active === n ? "border-bone text-ink" : "border-bone/20 text-bone/70 hover:border-bone/60 hover:text-bone"
              }`}
              data-cursor=""
            >
              {active === n && (
                <motion.span layoutId="aud-pill" className="absolute inset-0 -z-0 rounded-full bg-bone" transition={{ duration: 0.6, ease: EASE }} />
              )}
              <span className="relative z-10">{x.label}</span>
            </button>
          ))}
        </div>

        <div className="grid gap-10 md:grid-cols-[1.1fr_1fr] md:gap-16">
          <div className="relative aspect-[4/3.4] md:aspect-auto md:min-h-[560px]">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.div
                key={a.images[0]}
                className="absolute left-0 top-0 h-[82%] w-[78%] overflow-hidden"
                initial={{ clipPath: "inset(0 100% 0 0)" }}
                animate={{ clipPath: "inset(0 0% 0 0)" }}
                exit={{ opacity: 0, transition: { duration: 0.3 } }}
                transition={{ duration: 1.1, ease: [0.76, 0, 0.24, 1] }}
              >
                <motion.img
                  src={a.images[0]}
                  alt=""
                  className="h-full w-full object-cover"
                  initial={{ scale: 1.2 }}
                  animate={{ scale: 1 }}
                  transition={{ duration: 1.6, ease: EASE }}
                />
              </motion.div>
              <motion.div
                key={a.images[1]}
                className="absolute bottom-0 right-0 h-[52%] w-[46%] overflow-hidden border-[6px] border-ink"
                initial={{ clipPath: "inset(100% 0 0 0)" }}
                animate={{ clipPath: "inset(0% 0 0 0)" }}
                exit={{ opacity: 0, transition: { duration: 0.3 } }}
                transition={{ duration: 1.1, ease: [0.76, 0, 0.24, 1], delay: 0.18 }}
              >
                <img src={a.images[1]} alt="" className="h-full w-full object-cover" />
              </motion.div>
            </AnimatePresence>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={a.key}
              className="flex flex-col justify-center"
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -16 }}
              transition={{ duration: 0.6, ease: EASE }}
            >
              <p className="label mb-6 text-accent-2">For {a.label.toLowerCase()}</p>
              <h3 className="text-4xl font-medium leading-[1.02] tracking-[-0.03em] md:text-5xl">
                {a.headline} <span className="serif-i">{a.italic}</span>
              </h3>
              <ul className="mt-8 divide-y divide-bone/10 border-y border-bone/10">
                {a.bullets.map((b, n) => (
                  <motion.li
                    key={b}
                    className="flex items-center gap-4 py-3.5 text-bone/85"
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.15 + n * 0.06, duration: 0.5, ease: EASE }}
                  >
                    <span className="label w-5 text-mute">{String(n + 1).padStart(2, "0")}</span>
                    {b}
                  </motion.li>
                ))}
              </ul>
              <div className="mt-9 flex flex-wrap gap-3">
                <Link
                  href={`/estimate?service=${a.service}`}
                  className="label rounded-full bg-bone px-6 py-4 text-ink transition-colors hover:bg-accent hover:text-white"
                  data-cursor=""
                >
                  Estimate my price →
                </Link>
                <Link href={a.work.href} className="label rounded-full border border-bone/25 px-6 py-4 transition-colors hover:border-bone" data-cursor="">
                  {a.work.label}
                </Link>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
