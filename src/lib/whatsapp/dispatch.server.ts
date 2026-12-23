/**
 * Sends queued WhatsApp messages, queues come-back reminders and applies
 * stored delivery reports. Does nothing until WhatsApp is linked.
 */
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import type { Database, Json } from "@/integrations/supabase/types";
import {
  bookingConfirmationParams,
  indiaNow,
  reminderHours,
  rewardParams,
  WHATSAPP_TEMPLATES,
  type WhatsAppKind,
} from "./config";
import { listTemplates, sendTemplate, whatsappKeys, type WhatsAppKeys } from "./send.server";

type Settings = Database["public"]["Tables"]["whatsapp_settings"]["Row"];
type Message = Database["public"]["Tables"]["whatsapp_messages"]["Row"];
type WebhookRow = Database["public"]["Tables"]["whatsapp_webhook_events"]["Row"];

export interface RunResult {
  linked: boolean;
  paused: boolean;
  sent: number;
  failed: number;
  skipped: number;
  waitingApproval: number;
}

const STALE_SENDING_MS = 10 * 60_000;
const MAX_AGE_MS = 24 * 60 * 60_000;
const nowIso = () => new Date().toISOString();

export async function loadSettings(): Promise<Settings> {
  const { data, error } = await supabaseAdmin.from("whatsapp_settings").select("*").maybeSingle();
  if (error || !data) throw new Error(`WhatsApp settings unavailable: ${error?.message ?? "missing row"}`);
  return data;
}

/** Keeps the "linked" flag (which lets bookings queue messages) in step with the connection. */
export async function syncLinked(settings: Settings, connected: boolean): Promise<Settings> {
  if (settings.linked === connected) return settings;
  const { error } = await supabaseAdmin
    .from("whatsapp_settings")
    .update({ linked: connected, updated_at: nowIso() })
    .eq("id", true);
  if (error) throw new Error(`Could not update WhatsApp link state: ${error.message}`);
  return { ...settings, linked: connected };
}

export async function optedOut(phones: string[]): Promise<Set<string>> {
  const unique = [...new Set(phones)];
  const found = new Set<string>();
  for (let i = 0; i < unique.length; i += 300) {
    const { data, error } = await supabaseAdmin
      .from("whatsapp_optouts")
      .select("phone")
      .in("phone", unique.slice(i, i + 300));
    if (error) throw new Error(`Could not read the exception list: ${error.message}`);
    for (const row of data ?? []) found.add(row.phone);
  }
  return found;
}

async function visitsByPhone(phones: string[]): Promise<Map<string, number>> {
  const visits = new Map<string, number>();
  const unique = [...new Set(phones)];
  for (let i = 0; i < unique.length; i += 300) {
    const { data, error } = await supabaseAdmin
      .from("customers")
      .select("phone, total_visits")
      .in("phone", unique.slice(i, i + 300));
    if (error) throw new Error(`Could not read customer visits: ${error.message}`);
    for (const row of data ?? []) visits.set(row.phone, Number(row.total_visits ?? 0));
  }
  return visits;
}

/** Template name → approval status, or null when WhatsApp could not be asked. */
export async function templateStatuses(keys: WhatsAppKeys, language: string): Promise<Map<string, string> | null> {
  try {
    const map = new Map<string, string>();
    for (const t of await listTemplates(keys)) {
      if (t.language === language || !map.has(t.name)) map.set(t.name, String(t.status).toUpperCase());
    }
    return map;
  } catch {
    return null;
  }
}

/** A message stuck in "sending" may have reached the customer, so it is closed, never resent. */
async function closeStale() {
  const { error } = await supabaseAdmin
    .from("whatsapp_messages")
    .update({
      status: "failed",
      failed_at: nowIso(),
      updated_at: nowIso(),
      error: "Outcome unknown — not sent again to avoid a duplicate message.",
    })
    .eq("status", "sending")
    .lt("claimed_at", new Date(Date.now() - STALE_SENDING_MS).toISOString());
  if (error) console.error(`WhatsApp stale cleanup failed: ${error.message}`);
}

