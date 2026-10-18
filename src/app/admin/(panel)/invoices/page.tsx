import Link from "next/link";
import { Badge, Card, Empty, PageHeader, Stat, Tabs } from "@/components/admin/ui";
import { INVOICE_STATUSES, amountDue, listInvoices } from "@/lib/repo";
import { money } from "@/lib/pricing";
import { fmtDate, todayISO } from "@/lib/format";

export const metadata = { title: "Invoices" };

export default async function InvoicesPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status = "all" } = await searchParams;
  const [rows, everything] = await Promise.all([listInvoices(status), listInvoices()]);
  const count = (s: string) => everything.filter((i) => i.status === s).length;
  const open = everything.filter((i) => i.kind === "invoice" && ["sent", "partial"].includes(i.status));
  const overdue = open.filter((i) => i.due_date && i.due_date < todayISO());
  const collected = everything.reduce((s, i) => s + i.amount_paid, 0);

  return (
    <>
      <PageHeader
        title="Invoices & quotes"
        sub="Every invoice has a private link where clients can view, download a PDF and pay."
        actions={
          <Link href="/admin/invoices/new" className="btn btn-dark">
            + New invoice
          </Link>
        }
      />
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Outstanding" value={money(open.reduce((s, i) => s + amountDue(i), 0))} hint={`${open.length} open`} />
        <Stat label="Overdue" value={overdue.length} hint={money(overdue.reduce((s, i) => s + amountDue(i), 0))} />
        <Stat label="Collected" value={money(collected)} hint="all time" />
        <Stat label="Drafts" value={count("draft")} hint="not yet sent" />
      </div>
      <Tabs
        active={status}
        items={[
          { key: "all", label: "All", href: "/admin/invoices", count: everything.length },
          ...INVOICE_STATUSES.map((s) => ({ key: s, label: s, href: `/admin/invoices?status=${s}`, count: count(s) })),
        ]}
      />
      <Card className="!p-0">
        {rows.length === 0 ? (
          <div className="p-6">
            <Empty>
              No invoices here yet. Create one from a booking, or <Link href="/admin/invoices/new" className="underline">start from scratch</Link>.
            </Empty>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-sm">
              <thead>
                <tr className="border-b border-[#eeebe5] text-left text-[12px] uppercase tracking-[0.06em] text-mute-2">
                  <th className="px-5 py-3 font-semibold">Number</th>
                  <th className="px-3 py-3 font-semibold">Client</th>
                  <th className="px-3 py-3 font-semibold">Due</th>
                  <th className="px-3 py-3 text-right font-semibold">Total</th>
                  <th className="px-3 py-3 text-right font-semibold">Balance</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((i) => {
                  const late = i.kind === "invoice" && ["sent", "partial"].includes(i.status) && i.due_date && i.due_date < todayISO();
                  return (
                    <tr key={i.id} className="border-b border-[#f1eee9] last:border-0 hover:bg-paper/50">
                      <td className="px-5 py-3">
                        <Link href={`/admin/invoices/${i.id}`} className="font-medium hover:underline">
                          {i.number}
                        </Link>
                        {i.kind === "quote" && <span className="ml-2 text-[11px] uppercase tracking-wider text-mute-2">quote</span>}
                      </td>
                      <td className="px-3 py-3">
                        {i.client_name}
                        {i.client_org && <span className="block text-[13px] text-mute-2">{i.client_org}</span>}
                      </td>
                      <td className={`px-3 py-3 tabular-nums ${late ? "font-medium text-red-700" : ""}`}>
                        {i.due_date ? fmtDate(i.due_date, "MMM d, yyyy") : "—"}
                        {late && " · overdue"}
                      </td>
                      <td className="px-3 py-3 text-right tabular-nums">{money(i.total, { cents: true })}</td>
                      <td className="px-3 py-3 text-right tabular-nums">{i.kind === "quote" ? "—" : money(amountDue(i), { cents: true })}</td>
                      <td className="px-5 py-3">
                        <Badge status={i.status} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  );
}
