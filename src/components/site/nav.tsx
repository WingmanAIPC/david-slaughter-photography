"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from "motion/react";
import { lockScroll } from "./smooth-scroll";
import { site } from "@/lib/site";

export type MenuItem = { href: string; label: string; image: string };

const EASE = [0.16, 1, 0.3, 1] as const;

type Links = { honeybook: string; clientGalleries: string };

export function Nav({ items, links }: { items: MenuItem[]; links: Links }) {
  const [open, setOpen] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [solid, setSolid] = useState(false);
  const pathname = usePathname();
  const { scrollY } = useScroll();

  useMotionValueEvent(scrollY, "change", (y) => {
    const prev = scrollY.getPrevious() ?? 0;
    setHidden(y > 240 && y > prev + 2);
    if (y < prev - 2 || y < 240) setHidden(false);
    setSolid(y > 40);
  });

  // flip to dark text when a section marked data-theme="light" sits under the bar
  const [light, setLight] = useState(false);
  useEffect(() => {
    let raf = 0;
    const check = () => {
      raf = 0;
      const els = document.elementsFromPoint(window.innerWidth / 2, 34);
      const host = els.find((e) => !e.closest("header"))?.closest("[data-theme]");
      setLight(host?.getAttribute("data-theme") === "light");
    };
    const queue = () => {
      if (!raf) raf = requestAnimationFrame(check);
    };
    const t = setTimeout(check, 50);
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    return () => {
      clearTimeout(t);
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", queue);
      window.removeEventListener("resize", queue);
    };
  }, [pathname]);
  const onLight = light && !open;

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    lockScroll(open);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <motion.header
        className={`fixed inset-x-0 top-0 z-[90] transition-colors duration-500 ${onLight ? "text-ink" : "text-bone"}`}
        animate={{ y: hidden && !open ? "-110%" : "0%" }}
        transition={{ duration: 0.6, ease: EASE }}
      >
        <div
          className={`pointer-events-none absolute inset-0 bg-gradient-to-b transition-opacity duration-500 ${
            onLight ? "from-paper/90 to-transparent" : "from-ink/70 to-transparent"
          } ${solid && !open ? "opacity-100" : "opacity-0"}`}
        />
        <div className="container-x relative flex h-16 items-center justify-between gap-6 md:h-20">
          <Link
            href="/"
            className="group label relative z-10 flex shrink-0 items-center gap-2 !tracking-[0.3em]"
            aria-label="David Slaughter — home"
            data-cursor=""
          >
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-accent transition-[transform,background-color,box-shadow] duration-500 ease-[cubic-bezier(.16,1,.3,1)] group-hover:scale-[2] group-hover:bg-accent-2 group-hover:shadow-[0_0_12px_2px_rgba(85,98,255,.7)]" />
            <span className="relative transition-transform duration-500 ease-[cubic-bezier(.16,1,.3,1)] group-hover:translate-x-1">
              David Slaughter
              <span className="absolute -bottom-1.5 left-0 h-px w-full origin-left scale-x-0 bg-current transition-transform duration-500 ease-[cubic-bezier(.16,1,.3,1)] group-hover:scale-x-100" />
            </span>
          </Link>

          {/* links take their own space (never overlap the logo or buttons) and appear as room allows */}
          <nav className="hidden min-w-0 flex-1 items-center justify-center gap-6 lg:flex xl:gap-8" aria-label="Primary">
            {(
              [
                ["/work", "Portfolio", ""],
                ["/work/weddings", "Weddings", "hidden xl:inline"],
                ["/work/seniors", "Seniors", "hidden xl:inline"],
                ["/work/sports", "Sports", "hidden xl:inline"],
                ["/about", "About", ""],
              ] as const
            ).map(([href, label, show]) => (
              <Link
                key={href}
                href={href}
                className={`label link-u whitespace-nowrap transition-opacity ${show} ${pathname === href ? "opacity-100" : "opacity-70 hover:opacity-100"}`}
              >
                {label}
              </Link>
            ))}
            <a href={links.clientGalleries} target="_blank" rel="noopener noreferrer" className="label link-u whitespace-nowrap opacity-70 transition-opacity hover:opacity-100">
              Client galleries ↗
            </a>
          </nav>

          <div className="z-10 flex shrink-0 items-center gap-2 sm:gap-3">
            <a
              href={links.honeybook}
              target="_blank"
              rel="noopener noreferrer"
              className={`label group hidden items-center gap-2 rounded-full px-4 py-2.5 transition-colors duration-500 hover:bg-accent hover:text-white sm:flex ${
                onLight ? "bg-ink text-bone" : "bg-bone text-ink"
              }`}
              data-cursor=""
            >
              Get in touch
              <span className="inline-block transition-transform duration-500 group-hover:translate-x-0.5">→</span>
            </a>
            <button
              onClick={() => setOpen((o) => !o)}
              className={`label flex h-10 items-center gap-3 rounded-full border px-4 backdrop-blur-sm transition-colors duration-500 ${
                onLight ? "border-ink/25 hover:border-ink" : "border-bone/25 hover:border-bone"
              }`}
              aria-expanded={open}
              aria-label={open ? "Close menu" : "Open menu"}
              data-cursor=""
            >
              <span className="relative block h-2 w-4">
                <span className={`absolute left-0 top-0 h-px w-4 bg-current transition-transform duration-500 ${open ? "translate-y-1 rotate-45" : ""}`} />
                <span className={`absolute bottom-0 left-0 h-px w-4 bg-current transition-transform duration-500 ${open ? "-translate-y-[3px] -rotate-45" : ""}`} />
              </span>
              <span className="hidden sm:inline">{open ? "Close" : "Menu"}</span>
            </button>
          </div>
        </div>
      </motion.header>

      <AnimatePresence>{open && <MenuOverlay items={items} links={links} onClose={() => setOpen(false)} />}</AnimatePresence>
    </>
  );
}

