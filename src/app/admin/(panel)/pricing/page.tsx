import { PageHeader } from "@/components/admin/ui";
import { PricingEditor } from "@/components/admin/pricing-editor";
import { getPricing } from "@/lib/repo";
import { savePricingAction } from "../../actions";

export const metadata = { title: "Pricing" };

export default async function PricingPage() {
  const pricing = await getPricing();
  return (
    <>
      <PageHeader
        title="Pricing"
        sub={
          <>
            The packages behind your quotes, invoices and <a href="/brochure.pdf" target="_blank" className="underline">brochure</a>.
          </>
        }
      />
      <PricingEditor initial={pricing} save={savePricingAction} />
    </>
  );
}
