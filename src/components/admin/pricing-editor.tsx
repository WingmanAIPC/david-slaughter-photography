"use client";

import { useState, useTransition } from "react";
import type { Addon, Package, Pricing, Service } from "@/lib/pricing";
import { money, startingAt } from "@/lib/pricing";

const dollars = (c: number) => (c / 100).toString();
const cents = (v: string) => Math.round((Number(v) || 0) * 100);
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") || `item-${Date.now()}`;

export function PricingEditor({ initial, save }: { initial: Pricing; save: (json: string) => Promise<{ ok: boolean }> }) {
  const [p, setP] = useState<Pricing>(initial);
  const [open, setOpen] = useState<string | undefined>(initial.services[0]?.key);
  const [pending, start] = useTransition();
  const [saved, setSaved] = useState(false);

  const setService = (key: string, patch: Partial<Service>) => {
    setSaved(false);
    setP((x) => ({ ...x, services: x.services.map((s) => (s.key === key ? { ...s, ...patch } : s)) }));
  };
  const setPkg = (svc: Service, i: number, patch: Partial<Package>) => setService(svc.key, { packages: svc.packages.map((x, n) => (n === i ? { ...x, ...patch } : x)) });
  const setAddon = (svc: Service, i: number, patch: Partial<Addon>) => setService(svc.key, { addons: svc.addons.map((x, n) => (n === i ? { ...x, ...patch } : x)) });

  return (
    <div className="space-y-6">
      <div className="sticky top-0 z-10 -mx-1 flex items-center justify-between gap-3 bg-paper/90 px-1 py-2 backdrop-blur">
        <p className="text-sm text-mute-2">Changes update the brochure PDF and the invoice line-item picker. Prices aren’t shown on the public site.</p>
        <button
          className="btn btn-dark"
          disabled={pending}
          onClick={() =>
            start(async () => {
              await save(JSON.stringify(p));
              setSaved(true);
            })
          }
        >
          {pending ? "Saving…" : saved ? "Saved ✓" : "Save pricing"}
        </button>
      </div>

      <section className="grid gap-4 rounded-2xl border border-[#e2ded6] bg-white p-5 md:grid-cols-3">
        <label>
          <span className="mb-1.5 block text-[12px] font-medium text-mute-2">Deposit to reserve (%)</span>
          <input type="number" min={0} max={100} value={p.depositPercent} onChange={(e) => setP({ ...p, depositPercent: Number(e.target.value) })} className="field" />
        </label>
        <label>
          <span className="mb-1.5 block text-[12px] font-medium text-mute-2">Sales tax (%)</span>
          <input type="number" min={0} step="0.01" value={p.taxRate} onChange={(e) => setP({ ...p, taxRate: Number(e.target.value) })} className="field" />
        </label>
        <div>
          <span className="mb-1.5 block text-[12px] font-medium text-mute-2">Travel zones</span>
          <div className="space-y-1.5">
            {p.travel.map((t, i) => (
              <div key={t.key} className="flex gap-2">
                <input
                  value={t.label}
                  onChange={(e) => setP({ ...p, travel: p.travel.map((x, n) => (n === i ? { ...x, label: e.target.value } : x)) })}
                  className="field !py-1.5 text-[13px]"
                />
                <input
                  placeholder="quote"
                  value={t.price === null ? "" : dollars(t.price)}
                  onChange={(e) => setP({ ...p, travel: p.travel.map((x, n) => (n === i ? { ...x, price: e.target.value === "" ? null : cents(e.target.value) } : x)) })}
                  className="field !w-24 !py-1.5 text-right text-[13px]"
                />
              </div>
            ))}
          </div>
        </div>
        <label className="md:col-span-3">
          <span className="mb-1.5 block text-[12px] font-medium text-mute-2">Disclaimer shown under estimates</span>
          <textarea rows={2} value={p.disclaimer} onChange={(e) => setP({ ...p, disclaimer: e.target.value })} className="field" />
        </label>
      </section>

      {p.services.map((svc) => (
        <section key={svc.key} className="overflow-hidden rounded-2xl border border-[#e2ded6] bg-white">
          <button className="flex w-full items-center justify-between px-5 py-4 text-left" onClick={() => setOpen(open === svc.key ? undefined : svc.key)}>
            <span>
              <span className="text-lg font-medium">{svc.label}</span>
              <span className="ml-3 text-sm text-mute-2">
                {svc.packages.length} packages · {svc.addons.length} add-ons · from {money(startingAt(svc))}
              </span>
            </span>
            <span className="text-mute-2">{open === svc.key ? "−" : "+"}</span>
          </button>
          {open === svc.key && (
            <div className="space-y-6 border-t border-[#eeebe5] px-5 py-5">
              <div className="grid gap-3 md:grid-cols-2">
                <label>
                  <span className="mb-1.5 block text-[12px] font-medium text-mute-2">Service name</span>
                  <input value={svc.label} onChange={(e) => setService(svc.key, { label: e.target.value })} className="field" />
                </label>
                <label>
                  <span className="mb-1.5 block text-[12px] font-medium text-mute-2">Short description</span>
                  <input value={svc.blurb} onChange={(e) => setService(svc.key, { blurb: e.target.value })} className="field" />
                </label>
              </div>

              <div>
                <p className="mb-2 text-[12px] font-semibold uppercase tracking-[0.06em] text-mute-2">Packages</p>
                <div className="space-y-2">
                  {svc.packages.map((pk, i) => (
                    <div key={i} className="grid gap-2 rounded-xl bg-paper/60 p-3 md:grid-cols-[1fr_1.6fr_110px_110px_150px_32px]">
                      <input value={pk.label} onChange={(e) => setPkg(svc, i, { label: e.target.value })} className="field" placeholder="Name" />
                      <input value={pk.description} onChange={(e) => setPkg(svc, i, { description: e.target.value })} className="field" placeholder="What’s included" />
                      <input type="number" min={0} step="1" value={dollars(pk.price)} onChange={(e) => setPkg(svc, i, { price: cents(e.target.value) })} className="field text-right" title="Price ($)" />
                      <select value={pk.unit} onChange={(e) => setPkg(svc, i, { unit: e.target.value as Package["unit"] })} className="field">
                        <option value="flat">flat</option>
                        <option value="hour">per hour</option>
                        <option value="game">per game/night</option>
                        <option value="person">per person</option>
                      </select>
                      {pk.unit !== "flat" ? (
                        <div className="flex items-center gap-1 text-[12px] text-mute-2">
                          <input type="number" value={pk.min ?? 1} onChange={(e) => setPkg(svc, i, { min: Number(e.target.value) })} className="field !px-2 text-right" title="Min" />–
                          <input type="number" value={pk.max ?? 50} onChange={(e) => setPkg(svc, i, { max: Number(e.target.value) })} className="field !px-2 text-right" title="Max" />
                        </div>
                      ) : (
                        <span />
                      )}
                      <button
                        className="text-mute-2 hover:text-red-700 disabled:opacity-20"
                        disabled={svc.packages.length === 1}
                        onClick={() => setService(svc.key, { packages: svc.packages.filter((_, n) => n !== i) })}
                        aria-label="Remove package"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
                <button
                  className="btn btn-ghost mt-2"
                  onClick={() => setService(svc.key, { packages: [...svc.packages, { key: slug("package-" + Date.now()), label: "New package", description: "", price: 0, unit: "flat" }] })}
                >
                  + Package
                </button>
              </div>

              <div>
                <p className="mb-2 text-[12px] font-semibold uppercase tracking-[0.06em] text-mute-2">Add-ons</p>
                <div className="space-y-2">
                  {svc.addons.map((a, i) => (
                    <div key={i} className="grid gap-2 rounded-xl bg-paper/60 p-3 md:grid-cols-[1fr_1.6fr_110px_130px_32px]">
                      <input value={a.label} onChange={(e) => setAddon(svc, i, { label: e.target.value })} className="field" />
                      <input value={a.description ?? ""} onChange={(e) => setAddon(svc, i, { description: e.target.value })} className="field" placeholder="Optional detail" />
                      <input type="number" min={0} value={dollars(a.price)} onChange={(e) => setAddon(svc, i, { price: cents(e.target.value) })} className="field text-right" />
                      <select value={a.unit} onChange={(e) => setAddon(svc, i, { unit: e.target.value as Addon["unit"] })} className="field">
                        <option value="flat">flat</option>
                        <option value="each">each</option>
                        <option value="hour">per hour</option>
                      </select>
                      <button className="text-mute-2 hover:text-red-700" onClick={() => setService(svc.key, { addons: svc.addons.filter((_, n) => n !== i) })} aria-label="Remove add-on">
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
                <button
                  className="btn btn-ghost mt-2"
                  onClick={() => setService(svc.key, { addons: [...svc.addons, { key: slug("addon-" + Date.now()), label: "New add-on", price: 0, unit: "flat" }] })}
                >
                  + Add-on
                </button>
              </div>
            </div>
          )}
        </section>
      ))}
    </div>
  );
}
