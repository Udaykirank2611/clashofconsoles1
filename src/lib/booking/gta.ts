import { isWeekendDate } from "./weekend";

/**
 * GTA VI special bookings. Client-safe: the booking page shows these prices
 * and the server recomputes them, so displayed and charged totals match.
 *
 * GTA VI runs on a few regular consoles per branch. They are the same physical
 * consoles as normal PS5 bookings, so availability is always shared.
 */

/** Legacy defaults for callers without persisted station configuration. */
export const GTA_CONSOLES: Record<string, string[]> = {
  vanasthalipuram: ["Console 1", "Console 3"],
  "sheriguda-ibp": ["Console 1", "Console 2"],
};

export const isGtaConsole = (
  branchSlug: string | null | undefined,
  station: { name: string; station_type: string; is_gta_enabled?: boolean },
) =>
  station.station_type === "console" &&
  (station.is_gta_enabled ?? (GTA_CONSOLES[branchSlug ?? ""] ?? []).some(
    (n) => n.toLowerCase() === station.name.trim().toLowerCase(),
  ));

/** First date a GTA VI session can be played (launch day). Bookings open earlier. */
export const GTA_BOOKING_START = "2026-11-19";

/** Can a GTA VI session be played on this date (YYYY-MM-DD)? */
export const gtaDateAllowed = (date: string) => String(date) >= GTA_BOOKING_START;

/** Hourly session lengths offered for GTA VI. */
export const GTA_HOURLY_MINUTES = [60, 120, 180, 240, 300, 360];

/** Early-bird console prices (bookings made till 18 Nov). */
export const GTA_ONE_HOUR = 270;
export const GTA_TWO_HOURS = 450;
/** Regular console prices outside the early-bird and December offers. */
export const GTA_ONE_HOUR_REGULAR = 300;
export const GTA_TWO_HOURS_REGULAR = 500;
/** December 2026 console prices for purchases made during December. */
export const GTA_DECEMBER_ONE_HOUR = 250;
export const GTA_DECEMBER_TWO_HOURS = 400;
/** Updated prices start on 20 December; earlier bookings retain their rate. */
export const GTA_PRICE_UPDATE_START = "2026-12-20";
export const GTA_HAPPY_HOUR_RATE = 150;
/** Every hour after the first two, and every extension hour. */
export const GTA_EXTRA_HOUR = 250;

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
export const GTA_EARLY_BIRD_END = "2026-11-18";
/** Badge shown on the GTA VI Special Booking block while the early-bird price runs. */
export const GTA_EARLY_BIRD_BADGE = "Up to 10% off · till 18 Nov";

const istDate = (now: Date) => new Date(now.getTime() + 330 * 60_000).toISOString().slice(0, 10);

/** Is the early-bird price on for a booking made at `now` (judged by the booking day, not the play day)? */
export const gtaEarlyBirdOn = (now: Date = new Date()) => istDate(now) <= GTA_EARLY_BIRD_END;

/** December 2026 prices apply to purchases made from 1–31 December (IST). */
export const gtaDecemberOn = (now: Date = new Date()) => {
  const date = istDate(now);
  return date >= "2026-12-01" && date <= "2026-12-31";
};

/** Day / Night Pass price for a booking made at `now`. */
export const gtaFixedPassPrice = (p: GtaFixedPass, now: Date = new Date()) =>
  gtaEarlyBirdOn(now) ? p.price : gtaDecemberOn(now) ? 999 : p.was;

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
 * early bird (till 18 Nov) 1 h ₹270, 2 h ₹450; December 1 h ₹250;
 * two hours ₹400 from 20 December (earlier December purchases ₹450);
 * regular 1 h ₹300, 2 h ₹500; then +₹250 per hour.
 */
