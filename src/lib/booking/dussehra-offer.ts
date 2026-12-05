import type { StationType } from "./types";
import { isWeekendDate } from "./weekend";

/**
 * Temporary festival offers. The module keeps its original name so existing
 * callers stay unchanged; November and December have separate rate cards.
 */
export const DUSSEHRA_OFFER_START = "2026-11-02";
export const DUSSEHRA_OFFER_END = "2026-11-30";
export const DECEMBER_OFFER_START = "2026-12-01";
export const DECEMBER_OFFER_END = "2026-12-31";
export const DUSSEHRA_OFFER_START_MINUTES = 10 * 60;
export const DUSSEHRA_OFFER_END_MINUTES = 16 * 60;

const NOVEMBER_PS5_HOURLY_BY_PLAYERS: Record<number, number> = {
  1: 120,
  2: 200,
  3: 250,
  4: 300,
};

const DECEMBER_PS5_HOURLY_BY_PLAYERS: Record<number, number> = {
  1: 100,
  2: 150,
  3: 200,
  4: 250,
};

/** November offer hourly rates for slab-priced experiences. */
export const OFFER_HOURLY_BY_TYPE: Partial<Record<StationType, number>> = {
  vr: 250,
  driving_simulator: 250,
  snooker: 150,
};

/** December has no Snooker offer; it returns to the normal rate card. */
const DECEMBER_OFFER_HOURLY_BY_TYPE: Partial<Record<StationType, number>> = {
  vr: 200,
  driving_simulator: 200,
};

const minutesFromTime = (time: string) => {
  const [hours = "0", minutes = "0"] = time.split(":");
  return Number(hours) * 60 + Number(minutes);
};

/** November-only benefits: complimentary items, Diwali artwork and free theatre hour. */
export function isDussehraOfferDate(date: string) {
  return !isWeekendDate(date) && date >= DUSSEHRA_OFFER_START && date <= DUSSEHRA_OFFER_END;
}

export function isDecemberOfferDate(date: string) {
  return !isWeekendDate(date) && date >= DECEMBER_OFFER_START && date <= DECEMBER_OFFER_END;
}

/** Dates on which the 10 AM–4 PM hourly pricing offer runs. */
export function isOfferDate(date: string) {
  return isDussehraOfferDate(date) || isDecemberOfferDate(date);
}

/** Before a slot is chosen, preview promotional prices only during offer hours in India. */
export function dussehraPreviewTime(date: string, startTime: string | null) {
  if (startTime) return startTime;
  if (!isOfferDate(date)) return null;

  const india = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date());
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    india.find((entry) => entry.type === type)?.value ?? "00";
  const indiaDate = `${part("year")}-${part("month")}-${part("day")}`;
  const indiaMinutes = Number(part("hour")) * 60 + Number(part("minute"));

  return date === indiaDate &&
    indiaMinutes >= DUSSEHRA_OFFER_START_MINUTES &&
    indiaMinutes < DUSSEHRA_OFFER_END_MINUTES
    ? "10:00:00"
    : null;
}

/** The complete paid session must start at/after 10 AM and finish by 4 PM. */
export function isDussehraOfferSlot(date: string, startTime: string, durationMinutes: number) {
  const start = minutesFromTime(startTime);
  return (
    isOfferDate(date) &&
    durationMinutes >= 60 &&
    durationMinutes % 60 === 0 &&
    start >= DUSSEHRA_OFFER_START_MINUTES &&
    start + durationMinutes <= DUSSEHRA_OFFER_END_MINUTES
  );
}

/**
 * Splits a whole-hour session into hours charged at the offer price and hours
 * charged at the normal price. An hour only gets the offer when it starts at or
 * after 10 AM and ends by 4 PM (e.g. 3–5 PM = 1 offer hour + 1 normal hour).
 */
export function dussehraOfferSplit(date: string, startTime: string, durationMinutes: number) {
  if (!isOfferDate(date) || durationMinutes < 60 || durationMinutes % 60 !== 0) {
    return { offerHours: 0, normalHours: durationMinutes / 60 };
  }
  const start = minutesFromTime(startTime);
  const hours = durationMinutes / 60;
  let offerHours = 0;
  for (let i = 0; i < hours; i++) {
    const s = start + i * 60;
    if (s >= DUSSEHRA_OFFER_START_MINUTES && s + 60 <= DUSSEHRA_OFFER_END_MINUTES) offerHours++;
  }
  return { offerHours, normalHours: hours - offerHours };
}

