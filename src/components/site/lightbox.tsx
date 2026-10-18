"use client";

import { useCallback, useEffect } from "react";
import { AnimatePresence, motion } from "motion/react";
import { lockScroll } from "./smooth-scroll";
import type { ClientPhoto } from "@/lib/photo-types";

export function Lightbox({
  photos,
  index,
  onChange,
  onClose,
  title,
}: {
  photos: ClientPhoto[];
  index: number | null;
  onChange: (i: number) => void;
  onClose: () => void;
  title?: string;
}) {
  const open = index !== null;
  const go = useCallback(
    (d: number) => {
      if (index === null) return;
      onChange((index + d + photos.length) % photos.length);
    },
    [index, photos.length, onChange]
  );

  useEffect(() => {
    if (!open) return;
    lockScroll(true);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      lockScroll(false);
      window.removeEventListener("keydown", onKey);
    };
  }, [open, go, onClose]);

  // preload neighbours
  useEffect(() => {
    if (index === null) return;
    [1, -1].forEach((d) => {
      const p = photos[(index + d + photos.length) % photos.length];
      if (p) new Image().src = p.src;
    });
  }, [index, photos]);

  const p = index !== null ? photos[index] : null;

  return (
    <AnimatePresence>
      {open && p && (
        <motion.div
          className="fixed inset-0 z-[120] flex flex-col bg-ink/97 text-bone backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.4 }}
          role="dialog"
          aria-modal="true"
          aria-label="Photo viewer"
          data-lenis-prevent
        >
          <div className="container-x flex h-16 shrink-0 items-center justify-between">
            <span className="label text-mute">{title}</span>
            <span className="label tabular-nums">
              {String(index! + 1).padStart(2, "0")} / {String(photos.length).padStart(2, "0")}
            </span>
            <button onClick={onClose} className="label rounded-full border border-bone/25 px-4 py-2 hover:border-bone" data-cursor="">
              Close ✕
            </button>
          </div>

          <div className="relative min-h-0 flex-1">
            <AnimatePresence initial={false} mode="popLayout">
              <motion.img
                key={p.id}
                src={p.src}
                alt=""
                className="absolute inset-0 m-auto max-h-full max-w-[calc(100%-2rem)] select-none object-contain md:max-w-[calc(100%-10rem)]"
                style={{ backgroundColor: p.color }}
                initial={{ opacity: 0, scale: 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 1.01 }}
                transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                drag="x"
                dragConstraints={{ left: 0, right: 0 }}
                dragElastic={0.6}
                onDragEnd={(_, info) => {
                  if (info.offset.x < -80) go(1);
                  else if (info.offset.x > 80) go(-1);
                }}
              />
            </AnimatePresence>
            <button
              onClick={() => go(-1)}
              className="absolute inset-y-0 left-0 hidden w-1/3 md:block"
              aria-label="Previous photo"
              data-cursor="Prev"
            />
            <button onClick={() => go(1)} className="absolute inset-y-0 right-0 hidden w-1/3 md:block" aria-label="Next photo" data-cursor="Next" />
          </div>

          <div className="container-x flex h-16 shrink-0 items-center justify-between">
            <button onClick={() => go(-1)} className="label hover:text-accent-2" data-cursor="">
              ← Prev
            </button>
            <span className="label hidden text-mute sm:inline">Swipe or use ← → keys</span>
            <button onClick={() => go(1)} className="label hover:text-accent-2" data-cursor="">
              Next →
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
