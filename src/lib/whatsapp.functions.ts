import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  PROMO_MAX_LENGTH,
  promotionParams,
  WHATSAPP_KINDS,
  WHATSAPP_TEMPLATES,
  type WhatsAppKind,
} from "@/lib/whatsapp/config";

export type TemplateState = "approved" | "pending" | "rejected" | "missing" | "unknown";

export interface WhatsAppOverview {
  allowed: boolean;
  connected: boolean;
  settings: {
    enabled: boolean;
    bookingEnabled: boolean;
    thanksEnabled: boolean;
    reminderEnabled: boolean;
    reminderDays: number;
    notice: string | null;
  };
  templates: { kind: WhatsAppKind; name: string; state: TemplateState }[];
  queued: number;
  messages: {
    id: string;
    kind: WhatsAppKind;
    phone: string;
    name: string | null;
    status: string;
    error: string | null;
    createdAt: string;
  }[];
  optouts: { phone: string; note: string | null; createdAt: string }[];
  campaigns: { id: string; message: string; fromDate: string; toDate: string; recipients: number; createdAt: string }[];
}

const phone = z
  .string()
  .trim()
  .transform((v) => v.replace(/\D/g, "").slice(-10))
  .refine((v) => /^[6-9]\d{9}$/.test(v), "Enter a valid 10-digit mobile number");
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const audience = z
  .object({ from: day, to: day, branchId: z.string().uuid().nullable() })
  .refine((v) => v.from <= v.to, "The start date must be on or before the end date");

async function isStaff(context: { supabase: any; userId: string }) {
  const { data: role } = await context.supabase
    .from("user_roles")
    .select("id")
    .eq("user_id", context.userId)
    .limit(1)
    .maybeSingle();
  return Boolean(role);
}

const stateOf = (status: string | undefined | null, known: boolean): TemplateState => {
  if (!known) return "unknown";
  if (!status) return "missing";
  if (status === "APPROVED") return "approved";
  if (status === "REJECTED") return "rejected";
  return "pending";
};

async function audiencePhones(input: { from: string; to: string; branchId: string | null }) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { optedOut } = await import("@/lib/whatsapp/dispatch.server");
  const people: { phone: string; name: string }[] = [];
  for (let offset = 0; ; offset += 1000) {
    const { data, error } = await supabaseAdmin
      .rpc("whatsapp_audience", {
        p_from: input.from,
        p_to: input.to,
        p_branch: input.branchId as unknown as string,
      })
      .order("phone")
      .range(offset, offset + 999);
    if (error) throw new Error(`Could not read customers: ${error.message}`);
    people.push(...(data ?? []));
    if ((data ?? []).length < 1000) break;
  }
  const blocked = await optedOut(people.map((p) => p.phone));
  const seen = new Set<string>();
  return people.filter((p) => !blocked.has(p.phone) && !seen.has(p.phone) && Boolean(seen.add(p.phone)));
}