export function gtaHourlyPrice(minutes: number, now: Date = new Date()) {
  const hours = Math.max(0, Math.round(minutes / 60));
  if (hours <= 0) return 0;
  const early = gtaEarlyBirdOn(now);
  const december = gtaDecemberOn(now);
  if (hours === 1) return early ? GTA_ONE_HOUR : december ? GTA_DECEMBER_ONE_HOUR : GTA_ONE_HOUR_REGULAR;
  const updated = istDate(now) >= GTA_PRICE_UPDATE_START;
  const twoHours = updated ? GTA_DECEMBER_TWO_HOURS : early ? GTA_TWO_HOURS : december ? 450 : GTA_TWO_HOURS_REGULAR;
  return twoHours + (hours - 2) * GTA_EXTRA_HOUR;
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

/**
 * Price of an hourly GTA VI session of any length (half hours are charged at
 * half the rate of the hour they fall in).
 */
export function gtaPriceForMinutes(minutes: number, now: Date = new Date()) {
  const m = Math.max(0, minutes);
  const full = Math.floor(m / 60);
  const rest = m - full * 60;
  const base = gtaHourlyPrice(full * 60, now);
  if (!rest) return base;
  return Math.round(base + ((gtaHourlyPrice((full + 1) * 60, now) - base) * rest) / 60);
}

/** GTA VI happy hours continue on weekdays, independently of festival expiry. */
export function gtaPreviewTime(date: string, startTime: string | null, now: Date = new Date()) {
  if (startTime) return startTime;
  const india = new Date(now.getTime() + 330 * 60_000);
  const minutes = india.getUTCHours() * 60 + india.getUTCMinutes();
  return date === istDate(now) && !isWeekendDate(date) && minutes >= 600 && minutes < 960 ? "10:00:00" : null;
}

/** Happy hours retain the complete-hour rule, with no festival end date. */
export function gtaBookingPrice(minutes: number, date: string, startTime: string | null | undefined, now: Date = new Date()) {
  if (!startTime || istDate(now) < GTA_PRICE_UPDATE_START) return gtaPriceForMinutes(minutes, now);
  const start = Number(startTime.slice(0, 2)) * 60 + Number(startTime.slice(3, 5));
  let offerMinutes = 0;
  if (/^\d{4}-\d{2}-\d{2}$/.test(date) && !isWeekendDate(date)) {
    for (let offset = 0; offset < minutes; offset += 60) {
      const segment = Math.min(60, minutes - offset);
      if (start + offset >= 600 && start + offset + 60 <= 960) offerMinutes += segment;
    }
  }
  return Math.round(offerMinutes / 60 * GTA_HAPPY_HOUR_RATE + gtaPriceForMinutes(minutes - offerMinutes, now));
}

/** Moving legacy fixed-price Day/Night sessions must not turn them into hourly bills. */
export const gtaRepricedBookingPrice = (gameTitle: string | null, storedAmount: number, minutes: number, date: string, startTime: string, now: Date = new Date()) =>
  gtaWindowPassOf(gameTitle) ? storedAmount : gtaBookingPrice(minutes, date, startTime, now);

/** Reprice the complete paid session, not each extension as a new booking. */
export const gtaBookingExtensionPrice = (currentMinutes: number, extraMinutes: number, date: string, startTime: string, now: Date = new Date()) =>
  Math.max(0, gtaBookingPrice(currentMinutes + Math.max(0, extraMinutes), date, startTime, now) - gtaBookingPrice(currentMinutes, date, startTime, now));

/**
 * Extension price for an hourly GTA VI booking: the new session price minus the
 * current one, so 1 h → 2 h becomes the 2-hour price (₹300 + ₹200 = ₹500), and
 * every hour after the first two adds ₹250.
 */
export const gtaExtensionPrice = (currentMinutes: number, extraMinutes: number, now: Date = new Date()) =>
  Math.max(0, gtaPriceForMinutes(currentMinutes + Math.max(0, extraMinutes), now) - gtaPriceForMinutes(currentMinutes, now));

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
  /** Early-bird price (till 18 Nov). */
  price: number;
  /** Price for purchases made during December 2026. */
  decemberPrice: number;
  /** Regular price outside the early-bird and December offers. */
  was: number;
  days: number;
}

export const GTA_HOUR_PASSES: GtaHourPass[] = [
  { id: "gta:10", hours: 10, price: 1620, decemberPrice: 1500, was: 1800, days: 15 },
  { id: "gta:20", hours: 20, price: 2700, decemberPrice: 2600, was: 3000, days: 25 },
  { id: "gta:40", hours: 40, price: 4800, decemberPrice: 4800, was: 4800, days: 45 },
  { id: "gta:80", hours: 80, price: 8000, decemberPrice: 8000, was: 8000, days: 100 },
];

/** Hour-pass price for a booking made at `now`: early bird, December, then regular. */
export const gtaHourPassPrice = (p: GtaHourPass, now: Date = new Date()) =>
  gtaEarlyBirdOn(now) ? p.price : gtaDecemberOn(now) ? p.decemberPrice : p.was;

/** Booking line label; the database reads the hours and days from it. */
export const gtaPassLabel = (p: GtaHourPass) => `GTA VI Pass · ${p.hours} Hours · ${p.days} Days`;

/* ---------------- Pass start dates ---------------- */

/** How far ahead (in days) a customer may set a GTA VI pass to start. */
export const GTA_PASS_START_MAX_DAYS = 60;

