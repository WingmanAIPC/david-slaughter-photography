"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, animate, motion } from "motion/react";
import { lockScroll } from "./smooth-scroll";

const KEY = "ds-preloaded";
/** seconds for the counter to run 000 → 100 */
const COUNT = 2.4;
/** seconds for the centre photo to open out to full screen */
const OPEN = 1.25;
/** the centre frame is a miniature of the hero at this scale, so opening out is one uniform zoom */
const MINI = { phone: 0.5, wide: 0.28 };
/** the hero's slide holds at this zoom until the intro hands over, then eases out from it */
export const HANDOFF_SCALE = 1.15;

export type IntroPhoto = { thumb: string; w: number; h: number; color: string };

type Tile = { p: IntroPhoto; layer: number; x: number; y0: number; w: number; h: number; loop: number; at: number };

// Three layers of depth, far to near: size (share of the screen width), rise speed (px/s),
// columns, how far the layer shifts with the pointer and how bright it is.
const LAYERS = {
  phone: [
    { size: 0.2, speed: 22, lanes: 3, depth: 0.5, light: 0.32 },
    { size: 0.28, speed: 36, lanes: 2, depth: 0.8, light: 0.55 },
    { size: 0.38, speed: 54, lanes: 2, depth: 1.15, light: 0.8 },
  ],
  wide: [
    { size: 0.075, speed: 26, lanes: 7, depth: 0.5, light: 0.32 },
    { size: 0.11, speed: 42, lanes: 5, depth: 0.8, light: 0.55 },
    { size: 0.15, speed: 62, lanes: 4, depth: 1.15, light: 0.8 },
  ],
};

const layersFor = (vw: number) => (vw < 768 ? LAYERS.phone : LAYERS.wide);

function rng(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

/** Scatters the photos over three layers in columns; far ones appear first, near ones last */
function layout(all: IntroPhoto[], vw: number, vh: number): Tile[] {
  const layers = layersFor(vw);
  const photos = all.slice(0, vw < 768 ? 14 : 24);
  const r = rng(photos.length * 31 + 7);
  const near = Math.ceil(photos.length * 0.3);
  const mid = Math.ceil(photos.length * 0.35);
  const groups = [photos.slice(near + mid), photos.slice(near, near + mid), photos.slice(0, near)];
  let n = 0;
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
    const loop = Math.max(vh + tallest + 60, perLane * (tallest * 1.4 + 80));
    const laneW = vw / L.lanes;
    const gap = loop / perLane;
    return sized.map((s, i) => {
      const lane = i % L.lanes;
      const k = Math.floor(i / L.lanes);
      return {
        ...s,
        layer,
        loop,
        x: Math.min(lane * laneW + r() * Math.max(0, laneW - s.w), vw - s.w * 0.7),
        y0: (k * gap + (lane % 2) * gap * 0.5 + r() * gap * 0.3) % loop,
        at: 0.1 + (n++ / photos.length) * (COUNT * 0.7) + r() * 0.15,
      };
    });
  });
}

const easeOut = (v: number) => 1 - (1 - v) ** 3;

/**
 * The intro: photos from every portfolio surface out of the dark in three layers of depth and
 * drift with the pointer while the counter runs. Then the centre photo, the slideshow's first,
 * opens out to full screen as the rest rush past, and hands over to the hero underneath.
 */
