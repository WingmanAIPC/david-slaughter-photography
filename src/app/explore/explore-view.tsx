"use client";

import Link from "next/link";
import { useEffect } from "react";
import { ArchiveCanvas, type ArchiveCluster, type ArchiveTarget } from "@/components/site/archive-canvas";
import { Cursor } from "@/components/site/cursor";
import { site } from "@/lib/site";

export function ExploreView({ clusters, total, focus }: { clusters: ArchiveCluster[]; total: number; focus?: ArchiveTarget }) {
  useEffect(() => {
    const prev = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.documentElement.style.overflow = prev;
    };
  }, []);

  return (
    <div className="fixed inset-0 bg-ink text-bone">
      <Cursor />
      <ArchiveCanvas clusters={clusters} focus={focus} />
      <header className="container-x pointer-events-none absolute inset-x-0 top-0 z-10 flex h-16 items-center justify-between md:h-20">
        <Link href="/" className="group label pointer-events-auto flex items-center gap-2 !tracking-[0.3em]" data-cursor="">
          <span className="inline-block h-1.5 w-1.5 rounded-full bg-accent transition-[transform,background-color,box-shadow] duration-500 group-hover:scale-[2] group-hover:bg-accent-2 group-hover:shadow-[0_0_12px_2px_rgba(85,98,255,.7)]" />
          <span className="hidden sm:inline">David Slaughter</span>
          <span className="sm:hidden">DS</span>
        </Link>
        <div className="pointer-events-auto flex items-center gap-2">
          <a
            href={site.honeybook}
            target="_blank"
            rel="noopener noreferrer"
            className="label hidden rounded-full bg-bone px-4 py-2.5 text-ink transition-colors hover:bg-accent hover:text-white sm:inline-flex"
            data-cursor=""
          >
            Book a date →
          </a>
          <Link href="/" className="label rounded-full border border-bone/30 bg-ink/40 px-4 py-2.5 backdrop-blur hover:border-bone" data-cursor="">
            Close ✕
          </Link>
        </div>
      </header>
    </div>
  );
}
