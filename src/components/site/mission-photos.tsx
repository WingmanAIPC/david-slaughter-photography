"use client";

import { useState } from "react";
import { Lightbox } from "./lightbox";
import type { ClientPhoto } from "@/lib/photo-types";

/** One large photo beside two small ones; any more flow into rows of three. */
export function MissionPhotos({ photos, title }: { photos: ClientPhoto[]; title: string }) {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <>
      <div className="grid grid-cols-3 gap-1.5 md:gap-2">
        {photos.map((p, n) => (
          <button
            key={p.id}
            onClick={() => setOpen(n)}
            className={`group overflow-hidden ${n === 0 ? "col-span-2 row-span-2" : "aspect-[3/2]"}`}
            style={{ backgroundColor: p.color }}
            data-cursor="View"
            aria-label={`Open ${title} photo ${n + 1}`}
          >
            <img
              src={n === 0 ? p.src : p.thumb}
              alt=""
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-[1.2s] ease-[cubic-bezier(.16,1,.3,1)] group-hover:scale-[1.04]"
            />
          </button>
        ))}
      </div>
      <Lightbox photos={photos} index={open} onChange={setOpen} onClose={() => setOpen(null)} title={title} />
    </>
  );
}
