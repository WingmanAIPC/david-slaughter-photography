"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Lightbox } from "./lightbox";
import { EASE } from "./motion";
import type { ClientPhoto } from "@/lib/photo-types";

export type ArchiveCluster = { slug: string; title: string; short: string; count: number; items: ClientPhoto[] };

// index -1 = the section's title card, which sits inside the grid like a photo
type Placed = { cluster: number; index: number; x: number; y: number; w: number; h: number };
type Layout = {
  tileW: number;
  tileH: number;
  cellW: number;
  cellH: number;
  placed: Placed[];
  centers: { x: number; y: number }[];
  buckets: Map<string, number[]>;
};
type Visible = { key: string; p: Placed; ox: number; oy: number };

const COLS = 6;
const BUCKET = 600;

/**
 * Each category becomes a flush masonry block that opens with a title card, and the
 * blocks sit almost edge to edge on a 3×3 board that repeats forever in every direction.
 */
function buildLayout(clusters: ArchiveCluster[], colW: number, gap: number): Layout {
  const pad = gap * 2; // only a little wider than the gap between photos, so sections flow together
  const titleW = 2 * colW + gap;
  const titleH = Math.round(colW * 0.66);
  const ratioOf = (it: ClientPhoto) => Math.min(1.7, Math.max(0.66, it.h / it.w));
  const natural = clusters.map((c) => {
    const hs = new Array(COLS).fill(0);
    hs[0] = hs[1] = titleH + gap;
    c.items.forEach((it) => {
      const i = hs.indexOf(Math.min(...hs));
      hs[i] += colW * ratioOf(it) + gap;
    });
    return Math.max(...hs);
  });
  const H = Math.round([...natural].sort((x, y) => x - y)[Math.floor(natural.length / 2)]);
  const blockW = COLS * colW + (COLS - 1) * gap;
  const cellW = blockW + pad;
  const cellH = H + pad;
  const placed: Placed[] = [];
  const centers: { x: number; y: number }[] = [];
  clusters.forEach((c, ci) => {
    const bx = (ci % 3) * cellW + pad / 2;
    const by = Math.floor(ci / 3) * cellH + pad / 2;
    placed.push({ cluster: ci, index: -1, x: bx, y: by, w: titleW, h: titleH });
    const hs = new Array(COLS).fill(0);
    hs[0] = hs[1] = titleH + gap;
    const cols: { index: number; y: number; h: number }[][] = Array.from({ length: COLS }, () => []);
    let n = 0;
    while (Math.min(...hs) < H && n < c.items.length * 3) {
      const col = hs.indexOf(Math.min(...hs));
      const index = n % c.items.length;
      const h = Math.round(colW * ratioOf(c.items[index]));
      cols[col].push({ index, y: hs[col], h });
      hs[col] += h + gap;
      n++;
    }
    cols.forEach((list, col) => {
      for (const it of list) {
        if (it.y >= H - colW * 0.3) break;
        const h = it.y + it.h > H ? H - it.y : it.h; // trim the last photo so the block is flush
        placed.push({ cluster: ci, index: it.index, x: bx + col * (colW + gap), y: by + it.y, w: colW, h });
      }
    });
    centers.push({ x: bx + blockW / 2, y: by + Math.min(H, 1600) / 2 });
  });
  const buckets = new Map<string, number[]>();
  placed.forEach((p, i) => {
    for (let kx = Math.floor(p.x / BUCKET); kx <= Math.floor((p.x + p.w) / BUCKET); kx++)
      for (let ky = Math.floor(p.y / BUCKET); ky <= Math.floor((p.y + p.h) / BUCKET); ky++) {
        const k = `${kx},${ky}`;
        const arr = buckets.get(k);
        if (arr) arr.push(i);
        else buckets.set(k, [i]);
      }
  });
  return { tileW: 3 * cellW, tileH: 3 * cellH, cellW, cellH, placed, centers, buckets };
}

const mod = (n: number, m: number) => ((n % m) + m) % m;
const neighbours = (r: number) => {
  const col = r % 3;
  const row = Math.floor(r / 3);
  return {
    left: row * 3 + ((col + 2) % 3),
    right: row * 3 + ((col + 1) % 3),
    up: ((row + 2) % 3) * 3 + col,
    down: ((row + 1) % 3) * 3 + col,
  };
};

