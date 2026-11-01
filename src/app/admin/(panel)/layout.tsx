import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { AdminNav } from "@/components/admin/admin-nav";
import { logout } from "../actions";

export const dynamic = "force-dynamic";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return (
    <div className="mx-auto flex min-h-screen max-w-[1500px] flex-col md:flex-row">
      <aside className="border-b border-[#e2ded6] bg-paper px-4 pb-3 pt-4 md:sticky md:top-0 md:flex md:h-screen md:w-64 md:shrink-0 md:flex-col md:border-b-0 md:border-r md:px-4 md:py-6">
        <div className="mb-4 flex items-center justify-between md:mb-8 md:px-3">
          <Link href="/admin" className="text-[12px] font-semibold uppercase tracking-[0.28em]">
            <span className="mr-2 inline-block h-1.5 w-1.5 rounded-full bg-accent align-middle" />
            DS Studio
          </Link>
          <form action={logout} className="md:hidden">
            <button className="text-[13px] text-mute-2">Sign out</button>
          </form>
        </div>
        <AdminNav />
        <div className="mt-auto hidden space-y-3 px-3 pt-6 text-[13px] md:block">
          <a href="/" target="_blank" className="block text-mute-2 hover:text-ink">
            View website ↗
          </a>
          <form action={logout}>
            <button className="text-mute-2 hover:text-ink">Sign out</button>
          </form>
        </div>
      </aside>
      <main className="min-w-0 flex-1 px-4 py-6 md:px-10 md:py-10">{children}</main>
    </div>
  );
}
