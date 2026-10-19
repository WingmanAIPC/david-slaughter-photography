"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Lightbox } from "./lightbox";
import type { ClientPhoto } from "@/lib/photo-types";

export type ArchiveCluster = { slug: string; title: string; count: number; items: ClientPhoto[] };

type Placed = { cluster: number; index: number; x: number; y: number; w: number; h: number };
type Label = { cluster: number; x: number; y: number };
type Layout = { tileW: number; tileH: number; placed: Placed[]; labels: Label[]; centers: { x: number; y: number }[]; cellW: number; cellH: number; buckets: Map<string, number[]> };
type Visible = { key: string; p: Placed; ox: number; oy: number };

const COLS = 6;
const BUCKET = 600;

/**
 * Packs each category into a flush masonry block (every column trimmed to the same
 * height), then lays the blocks on a 3×3 tile that repeats forever in every direction.
 */
function buildLayout(clusters: ArchiveCluster[], colW: number, gap: number): Layout {
  const pad = gap * 8;
  const labelH = Math.round(colW * 0.42);
  const ratioOf = (it: ClientPhoto) => Math.min(1.7, Math.max(0.66, it.h / it.w));
  // natural masonry height of each cluster → shared block height
  const natural = clusters.map((c) => {
    const hs = new Array(COLS).fill(0);
    c.items.forEach((it) => {
      const i = hs.indexOf(Math.min(...hs));
      hs[i] += colW * ratioOf(it) + gap;
    });
    return Math.max(...hs);
  });
  const H = Math.round([...natural].sort((x, y) => x - y)[Math.floor(natural.length / 2)]);
  const blockW = COLS * colW + (COLS - 1) * gap;
  const blocks = clusters.map((c) => {
    const cols: { index: number; y: number; h: number }[][] = Array.from({ length: COLS }, () => []);
    const hs = new Array(COLS).fill(0);
    let n = 0;
    // fill until every column reaches H (reusing the category's photos if it runs short)
    while (Math.min(...hs) < H && n < c.items.length * 3) {
      const col = hs.indexOf(Math.min(...hs));
      const index = n % c.items.length;
      const h = Math.round(colW * ratioOf(c.items[index]));
      cols[col].push({ index, y: hs[col], h });
      hs[col] += h + gap;
      n++;
    }
    const items: { index: number; x: number; y: number; w: number; h: number }[] = [];
    cols.forEach((list, ci) => {
      for (const it of list) {
        if (it.y >= H - colW * 0.3) break;
        const h = it.y + it.h > H ? H - it.y : it.h; // trim the last photo so the block is flush
        items.push({ index: it.index, x: ci * (colW + gap), y: it.y, w: colW, h });
      }
    });
    return { items };
  });
  const cellW = blockW + pad;
  const cellH = H + labelH + pad;
  const placed: Placed[] = [];
  const labels: Label[] = [];
  const centers: { x: number; y: number }[] = [];
  blocks.forEach((b, ci) => {
    const cx = (ci % 3) * cellW + pad / 2;
    const cy = Math.floor(ci / 3) * cellH + pad / 2 + labelH;
    labels.push({ cluster: ci, x: cx, y: cy - labelH });
    centers.push({ x: cx + blockW / 2, y: cy + Math.min(H, 1500) / 2 });
    for (const it of b.items) placed.push({ cluster: ci, index: it.index, x: cx + it.x, y: cy + it.y, w: it.w, h: it.h });
  });
  const buckets = new Map<string, number[]>();
  placed.forEach((p, i) => {
    for (let bx = Math.floor(p.x / BUCKET); bx <= Math.floor((p.x + p.w) / BUCKET); bx++)
      for (let by = Math.floor(p.y / BUCKET); by <= Math.floor((p.y + p.h) / BUCKET); by++) {
        const k = `${bx},${by}`;
        const arr = buckets.get(k);
        if (arr) arr.push(i);
        else buckets.set(k, [i]);
      }
  });
  return { tileW: 3 * cellW, tileH: 3 * cellH, placed, labels, centers, cellW, cellH, buckets };
}

