"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const items = [
  { href: "/admin/photos", label: "Photos", icon: "◫" },
  { href: "/admin/website", label: "Website", icon: "▣" },
  { href: "/admin/settings", label: "Settings", icon: "⚙" },
];

export function AdminNav() {
  const pathname = usePathname();
  return (
    <>
      {/* desktop sidebar */}
      <nav className="hidden flex-col gap-0.5 md:flex" aria-label="Admin">
        {items.map((i) => (
          <Link
            key={i.href}
            href={i.href}
            className={`flex items-center gap-3 rounded-lg px-3 py-2 text-[14px] transition-colors ${
              pathname.startsWith(i.href) ? "bg-ink text-white" : "text-ink/75 hover:bg-black/5 hover:text-ink"
            }`}
          >
            <span className="w-4 text-center opacity-70">{i.icon}</span>
            {i.label}
          </Link>
        ))}
      </nav>
      {/* mobile tabs */}
      <nav className="-mx-4 flex gap-1 overflow-x-auto px-4 pb-1 [scrollbar-width:none] md:hidden" aria-label="Admin">
        {items.map((i) => (
          <Link
            key={i.href}
            href={i.href}
            className={`whitespace-nowrap rounded-full px-3 py-1.5 text-[13px] ${pathname.startsWith(i.href) ? "bg-ink text-white" : "bg-white text-ink/75"}`}
          >
            {i.label}
          </Link>
        ))}
      </nav>
    </>
  );
}
