import { z } from "zod";

export const ECOMMERCE_BOOKING_API = "/api/ecommerce-campaign/booking";

const date = z.iso.date();
const time = z.iso.datetime({ offset: true });

export const bookingTimeZone = z.string().min(1).max(64).refine((zone) => {
  try {
    new Intl.DateTimeFormat("en", { timeZone: zone });
    return true;
  } catch {
    return false;
  }
});

/** Who is booking. The calendar checks these before it sends, and the server checks them again. */
export const attendee = {
  name: z.string().trim().min(1).max(100),
  email: z.email().max(254),
} as const;

export const availability = z.object({
  days: z.array(z.object({ date, times: z.array(time) })),
});

export const bookingConfirmation = z.object({
  start: time,
  status: z.enum(["accepted", "pending"]),
});