async function queueReminders(settings: Settings) {
  if (!settings.reminder_enabled || !reminderHours()) return;
  const hourAgo = new Date(Date.now() - 60 * 60_000).toISOString();
  const { data: claimed, error: claimError } = await supabaseAdmin
    .from("whatsapp_settings")
    .update({ last_reminder_run_at: nowIso() })
    .eq("id", true)
    .or(`last_reminder_run_at.is.null,last_reminder_run_at.lt.${hourAgo}`)
    .select("id");
  if (claimError) throw new Error(`Could not start the reminder check: ${claimError.message}`);
  if (!claimed?.length) return;

  const { data: due, error } = await supabaseAdmin.rpc("whatsapp_due_reminders", {
    p_days: settings.reminder_days,
  });
  if (error) throw new Error(`Could not find customers to remind: ${error.message}`);
  const list = due ?? [];
  if (!list.length) return;
  const phones = list.map((r) => r.phone);
  const [blocked, visits] = await Promise.all([optedOut(phones), visitsByPhone(phones)]);
  const rows = list
    .filter((r) => !blocked.has(r.phone))
    .map((r) => ({
      kind: "reminder",
      phone: r.phone,
      customer_name: r.name,
      dedupe_key: `reminder:${r.phone}:${r.last_visit}`,
      template_name: settings.reminder_template,
      params: rewardParams(r.name, visits.get(r.phone) ?? 0) as Json,
    }));
  if (!rows.length) return;
  const { error: insertError } = await supabaseAdmin
    .from("whatsapp_messages")
    .upsert(rows, { onConflict: "dedupe_key", ignoreDuplicates: true });
  if (insertError) throw new Error(`Could not queue reminders: ${insertError.message}`);
}

const templateFor = (settings: Settings, kind: WhatsAppKind) => settings[WHATSAPP_TEMPLATES[kind].settingKey];

async function pickQueued(max: number): Promise<Message[]> {
  const pick = async (promotion: boolean, limit: number) => {
    let query = supabaseAdmin.from("whatsapp_messages").select("id").eq("status", "queued");
    query = promotion ? query.eq("kind", "promotion") : query.neq("kind", "promotion");
    const { data, error } = await query.order("created_at").limit(limit);
    if (error) throw new Error(`Could not read queued messages: ${error.message}`);
    return (data ?? []).map((r) => r.id);
  };
  const ids = await pick(false, max);
  if (ids.length < max) ids.push(...(await pick(true, max - ids.length)));
  if (!ids.length) return [];
  const { data, error } = await supabaseAdmin
    .from("whatsapp_messages")
    .update({ status: "sending", claimed_at: nowIso(), updated_at: nowIso() })
    .in("id", ids)
    .eq("status", "queued")
    .select("*");
  if (error) throw new Error(`Could not claim queued messages: ${error.message}`);
  return data ?? [];
}

async function finish(id: string, patch: Database["public"]["Tables"]["whatsapp_messages"]["Update"]) {
  const { error } = await supabaseAdmin
    .from("whatsapp_messages")
    .update({ ...patch, updated_at: nowIso() })
    .eq("id", id);
  if (error) console.error(`WhatsApp message ${id} could not be updated: ${error.message}`);
}