/** Normal (non-offer) price for a number of minutes; null when unknown. */
export type NormalPriceFor = (minutes: number) => number | null | undefined;

function blend(
  date: string,
  startTime: string,
  durationMinutes: number,
  offerHourly: number,
  normalPrice?: NormalPriceFor,
) {
  const { offerHours, normalHours } = dussehraOfferSplit(date, startTime, durationMinutes);
  if (offerHours === 0) return null;
  if (normalHours === 0) return offerHourly * offerHours;
  const normal = normalPrice?.(normalHours * 60);
  if (normal === null || normal === undefined) return null;
  return offerHourly * offerHours + Math.round(Number(normal));
}

export function dussehraPs5Price(
  date: string,
  startTime: string,
  players: number,
  durationMinutes: number,
  normalPrice?: NormalPriceFor,
) {
  const hourly = offerHourlyFor("console", players, date);
  if (hourly === null) return null;
  return blend(date, startTime, durationMinutes, hourly, normalPrice);
}

/** Private theatre: the first hour is free only during the November offer. */
export function theatreFreeHourApplies(date: string, startTime: string) {
  if (!isDussehraOfferDate(date)) return false;
  const start = minutesFromTime(startTime);
  return start >= DUSSEHRA_OFFER_START_MINUTES && start + 60 <= DUSSEHRA_OFFER_END_MINUTES;
}

export interface TheatrePricing {
  /** Normal price of the whole theatre booking (package + extra hours). */
  fullPrice: number;
  /** Value of one hour of the chosen package (package price ÷ package hours). */
  freeHourValue: number;
}

export function dussehraExperiencePrice(
  date: string,
  startTime: string,
  stationType: StationType,
  durationMinutes: number,
  rateLabel?: string | null,
  normalPrice?: NormalPriceFor,
  theatre?: TheatrePricing,
) {
  void rateLabel;
  const hourly = offerHourlyFor(stationType, 1, date);
  if (hourly !== null) return blend(date, startTime, durationMinutes, hourly, normalPrice);
  // Private theatre: the November free hour is its own "1 hour free" rate option,
  // so the paid packages keep their normal price. December has no free hour.
  void theatre;
  return null;
}

/**
 * Price of extending a session that started at `sessionStart` and already runs
 * `currentMinutes` by `extraMinutes`. Offer hours (10 AM–4 PM) add the offer
 * rate each; hours outside the window are priced on the normal rate ladder of
 * all non-offer hours together (e.g. November PS5: 4–5 PM ₹200, then 5–6 PM
 * ₹100 so the two normal hours total the normal 2-hour price ₹300).
 */
export function offerExtensionPrice(
  date: string,
  sessionStart: string,
  currentMinutes: number,
  extraMinutes: number,
  offerHourly: number,
  normalPrice: (minutes: number) => number | null | undefined,
): number | null {
  if (!isOfferDate(date)) return null;
  if (currentMinutes % 60 !== 0 || extraMinutes % 60 !== 0 || extraMinutes <= 0) return null;
  const cost = (minutes: number) => {
    const { offerHours, normalHours } = dussehraOfferSplit(date, sessionStart, minutes);
    const normal = normalHours ? normalPrice(normalHours * 60) : 0;
    if (normal === null || normal === undefined) return null;
    return offerHourly * offerHours + Math.round(Number(normal));
  };
  const before = currentMinutes ? cost(currentMinutes) : 0;
  const after = cost(currentMinutes + extraMinutes);
  if (before === null || after === null) return null;
  return Math.max(0, after - before);
}

/** Offer hourly rate for a station type / player count on the booking date. */
export function offerHourlyFor(stationType: string, players: number, date: string) {
  if (isDecemberOfferDate(date)) {
    if (stationType === "console") return DECEMBER_PS5_HOURLY_BY_PLAYERS[players] ?? null;
    return DECEMBER_OFFER_HOURLY_BY_TYPE[stationType as StationType] ?? null;
  }
  if (!isDussehraOfferDate(date)) return null;
  if (stationType === "console") return NOVEMBER_PS5_HOURLY_BY_PLAYERS[players] ?? null;
  return OFFER_HOURLY_BY_TYPE[stationType as StationType] ?? null;
}

/** The November "1 hour free" private-theatre option (a ₹0, 60-minute base rate). */
export function isTheatreFreeTier(rate: { price: number | string; duration_minutes: number | string; is_extra_hour?: boolean } | null | undefined) {
  return Boolean(rate && !rate.is_extra_hour && Number(rate.price) === 0 && Number(rate.duration_minutes) === 60);
}
