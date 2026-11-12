/**
 * GTA VI special bookings. Client-safe: the booking page shows these prices
 * and the server recomputes them, so displayed and charged totals match.
 *
 * GTA VI runs on a few regular consoles per branch. They are the same physical
 * consoles as normal PS5 bookings, so availability is always shared.
 */

/** Consoles that have GTA VI, per branch slug (matched by console name). */
export const GTA_CONSOLES: Record<string, string[]> = {
  vanasthalipuram: ["Console 1", "Console 3"],
  "sheriguda-ibp": ["Console 1", "Console 2"],
};

export const isGtaConsole = (
  branchSlug: string | null | undefined,
  station: { name: string; station_type: string },
) =>
  station.station_type === "console" &&
  (GTA_CONSOLES[branchSlug ?? ""] ?? []).some(
    (n) => n.toLowerCase() === station.name.trim().toLowerCase(),
  );

/** First date a GTA VI session can be played (launch day). Bookings open earlier. */
export const GTA_BOOKING_START = "2026-11-19";

/** Can a GTA VI session be played on this date (YYYY-MM-DD)? */
export const gtaDateAllowed = (date: string) => String(date) >= GTA_BOOKING_START;

/** Hourly session lengths offered for GTA VI. */
export const GTA_HOURLY_MINUTES = [60, 120, 180, 240, 300, 360];

/** Early-bird console prices (bookings made till 15 Nov). */
export const GTA_ONE_HOUR = 270;
export const GTA_TWO_HOURS = 450;
/** Regular console prices, charged once the early-bird discount ends. */
export const GTA_ONE_HOUR_REGULAR = 300;
export const GTA_TWO_HOURS_REGULAR = 500;
/** Every hour after the first two, and every extension hour. */
export const GTA_EXTRA_HOUR = 300;

export interface GtaFixedPass {
  key: "day" | "night";
  label: string;
  /** Duration key used by the booking flow. */
  minutes: number;
  /** The only start time allowed. */
  start: string;
  /** Minutes the console is blocked for on the booking date. */
  blockMinutes: number;
  price: number;
  /** Regular price, charged once the early-bird discount ends. */
  was: number;
  window: string;
}

export const GTA_DAY_PASS: GtaFixedPass = {
  key: "day",
  label: "Day Pass",
  minutes: 600,
  start: "10:00:00",
  blockMinutes: 600,
  price: 1080,
  was: 1200,
  window: "10 AM – 8 PM",
};

/**
 * 8 PM to 4 AM. Bookings are stored on one date, so the console is blocked
 * from 8 PM to 11:59 PM; after midnight the café is otherwise closed.
 */
export const GTA_NIGHT_PASS: GtaFixedPass = {
  key: "night",
  label: "Night Pass",
  minutes: 480,
  start: "20:00:00",
  blockMinutes: 239,
  price: 1080,
  was: 1200,
  window: "8 PM – 4 AM",
};

export const GTA_FIXED_PASSES = [GTA_DAY_PASS, GTA_NIGHT_PASS];

/* ---------------- Early-bird discount ---------------- */

/** Last day (IST, inclusive) a GTA VI pass can be bought at the early-bird price. */
export const GTA_EARLY_BIRD_END = "2026-11-15";
/** Badge shown on the GTA VI Special Booking block while the early-bird price runs. */
export const GTA_EARLY_BIRD_BADGE = "Up to 10% off · till 15 Nov";

const istDate = (now: Date) => new Date(now.getTime() + 330 * 60_000).toISOString().slice(0, 10);

/** Is the early-bird price on for a booking made at `now` (judged by the booking day, not the play day)? */
export const gtaEarlyBirdOn = (now: Date = new Date()) => istDate(now) <= GTA_EARLY_BIRD_END;

/** Day / Night Pass price for a booking made at `now`. */
export const gtaFixedPassPrice = (p: GtaFixedPass, now: Date = new Date()) =>
  gtaEarlyBirdOn(now) ? p.price : p.was;

export const gtaFixedPass = (minutes: number | null | undefined) =>
  GTA_FIXED_PASSES.find((p) => p.minutes === minutes) ?? null;

