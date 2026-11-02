import { isDussehraOfferDate, theatreFreeHourApplies } from "./dussehra-offer";

/** Every mocktail on the menu plus Peri Peri French Fries can be picked for free. */
export function isComplimentaryItem(item: { name: string; category: string }) {
  const category = item.category.trim().toLowerCase();
  const name = item.name.trim().toLowerCase();
  return category === "mocktails" || category === "mocktail" || name === "peri peri french fries";
}

export interface ComplimentaryLine {
  stationType: string;
  startTime: string | null;
  minutes: number;
  /** True when this is the free private-theatre hour option. */
  freeHour?: boolean;
}

/**
 * One complimentary mocktail or Peri Peri fries per booked hour (any game)
 * during the festival offer dates. The free private-theatre hour earns nothing.
 */
export function complimentaryAllowance(input: {
  date: string;
  sessionMinutes: number;
  extras: ComplimentaryLine[];
}) {
  if (!isDussehraOfferDate(input.date)) return 0;
  let hours = Math.floor(Math.max(0, input.sessionMinutes) / 60);
  for (const e of input.extras) {
    let h = Math.floor(Math.max(0, e.minutes) / 60);
    if (e.freeHour && e.startTime && h > 0 && theatreFreeHourApplies(input.date, e.startTime))
      h -= 1;
    hours += h;
  }
  return hours;
}
