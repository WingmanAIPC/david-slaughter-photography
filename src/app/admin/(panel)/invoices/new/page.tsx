import Link from "next/link";
import { PageHeader } from "@/components/admin/ui";
import { InvoiceEditor } from "@/components/admin/invoice-editor";
import { getBusiness, getPricing } from "@/lib/repo";
import { addDaysISO, todayISO } from "@/lib/format";
import { saveInvoiceAction } from "../../../actions";

export const metadata = { title: "New invoice" };

export default async function NewInvoice() {
  const [pricing, business] = await Promise.all([getPricing(), getBusiness()]);
  return (
    <>
      <div className="mb-3 text-sm">
        <Link href="/admin/invoices" className="text-mute-2 hover:text-ink">
          ← Invoices
        </Link>
      </div>
      <PageHeader title="New invoice" sub="Start typing a line item to pick from your packages and add-ons." />
      <InvoiceEditor
        pricing={pricing}
        action={saveInvoiceAction.bind(null, null)}
        draft={{
          kind: "invoice",
          booking_id: null,
          client_name: "",
          client_email: "",
          client_org: null,
          issue_date: todayISO(),
          due_date: addDaysISO(todayISO(), business.paymentTermsDays),
          items: [],
          tax_rate: pricing.taxRate,
          discount: 0,
          deposit_percent: pricing.depositPercent,
          notes: null,
        }}
      />
    </>
  );
}