export type ArchiveTarget = { slug: string; id: string };

export function ArchiveCanvas({
  clusters,
  mode = "full",
  onEnter,
  startCluster = 4,
  focus,
}: {
  clusters: ArchiveCluster[];
  mode?: "full" | "preview";
  /** preview only: called on click, with the photo that was clicked (if any) */
  onEnter?: (target?: ArchiveTarget) => void;
  startCluster?: number;
  /** full only: open centred on this photo with it showing in the viewer */
  focus?: ArchiveTarget;
}) {
  const root = useRef<HTMLDivElement>(null);
  const world = useRef<HTMLDivElement>(null);
  const mapView = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const [visible, setVisible] = useState<Visible[]>([]);
  const [region, setRegion] = useState(startCluster);
  const [open, setOpen] = useState<{ cluster: number; index: number } | null>(null);
  const [moved, setMoved] = useState(false);
  const [timeUp, setTimeUp] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setTimeUp(true), 10_000);
    return () => clearTimeout(t);
  }, []);
  const compact = timeUp && moved;

  const mobile = (size?.w ?? 1200) < 768;
  const layout = useMemo(() => buildLayout(clusters, mobile ? 124 : 221, mobile ? 6 : 10), [clusters, mobile]);

  // camera = world coordinate at the centre of the viewport
  const cam = useRef({ x: 0, y: 0 });
  const vel = useRef({ x: 0, y: 0 });
  const scale = useRef(1);
  const steer = useRef<{ x: number; y: number } | null>(null);
  const drag = useRef<{ id: number; x: number; y: number; t: number; dist: number } | null>(null);
  const lastCompute = useRef({ x: Infinity, y: Infinity, s: 0 });
  const tween = useRef<{ fx: number; fy: number; tx: number; ty: number; start: number; dur: number } | null>(null);
  const keys = useRef(new Set<string>());

  useEffect(() => {
    const el = root.current!;
    const measure = () => setSize({ w: el.clientWidth, h: el.clientHeight });
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const c = layout.centers[startCluster] ?? layout.centers[0];
    cam.current = { x: c.x, y: c.y };
    if (focus) {
      const ci = clusters.findIndex((x) => x.slug === focus.slug);
      const index = ci >= 0 ? clusters[ci].items.findIndex((it) => it.id === focus.id) : -1;
      const spot = layout.placed.find((p) => p.cluster === ci && p.index === index);
      if (spot) cam.current = { x: spot.x + spot.w / 2, y: spot.y + spot.h / 2 };
    }
    lastCompute.current = { x: Infinity, y: Infinity, s: 0 };
  }, [layout, startCluster, focus, clusters]);

  // open the focused photo once
  const focused = useRef(false);
  useEffect(() => {
    if (!focus || focused.current) return;
    const ci = clusters.findIndex((x) => x.slug === focus.slug);
    const index = ci >= 0 ? clusters[ci].items.findIndex((it) => it.id === focus.id) : -1;
    if (index >= 0) {
      focused.current = true;
      setOpen({ cluster: ci, index });
      setMoved(true);
    }
  }, [focus, clusters]);

  const compute = useCallback(() => {
    if (!size) return;
    const s = scale.current;
    const halfW = size.w / 2 / s + 500;
    const halfH = size.h / 2 / s + 500;
    const { x, y } = cam.current;
    const out: Visible[] = [];
    for (let tx = Math.floor((x - halfW) / layout.tileW); tx <= Math.floor((x + halfW) / layout.tileW); tx++)
      for (let ty = Math.floor((y - halfH) / layout.tileH); ty <= Math.floor((y + halfH) / layout.tileH); ty++) {
        const ox = tx * layout.tileW;
        const oy = ty * layout.tileH;
        const lx0 = x - halfW - ox,
          lx1 = x + halfW - ox,
          ly0 = y - halfH - oy,
          ly1 = y + halfH - oy;
        const seen = new Set<number>();
        for (let kx = Math.floor(Math.max(0, lx0) / BUCKET); kx <= Math.floor(Math.min(layout.tileW, lx1) / BUCKET); kx++)
          for (let ky = Math.floor(Math.max(0, ly0) / BUCKET); ky <= Math.floor(Math.min(layout.tileH, ly1) / BUCKET); ky++)
            for (const i of layout.buckets.get(`${kx},${ky}`) ?? []) {
              if (seen.has(i)) continue;
              seen.add(i);
              const p = layout.placed[i];
              if (p.x + p.w < lx0 || p.x > lx1 || p.y + p.h < ly0 || p.y > ly1) continue;
              out.push({ key: `${tx}:${ty}:${i}`, p, ox, oy });
            }
      }
    lastCompute.current = { x, y, s };
    setVisible(out);
    const cx = Math.floor(mod(x, layout.tileW) / layout.cellW);
    const cy = Math.floor(mod(y, layout.tileH) / layout.cellH);
    setRegion(Math.min(8, cy * 3 + cx));
  }, [size, layout]);

  // animation loop: inertia, tweening, keyboard, preview drift/steering, transform, mini-map
  useEffect(() => {
    if (!size) return;
    let raf = 0;
    let prev = performance.now();
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const loop = (now: number) => {
      const dt = Math.min(48, now - prev);
      prev = now;
      const c = cam.current;
      const v = vel.current;
      if (tween.current) {
        const t = Math.min(1, (now - tween.current.start) / tween.current.dur);
        const e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
        c.x = tween.current.fx + (tween.current.tx - tween.current.fx) * e;
        c.y = tween.current.fy + (tween.current.ty - tween.current.fy) * e;
        if (t >= 1) tween.current = null;
      } else if (mode === "preview") {
        // hover steers toward the pointer (faster near the edges); otherwise a slow drift
        const st = steer.current;
        const target = st ? st : reduced ? { x: 0, y: 0 } : { x: 0.022, y: 0.012 };
        v.x += (target.x - v.x) * 0.06;
        v.y += (target.y - v.y) * 0.06;
        c.x += v.x * dt;
        c.y += v.y * dt;
      } else if (!drag.current) {
        const k = keys.current;
        const push = 0.09 * dt;
        if (k.has("ArrowLeft")) v.x -= push;
        if (k.has("ArrowRight")) v.x += push;
        if (k.has("ArrowUp")) v.y -= push;
        if (k.has("ArrowDown")) v.y += push;
        c.x += v.x * dt;
        c.y += v.y * dt;
        const decay = Math.pow(0.93, dt / 16);
        v.x *= decay;
        v.y *= decay;
        if (Math.abs(v.x) < 0.001) v.x = 0;
        if (Math.abs(v.y) < 0.001) v.y = 0;
      }
      // photos bunch together (slight zoom-out) the faster you move
      const speed = Math.hypot(v.x, v.y);
      const targetScale = reduced ? 1 : 1 - Math.min(0.12, speed * 0.03);
      scale.current += (targetScale - scale.current) * 0.12;
      const s = scale.current;
      if (world.current) {
        world.current.style.transform = `translate3d(${size.w / 2}px, ${size.h / 2}px, 0) scale(${s}) translate3d(${-c.x}px, ${-c.y}px, 0)`;
      }
      // mini-map viewport frame
      const mv = mapView.current;
      if (mv) {
        const mapW = mv.parentElement!.clientWidth;
        const mapH = mv.parentElement!.clientHeight;
        const vw = size.w / s;
        const vh = size.h / s;
        mv.style.width = `${(vw / layout.tileW) * mapW}px`;
        mv.style.height = `${(vh / layout.tileH) * mapH}px`;
        mv.style.transform = `translate(${(mod(c.x - vw / 2, layout.tileW) / layout.tileW) * mapW}px, ${(mod(c.y - vh / 2, layout.tileH) / layout.tileH) * mapH}px)`;
      }
      const lc = lastCompute.current;
      if (Math.abs(c.x - lc.x) > 220 || Math.abs(c.y - lc.y) > 220 || Math.abs(s - lc.s) > 0.03) compute();
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [size, mode, compute, layout]);

  // wheel / trackpad and arrow keys (full mode only)
  useEffect(() => {
    if (mode !== "full") return;
    const el = root.current!;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      tween.current = null;
      const k = e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? el.clientHeight : 1;
      const dx = (e.shiftKey && !e.deltaX ? e.deltaY : e.deltaX) * k;
      const dy = (e.shiftKey && !e.deltaX ? 0 : e.deltaY) * k;
      cam.current.x += dx;
      cam.current.y += dy;
      vel.current = { x: dx / 160, y: dy / 160 }; // a little glide; trackpads bring their own momentum
      setMoved(true);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    const down = (e: KeyboardEvent) => {
      if (e.key.startsWith("Arrow")) {
        e.preventDefault();
        keys.current.add(e.key);
        setMoved(true);
      }
    };
    const up = (e: KeyboardEvent) => keys.current.delete(e.key);
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      el.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, [mode]);

  const glide = (tx: number, ty: number) => {
    const cur = cam.current;
    vel.current = { x: 0, y: 0 };
    tween.current = { fx: cur.x, fy: cur.y, tx, ty, start: performance.now(), dur: 1100 };
    setMoved(true);
  };

  /** Fly to the nearest repeat of a section */
  const flyTo = (cluster: number) => {
    const c = layout.centers[cluster];
    const cur = cam.current;
    glide(Math.round((cur.x - c.x) / layout.tileW) * layout.tileW + c.x, Math.round((cur.y - c.y) / layout.tileH) * layout.tileH + c.y);
  };

  /** Move one section over in a direction (keeps going the way you point, across the wrap) */
  const flyBy = (dx: number, dy: number) => {
    const offX = layout.centers[0].x;
    const offY = layout.centers[0].y;
    const col = Math.floor(cam.current.x / layout.cellW);
    const row = Math.floor(cam.current.y / layout.cellH);
    glide((col + dx) * layout.cellW + offX, (row + dy) * layout.cellH + offY);
  };

  const pointer = {
    onPointerDown: (e: React.PointerEvent) => {
      if (mode !== "full" || e.button !== 0) return;
      try {
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      } catch {}
      drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), dist: 0 };
      vel.current = { x: 0, y: 0 };
      tween.current = null;
    },
    onPointerMove: (e: React.PointerEvent) => {
      if (mode === "preview") {
        if (e.pointerType !== "mouse") return;
        const r = root.current!.getBoundingClientRect();
        const curve = (n: number) => Math.sign(n) * Math.pow(Math.max(0, Math.abs(n) - 0.12) / 0.88, 1.5);
        const nx = curve(((e.clientX - r.left) / r.width) * 2 - 1);
        const ny = curve(((e.clientY - r.top) / r.height) * 2 - 1);
        steer.current = { x: nx * 0.55, y: ny * 0.55 };
        return;
      }
      const d = drag.current;
      if (!d || d.id !== e.pointerId) return;
      const now = performance.now();
      const dx = e.clientX - d.x;
      const dy = e.clientY - d.y;
      const s = scale.current;
      cam.current.x -= dx / s;
      cam.current.y -= dy / s;
      const dt = Math.max(1, now - d.t);
      vel.current = { x: (-dx / s / dt) * 0.9 + vel.current.x * 0.1, y: (-dy / s / dt) * 0.9 + vel.current.y * 0.1 };
      d.dist += Math.abs(dx) + Math.abs(dy);
      d.x = e.clientX;
      d.y = e.clientY;
      d.t = now;
      if (d.dist > 6) setMoved(true);
    },
    onPointerLeave: () => {
      if (mode === "preview") steer.current = null;
    },
    onPointerUp: (e: React.PointerEvent) => {
      const d = drag.current;
      drag.current = null;
      const el = document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null;
      if (mode === "preview") {
        const tile = el?.closest<HTMLElement>("[data-tile]");
        const c = tile ? clusters[Number(tile.dataset.cluster)] : null;
        return onEnter?.(c ? { slug: c.slug, id: c.items[Number(tile!.dataset.index)].id } : undefined);
      }
      if (!d || d.dist > 6) return;
      vel.current = { x: 0, y: 0 };
      const title = el?.closest<HTMLElement>("[data-title]");
      if (title) return void (window.location.href = `/work/${clusters[Number(title.dataset.cluster)].slug}`);
      const hit = el?.closest<HTMLElement>("[data-tile]");
      if (hit) setOpen({ cluster: Number(hit.dataset.cluster), index: Number(hit.dataset.index) });
    },
    onPointerCancel: () => (drag.current = null),
  };

  const nb = neighbours(region);
  const stop = { onPointerDown: (e: React.PointerEvent) => e.stopPropagation(), onPointerUp: (e: React.PointerEvent) => e.stopPropagation() };

  return (
    <>
      <div
        ref={root}
        className={`relative h-full w-full select-none overflow-hidden bg-[#0d0d0f] ${mode === "full" ? "touch-none cursor-grab active:cursor-grabbing" : "cursor-pointer"}`}
        data-cursor={mode === "full" ? "Drag" : "Explore"}
        {...pointer}
      >
        <div ref={world} className="absolute left-0 top-0 origin-top-left will-change-transform">
          {visible.map(({ key, p, ox, oy }) => {
            const c = clusters[p.cluster];
            if (p.index === -1) {
              return (
                <div
                  key={key}
                  data-title
                  data-cluster={p.cluster}
                  className="group absolute flex flex-col justify-between border border-bone/10 bg-[#16161a] p-4 text-bone md:p-6"
                  style={{ left: p.x + ox, top: p.y + oy, width: p.w, height: p.h }}
                >
                  <span className="label flex justify-between text-mute">
                    <span>
                      {String(p.cluster + 1).padStart(2, "0")} / {String(clusters.length).padStart(2, "0")}
                    </span>
                    <span>{c.count} images</span>
                  </span>
                  <span>
                    <span className="display block text-[24px] md:text-[40px]">{c.title}</span>
                    <span className="label mt-2 inline-block text-accent-2 transition-transform group-hover:translate-x-1">Open category →</span>
                  </span>
                </div>
              );
            }
            const it = c.items[p.index];
            return (
              <div
                key={key}
                data-tile
                data-cluster={p.cluster}
                data-index={p.index}
                className="absolute overflow-hidden"
                style={{ left: p.x + ox, top: p.y + oy, width: p.w, height: p.h, backgroundColor: it.color }}
              >
                <img
                  src={it.thumb}
                  alt=""
                  draggable={false}
                  decoding="async"
                  className="h-full w-full object-cover opacity-0 transition-[opacity,transform] duration-500 hover:scale-[1.04]"
                  onLoad={(e) => (e.currentTarget.style.opacity = "1")}
                />
              </div>
            );
          })}
        </div>

        {mode === "full" && (
          <>
            <div className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-[#0d0d0f]/85 to-transparent" />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-[#0d0d0f]/90 to-transparent" />

            {/* where you are */}
            <div className="pointer-events-none absolute left-1/2 top-0 z-10 flex h-16 -translate-x-1/2 items-center md:h-20">
              <AnimatePresence mode="wait">
                <motion.p
                  key={region}
                  className="whitespace-nowrap text-center"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.35, ease: EASE }}
                >
                  <span className="serif-i text-xl md:text-2xl">{clusters[region]?.title}</span>
                  <span className="label ml-2 hidden align-middle text-mute sm:inline">({clusters[region]?.count})</span>
                </motion.p>
              </AnimatePresence>
            </div>

            {/* the section waiting in each direction — labelled at first, icons once you're exploring */}
            <EdgeButton dir="left" title={clusters[nb.left].title} compact={compact} onClick={() => flyBy(-1, 0)} stop={stop} className="left-3 top-1/2 -translate-y-1/2 md:left-5" />
            <EdgeButton dir="right" title={clusters[nb.right].title} compact={compact} onClick={() => flyBy(1, 0)} stop={stop} className="right-3 top-1/2 -translate-y-1/2 md:right-5" />
            <EdgeButton dir="up" title={clusters[nb.up].title} compact={compact} onClick={() => flyBy(0, -1)} stop={stop} className="left-1/2 top-[68px] -translate-x-1/2 md:top-[84px]" />
            <EdgeButton
              dir="down"
              title={clusters[nb.down].title}
              compact={compact}
              onClick={() => flyBy(0, 1)}
              stop={stop}
              className="bottom-[max(20px,env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2"
            />

            {/* mini-map: the whole board, with a frame showing what's on screen */}
            <div
              className={`absolute bottom-[max(20px,env(safe-area-inset-bottom))] left-3 z-10 transition-opacity duration-500 hover:opacity-100 md:left-5 ${compact ? "opacity-70" : ""}`}
              {...stop}
            >
              <p className="label mb-2 hidden text-bone/60 md:block">Map</p>
              <div
                className="relative grid grid-cols-3 gap-[2px] overflow-hidden rounded-md border border-bone/15 bg-ink/60 p-[2px] backdrop-blur"
                style={{ width: mobile ? 84 : 132, aspectRatio: `${layout.tileW} / ${layout.tileH}` }}
              >
                {clusters.map((c, i) => (
                  <button
                    key={c.slug}
                    onClick={() => flyTo(i)}
                    title={c.title}
                    aria-label={`Go to ${c.title}`}
                    className={`group/m relative overflow-hidden rounded-[3px] transition ${region === i ? "ring-1 ring-bone" : "opacity-60 hover:opacity-100"}`}
                    data-cursor=""
                  >
                    <img src={c.items[0]?.thumb} alt="" className="absolute inset-0 h-full w-full object-cover" draggable={false} />
                    <span className="absolute inset-0 bg-ink/30" />
                  </button>
                ))}
                <div ref={mapView} className="pointer-events-none absolute left-0 top-0 rounded-[2px] border border-accent-2 bg-accent-2/15" />
              </div>
            </div>

            <div
              className={`pointer-events-none absolute left-1/2 top-[62%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-ink/70 px-5 py-3 backdrop-blur transition-opacity duration-700 ${
                moved ? "opacity-0" : "opacity-100"
              }`}
            >
              <span className="label text-bone">{mobile ? "Drag to explore" : "Drag, scroll or use the arrow keys"}</span>
            </div>
          </>
        )}
      </div>
      {open && (
        <Lightbox
          photos={clusters[open.cluster].items}
          index={open.index}
          onChange={(i) => setOpen({ cluster: open.cluster, index: i })}
          onClose={() => setOpen(null)}
          title={clusters[open.cluster].title}
        />
      )}
    </>
  );
}

