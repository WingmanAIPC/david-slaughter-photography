"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "motion/react";
import { Lightbox } from "./lightbox";
import type { ClientPhoto } from "@/lib/photo-types";

const PAGE = 30;

export function Gallery({
  photos,
  filters,
  title,
  id = "gallery",
}: {
  photos: ClientPhoto[];
  filters?: { key: string; label: string }[];
  title: string;
  id?: string;
}) {
  const [filter, setFilter] = useState<string>("all");
  const [count, setCount] = useState(PAGE);
  const [open, setOpen] = useState<number | null>(null);
  const sentinel = useRef<HTMLDivElement>(null);

  const list = useMemo(() => (filter === "all" ? photos : photos.filter((p) => p.g === filter)), [photos, filter]);
  const visible = list.slice(0, count);

  useEffect(() => setCount(PAGE), [filter]);

  useEffect(() => {
    const el = sentinel.current;
    if (!el) return;
    const io = new IntersectionObserver((entries) => entries[0].isIntersecting && setCount((c) => Math.min(c + PAGE, list.length)), {
      rootMargin: "1200px 0px",
    });
    io.observe(el);
    return () => io.disconnect();
  }, [list.length]);

  return (
    <section id={id} className="bg-ink py-20 md:py-28">
      <div className="container-x">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-6">
          <h2 className="display text-[11vw] md:text-[5vw]">
            The <span className="serif-i">gallery</span>
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            {filters && filters.length > 1 && (
              <>
                {[{ key: "all", label: "All" }, ...filters].map((f) => (
                  <button
                    key={f.key}
                    onClick={() => setFilter(f.key)}
                    className={`label rounded-full border px-4 py-2.5 transition-colors ${
                      filter === f.key ? "border-bone bg-bone text-ink" : "border-bone/20 text-bone/70 hover:border-bone/60"
                    }`}
                    data-cursor=""
                  >
                    {f.label}
                    <span className="ml-2 opacity-50">{f.key === "all" ? photos.length : photos.filter((p) => p.g === f.key).length}</span>
                  </button>
                ))}
              </>
            )}
            <span className="label ml-2 text-mute">({list.length} images)</span>
          </div>
        </div>

        <div className="columns-2 gap-2 md:columns-3 md:gap-3 xl:columns-4">
          {visible.map((p, n) => (
            <motion.button
              key={p.id}
              onClick={() => setOpen(n)}
              className="group relative mb-2 block w-full overflow-hidden md:mb-3"
              style={{ aspectRatio: `${p.w} / ${p.h}`, backgroundColor: p.color }}
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "0px 0px -5% 0px" }}
              transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1], delay: (n % 4) * 0.06 }}
              data-cursor="View"
              aria-label={`Open photo ${n + 1}`}
            >
              <img
                src={p.thumb}
                alt=""
                width={p.w}
                height={p.h}
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover transition-transform duration-[1.2s] ease-[cubic-bezier(.16,1,.3,1)] group-hover:scale-[1.04]"
              />
            </motion.button>
          ))}
        </div>
        <div ref={sentinel} />
        {count < list.length && (
          <div className="mt-10 flex justify-center">
            <button onClick={() => setCount((c) => c + PAGE * 2)} className="label rounded-full border border-bone/25 px-6 py-3 hover:border-bone">
              Load more ({list.length - count})
            </button>
          </div>
        )}
      </div>
      <Lightbox photos={list} index={open} onChange={setOpen} onClose={() => setOpen(null)} title={title} />
    </section>
  );
}
