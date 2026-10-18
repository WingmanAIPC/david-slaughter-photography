"use client";

import { useRef } from "react";
import { motion, useScroll, useTransform } from "motion/react";
import { EASE, RevealWords } from "./motion";

export function CategoryHero({ src, title, kicker, count, audience }: { src: string; title: string; kicker: string; count: number; audience: string }) {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], ["0%", "22%"]);
  const scale = useTransform(scrollYProgress, [0, 1], [1.05, 1.18]);
  return (
    <section ref={ref} className="relative h-[100svh] min-h-[560px] overflow-hidden bg-ink">
      <motion.div className="absolute inset-0" style={{ y }}>
        <motion.img
          src={src}
          alt=""
          className="h-full w-full object-cover"
          style={{ scale }}
          initial={{ clipPath: "inset(12% 12% 12% 12%)", opacity: 0.4 }}
          animate={{ clipPath: "inset(0% 0% 0% 0%)", opacity: 1 }}
          transition={{ duration: 1.6, ease: [0.76, 0, 0.24, 1] }}
        />
      </motion.div>
      <div className="absolute inset-0 bg-gradient-to-b from-ink/50 via-ink/10 to-ink/90" />
      <div className="container-x relative flex h-full flex-col justify-end pb-8 md:pb-10">
        <motion.p className="label mb-5 text-bone/80" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.8, duration: 1 }}>
          {kicker}
        </motion.p>
        <h1 className="display text-[14vw] md:text-[9.5vw]">
          <RevealWords text={title} delay={0.5} stagger={0.08} />
        </h1>
        <motion.div
          className="mt-6 flex justify-between border-t border-bone/20 pt-4"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1, duration: 1, ease: EASE }}
        >
          <span className="label text-bone/70">{audience}</span>
          <span className="label text-bone/70">({count} images)</span>
        </motion.div>
      </div>
    </section>
  );
}
