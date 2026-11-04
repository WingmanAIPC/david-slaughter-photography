"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Fragment, useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import {
  deletePhotosAction,
  featurePhotosAction,
  hidePhotosAction,
  movePhotosAction,
  slideshowPhotosAction,
  type PhotosResult,
} from "@/app/admin/actions";
import { PageHeader } from "./ui";

export type LibraryPhoto = {
  id: string;
  thumb: string;
  src: string;
  color: string;
  w: number;
  h: number;
  /** the portfolio it's in, or "studio" for behind the scenes */
  home: string;
  file: string;
  /** when it was uploaded; null for photos that came with the site */
  added: string | null;
  hidden: boolean;
  /** featured at the top of its portfolio page */
  featured: boolean;
  /** position in the landing page slideshow, or -1 */
  slideshow: number;
};

type Home = { key: string; label: string };

const PAGE = 120;
const UPLOAD_AT_ONCE = 3;

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
const isPhotoFile = (f: File) => f.type.startsWith("image/") || /\.(jpe?g|png|webp|heic|heif|tiff?)$/i.test(f.name);

/** Browse, upload and organize every photo on the website */
export function PhotoLibrary({ photos, homes, canUpload, slideshowMax }: { photos: LibraryPhoto[]; homes: Home[]; canUpload: boolean; slideshowMax: number }) {
  const router = useRouter();
  const [view, setView] = useState("all");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [anchor, setAnchor] = useState<string | null>(null);
  const [count, setCount] = useState(PAGE);
  const [preview, setPreview] = useState<string | null>(null);
  const [toast, setToast] = useState<{ text: string; error?: boolean } | null>(null);
  const [pending, start] = useTransition();
  const [files, setFiles] = useState<File[] | null>(null);
  const [dragging, setDragging] = useState(false);
  const picker = useRef<HTMLInputElement>(null);
  const more = useRef<HTMLDivElement>(null);

  const label = useMemo(() => Object.fromEntries(homes.map((h) => [h.key, h.label])), [homes]);

  const list = useMemo(() => {
    if (view === "all") return photos;
    if (view === "slideshow") return photos.filter((p) => p.slideshow >= 0).sort((a, b) => a.slideshow - b.slideshow);
    if (view === "new") return photos.filter((p) => p.added).sort((a, b) => b.added!.localeCompare(a.added!));
    if (view === "hidden") return photos.filter((p) => p.hidden);
    return photos.filter((p) => p.home === view);
  }, [photos, view]);

  const views = [
    { key: "all", label: "All photos", n: photos.length },
    { key: "slideshow", label: "▶ Slideshow", n: photos.filter((p) => p.slideshow >= 0).length },
    { key: "new", label: "Uploaded", n: photos.filter((p) => p.added).length },
    ...homes.map((h) => ({ key: h.key, label: h.label, n: photos.filter((p) => p.home === h.key).length })),
    { key: "hidden", label: "Hidden", n: photos.filter((p) => p.hidden).length },
  ];

  const show = (key: string) => {
    setView(key);
    setCount(PAGE);
    setSelected(new Set());
    setAnchor(null);
    window.scrollTo({ top: 0 });
  };

  // keep adding photos as the grid scrolls
  useEffect(() => {
    const el = more.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setCount((c) => c + PAGE), { rootMargin: "800px" });
    io.observe(el);
    return () => io.disconnect();
  }, [list, count]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), toast.error ? 7000 : 4000);
    return () => clearTimeout(t);
  }, [toast]);

  // drop photos anywhere on the page to upload them
  useEffect(() => {
    if (!canUpload) return;
    const hasFiles = (e: DragEvent) => e.dataTransfer?.types.includes("Files");
    const over = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      setDragging(true);
    };
    const leave = (e: DragEvent) => {
      if (!e.relatedTarget) setDragging(false);
    };
    const drop = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      setDragging(false);
      const dropped = [...(e.dataTransfer?.files ?? [])].filter(isPhotoFile);
      if (dropped.length) setFiles(dropped);
    };
    window.addEventListener("dragover", over);
    window.addEventListener("dragleave", leave);
    window.addEventListener("drop", drop);
    return () => {
      window.removeEventListener("dragover", over);
      window.removeEventListener("dragleave", leave);
      window.removeEventListener("drop", drop);
    };
  }, [canUpload]);

  const toggle = (id: string, range: boolean) => {
    setSelected((prev) => {
      const next = new Set(prev);
      const a = anchor ? list.findIndex((p) => p.id === anchor) : -1;
      const b = list.findIndex((p) => p.id === id);
      if (range && a >= 0 && b >= 0) {
        for (let i = Math.min(a, b); i <= Math.max(a, b); i++) next.add(list[i].id);
      } else if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
    setAnchor(id);
  };

  const act = useCallback(
    (run: () => Promise<PhotosResult>, done: string, after?: () => void) =>
      start(async () => {
        try {
          const res = await run();
          if (!res.ok) return setToast({ text: res.error, error: true });
          setToast({ text: res.note ?? done });
          after?.();
          router.refresh();
        } catch {
          setToast({ text: "That didn’t save. Check your connection and try again.", error: true });
        }
      }),
    [router]
  );

  const chosen = photos.filter((p) => selected.has(p.id));
  const ids = chosen.map((p) => p.id);
  const n = plural(ids.length, "photo");
  const all = (test: (p: LibraryPhoto) => boolean) => chosen.length > 0 && chosen.every(test);
  const previewIndex = preview ? list.findIndex((p) => p.id === preview) : -1;
  const previewing = previewIndex >= 0 ? list[previewIndex] : null;
  const isHome = homes.some((h) => h.key === view);

  return (
    <>
      <PageHeader
        title="Photos"
        sub={`Everything on your website: ${photos.length.toLocaleString()} photos. Click one to see it large, or tick several to change them together.`}
        actions={
          <>
            <input
              ref={picker}
              type="file"
              accept="image/*"
              multiple
              hidden
              onChange={(e) => {
                const picked = [...(e.target.files ?? [])].filter(isPhotoFile);
                if (picked.length) setFiles(picked);
                e.target.value = "";
              }}
            />
            <button type="button" className="btn btn-dark" disabled={!canUpload} onClick={() => picker.current?.click()}>
              ＋ Upload photos
            </button>
          </>
        }
      />

      {!canUpload && (
        <div className="mb-6 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Uploading needs one more setup step on the hosting side (photo storage). Until then you can still organize, hide and feature every photo here.
        </div>
      )}

      {/* views */}
      <div className="sticky top-0 z-20 -mx-4 mb-5 bg-paper/95 px-4 py-3 backdrop-blur md:-mx-10 md:px-10">
        <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1 [scrollbar-width:none] md:flex-wrap md:overflow-visible">
          {views
            .filter((v) => v.n > 0 || v.key === "new" || homes.some((h) => h.key === v.key))
            .map((v) => (
              <button
                key={v.key}
                type="button"
                onClick={() => show(v.key)}
                className={`shrink-0 whitespace-nowrap rounded-full px-3.5 py-1.5 text-[13px] font-medium transition-colors ${
                  view === v.key ? "bg-ink text-white" : "bg-white text-mute-2 hover:text-ink"
                }`}
              >
                {v.label} <span className="tabular-nums opacity-60">{v.n}</span>
              </button>
            ))}
        </div>
      </div>

      {/* what this view is */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 text-sm text-mute-2">
        <p>
          {view === "slideshow" && (
            <>
              These play in the landing page slideshow ({list.length} of up to {slideshowMax}).{" "}
              <Link href="/admin/website/hero" className="underline hover:text-ink">
                Change their order
              </Link>
            </>
          )}
          {view === "new" && (list.length ? "Photos you’ve uploaded, newest first." : "Nothing uploaded yet. Use “Upload photos” or drop photos on this page.")}
          {view === "hidden" && "Hidden photos stay here but don’t show anywhere on the website."}
          {view === "all" && "Grouped by portfolio, in the order the website shows them."}
          {isHome && (
            <>
              {view === "studio" ? (
                "Behind-the-scenes photos show on the About page."
              ) : (
                <>
                  ★ marks the featured photos: they float front and center at the top of the {label[view]} page.{" "}
                  <Link href={`/admin/website/${view}`} className="underline hover:text-ink">
                    Reorder featured photos
                  </Link>
                </>
              )}
            </>
          )}
        </p>
        {list.length > 0 && (
          <button type="button" className="text-[13px] underline hover:text-ink" onClick={() => setSelected(new Set(list.map((p) => p.id)))}>
            Select all {list.length}
          </button>
        )}
      </div>

      {/* grid */}
      <div className="grid grid-cols-[repeat(auto-fill,minmax(104px,1fr))] gap-1.5 pb-32 md:grid-cols-[repeat(auto-fill,minmax(150px,1fr))] md:gap-2">
        {list.slice(0, count).map((p, i) => (
          <Fragment key={p.id}>
            {view === "all" && p.home !== list[i - 1]?.home && (
              <h2 className="col-span-full mb-1 mt-6 flex items-baseline gap-2 text-[13px] font-semibold uppercase tracking-[0.08em] text-mute-2 first:mt-0">
                {label[p.home]} <span className="font-normal normal-case tracking-normal">{photos.filter((x) => x.home === p.home).length}</span>
              </h2>
            )}
            <Tile
              p={p}
              selected={selected.has(p.id)}
              selecting={selected.size > 0}
              onOpen={() => setPreview(p.id)}
              onToggle={(range) => toggle(p.id, range)}
            />
          </Fragment>
        ))}
        {count < list.length && <div ref={more} className="col-span-full h-10" />}
      </div>

      {/* what to do with the ticked photos */}
      {chosen.length > 0 && (
        <div className="fixed inset-x-3 bottom-3 z-30 mx-auto flex max-w-4xl flex-wrap items-center gap-1.5 rounded-2xl bg-ink p-2 pl-4 text-[13px] text-white shadow-2xl md:bottom-6">
          <span className="mr-1 font-medium tabular-nums">{n} selected</span>
          {all((p) => p.home !== "studio") && (
            <BarButton
              disabled={pending}
              onClick={() =>
                all((p) => p.featured)
                  ? act(() => featurePhotosAction(ids, false), `${n} no longer featured.`)
                  : act(() => featurePhotosAction(ids, true), `Featured ${n} at the top of ${new Set(chosen.map((p) => p.home)).size === 1 ? label[chosen[0].home] : "their portfolios"}.`)
              }
            >
              ★ {all((p) => p.featured) ? "Unfeature" : "Feature"}
            </BarButton>
          )}
          <BarButton
            disabled={pending}
            onClick={() =>
              all((p) => p.slideshow >= 0)
                ? act(() => slideshowPhotosAction(ids, false), `Took ${n} out of the slideshow.`)
                : act(() => slideshowPhotosAction(ids, true), `Added ${n} to the slideshow.`)
            }
          >
            ▶ {all((p) => p.slideshow >= 0) ? "Take out of slideshow" : "Add to slideshow"}
          </BarButton>
          <select
            value=""
            disabled={pending}
            onChange={(e) => {
              const to = e.target.value;
              if (to) act(() => movePhotosAction(ids, to), `Moved ${n} to ${label[to]}.`);
            }}
            className="rounded-full bg-white/10 px-3 py-1.5 text-white hover:bg-white/20 [&>option]:text-ink"
            aria-label="Move to another portfolio"
          >
            <option value="">Move to…</option>
            {homes.map((h) => (
              <option key={h.key} value={h.key}>
                {h.label}
              </option>
            ))}
          </select>
          <BarButton
            disabled={pending}
            onClick={() =>
              all((p) => p.hidden)
                ? act(() => hidePhotosAction(ids, false), `${n} back on the website.`)
                : act(() => hidePhotosAction(ids, true), `Hid ${n} from the website.`)
            }
          >
            {all((p) => p.hidden) ? "Show on website" : "Hide from website"}
          </BarButton>
          {all((p) => p.added !== null) && (
            <BarButton
              disabled={pending}
              danger
              onClick={() => {
                if (confirm(`Delete ${n}? This can’t be undone.`)) act(() => deletePhotosAction(ids), `Deleted ${n}.`, () => setSelected(new Set()));
              }}
            >
              Delete
            </BarButton>
          )}
          <button type="button" onClick={() => setSelected(new Set())} className="ml-auto grid h-8 w-8 place-items-center rounded-full hover:bg-white/15" aria-label="Clear selection">
            ✕
          </button>
        </div>
      )}

      {toast && (
        <div
          role="status"
          className={`fixed left-1/2 top-4 z-[60] max-w-[min(92vw,520px)] -translate-x-1/2 rounded-xl px-4 py-3 text-sm shadow-xl ${
            toast.error ? "bg-red-50 text-red-900" : "bg-emerald-50 text-emerald-900"
          }`}
        >
          {toast.text}
        </div>
      )}

      {previewing && (
        <Preview
          p={previewing}
          homes={homes}
          label={label}
          pending={pending}
          position={`${previewIndex + 1} of ${list.length}`}
          onClose={() => setPreview(null)}
          onStep={(d) => setPreview(list[(previewIndex + d + list.length) % list.length].id)}
          act={act}
        />
      )}

      {dragging && (
        <div className="pointer-events-none fixed inset-0 z-[70] grid place-items-center bg-ink/70 p-6 backdrop-blur-sm">
          <div className="rounded-2xl border-2 border-dashed border-white/60 px-10 py-14 text-center text-white">
            <p className="text-2xl font-medium tracking-[-0.02em]">Drop to upload</p>
            <p className="mt-1 text-sm text-white/70">You’ll choose which portfolio they go in next.</p>
          </div>
        </div>
      )}

      {files && (
        <UploadDialog
          files={files}
          homes={homes}
          startHome={isHome ? view : ""}
          onClose={(uploaded) => {
            setFiles(null);
            if (uploaded) {
              router.refresh();
              show("new");
            }
          }}
        />
      )}
    </>
  );
}

function BarButton({ children, onClick, disabled, danger }: { children: React.ReactNode; onClick: () => void; disabled?: boolean; danger?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`rounded-full px-3 py-1.5 transition-colors disabled:opacity-50 ${danger ? "text-red-300 hover:bg-red-500/20" : "bg-white/10 hover:bg-white/20"}`}
    >
      {children}
    </button>
  );
}

function Tile({ p, selected, selecting, onOpen, onToggle }: { p: LibraryPhoto; selected: boolean; selecting: boolean; onOpen: () => void; onToggle: (range: boolean) => void }) {
  return (
    <div className={`group relative aspect-square overflow-hidden rounded-md ${selected ? "ring-2 ring-accent ring-offset-2 ring-offset-paper" : ""}`} style={{ backgroundColor: p.color }}>
      <button
        type="button"
        onClick={(e) => (selecting ? onToggle(e.shiftKey) : onOpen())}
        className="block h-full w-full"
        aria-label={selecting ? (selected ? "Unselect photo" : "Select photo") : "Open photo"}
      >
        <img src={p.thumb} alt="" loading="lazy" decoding="async" className={`h-full w-full object-cover transition-opacity ${p.hidden ? "opacity-35" : "group-hover:opacity-90"}`} />
      </button>
      <button
        type="button"
        onClick={(e) => onToggle(e.shiftKey)}
        aria-pressed={selected}
        aria-label={selected ? "Unselect photo" : "Select photo"}
        className={`absolute left-1.5 top-1.5 grid h-6 w-6 place-items-center rounded-full border-2 text-[12px] font-bold transition-opacity ${
          selected ? "border-accent bg-accent text-white" : `border-white bg-black/25 text-transparent ${selecting ? "opacity-100" : "opacity-0 group-hover:opacity-100 max-md:opacity-70"}`
        }`}
      >
        ✓
      </button>
      <span className="pointer-events-none absolute bottom-1.5 left-1.5 flex gap-1">
        {p.featured && <Badge title="Featured at the top of its portfolio page">★</Badge>}
        {p.slideshow >= 0 && <Badge title="In the landing page slideshow">▶</Badge>}
        {p.hidden && <Badge title="Hidden from the website">Hidden</Badge>}
      </span>
    </div>
  );
}

const Badge = ({ children, title }: { children: React.ReactNode; title: string }) => (
  <span title={title} className="grid h-5 min-w-5 place-items-center rounded-full bg-black/65 px-1.5 text-[11px] font-semibold text-white">
    {children}
  </span>
);

function Preview({
  p,
  homes,
  label,
  pending,
  position,
  onClose,
  onStep,
  act,
}: {
  p: LibraryPhoto;
  homes: Home[];
  label: Record<string, string>;
  pending: boolean;
  position: string;
  onClose: () => void;
  onStep: (d: number) => void;
  act: (run: () => Promise<PhotosResult>, done: string, after?: () => void) => void;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest("select")) return;
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") onStep(1);
      if (e.key === "ArrowLeft") onStep(-1);
    };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose, onStep]);

  const inPortfolio = p.home !== "studio";
  const row = "flex w-full items-center gap-3 rounded-xl border border-[#e2ded6] px-3.5 py-3 text-left text-sm transition-colors hover:border-ink disabled:opacity-50";
  const box = (on: boolean) => `grid h-5 w-5 shrink-0 place-items-center rounded-md border text-[11px] ${on ? "border-accent bg-accent text-white" : "border-[#c9c4bb] text-transparent"}`;

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-[#111] md:flex-row" role="dialog" aria-modal="true" aria-label="Photo">
      <div className="relative min-h-0 flex-1" onClick={(e) => e.target === e.currentTarget && onClose()}>
        <img key={p.id} src={p.src} alt="" className="absolute inset-0 m-auto max-h-[calc(100%-2rem)] max-w-[calc(100%-2rem)] object-contain md:max-h-[calc(100%-4rem)] md:max-w-[calc(100%-7rem)]" style={{ backgroundColor: p.color }} />
        <button type="button" onClick={() => onStep(-1)} className="absolute left-3 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white/10 text-white hover:bg-white/25" aria-label="Previous photo">
          ←
        </button>
        <button type="button" onClick={() => onStep(1)} className="absolute right-3 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white/10 text-white hover:bg-white/25" aria-label="Next photo">
          →
        </button>
        <span className="absolute left-4 top-4 text-[13px] tabular-nums text-white/60">{position}</span>
      </div>

      <aside className="max-h-[48vh] shrink-0 overflow-y-auto bg-paper p-5 md:max-h-none md:w-[340px]">
        <div className="mb-5 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate font-medium">{p.file || "Photo"}</p>
            <p className="text-[13px] text-mute-2">
              {p.added ? `Uploaded ${new Date(p.added).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}` : "Came with the website"} · {p.w}×{p.h}
            </p>
          </div>
          <button type="button" onClick={onClose} className="btn btn-ghost shrink-0">
            Close
          </button>
        </div>

        <label className="mb-4 block">
          <span className="mb-1.5 block text-[12px] font-medium text-mute-2">Portfolio</span>
          <select
            className="field"
            value={p.home}
            disabled={pending}
            onChange={(e) => act(() => movePhotosAction([p.id], e.target.value), `Moved to ${label[e.target.value]}.`)}
          >
            {homes.map((h) => (
              <option key={h.key} value={h.key}>
                {h.label}
              </option>
            ))}
          </select>
        </label>

        <div className="space-y-2">
          {inPortfolio && (
            <button
              type="button"
              className={row}
              disabled={pending || p.hidden}
              onClick={() => act(() => featurePhotosAction([p.id], !p.featured), p.featured ? "No longer featured." : `Featured at the top of ${label[p.home]}.`)}
            >
              <span className={box(p.featured)}>✓</span>
              <span>
                ★ Featured on the {label[p.home]} page
                <span className="block text-[12px] text-mute-2">Floats front and center at the top</span>
              </span>
            </button>
          )}
          <button
            type="button"
            className={row}
            disabled={pending || p.hidden || !inPortfolio}
            onClick={() => act(() => slideshowPhotosAction([p.id], p.slideshow < 0), p.slideshow < 0 ? "Added to the slideshow." : "Taken out of the slideshow.")}
          >
            <span className={box(p.slideshow >= 0)}>✓</span>
            <span>
              ▶ In the landing page slideshow
              {(p.hidden || !inPortfolio) && <span className="block text-[12px] text-mute-2">Only for portfolio photos that aren’t hidden</span>}
            </span>
          </button>
          <button type="button" className={row} disabled={pending} onClick={() => act(() => hidePhotosAction([p.id], !p.hidden), p.hidden ? "Back on the website." : "Hidden from the website.")}>
            <span className={box(p.hidden)}>✓</span>
            <span>Hide from the website</span>
          </button>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#e2ded6] pt-4 text-[13px]">
          <a href={inPortfolio ? `/work/${p.home}` : "/about"} target="_blank" className="text-mute-2 underline hover:text-ink">
            See it on the website ↗
          </a>
          {p.added && (
            <button
              type="button"
              className="btn btn-danger"
              disabled={pending}
              onClick={() => {
                if (confirm("Delete this photo? This can’t be undone.")) act(() => deletePhotosAction([p.id]), "Deleted.", () => onStep(1));
              }}
            >
              Delete photo
            </button>
          )}
        </div>
      </aside>
    </div>
  );
}