const ROTATE = { left: 180, right: 0, up: -90, down: 90 } as const;

function EdgeButton({
  dir,
  title,
  compact,
  onClick,
  stop,
  className,
}: {
  dir: keyof typeof ROTATE;
  title: string;
  compact: boolean;
  onClick: () => void;
  stop: { onPointerDown: (e: React.PointerEvent) => void; onPointerUp: (e: React.PointerEvent) => void };
  className: string;
}) {
  const after = dir === "right";
  return (
    <button
      {...stop}
      onClick={onClick}
      aria-label={`Go ${dir} to ${title}`}
      title={compact ? title : undefined}
      className={`group/e label pointer-events-auto absolute z-10 flex h-11 min-w-11 items-center justify-center rounded-full border border-bone/20 bg-ink/60 text-bone/90 shadow-[0_8px_30px_-10px_rgba(0,0,0,.8)] backdrop-blur transition-[background-color,border-color,color,padding] duration-500 hover:border-bone hover:bg-bone hover:text-ink focus-visible:border-bone ${
        compact ? "px-[13px]" : "gap-2 px-4"
      } ${className}`}
      data-cursor=""
    >
      {!after && <Chevron rotate={ROTATE[dir]} />}
      <span
        className={`overflow-hidden whitespace-nowrap transition-[max-width,opacity,margin] duration-500 ease-[cubic-bezier(.16,1,.3,1)] ${
          compact
            ? "max-w-0 opacity-0 group-hover/e:mx-1 group-hover/e:max-w-[16rem] group-hover/e:opacity-100 group-focus-visible/e:mx-1 group-focus-visible/e:max-w-[16rem] group-focus-visible/e:opacity-100"
            : "max-w-[16rem] opacity-100"
        }`}
      >
        {title}
      </span>
      {after && <Chevron rotate={ROTATE[dir]} />}
    </button>
  );
}

function Chevron({ rotate }: { rotate: number }) {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden className="shrink-0" style={{ transform: `rotate(${rotate}deg)` }}>
      <path d="M6 3.5 10.5 8 6 12.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
