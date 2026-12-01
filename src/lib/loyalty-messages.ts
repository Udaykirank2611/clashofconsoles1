import { consoleRewardForVisit, cycleVisit } from "@/lib/loyalty";
import {
  DEFAULT_TEMPLATE,
  renderTemplate,
  type LoyaltyTemplateKey,
} from "@/lib/message-templates";

/** Which editable template applies to a customer's current standing. */
export function loyaltyTemplateKey(visits: number, rewardAvailable: boolean): LoyaltyTemplateKey {
  if (rewardAvailable) return "loyalty_reward";
  if (visits <= 0) return "loyalty_visit_0";
  return `loyalty_visit_${cycleVisit(visits)}` as LoyaltyTemplateKey;
}

/** Visit-milestone WhatsApp thank-you messages for the admin customer roster. */
export function loyaltyMessage(input: {
  name: string;
  visits: number;
  rewardAvailable: boolean;
  rewardMinutes: number | null;
  /** Admin-edited body; falls back to the shipped default. */
  body?: string;
}) {
  const name = input.name?.trim() || "there";
  const v = input.visits;
  const reward = consoleRewardForVisit(v + 1) ?? consoleRewardForVisit(v + 2);
  const key = loyaltyTemplateKey(v, input.rewardAvailable);
  const left = consoleRewardForVisit(v + 1) ? 1 : 2;

  // Old saved milestone copy must not advertise removed rewards.
  const legacy = /(?:5th.*30\s*Minutes|any game counts|every game counts)/i.test(input.body ?? "");
  return renderTemplate(!legacy && input.body ? input.body : DEFAULT_TEMPLATE[key], {
    name,
    visits: String(v),
    left: String(left),
    reward: reward?.label ?? "console rewards",
  });
}

/** WhatsApp chat link for an Indian mobile number with the message pre-filled. */
export function whatsappLink(phone: string, message: string) {
  const digits = (phone || "").replace(/\D/g, "");
  const e164 = digits.length === 10 ? `91${digits}` : digits.replace(/^0+/, "");
  return `https://wa.me/${e164}?text=${encodeURIComponent(message)}`;
}
