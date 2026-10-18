import "server-only";
import { all, run } from "./db";
import { sendTemplate } from "./email";
import { addDaysISO, todayISO } from "./format";
import { getBusiness, getTemplate, wasSent, type Booking, type Invoice, type Payment } from "./repo";

export async function onInquiry(booking: Booking) {
  const business = await getBusiness();
  const results = await Promise.allSettled([
    sendTemplate("inquiry_autoreply", { booking }),
    sendTemplate("inquiry_admin_alert", { booking, to: process.env.ADMIN_NOTIFY_EMAIL || business.email }),
  ]);
  return results.map((r) => (r.status === "fulfilled" ? r.value : { status: "failed" }));
}

export async function onBookingStatus(booking: Booking, previous: string) {
  if (booking.status === "booked" && previous !== "booked" && !(await wasSent("booking_confirmed", { bookingId: booking.id }))) {
    return sendTemplate("booking_confirmed", { booking });
  }
}

export async function onInvoiceSent(invoice: Invoice) {
  return sendTemplate("invoice_sent", { invoice, force: true });
}

export async function onPayment(invoice: Invoice, payment: Payment) {
  return sendTemplate("payment_receipt", { invoice, payment });
}

/** Time-based automations. Safe to run repeatedly — every send is de-duplicated. */
export async function runScheduledAutomations() {
  const today = todayISO();
  const summary = { followups: 0, reminders: 0, thankYous: 0, invoiceReminders: 0 };

  const followup = await getTemplate("inquiry_followup");
  if (followup?.enabled) {
    const cutoff = new Date(Date.now() - followup.delay_days * 864e5).toISOString();
    const due = await all<Booking>(
      "SELECT * FROM bookings WHERE status IN ('new','quoted') AND followups_sent = 0 AND created_at <= ?",
      [cutoff]
    );
    for (const b of due) {
      if (b.event_date && b.event_date < today) continue;
      await sendTemplate("inquiry_followup", { booking: b });
      await run("UPDATE bookings SET followups_sent = followups_sent + 1 WHERE id = ?", [b.id]);
      summary.followups++;
    }
  }

  const reminder = await getTemplate("event_reminder");
  if (reminder?.enabled) {
    const upcoming = await all<Booking>("SELECT * FROM bookings WHERE status = 'booked' AND event_date >= ? AND event_date <= ?", [
      today,
      addDaysISO(today, reminder.delay_days),
    ]);
    for (const b of upcoming) {
      if (await wasSent("event_reminder", { bookingId: b.id })) continue;
      await sendTemplate("event_reminder", { booking: b });
      summary.reminders++;
    }
  }

  const thanks = await getTemplate("thank_you");
  if (thanks?.enabled) {
    const past = await all<Booking>(
      "SELECT * FROM bookings WHERE status IN ('booked','completed') AND event_date >= ? AND event_date <= ?",
      [addDaysISO(today, -7), addDaysISO(today, -thanks.delay_days)]
    );
    for (const b of past) {
      if (await wasSent("thank_you", { bookingId: b.id })) continue;
      await sendTemplate("thank_you", { booking: b });
      summary.thankYous++;
    }
  }

  const invReminder = await getTemplate("invoice_reminder");
  if (invReminder?.enabled) {
    const open = await all<Invoice>(
      "SELECT * FROM invoices WHERE kind = 'invoice' AND status IN ('sent','partial') AND due_date IS NOT NULL AND reminders_sent < 2"
    );
    for (const inv of open) {
      const soon = inv.reminders_sent === 0 && inv.due_date! <= addDaysISO(today, invReminder.delay_days);
      const overdue = inv.reminders_sent === 1 && inv.due_date! < today;
      if (!soon && !overdue) continue;
      await sendTemplate("invoice_reminder", { invoice: inv });
      await run("UPDATE invoices SET reminders_sent = reminders_sent + 1 WHERE id = ?", [inv.id]);
      summary.invoiceReminders++;
    }
  }

  return summary;
}
