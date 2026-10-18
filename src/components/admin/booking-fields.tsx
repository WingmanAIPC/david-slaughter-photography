"use client";

import { useState } from "react";
import type { Pricing } from "@/lib/pricing";
import { audienceLabels } from "@/lib/format";

type Defaults = Partial<{
  name: string;
  email: string;
  phone: string | null;
  organization: string | null;
  audience: string | null;
  service: string | null;
  package: string | null;
  event_date: string | null;
  start_time: string | null;
  end_time: string | null;
  location: string | null;
  notes: string | null;
  message: string | null;
}>;

const L = ({ children }: { children: React.ReactNode }) => <span className="mb-1.5 block text-[12px] font-medium text-mute-2">{children}</span>;

export function BookingFields({ pricing, d = {}, withMessage, withNotes }: { pricing: Pricing; d?: Defaults; withMessage?: boolean; withNotes?: boolean }) {
  const [service, setService] = useState(d.service ?? "");
  const svc = pricing.services.find((s) => s.key === service);
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <label>
        <L>Name *</L>
        <input name="name" required defaultValue={d.name ?? ""} className="field" />
      </label>
      <label>
        <L>Email *</L>
        <input name="email" type="email" required defaultValue={d.email ?? ""} className="field" />
      </label>
      <label>
        <L>Phone</L>
        <input name="phone" defaultValue={d.phone ?? ""} className="field" />
      </label>
      <label>
        <L>School / company / team</L>
        <input name="organization" defaultValue={d.organization ?? ""} className="field" />
      </label>
      <label>
        <L>Client type</L>
        <select name="audience" defaultValue={d.audience ?? ""} className="field">
          <option value="">—</option>
          {Object.entries(audienceLabels).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
      </label>
      <label>
        <L>Service</L>
        <select name="service" value={service} onChange={(e) => setService(e.target.value)} className="field">
          <option value="">—</option>
          {pricing.services.map((s) => (
            <option key={s.key} value={s.key}>
              {s.label}
            </option>
          ))}
        </select>
      </label>
      <label>
        <L>Package</L>
        <select name="package" defaultValue={d.package ?? ""} key={service} className="field" disabled={!svc}>
          <option value="">—</option>
          {svc?.packages.map((p) => (
            <option key={p.key} value={p.key}>
              {p.label}
            </option>
          ))}
        </select>
      </label>
      <label>
        <L>Event date</L>
        <input name="event_date" type="date" defaultValue={d.event_date ?? ""} className="field" />
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label>
          <L>Start</L>
          <input name="start_time" type="time" defaultValue={d.start_time ?? ""} className="field" />
        </label>
        <label>
          <L>End</L>
          <input name="end_time" type="time" defaultValue={d.end_time ?? ""} className="field" />
        </label>
      </div>
      <label className="sm:col-span-2">
        <L>Location / venue</L>
        <input name="location" defaultValue={d.location ?? ""} className="field" />
      </label>
      {withMessage && (
        <label className="sm:col-span-2">
          <L>Message / details</L>
          <textarea name="message" rows={3} defaultValue={d.message ?? ""} className="field" />
        </label>
      )}
      {withNotes && (
        <label className="sm:col-span-2">
          <L>Private notes (only you see these)</L>
          <textarea name="notes" rows={4} defaultValue={d.notes ?? ""} className="field" placeholder="Shot list, contacts on the day, parking…" />
        </label>
      )}
    </div>
  );
}
