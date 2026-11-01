"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const items = [
  { href: "/admin", label: "Dashboard", icon: "◐" },
  { href: "/admin/website", label: "Website", icon: "▣" },
  { href: "/admin/bookings", label: "Bookings", icon: "◎", badge: "new" },
  { href: "/admin/calendar", label: "Calendar", icon: "▦" },
  { href: "/admin/invoices", label: "Invoices", icon: "▤" },
  { href: "/admin/emails", label: "Emails & automations", icon: "✉" },
  { href: "/admin/pricing", label: "Pricing", icon: "$" },
  { href: "/admin/settings", label: "Settings", icon: "⚙" },
];

export function AdminNav({ newCount }: { newCount: number }) {
  const pathname = usePathname();
  const isActive = (href: string) => (href === "/admin" ? pathname === "/admin" : pathname.startsWith(href));
  return (
    <>
      {/* desktop sidebar */}
      <nav className="hidden flex-col gap-0.5 md:flex" aria-label="Admin">
        {items.map((i) => (
          <Link
            key={i.href}
            href={i.href}
            className={`flex items-center justify-between rounded-lg px-3 py-2 text-[14px] transition-colors ${
              isActive(i.href) ? "bg-ink text-white" : "text-ink/75 hover:bg-black/5 hover:text-ink"
            }`}
          >
            <span className="flex items-center gap-3">
              <span className="w-4 text-center opacity-70">{i.icon}</span>
              {i.label}
            </span>
            {i.badge && newCount > 0 && (
              <span className={`rounded-full px-1.5 text-[11px] font-semibold tabular-nums ${isActive(i.href) ? "bg-white text-ink" : "bg-accent text-white"}`}>
                {newCount}
              </span>
            )}
          </Link>
        ))}
      </nav>
      {/* mobile tabs */}
      <nav className="-mx-4 flex gap-1 overflow-x-auto px-4 pb-1 [scrollbar-width:none] md:hidden" aria-label="Admin">
        {items.map((i) => (
          <Link
            key={i.href}
            href={i.href}
            className={`whitespace-nowrap rounded-full px-3 py-1.5 text-[13px] ${isActive(i.href) ? "bg-ink text-white" : "bg-white text-ink/75"}`}
          >
            {i.label}
            {i.badge && newCount > 0 ? ` · ${newCount}` : ""}
          </Link>
        ))}
      </nav>
    </>
  );
}