function MenuOverlay({ items, links, onClose }: { items: MenuItem[]; links: Links; onClose: () => void }) {
  const [active, setActive] = useState(0);
  return (
    <motion.div
      className="fixed inset-0 z-[80] overflow-hidden bg-ink text-bone"
      initial={{ clipPath: "inset(0 0 100% 0)" }}
      animate={{ clipPath: "inset(0 0 0% 0)" }}
      exit={{ clipPath: "inset(0 0 100% 0)" }}
      transition={{ duration: 0.9, ease: [0.76, 0, 0.24, 1] }}
      data-lenis-prevent
    >
      {/* swapping background */}
      <div className="absolute inset-0 md:left-[42%]">
        <AnimatePresence mode="popLayout">
          <motion.img
            key={items[active].image}
            src={items[active].image}
            alt=""
            className="absolute inset-0 h-full w-full object-cover"
            initial={{ opacity: 0, scale: 1.08, filter: "blur(18px)" }}
            animate={{ opacity: 0.55, scale: 1, filter: "blur(10px)" }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1, ease: EASE }}
          />
        </AnimatePresence>
        <div className="absolute inset-0 bg-gradient-to-r from-ink via-ink/40 to-transparent" />
      </div>

      <div className="container-x relative flex h-full flex-col justify-between pb-8 pt-24 md:pt-28">
        <ul className="flex flex-col">
          {items.map((item, i) => (
            <li key={item.href} className="overflow-hidden">
              <motion.div
                initial={{ y: "110%" }}
                animate={{ y: "0%" }}
                exit={{ y: "110%" }}
                transition={{ duration: 0.9, ease: EASE, delay: 0.25 + i * 0.05 }}
              >
                <Link
                  href={item.href}
                  onClick={onClose}
                  onMouseEnter={() => setActive(i)}
                  onFocus={() => setActive(i)}
                  className="group flex items-baseline gap-4 py-0.5"
                  data-cursor=""
                >
                  <span className="label w-6 text-mute">{String(i + 1).padStart(2, "0")}</span>
                  <span
                    className={`text-[8.6vw] leading-[1] transition-all duration-500 sm:text-[6.6vw] md:text-[min(5vw,7.8vh)] md:leading-[0.95] ${
                      active === i ? "serif-i translate-x-2 text-bone" : "display text-bone/45"
                    }`}
                  >
                    {item.label}
                  </span>
                </Link>
              </motion.div>
            </li>
          ))}
        </ul>

        <motion.div
          className="grid grid-cols-2 gap-6 border-t border-bone/15 pt-6 md:grid-cols-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1, transition: { delay: 0.7 } }}
          exit={{ opacity: 0, transition: { duration: 0.2 } }}
        >
          <div>
            <p className="label text-mute">Studio</p>
            <Link href="/about" onClick={onClose} className="link-u mt-2 inline-block text-sm">
              About David
            </Link>
          </div>
          <div>
            <p className="label text-mute">Clients</p>
            <a href={links.clientGalleries} target="_blank" rel="noopener noreferrer" className="link-u mt-2 inline-block text-sm">
              Client gallery access ↗
            </a>
          </div>
          <div>
            <p className="label text-mute">Inquiries</p>
            <a href={links.honeybook} target="_blank" rel="noopener noreferrer" className="link-u mt-2 inline-block text-sm">
              Get in touch ↗
            </a>
          </div>
          <div>
            <p className="label text-mute">Instagram</p>
            <a href={site.instagram} target="_blank" rel="noopener noreferrer" className="link-u mt-2 inline-block text-sm">
              {site.instagramHandle}
            </a>
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
}
