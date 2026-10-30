import type { StationType } from "./types";

/** Temporary Dussehra offer advertised for 1–31 October 2026. */
export const DUSSEHRA_OFFER_START = "2026-10-01";
export const DUSSEHRA_OFFER_END = "2026-10-31";
export const DUSSEHRA_OFFER_START_MINUTES = 10 * 60;
export const DUSSEHRA_OFFER_END_MINUTES = 16 * 60;

const PS5_HOURLY_BY_PLAYERS: Record<number, number> = {
  1: 100,
  2: 150,
  3: 200,
  4: 250,
};

const PRIVATE_THEATRE_OFFER_BY_LABEL: Record<string, number> = {
  "2 members": 499,
  "4-5 people": 999,
  "4-5 members": 999,
  "6-8 people": 1499,
  "6-8 members": 1499,
};

const minutesFromTime = (time: string) => {
  const [hours = "0", minutes = "0"] = time.split(":");
  return Number(hours) * 60 + Number(minutes);
};

export function isDussehraOfferDate(date: string) {
  return date >= DUSSEHRA_OFFER_START && date <= DUSSEHRA_OFFER_END;
}

/** Before a slot is chosen, preview promotional prices only during offer hours in India. */
export function dussehraPreviewTime(date: string, startTime: string | null) {
  if (startTime) return startTime;
  if (!isDussehraOfferDate(date)) return null;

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
    isDussehraOfferDate(date) &&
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
  if (!isDussehraOfferDate(date) || durationMinutes < 60 || durationMinutes % 60 !== 0) {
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
  const hourly = PS5_HOURLY_BY_PLAYERS[players];
  if (hourly === undefined) return null;
  return blend(date, startTime, durationMinutes, hourly, normalPrice);
}

export function dussehraExperiencePrice(
  date: string,
  startTime: string,
  stationType: StationType,
  durationMinutes: number,
  rateLabel?: string | null,
  normalPrice?: NormalPriceFor,
) {
  if (stationType === "vr" || stationType === "driving_simulator") {
    return blend(date, startTime, durationMinutes, 200, normalPrice);
  }
  if (stationType === "snooker") return blend(date, startTime, durationMinutes, 150, normalPrice);
  if (stationType === "private_theatre") {
    if (!isDussehraOfferSlot(date, startTime, durationMinutes)) return null;
    const normalized = rateLabel?.trim().toLowerCase() ?? "";
    return PRIVATE_THEATRE_OFFER_BY_LABEL[normalized] ?? null;
  }
  return null;
}
