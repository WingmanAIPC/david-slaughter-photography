import Link from "next/link";
import type { ReactNode } from "react";
import { statusTone } from "@/lib/format";

export function PageHeader({ title, sub, actions }: { title: string; sub?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-3xl font-medium tracking-[-0.03em] md:text-4xl">{title}</h1>
        {sub && <p className="mt-1.5 text-sm text-mute-2">{sub}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Card({ children, className = "", title, action }: { children: ReactNode; className?: string; title?: string; action?: ReactNode }) {
  return (
    <section className={`rounded-2xl border border-[#e2ded6] bg-white p-5 md:p-6 ${className}`}>
      {(title || action) && (
        <div className="mb-4 flex items-center justify-between gap-3">
          {title && <h2 className="text-[13px] font-semibold uppercase tracking-[0.08em] text-mute-2">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function Badge({ status, children }: { status: string; children?: ReactNode }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.06em] ${statusTone[status] ?? "bg-neutral-200"}`}>
      {children ?? status}
    </span>
  );
}

export function Stat({ label, value, hint, href }: { label: string; value: ReactNode; hint?: ReactNode; href?: string }) {
  const inner = (
    <>
      <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-mute-2">{label}</p>
      <p className="mt-3 text-4xl font-medium tracking-[-0.04em] tabular-nums">{value}</p>
      {hint && <p className="mt-1 text-sm text-mute-2">{hint}</p>}
    </>
  );
  const cls = "block rounded-2xl border border-[#e2ded6] bg-white p-5 transition-colors hover:border-ink/40";
  return href ? (
    <Link href={href} className={cls}>
      {inner}
    </Link>
  ) : (
    <div className={cls}>{inner}</div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="rounded-xl border border-dashed border-[#d6d2ca] p-8 text-center text-sm text-mute-2">{children}</div>;
}

export function Label({ children, htmlFor }: { children: ReactNode; htmlFor?: string }) {
  return (
    <label htmlFor={htmlFor} className="mb-1.5 block text-[12px] font-medium text-mute-2">
      {children}
    </label>
  );
}

export function Tabs({ items, active }: { items: { href: string; label: string; count?: number; key: string }[]; active: string }) {
  return (
    <div className="mb-5 flex gap-1 overflow-x-auto rounded-full border border-[#e2ded6] bg-white p-1 [scrollbar-width:none]">
      {items.map((t) => (
        <Link
          key={t.key}
          href={t.href}
          className={`whitespace-nowrap rounded-full px-3.5 py-1.5 text-[13px] font-medium capitalize transition-colors ${
            active === t.key ? "bg-ink text-white" : "text-mute-2 hover:text-ink"
          }`}
        >
          {t.label}
          {t.count !== undefined && <span className={`ml-1.5 tabular-nums ${active === t.key ? "text-white/60" : "text-mute"}`}>{t.count}</span>}
        </Link>
      ))}
    </div>
  );
}
