/** Console-only rewards repeat every ten completed visits. */
import { isWeekendDate } from "./booking/weekend";
export type RewardKind = "minutes" | "discount" | "soft_drink" | "snack";
export interface ConsoleReward {
  kind: RewardKind;
  minutes: number;
  percent: number;
  label: string;
  expiresAtVisit: number;
}
export const cycleVisit = (visit: number) => ((Math.max(1, Math.floor(visit)) - 1) % 10) + 1;
export function consoleRewardForVisit(visit: number): ConsoleReward | null {
  const step = cycleVisit(visit);
  const base = { minutes: 0, percent: 0, expiresAtVisit: visit };
  if (step === 2 || step === 4 || step === 7 || step === 10) {
    const minutes = step === 10 ? 60 : step === 7 ? 30 : 15;
    return { ...base, kind: "minutes", minutes, label: `${minutes === 60 ? "1 hour" : `${minutes} minutes`} free console gaming` };
  }
  if (step === 3 || step === 6 || step === 9) {
    const percent = step === 3 ? 10 : step === 6 ? 15 : 20;
    return { ...base, kind: "discount", percent, label: `${percent}% off your console price` };
  }
  if (step === 5 || step === 8) {
    return { ...base, kind: step === 5 ? "soft_drink" : "snack", label: step === 5 ? "Free soft drink" : "Free snack" };
  }
  return null;
}
export const consoleDiscount = (price: number, percent: number) =>
  Math.round(Math.max(0, price) * Math.min(100, Math.max(0, percent)) / 100);
/** Declining free time changes only the session length, not its visit or expiry. */
export const selectedRewardMinutes = (
  reward: Pick<ConsoleReward, "minutes"> | null | undefined,
  useReward = true,
) => useReward ? reward?.minutes ?? 0 : 0;
/** Declined discounts are not charged back in by checkout or admin repricing. */
export const selectedRewardPercent = (
  reward: Pick<ConsoleReward, "percent"> | null | undefined,
  useReward = true,
) => useReward ? reward?.percent ?? 0 : 0;
export const isLoyaltyConsole = (stationType: string | null | undefined, group = false, passFunded = false) =>
  stationType === "console" && !group && !passFunded;
/**
 * Only sessions starting after happy hours can advance or redeem loyalty.
 * Saturday and Sunday have no happy hours, so every session that day counts.
 */
export function loyaltyTimeEligible(
  startTime: string | null | undefined,
  date?: string | null,
): boolean {
  if (!startTime) return false;
  const [hours, minutes] = startTime.split(":").map(Number);
  if (hours === undefined || minutes === undefined) return false;
  if (!Number.isInteger(hours) || !Number.isInteger(minutes)) return false;
  if (minutes < 0 || minutes >= 60 || hours < 0 || hours >= 24) return false;
  if (isWeekendDate(date)) return true;
  return hours >= 16;
}