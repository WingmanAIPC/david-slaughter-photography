"use client";

import { useMemo, useState } from "react";
import { money, type Pricing } from "@/lib/pricing";

type Item = { description: string; quantity: number; unitPrice: number };

export type InvoiceDraft = {
  kind: "invoice" | "quote";
  booking_id: string | null;
  client_name: string;
  client_email: string;
  client_org: string | null;
  issue_date: string;
  due_date: string | null;
  items: Item[];
  tax_rate: number;
  discount: number; // cents
  deposit_percent: number;
  notes: string | null;
};

const L = ({ children }: { children: React.ReactNode }) => <span className="mb-1.5 block text-[12px] font-medium text-mute-2">{children}</span>;

export function InvoiceEditor({
  draft,
  pricing,
  action,
  locked,
}: {
  draft: InvoiceDraft;
  pricing: Pricing;
  action: (form: FormData) => void | Promise<void>;
  locked?: boolean;
}) {
  const [items, setItems] = useState<Item[]>(draft.items.length ? draft.items : [{ description: "", quantity: 1, unitPrice: 0 }]);
  const [tax, setTax] = useState(draft.tax_rate);
  const [discount, setDiscount] = useState(draft.discount / 100);
  const [deposit, setDeposit] = useState(draft.deposit_percent);
  const [kind, setKind] = useState(draft.kind);

  const totals = useMemo(() => {
    const subtotal = items.reduce((s, i) => s + Math.round((Number(i.quantity) || 0) * (Number(i.unitPrice) || 0)), 0);
    const taxable = Math.max(0, subtotal - Math.round(discount * 100));
    const t = Math.round((taxable * tax) / 100);
    return { subtotal, tax: t, total: taxable + t };
  }, [items, tax, discount]);

  const update = (n: number, patch: Partial<Item>) => setItems((xs) => xs.map((x, i) => (i === n ? { ...x, ...patch } : x)));

  const catalog = pricing.services.flatMap((s) => [
    ...s.packages.map((p) => ({ label: `${s.label} — ${p.label}`, price: p.price })),
    ...s.addons.map((a) => ({ label: `${s.label} add-on — ${a.label}`, price: a.price })),
  ]);

  return (
    <form action={action} className="space-y-6">
      <input type="hidden" name="items" value={JSON.stringify(items)} />
      <input type="hidden" name="booking_id" value={draft.booking_id ?? ""} />
      <input type="hidden" name="kind" value={kind} />

      <div className="rounded-2xl border border-[#e2ded6] bg-white p-5 md:p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex rounded-full border border-[#e2ded6] p-1 text-[13px]">
            {(["invoice", "quote"] as const).map((k) => (
              <button
                type="button"
                key={k}
                onClick={() => setKind(k)}
                disabled={locked}
                className={`rounded-full px-4 py-1.5 capitalize ${kind === k ? "bg-ink text-white" : "text-mute-2"}`}
              >
                {k}
              </button>
            ))}
          </div>
          {locked && <span className="text-[13px] text-amber-700">Payments recorded — line items are locked.</span>}
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <label>
            <L>Client name *</L>
            <input name="client_name" required defaultValue={draft.client_name} className="field" />
          </label>
          <label>
            <L>Client email *</L>
            <input name="client_email" type="email" required defaultValue={draft.client_email} className="field" />
          </label>
          <label>
            <L>Organization</L>
            <input name="client_org" defaultValue={draft.client_org ?? ""} className="field" />
          </label>
          <label>
            <L>Issue date</L>
            <input name="issue_date" type="date" defaultValue={draft.issue_date} className="field" />
          </label>
          <label>
            <L>{kind === "quote" ? "Valid until" : "Due date"}</L>
            <input name="due_date" type="date" defaultValue={draft.due_date ?? ""} className="field" />
          </label>
          <label>
            <L>Deposit to reserve (%)</L>
            <input
              name="deposit_percent"
              type="number"
              min={0}
              max={100}
              value={deposit}
              onChange={(e) => setDeposit(Number(e.target.value))}
              className="field"
            />
          </label>
        </div>
      </div>

      <div className="rounded-2xl border border-[#e2ded6] bg-white p-5 md:p-6">
        <div className="mb-3 hidden grid-cols-[1fr_80px_120px_110px_32px] gap-2 text-[12px] font-semibold uppercase tracking-[0.06em] text-mute-2 md:grid">
          <span>Description</span>
          <span className="text-right">Qty</span>
          <span className="text-right">Rate ($)</span>
          <span className="text-right">Amount</span>
          <span />
        </div>
        <div className="space-y-2">
          {items.map((it, n) => (
            <div key={n} className="grid grid-cols-[1fr_70px_100px] gap-2 md:grid-cols-[1fr_80px_120px_110px_32px] md:items-center">
              <input
                value={it.description}
                onChange={(e) => update(n, { description: e.target.value })}
                placeholder="Description"
                list="catalog"
                disabled={locked}
                className="field col-span-3 md:col-span-1"
                onBlur={(e) => {
                  const match = catalog.find((c) => c.label === e.target.value);
                  if (match && !it.unitPrice) update(n, { unitPrice: match.price });
                }}
              />
              <input
                type="number"
                min={0}
                step="any"
                value={it.quantity}
                disabled={locked}
                onChange={(e) => update(n, { quantity: Number(e.target.value) })}
                className="field text-right"
              />
              <input
                type="number"
                min={0}
                step="0.01"
                value={it.unitPrice / 100}
                disabled={locked}
                onChange={(e) => update(n, { unitPrice: Math.round(Number(e.target.value) * 100) })}
                className="field text-right"
              />
              <span className="self-center text-right tabular-nums">{money(Math.round(it.quantity * it.unitPrice), { cents: true })}</span>
              <button
                type="button"
                disabled={locked || items.length === 1}
                onClick={() => setItems((xs) => xs.filter((_, i) => i !== n))}
                className="hidden h-8 w-8 rounded-full text-mute-2 hover:bg-paper hover:text-red-700 disabled:opacity-20 md:block"
                aria-label="Remove line"
              >
                ✕
              </button>
            </div>
          ))}
        </div>
        <datalist id="catalog">
          {catalog.map((c) => (
            <option key={c.label} value={c.label} />
          ))}
        </datalist>
        {!locked && (
          <button type="button" onClick={() => setItems((xs) => [...xs, { description: "", quantity: 1, unitPrice: 0 }])} className="btn btn-ghost mt-3">
            + Add line
          </button>
        )}

        <div className="mt-6 grid gap-6 border-t border-[#eeebe5] pt-6 md:grid-cols-[1fr_300px]">
          <label>
            <L>Notes to client</L>
            <textarea name="notes" rows={4} defaultValue={draft.notes ?? ""} className="field" placeholder="Event details, what’s included, payment instructions…" />
          </label>
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-mute-2">Subtotal</dt>
              <dd className="tabular-nums">{money(totals.subtotal, { cents: true })}</dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-mute-2">Discount ($)</dt>
              <dd>
                <input name="discount" type="number" min={0} step="0.01" value={discount} onChange={(e) => setDiscount(Number(e.target.value))} className="field !w-28 !py-1.5 text-right" />
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-mute-2">Tax rate (%)</dt>
              <dd>
                <input name="tax_rate" type="number" min={0} step="0.01" value={tax} onChange={(e) => setTax(Number(e.target.value))} className="field !w-28 !py-1.5 text-right" />
              </dd>
            </div>
            <div className="flex justify-between border-t border-ink pt-3 text-base font-medium">
              <dt>Total</dt>
              <dd className="tabular-nums">{money(totals.total, { cents: true })}</dd>
            </div>
            {deposit > 0 && (
              <div className="flex justify-between text-mute-2">
                <dt>Deposit ({deposit}%)</dt>
                <dd className="tabular-nums">{money(Math.round((totals.total * deposit) / 100), { cents: true })}</dd>
              </div>
            )}
          </dl>
        </div>
      </div>

      <div className="flex flex-wrap justify-end gap-2">
        <button name="intent" value="save" className="btn btn-ghost">
          Save {kind}
        </button>
        <button name="intent" value="send" className="btn btn-dark">
          Save & email to client →
        </button>
      </div>
    </form>
  );
}
