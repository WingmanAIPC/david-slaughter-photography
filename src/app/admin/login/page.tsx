import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/auth";
import { LoginForm } from "./login-form";
import { photo } from "@/lib/photos";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  if (await isAdmin()) redirect("/admin");
  return (
    <div className="grid min-h-screen md:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-ink md:block">
        <img src={photo("4a450287").src} alt="" className="absolute inset-0 h-full w-full object-cover opacity-70" />
        <div className="absolute inset-0 bg-gradient-to-t from-ink via-transparent to-ink/40" />
        <div className="absolute bottom-10 left-10 text-bone">
          <p className="label text-bone/70">David Slaughter Photography</p>
          <p className="display mt-3 text-6xl">
            Studio <span className="serif-i">admin</span>
          </p>
        </div>
      </div>
      <div className="flex items-center justify-center p-6">
        <div className="w-full max-w-sm">
          <p className="label flex items-center gap-2 !tracking-[0.3em]">
            <span className="h-1.5 w-1.5 rounded-full bg-accent" /> David Slaughter
          </p>
          <h1 className="mt-8 text-3xl font-medium tracking-[-0.03em]">Sign in</h1>
          <p className="mt-1 text-sm text-mute-2">Bookings, calendar, invoices and automated emails.</p>
          <LoginForm />
        </div>
      </div>
    </div>
  );
}
