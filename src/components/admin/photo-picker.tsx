"use client";

import { useEffect, useMemo, useState, useTransition } from "react";

export type PickerPhoto = { id: string; thumb: string; color: string; group: string | null };

const PAGE = 60;

const Badge = ({ n, label }: { n: number; label?: string }) => (
  <span className="absolute left-1.5 top-1.5 grid h-6 min-w-6 place-items-center rounded-full bg-accent px-1.5 text-[12px] font-semibold tabular-nums text-white">
    {label ? `${n} · ${label}` : n}
  </span>
);

const iconButton = "grid h-7 w-7 place-items-center rounded-full bg-black/65 text-[13px] leading-none text-white transition-colors hover:bg-black disabled:opacity-30";

/** Pick photos from a library and put them in order. Drag on a computer, arrows on a phone. */
export function PhotoPicker({
  photos,
  groups,
  startGroup,
  initial,
  max,
  chosenTitle,
  firstLabel,
  save,
}: {
  photos: PickerPhoto[];
  groups?: { key: string; label: string }[];
  startGroup?: string;
  initial: string[];
  max?: number;
  /** what the chosen photos are called, e.g. "Featured" */
  chosenTitle: string;
  /** a tag for the first chosen photo when it does something special, e.g. "Cover" */
  firstLabel?: string;
  save: (ids: string[]) => Promise<{ ok: boolean }>;
}) {
  const [ids, setIds] = useState(initial);
  const [group, setGroup] = useState(startGroup ?? "all");
  const [count, setCount] = useState(PAGE);
  const [drag, setDrag] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [failed, setFailed] = useState(false);
  const [pending, start] = useTransition();

  const byId = useMemo(() => new Map(photos.map((p) => [p.id, p])), [photos]);
  const list = useMemo(() => (group === "all" ? photos : photos.filter((p) => p.group === group)), [photos, group]);
  const full = max !== undefined && ids.length >= max;

  const update = (next: (current: string[]) => string[]) => {
    setSaved(false);
    setIds(next);
  };
  const toggle = (id: string) =>
    update((c) => (c.includes(id) ? c.filter((x) => x !== id) : max !== undefined && c.length >= max ? c : [...c, id]));
  const moveTo = (id: string, index: (current: string[]) => number) =>
    update((c) => {
      const next = c.filter((x) => x !== id);
      next.splice(index(c), 0, id);
      return next;
    });

  // on the window, not the tile: reordering moves the tile in the DOM, which ends any pointer capture
  useEffect(() => {
    if (!drag) return;
    const onMove = (e: PointerEvent) => {
      const target = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>("[data-slot]")?.dataset.slot;
      if (target && target !== drag) moveTo(drag, (c) => c.indexOf(target));
    };
    const onEnd = () => setDrag(null);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onEnd);
    window.addEventListener("pointercancel", onEnd);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onEnd);
      window.removeEventListener("pointercancel", onEnd);
    };
  }, [drag]);

  return (
    <div className="space-y-6">
      <div className="sticky top-0 z-10 -mx-1 flex items-center justify-between gap-3 bg-paper/90 px-1 py-2 backdrop-blur">
        <p className="text-sm text-mute-2">
          {failed ? <span className="text-red-700">That didn’t save. Please try again.</span> : `${ids.length} chosen${max ? ` of ${max}` : ""}. Saving puts them live on the site.`}
        </p>
        <button
          className="btn btn-dark"
          disabled={pending || ids.length === 0}
          onClick={() =>
            start(async () => {
              try {
                await save(ids);
                setSaved(true);
                setFailed(false);
              } catch {
                setFailed(true);
              }
            })
          }
        >
          {pending ? "Saving…" : saved ? "Saved ✓" : "Save"}
        </button>
      </div>

      <section className="rounded-2xl border border-[#e2ded6] bg-white p-5">
        <h2 className="mb-1 text-[13px] font-semibold uppercase tracking-[0.08em] text-mute-2">{chosenTitle}</h2>
        <p className="mb-4 text-sm text-mute-2">Drag to change the order, or use the arrows. ✕ takes a photo out.</p>
        {ids.length === 0 ? (
          <p className="rounded-xl border border-dashed border-[#d6d2ca] p-8 text-center text-sm text-mute-2">Choose at least one photo below.</p>
        ) : (
          <ol className="grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-2">
            {ids.map((id, n) => {
              const p = byId.get(id);
              if (!p) return null;
              return (
                <li
                  key={id}
                  data-slot={id}
                  className={`relative aspect-[3/2] cursor-grab select-none overflow-hidden rounded-lg active:cursor-grabbing md:touch-none ${drag === id ? "opacity-60 ring-2 ring-accent" : ""}`}
                  style={{ backgroundColor: p.color }}
                  onPointerDown={(e) => {
                    if (!(e.target as HTMLElement).closest("button")) setDrag(id);
                  }}
                >
                  <img src={p.thumb} alt="" draggable={false} className="pointer-events-none h-full w-full object-contain" />
                  <Badge n={n + 1} label={n === 0 ? firstLabel : undefined} />
                  <button type="button" onClick={() => toggle(id)} className={`${iconButton} absolute right-1.5 top-1.5`} aria-label={`Remove photo ${n + 1}`}>
                    ✕
                  </button>
                  <div className="absolute bottom-1.5 right-1.5 flex gap-1">
                    <button type="button" onClick={() => moveTo(id, (c) => c.indexOf(id) - 1)} disabled={n === 0} className={iconButton} aria-label={`Move photo ${n + 1} earlier`}>
                      ←
                    </button>
                    <button type="button" onClick={() => moveTo(id, (c) => c.indexOf(id) + 1)} disabled={n === ids.length - 1} className={iconButton} aria-label={`Move photo ${n + 1} later`}>
                      →
                    </button>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </section>

      <section className="rounded-2xl border border-[#e2ded6] bg-white p-5">
        <h2 className="mb-1 text-[13px] font-semibold uppercase tracking-[0.08em] text-mute-2">Your photos</h2>
        <p className="mb-4 text-sm text-mute-2">{full ? `That’s the limit of ${max}. Take one out to add another.` : "Click a photo to add it. Click it again to take it out."}</p>
        {groups && (
          <div className="mb-4 flex flex-wrap gap-1.5">
            {[{ key: "all", label: "All" }, ...groups].map((g) => (
              <button
                key={g.key}
                type="button"
                onClick={() => {
                  setGroup(g.key);
                  setCount(PAGE);
                }}
                className={`rounded-full px-3.5 py-1.5 text-[13px] font-medium transition-colors ${group === g.key ? "bg-ink text-white" : "bg-paper text-mute-2 hover:text-ink"}`}
              >
                {g.label}
              </button>
            ))}
          </div>
        )}
        <div className="grid grid-cols-[repeat(auto-fill,minmax(130px,1fr))] gap-2">
          {list.slice(0, count).map((p) => {
            const at = ids.indexOf(p.id);
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => toggle(p.id)}
                aria-pressed={at >= 0}
                aria-label={at >= 0 ? `Remove photo ${at + 1}` : "Add photo"}
                className={`relative aspect-[3/2] overflow-hidden rounded-lg transition-opacity ${at >= 0 ? "ring-2 ring-accent ring-offset-2" : full ? "opacity-50" : "hover:opacity-85"}`}
                style={{ backgroundColor: p.color }}
              >
                <img src={p.thumb} alt="" loading="lazy" decoding="async" className="h-full w-full object-contain" />
                {at >= 0 && <Badge n={at + 1} />}
              </button>
            );
          })}
        </div>
        {count < list.length && (
          <div className="mt-5 flex justify-center">
            <button type="button" onClick={() => setCount((c) => c + PAGE)} className="btn btn-ghost">
              Show more
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
