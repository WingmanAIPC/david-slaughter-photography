"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { animate, motion, useMotionValue, useSpring, useTransform, type MotionValue } from "motion/react";
import { Lightbox } from "./lightbox";
import { EASE } from "./motion";
import type { ClientPhoto } from "@/lib/photo-types";

type Placed = { p: ClientPhoto; x: number; y: number; w: number; h: number; depth: number; float: number };

function rng(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

/**
 * A pannable "field" of scattered photos — drag to explore, images drift with
 * the pointer at different depths. Inspired by floating-canvas portfolio layouts.
 */
export function FieldCanvas({
  photos,
  filters,
  title,
  kicker,
  lead,
}: {
  photos: ClientPhoto[];
  filters?: { key: string; label: string }[];
  title: string;
  kicker: string;
  /** ids of the photos David wants seen first: they start mid-canvas, in front */
  lead: string[];
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ vw: 1440, vh: 900 });
  const [mounted, setMounted] = useState(false);
  const [touch, setTouch] = useState(false);
  const [filter, setFilter] = useState("all");
  const [seed, setSeed] = useState(7);
  const [open, setOpen] = useState<number | null>(null);
  const moved = useRef(false);

  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const spx = useSpring(px, { stiffness: 60, damping: 20 });
  const spy = useSpring(py, { stiffness: 60, damping: 20 });
  const x = useMotionValue(0);
  const y = useMotionValue(0);

  useEffect(() => {
    const measure = () => setSize({ vw: window.innerWidth, vh: window.innerHeight });
    measure();
    setMounted(true);
    setTouch(window.matchMedia("(pointer: coarse)").matches);
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  const mobile = size.vw < 768;
  const W = Math.round(Math.max(mobile ? size.vw * 2.6 : 2800, size.vw * 2.2));
  const H = Math.round(Math.max(mobile ? size.vh * 1.9 : 2000, size.vh * 2.1));

  const pool = useMemo(() => (filter === "all" ? photos : photos.filter((p) => p.g === filter)), [photos, filter]);

  const placed = useMemo<Placed[]>(() => {
    const r = rng(seed * 97 + filter.length * 13);
    const chosen = pool.filter((p) => lead.includes(p.id));
    const shuffled = pool.filter((p) => !lead.includes(p.id));
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    const ordered = [...chosen, ...shuffled];
    const cols = mobile ? 5 : 8;
    const rows = mobile ? 6 : 7;
    const cw = W / cols;
    const ch = H / rows;
    // fill from the middle outward: the view starts at the centre of the field
    const cells = Array.from({ length: cols * rows }, (_, i) => ({ col: i % cols, row: Math.floor(i / cols) })).sort(
      (a, b) => Math.hypot(a.col - (cols - 1) / 2, a.row - (rows - 1) / 2) - Math.hypot(b.col - (cols - 1) / 2, b.row - (rows - 1) / 2)
    );
    const out: Placed[] = [];
    for (let i = 0; i < Math.min(cols * rows, ordered.length); i++) {
      const p = ordered[i];
      const { col, row } = cells[i];
      const depth = i < chosen.length ? 1 + r() * 0.4 : 0.55 + r() * 0.9;
      const base = (mobile ? 84 : 120) + r() * (mobile ? 60 : 110);
      const ratio = p.w / p.h;
      const w = ratio >= 1 ? base * 1.25 : base;
      const h = w / ratio;
      out.push({
        p,
        w,
        h,
        depth,
        x: col * cw + r() * Math.max(10, cw - w),
        y: row * ch + r() * Math.max(10, ch - h * 0.7),
        float: 5 + r() * 6,
      });
    }
    return out.sort((a, b) => a.depth - b.depth);
  }, [pool, lead, seed, W, H, mobile, filter.length]);

  // center the world when its size changes; on touch screens drift slowly instead of
  // capturing swipes, so the page can still scroll past the canvas
  useEffect(() => {
    x.set(-(W - size.vw) / 2);
    y.set(-(H - size.vh) / 2);
    if (!touch) return;
    const ax = animate(x, [-(W - size.vw) * 0.15, -(W - size.vw) * 0.85], { duration: 38, repeat: Infinity, repeatType: "mirror", ease: "easeInOut" });
    const ay = animate(y, [-(H - size.vh) * 0.25, -(H - size.vh) * 0.75], { duration: 27, repeat: Infinity, repeatType: "mirror", ease: "easeInOut" });
    return () => {
      ax.stop();
      ay.stop();
    };
  }, [W, H, size.vw, size.vh, x, y, touch, seed, filter]);

  const shuffle = () => {
    setSeed((s) => s + 1);
    animate(x, -(W - size.vw) / 2, { duration: 1.2, ease: EASE });
    animate(y, -(H - size.vh) / 2, { duration: 1.2, ease: EASE });
  };

  const lightboxList = placed.map((x) => x.p);

  return (
    <section
      ref={ref}
      className="relative h-[86svh] select-none overflow-hidden bg-[#0d0d0f] md:h-[100svh]"
      onPointerMove={(e) => {
        if (e.pointerType !== "mouse") return;
        const r = ref.current!.getBoundingClientRect();
        px.set(((e.clientX - r.left) / r.width) * 2 - 1);
        py.set(((e.clientY - r.top) / r.height) * 2 - 1);
      }}
    >
      {/* texture */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,#1f2026_0%,#0d0d0f_70%)]" />
      <div className="grain pointer-events-none absolute inset-0 overflow-hidden" />

      <motion.div
        className={`absolute left-0 top-0 ${touch ? "" : "cursor-grab touch-none active:cursor-grabbing"}`}
        style={{ width: W, height: H, x, y }}
        drag={!touch}
        dragConstraints={{ left: -(W - size.vw), right: 0, top: -(H - size.vh), bottom: 0 }}
        dragElastic={0.08}
        dragTransition={{ power: 0.28, timeConstant: 320 }}
        onPointerDown={() => (moved.current = false)}
        onDrag={(_, info) => {
          if (Math.abs(info.offset.x) + Math.abs(info.offset.y) > 6) moved.current = true;
        }}
        data-cursor="Drag"
      >
        {mounted && placed.map((it, n) => (
          <Tile
            key={`${filter}-${seed}-${it.p.id}`}
            it={it}
            n={n}
            px={spx}
            py={spy}
            onOpen={() => !moved.current && setOpen(n)}
          />
        ))}
      </motion.div>

      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 h-36 bg-gradient-to-b from-[#0d0d0f] to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-56 bg-gradient-to-t from-[#0d0d0f]/90 to-transparent" />

      {/* title */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 container-x pb-6 mix-blend-difference md:pb-8">
        <p className="label mb-3 text-bone/80">{kicker}</p>
        <h1 className="display text-[14vw] text-bone md:text-[9.5vw]">{title}</h1>
      </div>

      {/* vertical filters */}
      {filters && filters.length > 1 && (
        <div className="absolute right-3 top-1/2 z-20 hidden -translate-y-1/2 flex-col gap-2 md:flex">
          {[{ key: "all", label: "All" }, ...filters].map((f) => (
            <button
              key={f.key}
              onClick={() => setFilter(f.key)}
              className={`label rounded-full border px-2 py-4 transition-colors [writing-mode:vertical-rl] ${
                filter === f.key ? "border-bone bg-bone text-ink" : "border-bone/20 bg-ink/40 text-bone/70 backdrop-blur hover:border-bone/60"
              }`}
              data-cursor=""
            >
              {f.label}
            </button>
          ))}
        </div>
      )}

      {/* controls */}
      <div className="absolute left-0 right-0 top-20 z-20 container-x flex items-center justify-between md:top-24">
        <span className="label flex items-center gap-2 rounded-full bg-ink/50 px-3 py-2 text-bone/80 backdrop-blur">
          <span className="inline-block h-1.5 w-1.5 animate-blink rounded-full bg-accent-2" /> {touch ? "Tap a photo" : "Drag to explore"}
        </span>
        <div className="flex gap-2">
          <button onClick={shuffle} className="label rounded-full border border-bone/25 bg-ink/50 px-4 py-2 backdrop-blur hover:border-bone" data-cursor="">
            Shuffle ↻
          </button>
          <a href="#gallery" className="label hidden rounded-full border border-bone/25 bg-ink/50 px-4 py-2 backdrop-blur hover:border-bone sm:inline-block" data-cursor="">
            Grid view ↓
          </a>
        </div>
      </div>

      <Lightbox photos={lightboxList} index={open} onChange={setOpen} onClose={() => setOpen(null)} title={title} />
    </section>
  );
}

function Tile({
  it,
  n,
  px,
  py,
  onOpen,
}: {
  it: Placed;
  n: number;
  px: MotionValue<number>;
  py: MotionValue<number>;
  onOpen: () => void;
}) {
  const tx = useTransform(px, (v) => v * -38 * it.depth);
  const ty = useTransform(py, (v) => v * -28 * it.depth);
  return (
    <motion.div className="absolute" style={{ left: it.x, top: it.y, width: it.w, x: tx, y: ty, zIndex: Math.round(it.depth * 10) }}>
      <motion.button
        type="button"
        onClick={onOpen}
        className="group block w-full overflow-hidden shadow-[0_20px_60px_-20px_rgba(0,0,0,.8)]"
        style={{ height: it.h, backgroundColor: it.p.color }}
        initial={{ opacity: 0, scale: 0.6, filter: "blur(10px)" }}
        animate={{ opacity: it.depth < 0.8 ? 0.55 : 1, scale: 1, filter: "blur(0px)", y: [0, -it.float, 0] }}
        transition={{
          opacity: { duration: 0.9, delay: 0.02 * n },
          scale: { duration: 1.1, ease: EASE, delay: 0.02 * n },
          filter: { duration: 1, delay: 0.02 * n },
          y: { duration: it.float, repeat: Infinity, ease: "easeInOut" },
        }}
        whileHover={{ scale: 1.06, opacity: 1 }}
        data-cursor="View"
        aria-label="Open photo"
      >
        <img src={it.p.thumb} alt="" draggable={false} className="pointer-events-none h-full w-full object-cover" />
      </motion.button>
    </motion.div>
  );
}
