"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { motion, useScroll, useTransform } from "motion/react";
import { Lightbox } from "./lightbox";
import { Preloader } from "./preloader";
import { EASE } from "./motion";
import { site } from "@/lib/site";
import type { ClientPhoto } from "@/lib/photo-types";

export type FloatPhoto = ClientPhoto & { label: string; href: string };

type Tile = { p: FloatPhoto; index: number; layer: number; x: number; y0: number; w: number; h: number; loop: number };

// Three layers, far to near: tile size (share of the screen width), rise speed (px/s),
// columns, how far the layer shifts with the pointer and how bright it is.
const LAYERS = {
  phone: [
    { size: 0.2, speed: 11, lanes: 3, depth: 0.5, light: 0.42 },
    { size: 0.28, speed: 18, lanes: 2, depth: 0.8, light: 0.72 },
    { size: 0.4, speed: 27, lanes: 2, depth: 1.15, light: 1 },
  ],
  wide: [
    { size: 0.085, speed: 13, lanes: 7, depth: 0.5, light: 0.42 },
    { size: 0.125, speed: 22, lanes: 5, depth: 0.8, light: 0.72 },
    { size: 0.175, speed: 33, lanes: 4, depth: 1.15, light: 1 },
  ],
};

const layersFor = (vw: number) => (vw < 768 ? LAYERS.phone : LAYERS.wide);

/** extra room between photos in a column: a phone screen needs more air */
const spacing = (vw: number) => (vw < 768 ? 1.7 : 1);

