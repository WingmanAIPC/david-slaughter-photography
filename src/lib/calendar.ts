import "server-only";
import { createHmac } from "node:crypto";
import { siteUrl } from "./site";

/** Private feed key so David can subscribe to bookings from Google/Apple Calendar */
export function calendarKey() {
  return createHmac("sha256", process.env.SESSION_SECRET || "dev-only-session-secret-change-me")
    .update("calendar-feed")
    .digest("base64url")
    .slice(0, 24);
}

export function calendarFeedUrl() {
  return siteUrl(`/api/calendar.ics?key=${calendarKey()}`);
}