export function Preloader({ photos, flips, hero: heroSrc, onDone }: { photos: IntroPhoto[]; flips: string[]; hero: string; onDone?: () => void }) {
  const [show, setShow] = useState(true);
  const [count, setCount] = useState(0);
  const [frame, setFrame] = useState(0);
  const [opening, setOpening] = useState(false);
  const [view, setView] = useState({ vw: 0, vh: 0 });
  // where the hero sits, so the frame lands exactly on it
  const [target, setTarget] = useState({ left: 0, top: 0, width: 0, height: 0 });
  const root = useRef<HTMLDivElement>(null);
  const [tiles, setTiles] = useState<Tile[]>([]);
  const nodes = useRef<(HTMLDivElement | null)[]>([]);
  const loaded = useRef<boolean[]>([]);
  const warp = useRef(0);
  const frames = [...flips.filter((f) => f !== heroSrc).slice(0, 7), heroSrc];

  useEffect(() => {
    let seen = false;
    try {
      // `?intro` replays it, e.g. to show someone
      seen = sessionStorage.getItem(KEY) === "1" && !/[?&]intro\b/.test(location.search);
    } catch {}
    if (seen || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setShow(false);
      onDone?.();
      return;
    }
    window.scrollTo(0, 0);
    lockScroll(true);
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    setView({ vw, vh });
    const hero = root.current?.parentElement?.getBoundingClientRect();
    setTarget(hero ? { left: hero.left, top: hero.top, width: hero.width, height: hero.height } : { left: 0, top: 0, width: vw, height: vh });
    setTiles(layout(photos, vw, vh));
    frames.forEach((src) => {
      const i = new Image();
      i.src = src;
    });
    // don't open onto a photo that hasn't arrived yet (but don't wait forever either)
    const heroReady = new Promise<void>((done) => {
      const i = new Image();
      i.src = heroSrc;
      i.decode().then(done, done);
      setTimeout(done, COUNT * 1000 + 2500);
    });

    let finish: ReturnType<typeof setTimeout>;
    const c = animate(0, 100, {
      duration: COUNT,
      ease: [0.65, 0, 0.35, 1],
      onUpdate: (v) => {
        setCount(Math.round(v));
        setFrame(Math.min(frames.length - 1, Math.floor((v / 100) * frames.length)));
      },
      onComplete: async () => {
        await heroReady;
        setOpening(true);
        animate(0, 1, { duration: OPEN, ease: [0.55, 0, 0.75, 0.3], onUpdate: (v) => (warp.current = v) });
        // once the frame has landed it matches the hero exactly, so the fade is invisible;
        // scrolling stays locked until it's done so a returning scrollbar can't shift anything
        finish = setTimeout(() => {
          setShow(false);
          try {
            sessionStorage.setItem(KEY, "1");
          } catch {}
          onDone?.();
        }, OPEN * 1000);
      },
    });
    return () => {
      c.stop();
      clearTimeout(finish);
      lockScroll(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // one loop moves every floating photo
  useEffect(() => {
    if (!tiles.length) return;
    const layers = layersFor(view.vw);
    const pointer = { x: 0, y: 0 };
    const eased = { x: 0, y: 0 };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", onMove);
    const start = performance.now();
    let last = start;
    let raf = 0;
    const tick = (now: number) => {
      const t = (now - start) / 1000;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      eased.x += (pointer.x - eased.x) * Math.min(1, dt * 2.5);
      eased.y += (pointer.y - eased.y) * Math.min(1, dt * 2.5);
      const w = warp.current;
      // the whole field eases toward the viewer, then rushes past on the way out
      const zoom = 1 + t * 0.025;
      for (let i = 0; i < tiles.length; i++) {
        const el = nodes.current[i];
        if (!el) continue;
        const tile = tiles[i];
        const L = layers[tile.layer];
        const travel = (((tile.y0 + L.speed * t) % tile.loop) + tile.loop) % tile.loop;
        let x = tile.x - eased.x * 40 * L.depth;
        let y = view.vh - travel - eased.y * 28 * L.depth;
        const push = w * w * (1.5 + L.depth * 1.5);
        x += (x + tile.w / 2 - view.vw / 2) * push;
        y += (y + tile.h / 2 - view.vh / 2) * push;
        const appear = loaded.current[i] ? easeOut(Math.min(1, Math.max(0, (t - tile.at) / 0.7))) : 0;
        const scale = zoom * (1 + w * w * L.depth * 2) * (0.85 + 0.15 * appear);
        el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) scale(${scale.toFixed(3)})`;
        el.style.opacity = (L.light * appear * (1 - w)).toFixed(3);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
    };
  }, [tiles, view]);

  const fadeOut = { opacity: opening ? 0 : 1, transition: "opacity .45s ease" };

  return (
    <AnimatePresence onExitComplete={() => lockScroll(false)}>
      {show && (
        <motion.div
          ref={root}
          data-preloader
          className="fixed inset-0 z-[150] overflow-hidden bg-[#0d0d0f] text-bone"
          exit={{ opacity: 0 }}
          transition={{ duration: 0.4, ease: "easeOut" }}
        >
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_45%,#1f2026_0%,#0d0d0f_70%)]" />

          {tiles.map((t, i) => (
            <div
              key={t.p.thumb}
              ref={(el) => {
                nodes.current[i] = el;
              }}
              className="absolute left-0 top-0 will-change-transform"
              style={{ width: t.w, height: t.h, zIndex: t.layer + 1, opacity: 0 }}
            >
              <img
                src={t.p.thumb}
                alt=""
                draggable={false}
                ref={(img) => {
                  if (img?.complete && img.naturalWidth) loaded.current[i] = true;
                }}
                onLoad={() => (loaded.current[i] = true)}
                className="h-full w-full object-cover shadow-[0_30px_70px_-25px_rgba(0,0,0,.9)]"
                style={{ backgroundColor: t.p.color }}
              />
            </div>
          ))}

          {/* The centre frame is the hero itself, laid out at full size and shrunk to a miniature.
              It flips through the slideshow, lands on its first slide, then grows back to full size in
              one uniform zoom, so the photo's crop never changes on the way. */}
          {target.width > 0 && (
            <motion.div
              className="absolute z-20 overflow-hidden shadow-[0_120px_300px_-80px_rgba(0,0,0,.95)] will-change-transform"
              style={{ left: target.left, top: target.top, width: target.width, height: target.height }}
              initial={false}
              animate={
                opening
                  ? { scale: 1, y: 0 }
                  : { scale: view.vw < 768 ? MINI.phone : MINI.wide, y: view.vh / 2 - (target.top + target.height / 2) }
              }
              transition={{ duration: OPEN, ease: [0.7, 0, 0.16, 1] }}
            >
              {frames.map((src, i) => (
                <motion.img
                  key={src}
                  src={src}
                  alt=""
                  // the last frame matches the hero's crop exactly; the others favour faces
                  className={`absolute inset-0 h-full w-full object-cover ${i < frames.length - 1 ? "object-[50%_30%]" : ""}`}
                  style={{ opacity: i === frame ? 1 : 0 }}
                  initial={false}
                  animate={{ scale: i === frame ? HANDOFF_SCALE : HANDOFF_SCALE + 0.07 }}
                  transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                />
              ))}
              {/* the hero's own shading, so the landing matches it */}
              <div
                className="absolute inset-0 bg-gradient-to-b from-ink/50 via-transparent to-ink/90"
                style={{ opacity: opening ? 1 : 0, transition: `opacity ${OPEN}s ease` }}
              />
              <div className="grain absolute inset-0 overflow-hidden" style={{ opacity: opening ? 1 : 0, transition: `opacity ${OPEN}s ease` }} />
            </motion.div>
          )}

          <div className="relative z-30 flex h-full flex-col justify-between p-[clamp(16px,3vw,40px)]">
            <div className="flex items-start justify-between" style={fadeOut}>
              <img src="/logo.png" alt="David Slaughter" width={1304} height={341} className="h-auto w-[min(46vw,300px)] drop-shadow-[0_2px_14px_rgba(0,0,0,.6)]" />
              <span className="label text-mute">Photographer — Cincinnati</span>
            </div>

            <div className="flex items-end justify-between" style={fadeOut}>
              <div className="label space-y-1 text-mute">
                <p>Images</p>
                <p className="pl-6">Moments</p>
                <p className="pl-12">Stories</p>
              </div>
              <span className="display text-[22vw] tabular-nums leading-none md:text-[12vw]">{String(count).padStart(3, "0")}</span>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