const mod = (n: number, m: number) => ((n % m) + m) % m;

export function ArchiveCanvas({
  clusters,
  mode = "full",
  onEnter,
  startCluster = 4,
}: {
  clusters: ArchiveCluster[];
  mode?: "full" | "preview";
  onEnter?: () => void;
  startCluster?: number;
}) {
  const root = useRef<HTMLDivElement>(null);
  const world = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const [visible, setVisible] = useState<Visible[]>([]);
  const [region, setRegion] = useState(startCluster);
  const [open, setOpen] = useState<{ cluster: number; index: number } | null>(null);
  const [moved, setMoved] = useState(false);

  const mobile = (size?.w ?? 1200) < 768;
  const layout = useMemo(() => buildLayout(clusters, mobile ? 118 : 210, mobile ? 6 : 10), [clusters, mobile]);

  // camera = world coordinate at the centre of the viewport
  const cam = useRef({ x: 0, y: 0 });
  const vel = useRef({ x: 0, y: 0 });
  const scale = useRef(1);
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

  // start on the chosen cluster
  useEffect(() => {
    const c = layout.centers[startCluster] ?? layout.centers[0];
    cam.current = { x: c.x, y: c.y };
    lastCompute.current = { x: Infinity, y: Infinity, s: 0 };
  }, [layout, startCluster]);

  const compute = useCallback(() => {
    if (!size) return;
    const s = scale.current;
    const halfW = size.w / 2 / s + 500;
    const halfH = size.h / 2 / s + 500;
    const { x, y } = cam.current;
    const out: Visible[] = [];
    const tx0 = Math.floor((x - halfW) / layout.tileW);
    const tx1 = Math.floor((x + halfW) / layout.tileW);
    const ty0 = Math.floor((y - halfH) / layout.tileH);
    const ty1 = Math.floor((y + halfH) / layout.tileH);
    for (let tx = tx0; tx <= tx1; tx++)
      for (let ty = ty0; ty <= ty1; ty++) {
        const ox = tx * layout.tileW;
        const oy = ty * layout.tileH;
        const lx0 = x - halfW - ox,
          lx1 = x + halfW - ox,
          ly0 = y - halfH - oy,
          ly1 = y + halfH - oy;
        const seen = new Set<number>();
        for (let bx = Math.floor(Math.max(0, lx0) / BUCKET); bx <= Math.floor(Math.min(layout.tileW, lx1) / BUCKET); bx++)
          for (let by = Math.floor(Math.max(0, ly0) / BUCKET); by <= Math.floor(Math.min(layout.tileH, ly1) / BUCKET); by++)
            for (const i of layout.buckets.get(`${bx},${by}`) ?? []) {
              if (seen.has(i)) continue;
              seen.add(i);
              const p = layout.placed[i];
              if (p.x + p.w < lx0 || p.x > lx1 || p.y + p.h < ly0 || p.y > ly1) continue;
              out.push({ key: `${tx}:${ty}:${i}`, p, ox, oy });
            }
      }
    lastCompute.current = { x, y, s };
    setVisible(out);
    // which category the centre of the screen is over
    const cx = Math.floor(mod(x, layout.tileW) / layout.cellW);
    const cy = Math.floor(mod(y, layout.tileH) / layout.cellH);
    setRegion(Math.min(8, cy * 3 + cx));
  }, [size, layout]);

  // animation loop: inertia, tweening, keyboard, auto-drift (preview), transform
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
        if (!reduced) {
          c.x += 0.022 * dt;
          c.y += 0.012 * dt;
        }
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
      const lc = lastCompute.current;
      if (Math.abs(c.x - lc.x) > 220 || Math.abs(c.y - lc.y) > 220 || Math.abs(s - lc.s) > 0.03) compute();
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [size, mode, compute]);

  // input: wheel / trackpad (non-passive so the page and browser back-swipe don't take it)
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

  const flyTo = (cluster: number) => {
    const c = layout.centers[cluster];
    const cur = cam.current;
    // nearest repeat of that cluster
    const tx = Math.round((cur.x - c.x) / layout.tileW) * layout.tileW + c.x;
    const ty = Math.round((cur.y - c.y) / layout.tileH) * layout.tileH + c.y;
    vel.current = { x: 0, y: 0 };
    tween.current = { fx: cur.x, fy: cur.y, tx, ty, start: performance.now(), dur: 1100 };
    setMoved(true);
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
    onPointerUp: (e: React.PointerEvent) => {
      const d = drag.current;
      drag.current = null;
      if (mode === "preview") return onEnter?.();
      if (!d || d.dist > 6) return;
      vel.current = { x: 0, y: 0 };
      const hit = (document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null)?.closest<HTMLElement>("[data-tile]");
      if (hit) setOpen({ cluster: Number(hit.dataset.cluster), index: Number(hit.dataset.index) });
    },
    onPointerCancel: () => (drag.current = null),
  };

  return (
    <>
    <div
      ref={root}
      className={`relative h-full w-full select-none overflow-hidden bg-[#0d0d0f] ${mode === "full" ? "touch-none cursor-grab active:cursor-grabbing" : "cursor-pointer"}`}
      data-cursor={mode === "full" ? "Drag" : "Explore"}
      {...pointer}
    >
      <div ref={world} className="absolute left-0 top-0 origin-top-left will-change-transform">
        {size &&
          layout.labels.map((l) =>
            [-1, 0, 1].flatMap((tx) =>
              [-1, 0, 1].map((ty) => {
                const ox = Math.floor(cam.current.x / layout.tileW) * layout.tileW + tx * layout.tileW;
                const oy = Math.floor(cam.current.y / layout.tileH) * layout.tileH + ty * layout.tileH;
                return (
                  <div
                    key={`l${l.cluster}:${tx}:${ty}:${ox}:${oy}`}
                    className="pointer-events-none absolute whitespace-nowrap text-bone"
                    style={{ left: l.x + ox, top: l.y + oy }}
                  >
                    <span className="display text-[34px] md:text-[56px]">{clusters[l.cluster].title}</span>
                    <span className="label ml-3 align-top text-mute">({clusters[l.cluster].count})</span>
                  </div>
                );
              })
            )
          )}
        {visible.map(({ key, p, ox, oy }) => {
          const it = clusters[p.cluster].items[p.index];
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
          <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-[#0d0d0f]/80 to-transparent" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-36 bg-gradient-to-t from-[#0d0d0f]/90 to-transparent" />
          <div
            className={`pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-ink/70 px-5 py-3 backdrop-blur transition-opacity duration-700 ${
              moved ? "opacity-0" : "opacity-100"
            }`}
          >
            <span className="label text-bone">{mobile ? "Drag to explore" : "Drag, scroll or use the arrow keys"}</span>
          </div>
          <div className="absolute inset-x-0 bottom-0 z-10 pb-[max(16px,env(safe-area-inset-bottom))]" onPointerDown={(e) => e.stopPropagation()}>
            <p className="label container-x mb-3 text-bone/70">
              Now viewing <span className="text-bone">{clusters[region]?.title}</span>
            </p>
            <div className="container-x flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
              {clusters.map((c, i) => (
                <button
                  key={c.slug}
                  onClick={() => flyTo(i)}
                  className={`label shrink-0 rounded-full border px-4 py-2.5 backdrop-blur transition-colors ${
                    region === i ? "border-bone bg-bone text-ink" : "border-bone/25 bg-ink/50 text-bone/80 hover:border-bone/70"
                  }`}
                  data-cursor=""
                >
                  {c.title}
                </button>
              ))}
            </div>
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