async function sendQueued(keys: WhatsAppKeys, settings: Settings, max: number) {
  const result = { sent: 0, failed: 0, skipped: 0, waitingApproval: 0 };
  const batch = await pickQueued(max);
  if (!batch.length) return result;

  const release = (ids: string[]) =>
    supabaseAdmin
      .from("whatsapp_messages")
      .update({ status: "queued", claimed_at: null, updated_at: nowIso() })
      .in("id", ids)
      .eq("status", "sending");

  let blocked: Set<string>;
  let visits: Map<string, number>;
  let approvals: Map<string, string> | null;
  const bookings = new Map<
    string,
    { reference: string; date: string; start: string | null; end: string | null; name: string | null; branch: string | null }
  >();
  try {
    const bookingIds = [...new Set(batch.map((m) => m.booking_id).filter((id): id is string => Boolean(id)))];
    const [b, v, a, rows] = await Promise.all([
      optedOut(batch.map((m) => m.phone)),
      visitsByPhone(batch.filter((m) => m.kind === "thank_you").map((m) => m.phone)),
      templateStatuses(keys, settings.language),
      bookingIds.length
        ? supabaseAdmin
            .from("bookings")
            .select("id, reference, booking_date, start_time, end_time, customer_name, branches(name)")
            .in("id", bookingIds)
        : Promise.resolve({ data: [], error: null }),
    ]);
    if (rows.error) throw new Error(rows.error.message);
    blocked = b;
    visits = v;
    approvals = a;
    for (const row of rows.data ?? []) {
      const branch = row.branches as { name?: string | null } | null;
      bookings.set(row.id, {
        reference: row.reference,
        date: row.booking_date,
        start: row.start_time,
        end: row.end_time,
        name: row.customer_name,
        branch: branch?.name ?? null,
      });
    }
  } catch (error) {
    await release(batch.map((m) => m.id));
    throw error;
  }

  const today = indiaNow().date;
  const one = async (m: Message) => {
    const kind = m.kind as WhatsAppKind;
    const skip = async (reason: string) => {
      result.skipped += 1;
      await finish(m.id, { status: "skipped", error: reason });
    };
    if (blocked.has(m.phone)) return skip("On the exception list.");
    if (kind !== "promotion" && Date.now() - new Date(m.created_at).getTime() > MAX_AGE_MS) {
      return skip("Too old to send.");
    }
    const template = m.template_name ?? templateFor(settings, kind);
    let params = Array.isArray(m.params) ? m.params.map(String) : null;
    if (!params) {
      const booking = m.booking_id ? bookings.get(m.booking_id) : undefined;
      if (!booking) return skip("The booking no longer exists.");
      if (kind === "booking_confirmation") {
        if (booking.date < today) return skip("The booking date has passed.");
        params = bookingConfirmationParams(booking);
      } else {
        params = rewardParams(booking.name ?? m.customer_name, visits.get(m.phone) ?? 0);
      }
    }
    if (approvals && approvals.get(template) !== "APPROVED") {
      result.waitingApproval += 1;
      await release([m.id]);
      return;
    }
    const sent = await sendTemplate(keys, { phone: m.phone, template, language: settings.language, params });
    if (sent.ok) {
      result.sent += 1;
      await finish(m.id, {
        status: "accepted",
        provider_message_id: sent.id,
        accepted_at: nowIso(),
        template_name: template,
        params: params as Json,
        error: null,
      });
    } else {
      result.failed += 1;
      await finish(m.id, {
        status: "failed",
        failed_at: nowIso(),
        template_name: template,
        params: params as Json,
        error: sent.unknown ? `Outcome unknown — not sent again. ${sent.error}` : sent.error,
      });
    }
  };
  for (let i = 0; i < batch.length; i += 5) {
    await Promise.all(
      batch.slice(i, i + 5).map((m) =>
        one(m).catch(async (error) => {
          result.failed += 1;
          await finish(m.id, { status: "failed", failed_at: nowIso(), error: `Outcome unknown — ${String(error)}` });
        }),
      ),
    );
  }
  return result;
}

/** One bounded pass: safe to call often and from several places at once. */
export async function runWhatsApp(max = 15): Promise<RunResult> {
  const idle: RunResult = { linked: false, paused: false, sent: 0, failed: 0, skipped: 0, waitingApproval: 0 };
  const keys = whatsappKeys();
  if (!keys) return idle;
  const settings = await syncLinked(await loadSettings(), true);
  await recoverWebhookEvents(5).catch((e) => console.error(`WhatsApp report recovery failed: ${String(e)}`));
  if (!settings.enabled) return { ...idle, linked: true, paused: true };
  await closeStale();
  await queueReminders(settings).catch((e) => console.error(`WhatsApp reminders failed: ${String(e)}`));
  return { ...idle, linked: true, ...(await sendQueued(keys, settings, max)) };
}

/* ---------- delivery reports ---------- */

