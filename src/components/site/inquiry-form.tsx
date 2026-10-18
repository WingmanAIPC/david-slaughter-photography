"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { DatePicker } from "./date-picker";
import { EASE } from "./motion";
import { audienceLabels } from "@/lib/format";

export function InquiryForm({ services, honeybook }: { services: { key: string; label: string }[]; honeybook: string }) {
  const [f, setF] = useState({ name: "", email: "", phone: "", organization: "", audience: "", service: "", location: "", message: "", website: "" });
  const [date, setDate] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState("sending");
    try {
      const res = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...f, service: f.service || null, event_date: date || null, source: "form" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Something went wrong");
      setState("sent");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
      setState("error");
    }
  }

  const input = "w-full rounded-xl border border-ink/15 bg-white/70 px-4 py-3 outline-none transition-colors focus:border-ink";

  return (
    <AnimatePresence mode="wait">
      {state === "sent" ? (
        <motion.div key="ok" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease: EASE }} className="rounded-2xl bg-ink p-8 text-bone md:p-12">
          <p className="label text-accent-2">Received ✓</p>
          <h3 className="mt-4 text-4xl font-medium tracking-[-0.03em]">
            Thanks, {f.name.split(" ")[0]}. <span className="serif-i">Talk soon.</span>
          </h3>
          <p className="mt-4 max-w-[50ch] text-bone/70">
            A confirmation and David’s brochure are in your inbox. You’ll get a personal reply within one business day.
          </p>
          <a href={honeybook} target="_blank" rel="noopener noreferrer" className="label mt-8 inline-flex rounded-full bg-bone px-6 py-4 text-ink hover:bg-accent hover:text-white">
            Ready now? Book on HoneyBook →
          </a>
        </motion.div>
      ) : (
        <motion.form key="form" onSubmit={submit} exit={{ opacity: 0 }} className="grid gap-8 md:grid-cols-[1fr_340px]">
          <div className="grid content-start gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="label mb-2 block text-mute-2">Name *</span>
              <input required className={input} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} autoComplete="name" />
            </label>
            <label className="block">
              <span className="label mb-2 block text-mute-2">Email *</span>
              <input required type="email" className={input} value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} autoComplete="email" />
            </label>
            <label className="block">
              <span className="label mb-2 block text-mute-2">Phone</span>
              <input type="tel" className={input} value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} autoComplete="tel" />
            </label>
            <label className="block">
              <span className="label mb-2 block text-mute-2">School / company / team</span>
              <input className={input} value={f.organization} onChange={(e) => setF({ ...f, organization: e.target.value })} />
            </label>
            <label className="block">
              <span className="label mb-2 block text-mute-2">What do you need?</span>
              <select className={input} value={f.service} onChange={(e) => setF({ ...f, service: e.target.value })}>
                <option value="">Choose…</option>
                {services.map((s) => (
                  <option key={s.key} value={s.key}>
                    {s.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="label mb-2 block text-mute-2">I am a…</span>
              <select className={input} value={f.audience} onChange={(e) => setF({ ...f, audience: e.target.value })}>
                <option value="">Choose…</option>
                {Object.entries(audienceLabels).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </label>
            <label className="block sm:col-span-2">
              <span className="label mb-2 block text-mute-2">Venue / city</span>
              <input className={input} value={f.location} onChange={(e) => setF({ ...f, location: e.target.value })} />
            </label>
            <label className="block sm:col-span-2">
              <span className="label mb-2 block text-mute-2">Tell me about it</span>
              <textarea rows={5} className={input} value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} />
            </label>
            <input tabIndex={-1} aria-hidden autoComplete="off" name="website" value={f.website} onChange={(e) => setF({ ...f, website: e.target.value })} className="absolute -left-[9999px] h-0 w-0 opacity-0" />
            {error && <p className="text-sm text-red-700 sm:col-span-2">{error}</p>}
            <div className="sm:col-span-2">
              <button type="submit" disabled={state === "sending"} className="label rounded-full bg-ink px-7 py-4 text-bone transition-colors hover:bg-accent disabled:opacity-50" data-cursor="">
                {state === "sending" ? "Sending…" : "Send inquiry →"}
              </button>
            </div>
          </div>
          <div>
            <span className="label mb-2 block text-mute-2">Date (if you have one)</span>
            <DatePicker value={date} onChange={setDate} />
          </div>
        </motion.form>
      )}
    </AnimatePresence>
  );
}
