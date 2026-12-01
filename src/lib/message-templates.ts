import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export type BookingTemplateKey = "booking_placed" | "booking_confirmed";

/** One editable thank-you message per completed-visit count, plus the reward one. */
export type LoyaltyTemplateKey =
  | "loyalty_reward"
  | "loyalty_visit_0"
  | "loyalty_visit_1"
  | "loyalty_visit_2"
  | "loyalty_visit_3"
  | "loyalty_visit_4"
  | "loyalty_visit_5"
  | "loyalty_visit_6"
  | "loyalty_visit_7"
  | "loyalty_visit_8"
  | "loyalty_visit_9"
  | "loyalty_visit_10"
  | "loyalty_visit_10plus";

export type TemplateKey = BookingTemplateKey | LoyaltyTemplateKey;

export const LOYALTY_KEYS: LoyaltyTemplateKey[] = [
  "loyalty_reward",
  "loyalty_visit_0",
  "loyalty_visit_1",
  "loyalty_visit_2",
  "loyalty_visit_3",
  "loyalty_visit_4",
  "loyalty_visit_5",
  "loyalty_visit_6",
  "loyalty_visit_7",
  "loyalty_visit_8",
  "loyalty_visit_9",
  "loyalty_visit_10",
  "loyalty_visit_10plus",
];

export interface MessageTemplate {
  id: string;
  branch_id: string;
  template_key: TemplateKey;
  body: string;
}

const visitLabel = (n: number) => `Thank-you message after visit ${n}`;

export const TEMPLATE_LABEL: Record<TemplateKey, string> = {
  booking_placed: "When a booking is placed",
  booking_confirmed: "After the booking is confirmed",
  loyalty_reward: "When a console visit reward is waiting",
  loyalty_visit_0: "Never visited yet (new number)",
  loyalty_visit_1: visitLabel(1),
  loyalty_visit_2: visitLabel(2),
  loyalty_visit_3: visitLabel(3),
  loyalty_visit_4: visitLabel(4),
  loyalty_visit_5: visitLabel(5),
  loyalty_visit_6: visitLabel(6),
  loyalty_visit_7: visitLabel(7),
  loyalty_visit_8: visitLabel(8),
  loyalty_visit_9: visitLabel(9),
  loyalty_visit_10: visitLabel(10),
  loyalty_visit_10plus: "More than 10 visits",
};

const loyaltyHint = "Shown next to the customer in the Customers tab and sent on WhatsApp.";

export const TEMPLATE_HINT: Record<TemplateKey, string> = {
  booking_placed: "Sent while the guest still has to pay / while you verify the payment.",
  booking_confirmed: "Sent once you approve the payment and confirm the slot.",
  loyalty_reward: "Takes priority whenever the customer has an matching console visit reward.",
  loyalty_visit_0: loyaltyHint,
  loyalty_visit_1: loyaltyHint,
  loyalty_visit_2: loyaltyHint,
  loyalty_visit_3: loyaltyHint,
  loyalty_visit_4: loyaltyHint,
  loyalty_visit_5: loyaltyHint,
  loyalty_visit_6: loyaltyHint,
  loyalty_visit_7: loyaltyHint,
  loyalty_visit_8: loyaltyHint,
  loyalty_visit_9: loyaltyHint,
  loyalty_visit_10: loyaltyHint,
  loyalty_visit_10plus: loyaltyHint,
};

/** Placeholders an admin may drop into a booking template. */
export const PLACEHOLDERS = [
  "{name}",
  "{branch}",
  "{reference}",
  "{date}",
  "{time}",
  "{total}",
  "{phone}",
  "{details}",
] as const;

/** Placeholders available inside the loyalty thank-you messages. */
export const LOYALTY_PLACEHOLDERS = ["{name}", "{visits}", "{left}", "{reward}"] as const;

const consoleVisitThanks = `Thank you {name}! 🎮 You have completed {visits} paid console visits at Clash of Consoles. In {left} console visit(s): {reward}. Rewards are valid only on their matching visit; the cycle repeats every ten visits.`;

export const DEFAULT_TEMPLATE: Record<TemplateKey, string> = {
  booking_placed: `Hi {name}! 👋 We have received your booking request at Clash of Consoles {branch}.
Booking ID: {reference}
Date: {date}
Time: {time}
Amount: {total}
Please complete the payment to lock your slot. We will confirm as soon as it is verified. 🎮`,
  booking_confirmed: `Hi {name}! Your booking at Clash of Consoles {branch} is CONFIRMED ✅
{details}
Please arrive 10 minutes early. See you at the arena!`,
  loyalty_reward: `Hurray {name}! 🎉 Your next paid console visit comes with {reward}! PS5 and GTA VI console bookings only; use it on that visit itself.`,
  loyalty_visit_0: `Hi {name}! 👋 Welcome to Clash of Consoles. Only paid PS5 and GTA VI console bookings count. Your 2nd visit includes 15 free minutes, followed by discounts, treats and more free time!`,
  loyalty_visit_1: consoleVisitThanks,
  loyalty_visit_2: consoleVisitThanks,
  loyalty_visit_3: consoleVisitThanks,
  loyalty_visit_4: consoleVisitThanks,
  loyalty_visit_5: consoleVisitThanks,
  loyalty_visit_6: consoleVisitThanks,
  loyalty_visit_7: consoleVisitThanks,
  loyalty_visit_8: consoleVisitThanks,
  loyalty_visit_9: consoleVisitThanks,
  loyalty_visit_10: consoleVisitThanks,
  loyalty_visit_10plus: consoleVisitThanks,
};

/** Substitutes {placeholders}; unknown ones are left untouched. */
export function renderTemplate(body: string, vars: Record<string, string>) {
  return body
    .replace(/\{(\w+)\}/g, (match, key: string) => (key in vars ? vars[key]! : match))
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** All branch message templates, keyed by `branchId:templateKey`. */
export function useMessageTemplates() {
  const [map, setMap] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    const { data } = await supabase
      .from("message_templates")
      .select("id, branch_id, template_key, body");
    const next: Record<string, string> = {};
    for (const row of (data ?? []) as unknown as MessageTemplate[]) {
      next[`${row.branch_id}:${row.template_key}`] = row.body;
    }
    setMap(next);
  }, []);

  useEffect(() => {
    void load();
    const channel = supabase
      .channel(`message-templates-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "message_templates" }, () =>
        void load(),
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [load]);

  const template = useCallback(
    (branchId: string, key: TemplateKey) => map[`${branchId}:${key}`] || DEFAULT_TEMPLATE[key],
    [map],
  );

  /** First saved body for a key across any branch — used by branch-agnostic screens. */
  const anyTemplate = useCallback(
    (key: TemplateKey) => {
      const hit = Object.entries(map).find(([k]) => k.endsWith(`:${key}`));
      return hit?.[1] || DEFAULT_TEMPLATE[key];
    },
    [map],
  );

  return { template, anyTemplate, reload: load };
}
