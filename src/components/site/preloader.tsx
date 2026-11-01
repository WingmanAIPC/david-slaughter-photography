"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, animate, motion } from "motion/react";
import { lockScroll } from "./smooth-scroll";

const KEY = "ds-preloaded";

export function Preloader({ images, onDone }: { images: string[]; onDone?: () => void }) {
  const [show, setShow] = useState(true);
  const [count, setCount] = useState(0);
  const [frame, setFrame] = useState(0);

  useEffect(() => {
    let seen = false;
    try {
      seen = sessionStorage.getItem(KEY) === "1";
    } catch {}
    if (seen || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setShow(false);
      onDone?.();
      return;
    }
    lockScroll(true);
    images.forEach((src) => {
      const i = new Image();
      i.src = src;
    });
    const c = animate(0, 100, {
      duration: 2.1,
      ease: [0.65, 0, 0.35, 1],
      onUpdate: (v) => {
        setCount(Math.round(v));
        setFrame(Math.min(images.length - 1, Math.floor((v / 100) * images.length)));
      },
      onComplete: () => {
        setTimeout(() => {
          setShow(false);
          lockScroll(false);
          try {
            sessionStorage.setItem(KEY, "1");
          } catch {}
          onDone?.();
        }, 250);
      },
    });
    return () => {
      c.stop();
      lockScroll(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          data-preloader
          className="fixed inset-0 z-[150] flex flex-col justify-between bg-ink p-[clamp(16px,3vw,40px)] text-bone"
          exit={{ clipPath: "inset(0 0 100% 0)" }}
          initial={{ clipPath: "inset(0 0 0% 0)" }}
          transition={{ duration: 1.1, ease: [0.76, 0, 0.24, 1] }}
        >
          <div className="flex items-start justify-between">
            <img src="/logo.png" alt="David Slaughter" width={1304} height={341} className="h-auto w-[min(46vw,300px)]" />
            <span className="label text-mute">Photographer — Cincinnati</span>
          </div>

          <div className="absolute left-1/2 top-1/2 h-[34vh] w-[26vh] -translate-x-1/2 -translate-y-1/2 overflow-hidden">
            {images.map((src, i) => (
              <img
                key={src}
                src={src}
                alt=""
                className="absolute inset-0 h-full w-full object-cover"
                style={{ opacity: i === frame ? 1 : 0, transform: `scale(${i === frame ? 1 : 1.08})` }}
              />
            ))}
          </div>

          <div className="flex items-end justify-between">
            <div className="label space-y-1 text-mute">
              <p>Images</p>
              <p className="pl-6">Moments</p>
              <p className="pl-12">Stories</p>
            </div>
            <span className="display text-[22vw] tabular-nums leading-none md:text-[12vw]">{String(count).padStart(3, "0")}</span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
