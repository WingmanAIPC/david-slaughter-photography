"use client";

import { useEffect, useMemo, useState } from "react";

const DOW = ["S", "M", "T", "W", "T", "F", "S"];

function iso(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Month calendar that greys out dates David is already booked or blocked. */
export function DatePicker({ value, onChange, tone = "light" }: { value: string; onChange: (v: string) => void; tone?: "light" | "dark" }) {
  const today = useMemo(() => iso(new Date()), []);
  const [month, setMonth] = useState(() => {
    const d = value ? new Date(value + "T12:00:00") : new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const [unavailable, setUnavailable] = useState<Set<string>>(new Set());

  useEffect(() => {
    fetch("/api/availability")
      .then((r) => r.json())
      .then((d) => setUnavailable(new Set(d.unavailable ?? [])))
      .catch(() => {});
  }, []);

  const days = useMemo(() => {
    const first = new Date(month);
    const start = new Date(first);
    start.setDate(1 - first.getDay());
    return Array.from({ length: 42 }, (_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      return d;
    });
  }, [month]);

  const dark = tone === "dark";
  const label = month.toLocaleDateString("en-US", { month: "long", year: "numeric" });
  const canPrev = month > new Date(new Date().getFullYear(), new Date().getMonth(), 1);

  return (
    <div className={`select-none rounded-xl border p-4 ${dark ? "border-bone/15" : "border-ink/15 bg-white/60"}`}>
      <div className="mb-3 flex items-center justify-between">
        <button
          type="button"
          disabled={!canPrev}
          onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}
          className="h-8 w-8 rounded-full text-lg disabled:opacity-20 hover:bg-ink/5"
          aria-label="Previous month"
        >
          ‹
        </button>
        <span className="label">{label}</span>
        <button
          type="button"
          onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}
          className="h-8 w-8 rounded-full text-lg hover:bg-ink/5"
          aria-label="Next month"
        >
          ›
        </button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center">
        {DOW.map((d, i) => (
          <span key={i} className="label py-1 !text-[10px] text-mute">
            {d}
          </span>
        ))}
        {days.map((d) => {
          const key = iso(d);
          const out = d.getMonth() !== month.getMonth();
          const past = key < today;
          const taken = unavailable.has(key);
          const selected = key === value;
          const disabled = past || taken;
          return (
            <button
              type="button"
              key={key}
              disabled={disabled}
              onClick={() => onChange(selected ? "" : key)}
              title={taken ? "Already booked" : undefined}
              className={`relative aspect-square rounded-full text-sm tabular-nums transition-colors ${
                selected
                  ? "bg-accent text-white"
                  : disabled
                    ? `cursor-not-allowed ${taken ? "line-through" : ""} opacity-25`
                    : dark
                      ? "hover:bg-bone/10"
                      : "hover:bg-ink/10"
              } ${out ? "opacity-30" : ""}`}
            >
              {d.getDate()}
              {taken && !past && <span className="absolute bottom-1 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-current" />}
            </button>
          );
        })}
      </div>
      <p className="mt-3 text-xs text-mute">Struck-through dates are already booked.</p>
    </div>
  );
}