function rng(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

/** Spreads the photos over three layers in columns; David's first picks float nearest */
function layout(photos: FloatPhoto[], vw: number, vh: number): Tile[] {
  const layers = layersFor(vw);
  const r = rng(photos.length * 31 + 7);
  const near = Math.ceil(photos.length * 0.3);
  const mid = Math.ceil(photos.length * 0.35);
  const groups = [photos.slice(near + mid), photos.slice(near, near + mid), photos.slice(0, near)];
  return groups.flatMap((group, layer) => {
    const L = layers[layer];
    const base = L.size * vw;
    // equal area whatever the shape, so portraits and landscapes weigh the same
    const sized = group.map((p) => {
      const s = Math.sqrt(p.w / p.h);
      return { p, w: base * s, h: base / s };
    });
    const tallest = Math.max(0, ...sized.map((s) => s.h));
    const perLane = Math.max(1, Math.ceil(group.length / L.lanes));
    // a photo leaves the top completely before it comes back in at the bottom
    const loop = Math.max(vh + tallest + 60, perLane * (tallest * spacing(vw) + 80));
    const laneW = vw / L.lanes;
    const gap = loop / perLane;
    return sized.map((s, i) => {
      const lane = i % L.lanes;
      const k = Math.floor(i / L.lanes);
      return {
        ...s,
        index: photos.indexOf(s.p),
        layer,
        loop,
        x: Math.min(lane * laneW + r() * Math.max(0, laneW - s.w), vw - s.w * 0.7),
        y0: (k * gap + (lane % 2) * gap * 0.5 + r() * gap * 0.3) % loop,
      };
    });
  });
}

/**
 * The landing page: David's featured photos rise slowly in three layers of depth,
 * shift with the pointer and slow down under it. Click one to see the set large.
 */
export function HomeHero({ photos, preload }: { photos: FloatPhoto[]; preload: string[] }) {
  const [ready, setReady] = useState(false);
  const [settled, setSettled] = useState(false);
  const [tiles, setTiles] = useState<Tile[]>([]);
  const [open, setOpen] = useState<number | null>(null);
  const ref = useRef<HTMLElement>(null);
  const field = useRef<HTMLDivElement>(null);
  const nodes = useRef<(HTMLDivElement | null)[]>([]);
  const pointer = useRef({ x: 0, y: 0 });
  const hovered = useRef(false);
  const view = useRef({ vw: 0, vh: 0 });

  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const textY = useTransform(scrollYProgress, [0, 1], ["0%", "-35%"]);
  const fade = useTransform(scrollYProgress, [0, 0.7], [1, 0]);

  useEffect(() => {
    const measure = () => {
      const el = ref.current!;
      view.current = { vw: el.clientWidth, vh: el.clientHeight };
      setTiles(layout(photos, el.clientWidth, el.clientHeight));
    };
    measure();
    let t: ReturnType<typeof setTimeout>;
    const onResize = () => {
      clearTimeout(t);
      t = setTimeout(measure, 150);
    };
    window.addEventListener("resize", onResize);
    return () => {
      clearTimeout(t);
      window.removeEventListener("resize", onResize);
    };
  }, [photos]);

  useEffect(() => {
    if (!ready) return;
    const t = setTimeout(() => setSettled(true), 1200 + tiles.length * 45);
    return () => clearTimeout(t);
  }, [ready, tiles.length]);

  // one animation loop moves every tile; it sleeps while the hero is off screen
  useEffect(() => {
    if (!tiles.length) return;
    const layers = layersFor(view.current.vw);
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let last = 0;
    let time = 0;
    let pace = 1;
    const eased = { x: 0, y: 0 };

    const frame = (now: number) => {
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      // slow almost to a stop under the pointer, so a photo is easy to click
      pace += ((hovered.current ? 0.1 : 1) - pace) * Math.min(1, dt * 3);
      if (!still) {
        time += dt * pace;
        eased.x += (pointer.current.x - eased.x) * Math.min(1, dt * 2.5);
        eased.y += (pointer.current.y - eased.y) * Math.min(1, dt * 2.5);
      }
      const scroll = window.scrollY;
      const { vh } = view.current;
      for (let i = 0; i < tiles.length; i++) {
        const el = nodes.current[i];
        if (!el) continue;
        const t = tiles[i];
        const L = layers[t.layer];
        // scrolling the page lifts nearer layers faster
        const travel = (((t.y0 + L.speed * time + scroll * L.depth * 0.3) % t.loop) + t.loop) % t.loop;
        const x = t.x - eased.x * 46 * L.depth;
        const y = vh - travel - eased.y * 30 * L.depth;
        el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      }
      raf = requestAnimationFrame(frame);
    };

    const io = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(raf);
      last = 0;
      if (entry.isIntersecting) raf = requestAnimationFrame(frame);
    });
    io.observe(ref.current!);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [tiles]);

  const hover = (on: boolean) => {
    hovered.current = on;
    field.current?.toggleAttribute("data-hovering", on);
  };

  return (
    <section
      ref={ref}
      className="relative h-[100svh] min-h-[560px] overflow-hidden bg-[#0d0d0f]"
      onPointerMove={(e) => {
        if (e.pointerType !== "mouse") return;
        const r = ref.current!.getBoundingClientRect();
        pointer.current = { x: ((e.clientX - r.left) / r.width) * 2 - 1, y: ((e.clientY - r.top) / r.height) * 2 - 1 };
      }}
      onPointerLeave={() => (pointer.current = { x: 0, y: 0 })}
    >
      <Preloader images={preload} onDone={() => setReady(true)} />

      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_40%,#1f2026_0%,#0d0d0f_72%)]" />

      <div ref={field} className="float-field absolute inset-0" data-ready={ready || undefined} data-settled={settled || undefined}>
        {tiles.map((t, n) => {
          const L = layersFor(view.current.vw)[t.layer];
          return (
            <div
              key={t.p.id}
              ref={(el) => {
                nodes.current[n] = el;
              }}
              className="absolute left-0 top-0 will-change-transform"
              style={{ width: t.w, zIndex: t.layer + 1, transform: "translate3d(-200vw, 0, 0)" }}
            >
              <button
                type="button"
                onClick={() => setOpen(t.index)}
                onPointerEnter={(e) => e.pointerType === "mouse" && hover(true)}
                onPointerLeave={() => hover(false)}
                className="float-tile group relative block w-full"
                style={{ height: t.h, "--light": L.light, transitionDelay: settled ? undefined : `${t.index * 45}ms` } as React.CSSProperties}
                data-cursor="View"
                aria-label={`Open photo · ${t.p.label}`}
              >
                <img
                  src={t.p.thumb}
                  srcSet={`${t.p.thumb} 720w, ${t.p.src} 1600w`}
                  sizes={`${Math.round(t.w)}px`}
                  alt=""
                  draggable={false}
                  decoding="async"
                  className="h-full w-full object-cover shadow-[0_30px_70px_-25px_rgba(0,0,0,.9)]"
                  style={{ backgroundColor: t.p.color }}
                />
                <span className="label pointer-events-none absolute left-0 top-full mt-2 whitespace-nowrap text-bone/0 transition-colors duration-500 group-hover:text-bone/85">
                  {t.p.label}
                </span>
              </button>
            </div>
          );
        })}
      </div>

      {/* photos rise out of the dark and fade under the header */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 h-40 bg-gradient-to-b from-[#0d0d0f] to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-[46%] bg-gradient-to-t from-[#0d0d0f] via-[#0d0d0f]/70 to-transparent" />
      <div className="grain pointer-events-none absolute inset-0 z-10 overflow-hidden" />

      <motion.div className="pointer-events-none container-x relative z-20 flex h-full flex-col justify-between pb-6 pt-24 md:pb-8 md:pt-28" style={{ y: textY, opacity: fade }}>
        <div className="flex justify-end">
          <div className="label grid w-[min(60vw,420px)] grid-cols-3 gap-y-6 text-bone/85">
            {["Images", "Moments", "Stories"].map((w, n) => (
              <motion.span
                key={w}
                className="block"
                style={{ gridColumn: n + 1, gridRow: n + 1 }}
                initial={{ opacity: 0, y: 12 }}
                animate={ready ? { opacity: 1, y: 0 } : {}}
                transition={{ duration: 1, ease: EASE, delay: 0.5 + n * 0.12 }}
              >
                {w}
              </motion.span>
            ))}
          </div>
        </div>

        <div>
          <motion.div
            className="mb-5 flex flex-wrap items-center gap-x-5 gap-y-3 md:mb-7"
            initial={{ opacity: 0 }}
            animate={ready ? { opacity: 1 } : {}}
            transition={{ duration: 1, delay: 0.6 }}
          >
            <button
              type="button"
              onClick={() => setOpen(0)}
              className="label pointer-events-auto flex items-center gap-2 rounded-full bg-ink/50 px-3 py-2 text-bone/85 backdrop-blur hover:text-bone"
              data-cursor=""
            >
              <span className="inline-block h-1.5 w-1.5 animate-blink rounded-full bg-accent-2" /> Featured work · {photos.length} photos
            </button>
            <Link href="/work" className="label pointer-events-auto rounded-full bg-ink/50 px-3 py-2 text-bone/70 backdrop-blur hover:text-bone" data-cursor="">
              All portfolios →
            </Link>
          </motion.div>

          {/* the signature writes itself on, left to right */}
          <h1 className="select-none" aria-label="David Slaughter">
            <motion.img
              src="/logo.png"
              alt=""
              width={1304}
              height={341}
              draggable={false}
              className="h-auto w-full drop-shadow-[0_2px_18px_rgba(0,0,0,.5)] md:w-[min(74%,190vh)]"
              initial={{ clipPath: "inset(-5% 100% -5% 0)" }}
              animate={ready ? { clipPath: "inset(-5% 0% -5% 0)" } : {}}
              transition={{ duration: 1.9, ease: [0.65, 0, 0.35, 1], delay: 0.1 }}
            />
          </h1>

          <div className="mt-4 flex items-center justify-between border-t border-bone/20 pt-4 text-bone/70">
            <span className="label">{site.location}</span>
            <span className="label hidden sm:inline">{site.serviceArea}</span>
            <span className="label flex items-center gap-2">
              Scroll <span className="animate-blink">↓</span>
            </span>
          </div>
        </div>
      </motion.div>

      <Lightbox
        photos={photos}
        index={open}
        onChange={setOpen}
        onClose={() => setOpen(null)}
        caption={(p) => (
          <Link href={p.href} className="label link-u text-bone/80 hover:text-bone" data-cursor="">
            {p.label} — see the portfolio →
          </Link>
        )}
      />
    </section>
  );
}