export const getWhatsAppOverview = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<WhatsAppOverview> => {
    const empty: WhatsAppOverview = {
      allowed: false,
      connected: false,
      settings: { enabled: true, bookingEnabled: true, thanksEnabled: true, reminderEnabled: true, reminderDays: 5, notice: null },
      templates: [],
      queued: 0,
      messages: [],
      optouts: [],
      campaigns: [],
    };
    if (!(await isStaff(context))) return empty;
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { loadSettings, syncLinked, templateStatuses } = await import("@/lib/whatsapp/dispatch.server");
    const { whatsappKeys } = await import("@/lib/whatsapp/send.server");
    const keys = whatsappKeys();
    const settings = await syncLinked(await loadSettings(), Boolean(keys));
    const [statuses, queued, messages, optouts, campaigns] = await Promise.all([
      keys ? templateStatuses(keys, settings.language) : Promise.resolve(null),
      supabaseAdmin.from("whatsapp_messages").select("id", { count: "exact", head: true }).in("status", ["queued", "sending"]),
      supabaseAdmin
        .from("whatsapp_messages")
        .select("id, kind, phone, customer_name, status, error, created_at")
        .order("created_at", { ascending: false })
        .limit(40),
      supabaseAdmin.from("whatsapp_optouts").select("phone, note, created_at").order("created_at", { ascending: false }).limit(1000),
      supabaseAdmin
        .from("whatsapp_campaigns")
        .select("id, message, from_date, to_date, recipients, created_at")
        .order("created_at", { ascending: false })
        .limit(10),
    ]);
    return {
      allowed: true,
      connected: Boolean(keys),
      settings: {
        enabled: settings.enabled,
        bookingEnabled: settings.booking_enabled,
        thanksEnabled: settings.thanks_enabled,
        reminderEnabled: settings.reminder_enabled,
        reminderDays: settings.reminder_days,
        notice: settings.notice,
      },
      templates: WHATSAPP_KINDS.map((kind) => {
        const name = settings[WHATSAPP_TEMPLATES[kind].settingKey];
        return { kind, name, state: stateOf(statuses?.get(name), Boolean(statuses)) };
      }),
      queued: queued.count ?? 0,
      messages: (messages.data ?? []).map((m) => ({
        id: m.id,
        kind: m.kind as WhatsAppKind,
        phone: m.phone,
        name: m.customer_name,
        status: m.status,
        error: m.error,
        createdAt: m.created_at,
      })),
      optouts: (optouts.data ?? []).map((o) => ({ phone: o.phone, note: o.note, createdAt: o.created_at })),
      campaigns: (campaigns.data ?? []).map((c) => ({
        id: c.id,
        message: c.message,
        fromDate: c.from_date,
        toDate: c.to_date,
        recipients: c.recipients,
        createdAt: c.created_at,
      })),
    };
  });

export const saveWhatsAppSettings = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) =>
    z
      .object({
        enabled: z.boolean(),
        bookingEnabled: z.boolean(),
        thanksEnabled: z.boolean(),
        reminderEnabled: z.boolean(),
        reminderDays: z.number().int().min(1).max(90),
      })
      .parse(i),
  )
  .handler(async ({ data, context }): Promise<{ ok: boolean; message?: string }> => {
    if (!(await isStaff(context))) return { ok: false, message: "You cannot change message settings." };
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin
      .from("whatsapp_settings")
      .update({
        enabled: data.enabled,
        booking_enabled: data.bookingEnabled,
        thanks_enabled: data.thanksEnabled,
        reminder_enabled: data.reminderEnabled,
        reminder_days: data.reminderDays,
        ...(data.enabled ? { notice: null } : {}),
        updated_at: new Date().toISOString(),
      })
      .eq("id", true);
    return error ? { ok: false, message: "Could not save the message settings." } : { ok: true };
  });

export const addWhatsAppOptOut = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => z.object({ phone, note: z.string().trim().max(120).optional() }).parse(i))
  .handler(async ({ data, context }): Promise<{ ok: boolean; message?: string }> => {
    if (!(await isStaff(context))) return { ok: false, message: "You cannot change the exception list." };
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin
      .from("whatsapp_optouts")
      .insert({ phone: data.phone, note: data.note || null, created_by: context.userId });
    if (error) {
      return {
        ok: false,
        message: error.code === "23505" ? "This number is already on the exception list." : "Could not add this number.",
      };
    }
    return { ok: true };
  });

export const removeWhatsAppOptOut = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => z.object({ phone }).parse(i))
  .handler(async ({ data, context }): Promise<{ ok: boolean; message?: string }> => {
    if (!(await isStaff(context))) return { ok: false, message: "You cannot change the exception list." };
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("whatsapp_optouts").delete().eq("phone", data.phone);
    return error ? { ok: false, message: "Could not remove this number." } : { ok: true };
  });

/** How many customers an offer with these filters would reach (exception list already removed). */
export const countWhatsAppAudience = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => audience.parse(i))
  .handler(async ({ data, context }): Promise<{ count: number }> => {
    if (!(await isStaff(context))) return { count: 0 };
    return { count: (await audiencePhones(data)).length };
  });