/** Durations shown on the booking page: hourly sessions + Day/Night pass. */
export const GTA_DURATIONS: { minutes: number; label: string }[] = [
  ...GTA_HOURLY_MINUTES.map((m) => ({
    minutes: m,
    label: `${m / 60} Hour${m > 60 ? "s" : ""}`,
  })),
  ...GTA_FIXED_PASSES.map((p) => ({ minutes: p.minutes, label: `${p.label} · ${p.window}` })),
];

/** Durations offered in the GTA VI console picker; Day/Night Pass are chosen under GTA VI Passes. */
export const GTA_BOOKING_DURATIONS: { minutes: number; label: string }[] = [
  { minutes: 60, label: "1 Hour" },
  { minutes: 120, label: "2 Hours" },
];

/**
 * Price of an hourly GTA VI session for a booking made at `now`:
 * early bird (till 15 Nov) 1 h ₹270, 2 h ₹450; regular 1 h ₹300, 2 h ₹500;
 * then +₹300 per hour.
 */
export function gtaHourlyPrice(minutes: number, now: Date = new Date()) {
  const hours = Math.max(0, Math.round(minutes / 60));
  if (hours <= 0) return 0;
  const early = gtaEarlyBirdOn(now);
  if (hours === 1) return early ? GTA_ONE_HOUR : GTA_ONE_HOUR_REGULAR;
  return (early ? GTA_TWO_HOURS : GTA_TWO_HOURS_REGULAR) + (hours - 2) * GTA_EXTRA_HOUR;
}

/** Regular (non early-bird) price of an hourly GTA VI session, shown crossed out. */
export const gtaHourlyRegularPrice = (minutes: number) =>
  gtaHourlyPrice(minutes, new Date("2099-01-01T00:00:00Z"));

/** Session price for any GTA VI duration key (hourly, Day Pass or Night Pass). */
export function gtaSessionPrice(minutes: number | null | undefined, now: Date = new Date()): number {
  if (!minutes) return 0;
  const fixed = gtaFixedPass(minutes);
  if (fixed) return gtaFixedPassPrice(fixed, now);
  return gtaHourlyPrice(minutes, now);
}

/** Extension price for a GTA VI booking: ₹300 for every extra hour. */
export const gtaExtensionPrice = (minutes: number) =>
  Math.round((Math.max(0, minutes) / 60) * GTA_EXTRA_HOUR);

/** Minutes a GTA VI duration actually blocks on the console. */
export const gtaBlockMinutes = (minutes: number) => gtaFixedPass(minutes)?.blockMinutes ?? minutes;

/** Is this a valid GTA VI duration + start combination? */
export function gtaDurationAllowed(minutes: number, start: string) {
  const fixed = gtaFixedPass(minutes);
  if (fixed) return start.slice(0, 5) === fixed.start.slice(0, 5);
  return GTA_HOURLY_MINUTES.includes(minutes);
}

/** Game title stored on the booking so staff can spot GTA VI sessions. */
export function gtaGameTitle(minutes: number) {
  const fixed = gtaFixedPass(minutes);
  return fixed ? `GTA VI · ${fixed.label} (${fixed.window})` : "GTA VI";
}

export const isGtaBooking = (gameTitle: string | null | undefined) =>
  /^gta vi\b/i.test(String(gameTitle ?? "").trim());

/* ---------------- GTA VI hour passes ---------------- */

export interface GtaHourPass {
  id: string;
  hours: number;
  price: number;
  /** Early-bird price (till 15 Nov) is `price`; the regular price after that is `was`. */
  was: number;
  days: number;
}

export const GTA_HOUR_PASSES: GtaHourPass[] = [
  { id: "gta:10", hours: 10, price: 1620, was: 1800, days: 15 },
  { id: "gta:20", hours: 20, price: 2700, was: 3000, days: 25 },
  { id: "gta:40", hours: 40, price: 4800, was: 5000, days: 45 },
  { id: "gta:80", hours: 80, price: 8000, was: 10000, days: 100 },
];

/** Hour-pass price for a booking made at `now`: early-bird price until 15 Nov, regular after. */
export const gtaHourPassPrice = (p: GtaHourPass, now: Date = new Date()) =>
  gtaEarlyBirdOn(now) ? p.price : p.was;

/** Booking line label; the database reads the hours and days from it. */
export const gtaPassLabel = (p: GtaHourPass) => `GTA VI Pass · ${p.hours} Hours · ${p.days} Days`;
