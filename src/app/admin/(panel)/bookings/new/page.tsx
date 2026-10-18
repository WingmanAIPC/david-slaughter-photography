import Link from "next/link";
import { Card, PageHeader } from "@/components/admin/ui";
import { BookingFields } from "@/components/admin/booking-fields";
import { BOOKING_STATUSES, getPricing } from "@/lib/repo";
import { createBookingAction } from "../../../actions";

export const metadata = { title: "Add booking" };

export default async function NewBooking() {
  const pricing = await getPricing();
  return (
    <>
      <PageHeader title="Add booking" sub="For inquiries that came in by phone, text, DM or HoneyBook." actions={<Link href="/admin/bookings" className="btn btn-ghost">Cancel</Link>} />
      <form action={createBookingAction} className="max-w-3xl space-y-6">
        <Card>
          <BookingFields pricing={pricing} withMessage />
        </Card>
        <Card>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <label className="flex items-center gap-3 text-sm">
              Status
              <select name="status" defaultValue="new" className="field !w-auto">
                {BOOKING_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="send_autoreply" className="accent-[#2f3dff]" /> Email them the brochure + estimate now
            </label>
            <button className="btn btn-dark">Create booking</button>
          </div>
        </Card>
      </form>
    </>
  );
}