type Change = {
  statuses?: { id?: string; status?: string; timestamp?: string; recipient_id?: string; errors?: unknown }[];
  event?: string;
  ban_info?: { waba_ban_state?: string };
};

const changeValue = (payload: Json): Change => {
  const p = payload as { entry?: { changes?: { value?: Change }[] }[] } | null;
  return p?.entry?.[0]?.changes?.[0]?.value ?? {};
};

async function applyEvent(row: Pick<WebhookRow, "event" | "payload" | "received_at">) {
  const value = changeValue(row.payload);
  if (row.event === "whatsapp.status") {
    const rows = (value.statuses ?? [])
      .filter((s) => s.id && s.status)
      .map((s) => {
        const at = Number(s.timestamp) * 1000;
        return {
          provider_message_id: String(s.id),
          status: String(s.status),
          status_at: Number.isFinite(at) && at > 0 ? new Date(at).toISOString() : row.received_at,
          recipient: s.recipient_id ?? null,
          errors: (s.errors ?? null) as Json,
        };
      });
    if (!rows.length) return;
    const { error } = await supabaseAdmin
      .from("whatsapp_status_events")
      .upsert(rows, { onConflict: "provider_message_id,status,status_at", ignoreDuplicates: true });
    if (error) throw new Error(error.message);
    return;
  }
  if (row.event === "whatsapp.account_update") {
    const event = String(value.event ?? "");
    const lost =
      event === "PARTNER_REMOVED" ||
      event === "PARTNER_APP_UNINSTALLED" ||
      (event === "DISABLED_UPDATE" && value.ban_info?.waba_ban_state === "DISABLE");
    const patch =
      lost
        ? { enabled: false, notice: "WhatsApp was disconnected. Reconnect it under Connectors → WhatsApp, then switch messages back on." }
        : event === "ACCOUNT_OFFBOARDED"
          ? { enabled: false, notice: "The WhatsApp number was moved to a new device. Messages are paused until it reconnects." }
          : event === "ACCOUNT_RECONNECTED"
            ? { enabled: true, notice: null }
            : null;
    if (!patch) return;
    const { error } = await supabaseAdmin
      .from("whatsapp_settings")
      .update({ ...patch, updated_at: nowIso() })
      .eq("id", true);
    if (error) throw new Error(error.message);
  }
  // Every other event (incoming messages, template reviews…) is kept in the inbox as received.
}

/** Processes one stored delivery; failures stay pending with their error and a later retry time. */
export async function processWebhookEvent(row: Pick<WebhookRow, "id" | "event" | "payload" | "received_at" | "attempts">) {
  try {
    await applyEvent(row);
    const { error } = await supabaseAdmin
      .from("whatsapp_webhook_events")
      .update({ processed_at: nowIso(), processing_error: null, next_attempt_at: null })
      .eq("id", row.id);
    if (error) throw new Error(error.message);
  } catch (error) {
    const attempts = row.attempts + 1;
    const waitMinutes = Math.min(2 ** attempts, 60);
    console.error(`WhatsApp delivery ${row.id} failed (attempt ${attempts}): ${String(error)}`);
    await supabaseAdmin
      .from("whatsapp_webhook_events")
      .update({
        attempts,
        processing_error: String(error).slice(0, 500),
        next_attempt_at: new Date(Date.now() + waitMinutes * 60_000).toISOString(),
      })
      .eq("id", row.id);
  }
}

/** Retries stored deliveries that did not finish; the retry time moves on, so none can block the rest. */
export async function recoverWebhookEvents(limit: number, exceptId?: string) {
  let query = supabaseAdmin
    .from("whatsapp_webhook_events")
    .select("id, event, payload, received_at, attempts")
    .is("processed_at", null)
    .lt("attempts", 8)
    .or(`next_attempt_at.is.null,next_attempt_at.lte.${nowIso()}`);
  if (exceptId) query = query.neq("id", exceptId);
  const { data, error } = await query.order("next_attempt_at", { nullsFirst: true }).limit(limit);
  if (error) throw new Error(error.message);
  for (const row of data ?? []) await processWebhookEvent(row);
}
