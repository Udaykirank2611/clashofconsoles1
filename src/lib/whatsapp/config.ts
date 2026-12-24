/**
 * Client-safe WhatsApp messaging rules: message kinds, the approved-template
 * shapes and the values that fill them. The server dispatcher and the admin
 * panel both read this file so what staff see is what gets sent.
 */
import { consoleRewardForVisit } from "@/lib/loyalty";

export const WHATSAPP_KINDS = ["booking_confirmation", "thank_you", "reminder", "promotion"] as const;
export type WhatsAppKind = (typeof WHATSAPP_KINDS)[number];

export const KIND_LABEL: Record<WhatsAppKind, string> = {
  booking_confirmation: "Booking confirmation",
  thank_you: "Thank-you + next reward",
  reminder: "Come-back reminder",
  promotion: "Offer",
};

export type TemplateSettingKey = "booking_template" | "thanks_template" | "reminder_template" | "promo_template";

export interface WhatsAppTemplateSpec {
  settingKey: TemplateSettingKey;
  category: "UTILITY" | "MARKETING";
  /** Body submitted to WhatsApp for approval; {{n}} are filled per customer. */
  body: string;
  variables: string[];
  example: string[];
}

export const WHATSAPP_TEMPLATES: Record<WhatsAppKind, WhatsAppTemplateSpec> = {
  booking_confirmation: {
    settingKey: "booking_template",
    category: "UTILITY",
    body: "Hi {{1}}, your booking at Clash of Consoles {{2}} is confirmed. Your booking ID is {{3}}. We have reserved your slot on {{4}} at {{5}}. Please arrive 10 minutes early so you can start on time. See you at the arena!",
    variables: ["Customer name", "Branch", "Booking ID", "Date", "Time"],
    example: ["Rahul", "Vanasthalipuram", "COC-ABCD1234EFGH", "Fri, 20 Nov 2026", "6:30 PM – 8:30 PM"],
  },
  thank_you: {
    settingKey: "thanks_template",
    category: "MARKETING",
    body: "Thank you for playing at Clash of Consoles, {{1}}! We hope you enjoyed your session with us today. Your next reward is {{2}}. Book your next slot at www.clashofconsoles.com to enjoy it. See you again at the arena!",
    variables: ["Customer name", "Next reward"],
    example: ["Rahul", "15 minutes free console gaming on your next console visit"],
  },
  reminder: {
    settingKey: "reminder_template",
    category: "MARKETING",
    body: "Hi {{1}}, we miss you at Clash of Consoles! It has been a few days since your last visit and your next reward is still waiting for you: {{2}}. Book your slot at www.clashofconsoles.com and come play again soon.",
    variables: ["Customer name", "Next reward"],
    example: ["Rahul", "10% off your console price on your next console visit"],
  },
  promotion: {
    settingKey: "promo_template",
    category: "MARKETING",
    body: "Hi {{1}}, here is a special update from Clash of Consoles for our players: {{2}} Book your slot now at www.clashofconsoles.com and we look forward to seeing you at the arena!",
    variables: ["Customer name", "Your offer message"],
    example: ["Rahul", "This weekend PS5 gaming starts at just ₹100 per hour."],
  },
};

export const PROMO_MAX_LENGTH = 600;

/** Any stored phone format → 10-digit Indian mobile, or null when it is not one. */
export function toIndianMobile(raw: string | null | undefined): string | null {
  const digits = String(raw ?? "").replace(/\D/g, "").slice(-10);
  return /^[6-9]\d{9}$/.test(digits) ? digits : null;
}

/** WhatsApp rejects template values with line breaks, tabs or long runs of spaces. */
export function cleanParam(text: string | null | undefined, max = 900): string {
  const value = String(text ?? "").replace(/[\r\n\t]+/g, " ").replace(/ {2,}/g, " ").trim();
  return (value || "-").slice(0, max);
}

export const firstName = (name: string | null | undefined) =>
  String(name ?? "").trim().split(/\s+/)[0] || "there";

/** Reward wording for a customer who has completed `visits` console visits. */
export function nextRewardText(visits: number): string {
  const done = Math.max(0, Math.floor(Number(visits) || 0));
  const next = consoleRewardForVisit(done + 1);
  if (next) return `${next.label} on your next console visit`;
  const after = consoleRewardForVisit(done + 2);
  return after ? `${after.label} in 2 console visits` : "console rewards on your coming visits";
}

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] as const;

/** Written by hand so the wording is the same on every server, whatever its locale data. */
export function formatBookingDate(date: string | null | undefined): string {
  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return "-";
  const d = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return "-";
  return `${WEEKDAYS[d.getUTCDay()] ?? ""}, ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()] ?? ""} ${d.getUTCFullYear()}`;
}

export function formatBookingTime(time: string | null | undefined): string {
  const [h, m] = String(time ?? "").split(":").map(Number);
  if (h === undefined || m === undefined || !Number.isInteger(h) || !Number.isInteger(m)) return "";
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h >= 12 ? "PM" : "AM"}`;
}

export function bookingConfirmationParams(b: {
  name: string | null;
  branch: string | null;
  reference: string;
  date: string | null;
  start: string | null;
  end: string | null;
}): string[] {
  const from = formatBookingTime(b.start);
  const to = formatBookingTime(b.end);
  return [
    firstName(b.name),
    b.branch ?? "",
    b.reference,
    formatBookingDate(b.date),
    from && to ? `${from} – ${to}` : from || "your booked time",
  ].map((v) => cleanParam(v));
}

export const rewardParams = (name: string | null, visits: number) =>
  [firstName(name), nextRewardText(visits)].map((v) => cleanParam(v));

export const promotionParams = (name: string | null, message: string) =>
  [firstName(name), cleanParam(message, PROMO_MAX_LENGTH)].map((v) => cleanParam(v));

/** Today's date and hour in India, where both branches are. */
export function indiaNow(now = new Date()) {
  const shifted = new Date(now.getTime() + 330 * 60_000);
  return { date: shifted.toISOString().slice(0, 10), hour: shifted.getUTCHours() };
}

/** Reminders go out only between 10 AM and 8 PM India time. */
export const reminderHours = (now = new Date()) => {
  const { hour } = indiaNow(now);
  return hour >= 10 && hour < 20;
};