/** Shrinks a photo in the browser so it fits in one upload; the server makes the final sizes */
async function shrink(file: File): Promise<Blob> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const scale = Math.min(1, 2400 / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.naturalWidth * scale);
    canvas.height = Math.round(img.naturalHeight * scale);
    const ctx = canvas.getContext("2d")!;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    for (const quality of [0.9, 0.8, 0.7]) {
      const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/jpeg", quality));
      if (blob && blob.size < 4_000_000) return blob;
    }
    throw new Error("This photo is too large to upload.");
  } catch (e) {
    if (e instanceof Error && e.message.startsWith("This photo")) throw e;
    throw new Error("This browser can’t open this file. Export it as a JPEG and try again.");
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function uploadOne(file: File, home: string): Promise<string> {
  const body = new FormData();
  body.append("file", await shrink(file), "photo.jpg");
  body.append("name", file.name);
  body.append("category", home);
  const res = await fetch("/admin/upload", { method: "POST", body });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error ?? "The upload didn’t go through.");
  return json.photo.id;
}

type Failure = { name: string; error: string };

function UploadDialog({ files, homes, startHome, onClose }: { files: File[]; homes: Home[]; startHome: string; onClose: (uploaded: boolean) => void }) {
  const [home, setHome] = useState(startHome);
  const [feature, setFeature] = useState(false);
  const [step, setStep] = useState<"choose" | "sending" | "done">("choose");
  const [done, setDone] = useState(0);
  const [failed, setFailed] = useState<Failure[]>([]);
  const [note, setNote] = useState<string | null>(null);
  const [previews, setPreviews] = useState<string[]>([]);
  useEffect(() => {
    const urls = files.slice(0, 8).map((f) => URL.createObjectURL(f));
    setPreviews(urls);
    return () => urls.forEach((u) => URL.revokeObjectURL(u));
  }, [files]);

  // closing the tab mid-upload would lose the rest
  useEffect(() => {
    if (step !== "sending") return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [step]);

  const send = async () => {
    setStep("sending");
    const queue = [...files];
    const added: string[] = [];
    const errors: Failure[] = [];
    await Promise.all(
      Array.from({ length: UPLOAD_AT_ONCE }, async () => {
        for (let f = queue.shift(); f; f = queue.shift()) {
          try {
            added.push(await uploadOne(f, home));
          } catch (e) {
            errors.push({ name: f.name, error: e instanceof Error ? e.message : "The upload didn’t go through." });
          }
          setDone((d) => d + 1);
        }
      })
    );
    if (feature && added.length) {
      const res = await featurePhotosAction(added, true).catch(() => null);
      if (!res?.ok) setNote(res?.error ?? "They uploaded, but couldn’t be featured. Try again from the Uploaded view.");
      else if (res.note) setNote(res.note);
    }
    setFailed(errors);
    setStep("done");
  };

  const where = homes.find((h) => h.key === home)?.label;
  const ok = files.length - failed.length;

  return (
    <div className="fixed inset-0 z-[65] grid place-items-center bg-ink/60 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label="Upload photos">
      <div className="w-full max-w-lg rounded-2xl bg-white p-5 shadow-2xl md:p-6">
        <h2 className="text-xl font-medium tracking-[-0.02em]">
          {step === "done" ? (ok ? `${plural(ok, "photo")} added to ${where}` : "Nothing was uploaded") : `Upload ${plural(files.length, "photo")}`}
        </h2>

        {step === "choose" && (
          <>
            <div className="my-4 grid grid-cols-4 gap-1.5">
              {previews.map((u, i) => (
                <div key={u} className="relative aspect-square overflow-hidden rounded-md bg-paper">
                  <img src={u} alt="" className="h-full w-full object-cover" />
                  {i === 7 && files.length > 8 && <span className="absolute inset-0 grid place-items-center bg-black/55 text-sm font-medium text-white">+{files.length - 7}</span>}
                </div>
              ))}
            </div>
            <label className="block">
              <span className="mb-1.5 block text-[12px] font-medium text-mute-2">Which portfolio do they go in?</span>
              <select className="field" value={home} onChange={(e) => setHome(e.target.value)}>
                <option value="">Choose…</option>
                {homes.map((h) => (
                  <option key={h.key} value={h.key}>
                    {h.label}
                  </option>
                ))}
              </select>
            </label>
            {home !== "studio" && (
              <label className="mt-3 flex items-center gap-2.5 text-sm">
                <input type="checkbox" checked={feature} onChange={(e) => setFeature(e.target.checked)} className="h-4 w-4 accent-[var(--color-accent)]" />
                Feature them at the top of the {homes.find((h) => h.key === home)?.label ?? "portfolio"} page
              </label>
            )}
            <p className="mt-3 text-[13px] text-mute-2">They’ll show on the website as soon as they’re uploaded. You can move, hide or delete them afterwards.</p>
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" className="btn btn-ghost" onClick={() => onClose(false)}>
                Cancel
              </button>
              <button type="button" className="btn btn-dark" disabled={!home} onClick={send}>
                Upload
              </button>
            </div>
          </>
        )}

        {step === "sending" && (
          <div className="mt-4">
            <div className="h-2 overflow-hidden rounded-full bg-paper">
              <div className="h-full rounded-full bg-accent transition-[width] duration-300" style={{ width: `${(done / files.length) * 100}%` }} />
            </div>
            <p className="mt-3 text-sm text-mute-2">
              {done} of {files.length} done. Keep this page open until it finishes.
            </p>
          </div>
        )}

        {step === "done" && (
          <>
            {note && <p className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-900">{note}</p>}
            {failed.length > 0 && (
              <div className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-900">
                <p className="font-medium">{plural(failed.length, "photo")} didn’t upload:</p>
                <ul className="mt-1 max-h-40 space-y-1 overflow-y-auto">
                  {failed.map((f) => (
                    <li key={f.name}>
                      <span className="font-medium">{f.name}</span> — {f.error}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <div className="mt-5 flex justify-end">
              <button type="button" className="btn btn-dark" onClick={() => onClose(ok > 0)}>
                {ok ? "See them" : "Close"}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
