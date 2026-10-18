"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { DatePicker } from "./date-picker";
import { EASE, RollingNumber } from "./motion";
import { calculateEstimate, money, startingAt, unitLabel, type Pricing } from "@/lib/pricing";
import { audienceLabels } from "@/lib/format";

type Props = {
  pricing: Pricing;
  images: Record<string, string>;
  initialService?: string;
  honeybook: string;
};

const fmt = (n: number) => money(n, { cents: false });

export function Estimator({ pricing, images, initialService, honeybook }: Props) {
  const firstService = pricing.services.find((s) => s.key === initialService) ?? pricing.services[0];
  const [serviceKey, setServiceKey] = useState(firstService.key);
  const service = pricing.services.find((s) => s.key === serviceKey)!;
  const [pkgKey, setPkgKey] = useState(service.packages[Math.min(1, service.packages.length - 1)].key);
  const pkg = service.packages.find((p) => p.key === pkgKey) ?? service.packages[0];
  const [qty, setQty] = useState(pkg.default ?? pkg.min ?? 1);
  const [addons, setAddons] = useState<Record<string, number>>({});
  const [travel, setTravel] = useState(pricing.travel[0]?.key ?? "local");
  const [date, setDate] = useState("");
  const [form, setForm] = useState({ name: "", email: "", phone: "", organization: "", audience: "", location: "", message: "", website: "" });
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [error, setError] = useState("");

  const estimate = useMemo(
    () => calculateEstimate(pricing, { service: serviceKey, package: pkg.key, quantity: qty, addons, travel }),
    [pricing, serviceKey, pkg.key, qty, addons, travel]
  );

  function pickService(key: string) {
    const s = pricing.services.find((x) => x.key === key)!;
    setServiceKey(key);
    const p = s.packages[Math.min(1, s.packages.length - 1)];
    setPkgKey(p.key);
    setQty(p.default ?? p.min ?? 1);
    setAddons({});
  }

  function pickPackage(key: string) {
    const p = service.packages.find((x) => x.key === key)!;
    setPkgKey(key);
    setQty(p.default ?? p.min ?? 1);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState("sending");
    setError("");
    try {
      const res = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          service: serviceKey,
          package: pkg.key,
          quantity: qty,
          addons,
          travel,
          event_date: date || null,
          source: "estimator",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Something went wrong");
      setState("sent");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
      setState("error");
    }
  }

  const step = (n: number, title: string, hint?: string) => (
    <div className="mb-6 flex items-baseline justify-between gap-4 border-b border-ink/15 pb-3">
      <h2 className="flex items-baseline gap-4 text-2xl font-medium tracking-[-0.025em] md:text-3xl">
        <span className="label text-mute-2">{String(n).padStart(2, "0")}</span>
        {title}
      </h2>
      {hint && <span className="label hidden text-mute-2 sm:inline">{hint}</span>}
    </div>
  );

  return (
    <div className="grid gap-12 lg:grid-cols-[1fr_400px] lg:gap-16">
      <div className="space-y-20">
        {/* 1. service */}
        <section>
          {step(1, "What are we shooting?")}
          <div className="grid grid-cols-2 gap-2 md:grid-cols-3">
            {pricing.services.map((s) => {
              const on = s.key === serviceKey;
              return (
                <button
                  key={s.key}
                  type="button"
                  onClick={() => pickService(s.key)}
                  className={`group relative aspect-[4/3.2] overflow-hidden text-left text-bone outline-offset-2 ${on ? "outline outline-2 outline-accent" : ""}`}
                  data-cursor=""
                >
                  <img
                    src={images[s.key]}
                    alt=""
                    className={`absolute inset-0 h-full w-full object-cover transition-all duration-700 ${on ? "scale-105" : "grayscale-[60%] group-hover:grayscale-0"}`}
                  />
                  <span className={`absolute inset-0 transition-colors ${on ? "bg-ink/35" : "bg-ink/55 group-hover:bg-ink/40"}`} />
                  <span className="absolute inset-x-0 bottom-0 p-3 md:p-4">
                    <span className="block text-lg font-medium leading-tight tracking-[-0.02em] md:text-xl">{s.label}</span>
                    <span className="label mt-1 block text-bone/75">from {fmt(startingAt(s))}</span>
                  </span>
                  {on && <span className="absolute right-3 top-3 grid h-6 w-6 place-items-center rounded-full bg-accent text-xs">✓</span>}
                </button>
              );
            })}
          </div>
          <p className="mt-4 text-sm text-mute-2">{service.blurb}</p>
        </section>

        {/* 2. package */}
        <section>
          {step(2, "Choose your coverage")}
          <div className="grid gap-2 md:grid-cols-2">
            {service.packages.map((p) => {
              const on = p.key === pkg.key;
              return (
                <button
                  key={p.key}
                  type="button"
                  onClick={() => pickPackage(p.key)}
                  className={`flex items-start justify-between gap-4 rounded-xl border p-5 text-left transition-colors ${
                    on ? "border-ink bg-ink text-bone" : "border-ink/15 bg-white/50 hover:border-ink/50"
                  }`}
                  data-cursor=""
                >
                  <span>
                    <span className="block text-lg font-medium tracking-[-0.015em]">{p.label}</span>
                    <span className={`mt-1 block text-sm ${on ? "text-bone/70" : "text-mute-2"}`}>{p.description}</span>
                  </span>
                  <span className="shrink-0 text-right">
                    <span className="block font-medium tabular-nums">{fmt(p.price)}</span>
                    {p.unit !== "flat" && <span className={`label ${on ? "text-bone/60" : "text-mute-2"}`}>per {unitLabel[p.unit]}</span>}
                  </span>
                </button>
              );
            })}
          </div>
          {pkg.unit !== "flat" && (
            <div className="mt-6 rounded-xl border border-ink/15 bg-white/50 p-5">
              <div className="mb-3 flex items-baseline justify-between">
                <span className="label text-mute-2">How many {unitLabel[pkg.unit]}s?</span>
                <span className="text-3xl font-medium tabular-nums tracking-[-0.03em]">{qty}</span>
              </div>
              <input
                type="range"
                min={pkg.min ?? 1}
                max={pkg.max ?? 50}
                value={qty}
                onChange={(e) => setQty(Number(e.target.value))}
                className="w-full accent-[#2f3dff]"
                aria-label={`Number of ${unitLabel[pkg.unit]}s`}
              />
              <div className="label mt-1 flex justify-between text-mute-2">
                <span>{pkg.min ?? 1}</span>
                <span>{pkg.max ?? 50}</span>
              </div>
            </div>
          )}
        </section>

        {/* 3. add-ons */}
        <section>
          {step(3, "Add-ons", "Optional")}
          <div className="divide-y divide-ink/10 rounded-xl border border-ink/15 bg-white/50">
            {service.addons.map((a) => {
              const n = addons[a.key] ?? 0;
              const on = n > 0;
              return (
                <div key={a.key} className="flex items-center justify-between gap-4 p-4">
                  <button
                    type="button"
                    onClick={() => setAddons((s) => ({ ...s, [a.key]: on ? 0 : 1 }))}
                    className="flex flex-1 items-center gap-4 text-left"
                    data-cursor=""
                  >
                    <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-md border text-xs transition-colors ${on ? "border-accent bg-accent text-white" : "border-ink/30"}`}>
                      {on ? "✓" : ""}
                    </span>
                    <span>
                      <span className="block font-medium">{a.label}</span>
                      {a.description && <span className="block text-sm text-mute-2">{a.description}</span>}
                    </span>
                  </button>
                  {on && a.unit !== "flat" && (
                    <div className="flex items-center gap-2">
                      <button type="button" onClick={() => setAddons((s) => ({ ...s, [a.key]: Math.max(0, n - 1) }))} className="h-7 w-7 rounded-full border border-ink/20">
                        −
                      </button>
                      <span className="w-6 text-center tabular-nums">{n}</span>
                      <button type="button" onClick={() => setAddons((s) => ({ ...s, [a.key]: Math.min(a.max ?? 20, n + 1) }))} className="h-7 w-7 rounded-full border border-ink/20">
                        +
                      </button>
                    </div>
                  )}
                  <span className="w-24 text-right tabular-nums text-mute-2">
                    {a.price === 0 ? "Included" : `+${fmt(a.price)}${a.unit === "hour" ? "/hr" : a.unit === "each" ? " ea" : ""}`}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        {/* 4. date & place */}
        <section>
          {step(4, "When & where")}
          <div className="grid gap-6 md:grid-cols-2">
            <DatePicker value={date} onChange={setDate} />
            <div className="space-y-5">
              <div>
                <p className="label mb-3 text-mute-2">Travel</p>
                <div className="space-y-2">
                  {pricing.travel.map((t) => (
                    <label
                      key={t.key}
                      className={`flex cursor-pointer items-center justify-between rounded-xl border p-4 transition-colors ${
                        travel === t.key ? "border-ink bg-white" : "border-ink/15 bg-white/50 hover:border-ink/40"
                      }`}
                    >
                      <span className="flex items-center gap-3">
                        <input type="radio" name="travel" checked={travel === t.key} onChange={() => setTravel(t.key)} className="accent-[#2f3dff]" />
                        {t.label}
                      </span>
                      <span className="text-sm tabular-nums text-mute-2">{t.price === null ? "Quoted" : t.price === 0 ? "Included" : `+${fmt(t.price)}`}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div>
                <label className="label mb-2 block text-mute-2" htmlFor="loc">
                  Venue / city
                </label>
                <input
                  id="loc"
                  value={form.location}
                  onChange={(e) => setForm({ ...form, location: e.target.value })}
                  placeholder="e.g. Nippert Stadium, Cincinnati"
                  className="w-full rounded-xl border border-ink/15 bg-white/70 px-4 py-3 outline-none focus:border-ink"
                />
              </div>
            </div>
          </div>
        </section>

        {/* 5. details */}
        <section id="send">
          {step(5, "Send me this estimate")}
          <AnimatePresence mode="wait">
            {state === "sent" ? (
              <motion.div
                key="sent"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, ease: EASE }}
                className="rounded-2xl bg-ink p-8 text-bone md:p-10"
              >
                <p className="label text-accent-2">Sent ✓</p>
                <h3 className="mt-4 text-3xl font-medium tracking-[-0.03em] md:text-4xl">
                  Check your inbox, {form.name.split(" ")[0]}. <span className="serif-i">Your estimate and brochure are on the way.</span>
                </h3>
                <p className="mt-4 max-w-[52ch] text-bone/70">
                  David reads every request personally and will reply within one business day. Ready to lock in your date now?
                </p>
                <a
                  href={honeybook}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="label mt-8 inline-flex rounded-full bg-bone px-6 py-4 text-ink transition-colors hover:bg-accent hover:text-white"
                >
                  Check availability & book →
                </a>
              </motion.div>
            ) : (
              <motion.form key="form" onSubmit={submit} className="grid gap-4 md:grid-cols-2" exit={{ opacity: 0 }}>
                <Field label="Name *" value={form.name} onChange={(v) => setForm({ ...form, name: v })} required autoComplete="name" />
                <Field label="Email *" type="email" value={form.email} onChange={(v) => setForm({ ...form, email: v })} required autoComplete="email" />
                <Field label="Phone" type="tel" value={form.phone} onChange={(v) => setForm({ ...form, phone: v })} autoComplete="tel" />
                <Field label="School / company / team" value={form.organization} onChange={(v) => setForm({ ...form, organization: v })} />
                <div className="md:col-span-2">
                  <label className="label mb-2 block text-mute-2">I am a…</label>
                  <div className="flex flex-wrap gap-2">
                    {Object.entries(audienceLabels).map(([k, v]) => (
                      <button
                        type="button"
                        key={k}
                        onClick={() => setForm({ ...form, audience: k })}
                        className={`rounded-full border px-4 py-2 text-sm transition-colors ${
                          form.audience === k ? "border-ink bg-ink text-bone" : "border-ink/20 hover:border-ink/50"
                        }`}
                      >
                        {v}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="md:col-span-2">
                  <label className="label mb-2 block text-mute-2" htmlFor="msg">
                    Anything else?
                  </label>
                  <textarea
                    id="msg"
                    rows={4}
                    value={form.message}
                    onChange={(e) => setForm({ ...form, message: e.target.value })}
                    placeholder="Timeline, number of teams, guest count, must-have shots…"
                    className="w-full rounded-xl border border-ink/15 bg-white/70 px-4 py-3 outline-none focus:border-ink"
                  />
                </div>
                <input
                  tabIndex={-1}
                  autoComplete="off"
                  value={form.website}
                  onChange={(e) => setForm({ ...form, website: e.target.value })}
                  className="absolute -left-[9999px] h-0 w-0 opacity-0"
                  aria-hidden
                  name="website"
                />
                {error && <p className="text-sm text-red-700 md:col-span-2">{error}</p>}
                <div className="flex flex-wrap items-center gap-4 md:col-span-2">
                  <button
                    type="submit"
                    disabled={state === "sending"}
                    className="label rounded-full bg-ink px-7 py-4 text-bone transition-colors hover:bg-accent disabled:opacity-50"
                    data-cursor=""
                  >
                    {state === "sending" ? "Sending…" : "Email me this estimate + brochure →"}
                  </button>
                  <span className="text-sm text-mute-2">No spam. Just your estimate and a reply from David.</span>
                </div>
              </motion.form>
            )}
          </AnimatePresence>
        </section>
      </div>

      {/* summary */}
      <aside className="lg:sticky lg:top-24 lg:self-start">
        <div className="overflow-hidden rounded-2xl bg-ink text-bone">
          <div className="relative h-36 overflow-hidden">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.img
                key={serviceKey}
                src={images[serviceKey]}
                alt=""
                className="absolute inset-0 h-full w-full object-cover"
                initial={{ opacity: 0, scale: 1.1 }}
                animate={{ opacity: 0.7, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.8, ease: EASE }}
              />
            </AnimatePresence>
            <div className="absolute inset-0 bg-gradient-to-t from-ink to-transparent" />
            <p className="label absolute bottom-4 left-5">Your estimate</p>
          </div>
          <div className="p-5 pt-2">
            <p className="text-5xl font-medium tracking-[-0.04em]">{estimate ? <RollingNumber value={estimate.total} format={fmt} /> : "—"}</p>
            {estimate && estimate.deposit > 0 && (
              <p className="mt-1 text-sm text-bone/60">
                {pricing.depositPercent}% deposit to reserve: <span className="tabular-nums text-bone">{fmt(estimate.deposit)}</span>
              </p>
            )}
            <ul className="mt-5 space-y-2 border-t border-bone/10 pt-4 text-sm">
              {estimate?.items.map((i) => (
                <li key={i.description} className="flex justify-between gap-4">
                  <span className="text-bone/75">{i.description}</span>
                  <span className="tabular-nums">{fmt(i.amount)}</span>
                </li>
              ))}
              {estimate?.customTravel && <li className="text-bone/60">Destination travel quoted separately</li>}
              {date && (
                <li className="flex justify-between gap-4 border-t border-bone/10 pt-2">
                  <span className="text-bone/75">Date</span>
                  <span>{new Date(date + "T12:00:00").toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric" })}</span>
                </li>
              )}
            </ul>
            <p className="mt-5 text-xs leading-relaxed text-bone/45">{pricing.disclaimer}</p>
            <div className="mt-5 grid gap-2">
              <a href="#send" className="label rounded-full bg-bone px-5 py-3.5 text-center text-ink transition-colors hover:bg-accent hover:text-white">
                Email me this estimate
              </a>
              <a
                href={honeybook}
                target="_blank"
                rel="noopener noreferrer"
                className="label rounded-full border border-bone/25 px-5 py-3.5 text-center transition-colors hover:border-bone"
              >
                Book on HoneyBook ↗
              </a>
            </div>
          </div>
        </div>
        <a href="/brochure.pdf" target="_blank" className="label link-u mt-4 inline-block text-mute-2">
          Download the full brochure (PDF) ↓
        </a>
      </aside>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  type = "text",
  required,
  autoComplete,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  required?: boolean;
  autoComplete?: string;
}) {
  return (
    <label className="block">
      <span className="label mb-2 block text-mute-2">{label}</span>
      <input
        type={type}
        value={value}
        required={required}
        autoComplete={autoComplete}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-xl border border-ink/15 bg-white/70 px-4 py-3 outline-none transition-colors focus:border-ink"
      />
    </label>
  );
}
