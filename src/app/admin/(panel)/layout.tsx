import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { bookingCounts } from "@/lib/repo";
import { AdminNav } from "@/components/admin/admin-nav";
import { logout } from "../actions";
import { emailProvider } from "@/lib/email";
import { stripeEnabled } from "@/lib/stripe";

export const dynamic = "force-dynamic";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  const counts = await bookingCounts();
  const provider = emailProvider();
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
        <AdminNav newCount={counts.new ?? 0} />
        <div className="mt-auto hidden space-y-3 px-3 pt-6 text-[13px] md:block">
          <div className="space-y-1.5 rounded-xl border border-[#e2ded6] bg-white p-3 text-[12px]">
            <p className="flex items-center justify-between">
              Email
              <span className={provider === "log" ? "text-amber-700" : "text-emerald-700"}>{provider === "log" ? "Outbox only" : provider === "resend" ? "Resend ✓" : "SMTP ✓"}</span>
            </p>
            <p className="flex items-center justify-between">
              Stripe <span className={stripeEnabled() ? "text-emerald-700" : "text-amber-700"}>{stripeEnabled() ? "Connected ✓" : "Not connected"}</span>
            </p>
          </div>
          <a href="/" target="_blank" className="block text-mute-2 hover:text-ink">
            View website ↗
          </a>
          <a href="/brochure.pdf" target="_blank" className="block text-mute-2 hover:text-ink">
            Brochure PDF ↗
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