export const sendWhatsAppOffer = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) =>
    audience.and(z.object({ message: z.string().trim().min(10).max(PROMO_MAX_LENGTH) })).parse(i),
  )
  .handler(async ({ data, context }): Promise<{ ok: boolean; message?: string; recipients?: number }> => {
    if (!(await isStaff(context))) return { ok: false, message: "You cannot send offers." };
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { loadSettings, syncLinked, templateStatuses } = await import("@/lib/whatsapp/dispatch.server");
    const { whatsappKeys } = await import("@/lib/whatsapp/send.server");
    const keys = whatsappKeys();
    if (!keys) return { ok: false, message: "WhatsApp is not linked yet, so the offer cannot be sent." };
    const settings = await syncLinked(await loadSettings(), true);
    if (!settings.enabled) return { ok: false, message: "WhatsApp messages are switched off. Switch them on first." };
    const statuses = await templateStatuses(keys, settings.language);
    if (statuses && statuses.get(settings.promo_template) !== "APPROVED") {
      return { ok: false, message: "WhatsApp has not approved the offer message wording yet." };
    }
    const people = await audiencePhones(data);
    if (!people.length) return { ok: false, message: "No customers match these dates." };
    const { data: campaign, error } = await supabaseAdmin
      .from("whatsapp_campaigns")
      .insert({
        message: data.message,
        from_date: data.from,
        to_date: data.to,
        branch_id: data.branchId,
        recipients: people.length,
        created_by: context.userId,
      })
      .select("id")
      .single();
    if (error || !campaign) return { ok: false, message: "Could not start this offer." };
    for (let i = 0; i < people.length; i += 500) {
      const { error: queueError } = await supabaseAdmin.from("whatsapp_messages").upsert(
        people.slice(i, i + 500).map((p) => ({
          kind: "promotion",
          phone: p.phone,
          customer_name: p.name,
          campaign_id: campaign.id,
          dedupe_key: `promotion:${campaign.id}:${p.phone}`,
          template_name: settings.promo_template,
          params: promotionParams(p.name, data.message),
        })),
        { onConflict: "dedupe_key", ignoreDuplicates: true },
      );
      if (queueError) return { ok: false, message: "The offer was only partly queued. Check the message log." };
    }
    return { ok: true, recipients: people.length };
  });

/** Sends the wording of any message WhatsApp does not have yet for approval. */
export const submitWhatsAppTemplates = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<{ ok: boolean; message: string }> => {
    if (!(await isStaff(context))) return { ok: false, message: "You cannot do this." };
    const { loadSettings, templateStatuses } = await import("@/lib/whatsapp/dispatch.server");
    const { createTemplate, whatsappKeys } = await import("@/lib/whatsapp/send.server");
    const keys = whatsappKeys();
    if (!keys) return { ok: false, message: "WhatsApp is not linked yet." };
    const settings = await loadSettings();
    const statuses = await templateStatuses(keys, settings.language);
    if (!statuses) return { ok: false, message: "WhatsApp could not be reached. Try again in a minute." };
    let created = 0;
    for (const kind of WHATSAPP_KINDS) {
      const spec = WHATSAPP_TEMPLATES[kind];
      const name = settings[spec.settingKey];
      if (statuses.has(name)) continue;
      const res = await createTemplate(keys, { name, language: settings.language, spec });
      if (!res.ok) return { ok: false, message: `WhatsApp did not accept "${name}": ${res.error ?? "unknown reason"}` };
      created += 1;
    }
    return {
      ok: true,
      message: created
        ? `${created} message${created === 1 ? "" : "s"} sent to WhatsApp for approval. This can take up to 48 hours.`
        : "All four messages are already with WhatsApp.",
    };
  });

/** Sends whatever is waiting. The admin panel calls this while it is open. */
export const runWhatsAppQueue = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<{ linked: boolean; sent: number; failed: number }> => {
    if (!(await isStaff(context))) return { linked: false, sent: 0, failed: 0 };
    const { runWhatsApp } = await import("@/lib/whatsapp/dispatch.server");
    try {
      const r = await runWhatsApp();
      return { linked: r.linked, sent: r.sent, failed: r.failed };
    } catch (error) {
      console.error(`WhatsApp queue run failed: ${String(error)}`);
      return { linked: true, sent: 0, failed: 0 };
    }
  });
