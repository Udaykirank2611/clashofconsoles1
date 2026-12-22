/** The only file that talks to WhatsApp. Calls go through the Lovable connector gateway. */
import type { WhatsAppTemplateSpec } from "./config";

const GATEWAY_URL = "https://connector-gateway.lovable.dev/whatsapp";

export interface WhatsAppKeys {
  lovable: string;
  connection: string;
}

/** Null until the owner links WhatsApp; nothing is sent before that. */
export function whatsappKeys(): WhatsAppKeys | null {
  const lovable = process.env["LOVABLE_API_KEY"];
  const connection = process.env["WHATSAPP_API_KEY"];
  return lovable && connection ? { lovable, connection } : null;
}

const headers = (keys: WhatsAppKeys) => ({
  Authorization: `Bearer ${keys.lovable}`,
  "X-Connection-Api-Key": keys.connection,
  "Content-Type": "application/json",
});

export type SendResult =
  | { ok: true; id: string }
  /** `unknown` = the request may have reached WhatsApp, so it must not be resent blindly. */
  | { ok: false; error: string; unknown: boolean };

export async function sendTemplate(
  keys: WhatsAppKeys,
  input: { phone: string; template: string; language: string; params: string[] },
): Promise<SendResult> {
  let response: Response;
  try {
    response = await fetch(`${GATEWAY_URL}/messages`, {
      method: "POST",
      headers: headers(keys),
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to: `91${input.phone}`,
        type: "template",
        template: {
          name: input.template,
          language: { code: input.language },
          components: [
            { type: "body", parameters: input.params.map((text) => ({ type: "text", text })) },
          ],
        },
      }),
    });
  } catch (error) {
    return { ok: false, unknown: true, error: `No answer from WhatsApp: ${String(error)}` };
  }
  const text = await response.text();
  if (!response.ok) {
    console.error(`WhatsApp send failed [${response.status}]: ${text}`);
    return { ok: false, unknown: false, error: `[${response.status}] ${text.slice(0, 600)}` };
  }
  try {
    const id = (JSON.parse(text) as { messages?: { id?: string }[] }).messages?.[0]?.id;
    if (id) return { ok: true, id };
  } catch {
    /* fall through */
  }
  return { ok: false, unknown: true, error: `Unexpected answer from WhatsApp: ${text.slice(0, 300)}` };
}

export interface RemoteTemplate {
  name: string;
  status: string;
  language: string;
}

export async function listTemplates(keys: WhatsAppKeys): Promise<RemoteTemplate[]> {
  const response = await fetch(`${GATEWAY_URL}/message_templates?fields=name,status,language&limit=200`, {
    headers: headers(keys),
  });
  const text = await response.text();
  if (!response.ok) {
    console.error(`WhatsApp template list failed [${response.status}]: ${text}`);
    throw new Error(`[${response.status}] ${text.slice(0, 400)}`);
  }
  return ((JSON.parse(text) as { data?: RemoteTemplate[] }).data ?? []).map((t) => ({
    name: t.name,
    status: t.status,
    language: t.language,
  }));
}

export async function createTemplate(
  keys: WhatsAppKeys,
  input: { name: string; language: string; spec: WhatsAppTemplateSpec },
): Promise<{ ok: boolean; error?: string }> {
  const response = await fetch(`${GATEWAY_URL}/message_templates`, {
    method: "POST",
    headers: headers(keys),
    body: JSON.stringify({
      name: input.name,
      language: input.language,
      category: input.spec.category,
      components: [
        { type: "BODY", text: input.spec.body, example: { body_text: [input.spec.example] } },
      ],
    }),
  });
  const text = await response.text();
  if (!response.ok) {
    console.error(`WhatsApp template create failed [${response.status}]: ${text}`);
    return { ok: false, error: `[${response.status}] ${text.slice(0, 400)}` };
  }
  return { ok: true };
}
