"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArchiveCanvas, type ArchiveCluster, type ArchiveTarget } from "./archive-canvas";
import { Reveal } from "./motion";

/** A live, slowly drifting window into the archive — click to jump in. */
export function ArchiveWindow({ clusters, total }: { clusters: ArchiveCluster[]; total: number }) {
  const router = useRouter();
  // clicking a photo opens the explorer on that photo; anywhere else just enters
  const enter = (t?: ArchiveTarget) => router.push(t ? `/explore?c=${t.slug}&p=${t.id}` : "/explore");
  return (
    <section className="bg-ink py-20 md:py-28">
      <div className="container-x mb-8 flex flex-wrap items-end justify-between gap-6 md:mb-10">
        <Reveal>
          <h2 className="display text-[12vw] md:text-[5.4vw]">
            The <span className="serif-i">archive</span>
          </h2>
          <p className="mt-4 max-w-[44ch] text-sm leading-relaxed text-bone/60">
            {total.toLocaleString()} images, grouped by what they are. Jump in and wander in any direction — it never runs out.
          </p>
        </Reveal>
        <Link
          href="/explore"
          className="label group flex items-center gap-3 rounded-full bg-bone px-6 py-4 text-ink transition-colors hover:bg-accent hover:text-white"
          data-cursor=""
        >
          Enter the archive <span className="transition-transform duration-500 group-hover:translate-x-1">→</span>
        </Link>
      </div>
      <div className="container-x">
        <div className="relative h-[62svh] overflow-hidden border border-bone/10 md:h-[78vh]">
          <ArchiveCanvas clusters={clusters} mode="preview" onEnter={enter} />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink/70 via-transparent to-ink/30" />
          <div className="pointer-events-none absolute bottom-5 left-5 right-5 flex items-end justify-between">
            <span className="label text-bone/80">
              <span className="hidden md:inline">Point to steer</span>
              <span className="md:hidden">Tap to explore</span>
            </span>
            <span className="label hidden text-bone/60 md:inline">Click a photo to open it</span>
          </div>
        </div>
      </div>
    </section>
  );
}