const addDays = (key: string, n: number) => {
  const d = new Date(`${key}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

/** Earliest start date a GTA VI pass bought at `now` can have: today, or launch day if later. */
export const gtaPassStartMin = (now: Date = new Date()) => {
  const today = istDate(now);
  return today > GTA_BOOKING_START ? today : GTA_BOOKING_START;
};

/** Latest start date a GTA VI pass bought at `now` can have. */
export const gtaPassStartMax = (now: Date = new Date()) => addDays(gtaPassStartMin(now), GTA_PASS_START_MAX_DAYS);

/** Is `start` (YYYY-MM-DD) an allowed start date for a pass bought at `now`? */
export const gtaPassStartAllowed = (start: string, now: Date = new Date()) =>
  /^\d{4}-\d{2}-\d{2}$/.test(start) && start >= gtaPassStartMin(now) && start <= gtaPassStartMax(now);

/* ---------------- Day / Night Pass as passes ---------------- */

/** Hours of GTA VI play on a Day or Night Pass. */
export const GTA_WINDOW_PASS_HOURS = 6;

export interface GtaWindowPass {
  id: "gta:day" | "gta:night";
  pass: GtaFixedPass;
}

/** Day and Night Pass, bought like any other pass and redeemed with the Pass ID. */
export const GTA_WINDOW_PASSES: GtaWindowPass[] = [
  { id: "gta:day", pass: GTA_DAY_PASS },
  { id: "gta:night", pass: GTA_NIGHT_PASS },
];

export const isGtaWindowPassId = (id: string) => GTA_WINDOW_PASSES.some((w) => w.id === id);

/** Booking line label; the database reads the hours from it. Day / Night Passes never expire. */
export const gtaWindowPassLabel = (p: GtaFixedPass) =>
  `GTA VI ${p.label} · ${GTA_WINDOW_PASS_HOURS} Hours · ${p.window}`;

/** Expiry date stored on passes that never expire (Day / Night Pass). */
export const GTA_NO_EXPIRY = "2099-12-31";

/** "No expiry" for passes that never expire, otherwise the date itself. */
export const passExpiryLabel = (expiresOn: string | null | undefined) =>
  String(expiresOn ?? "") >= "2099-01-01" ? "No expiry" : String(expiresOn ?? "");

/** Hour-pass booking line label with its chosen start date. */
export const gtaHourPassLabel = (p: GtaHourPass, start: string) => `${gtaPassLabel(p)} · From ${start}`;

/** Start date written into a GTA VI pass name ("… · From 2026-11-20"), if any. */
export const gtaPassStartOf = (planName: string | null | undefined) =>
  /from (\d{4}-\d{2}-\d{2})/i.exec(String(planName ?? ""))?.[1] ?? null;

/** The Day / Night Pass a GTA VI pass name belongs to, or null for hour passes. */
export const gtaWindowPassOf = (planName: string | null | undefined): GtaFixedPass | null => {
  const n = String(planName ?? "").toLowerCase();
  if (n.includes("day pass")) return GTA_DAY_PASS;
  if (n.includes("night pass")) return GTA_NIGHT_PASS;
  return null;
};

const toMin = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
const toTime = (m: number) =>
  `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}:00`;

/** A Day / Night Pass is played as one 6-hour session — never less, never split. */
export const GTA_WINDOW_SESSION_MINUTES = GTA_WINDOW_PASS_HOURS * 60;

/** Minutes after midnight a Day / Night Pass window ends (Night Pass runs past midnight, to 4 AM). */
export const gtaWindowEnd = (p: GtaFixedPass) => toMin(p.start) + p.minutes;

/** Every start time from which the full 6 hours fit inside the pass window. */
export function gtaWindowStarts(p: GtaFixedPass, stepMinutes = 30): string[] {
  const step = Math.max(5, stepMinutes || 30);
  const out: string[] = [];
  for (let m = toMin(p.start); m + GTA_WINDOW_SESSION_MINUTES <= gtaWindowEnd(p); m += step) out.push(toTime(m));
  return out;
}

/** Is this exactly one 6-hour session that sits inside the Day / Night Pass window? */
export const gtaWindowAllows = (p: GtaFixedPass, start: string, minutes: number) =>
  minutes === GTA_WINDOW_SESSION_MINUTES &&
  toMin(start) >= toMin(p.start) &&
  toMin(start) + minutes <= gtaWindowEnd(p);

/**
 * Bookings are stored on one date, so a session that runs past midnight is
 * split: the part up to 11:59 PM stays on the booking day and the rest
 * (`overflowMinutes`) blocks the console from 12 AM on the next day.
 */
export function splitAtMidnight(start: string, minutes: number) {
  const s = toMin(start);
  if (s + minutes <= 24 * 60) return { sameDayMinutes: minutes, overflowMinutes: 0 };
  return { sameDayMinutes: 24 * 60 - 1 - s, overflowMinutes: s + minutes - 24 * 60 };
}

/** "8:00 PM – 2:00 AM" style label for a session. */
export function sessionRangeLabel(start: string, minutes: number) {
  const fmt = (m: number) => {
    const h = Math.floor(m / 60) % 24;
    const mm = String(m % 60).padStart(2, "0");
    return `${h % 12 === 0 ? 12 : h % 12}:${mm} ${h < 12 ? "AM" : "PM"}`;
  };
  const s = toMin(start);
  return `${fmt(s)} – ${fmt(s + minutes)}`;
}
