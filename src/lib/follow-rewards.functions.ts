import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { FOLLOW_PLATFORMS, type FollowPlatform } from "@/lib/follow-rewards";

export interface FollowRewardRow {
  id: string;
  phone: string;
  platform: FollowPlatform;
  minutes: number;
  createdAt: string;
  customerName: string | null;
}

const phone = z
  .string()
  .trim()
  .transform((v) => v.replace(/\D/g, "").slice(-10))
  .refine((v) => /^[6-9]\d{9}$/.test(v), "Enter a valid 10-digit mobile number");
const platform = z.enum(FOLLOW_PLATFORMS);

/** Public: which follow rewards staff have granted to this number. */
export const lookupFollowRewards = createServerFn({ method: "POST" })
  .inputValidator((i: unknown) => z.object({ phone }).parse(i))
  .handler(async ({ data }): Promise<{ platforms: FollowPlatform[] }> => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: rows } = await supabaseAdmin
      .from("follow_rewards")
      .select("platform")
      .eq("phone", data.phone);
    return { platforms: (rows ?? []).map((r) => r.platform as FollowPlatform) };
  });

async function isStaff(context: { supabase: any; userId: string }) {
  const { data: role } = await context.supabase
    .from("user_roles")
    .select("id")
    .eq("user_id", context.userId)
    .limit(1)
    .maybeSingle();
  return Boolean(role);
}

export const listFollowRewards = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<FollowRewardRow[]> => {
    if (!(await isStaff(context))) return [];
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: rows } = await supabaseAdmin
      .from("follow_rewards")
      .select("id, phone, platform, minutes, created_at")
      .order("created_at", { ascending: false })
      .limit(1000);
    const list = rows ?? [];
    const phones = [...new Set(list.map((r) => r.phone))];
    const names = new Map<string, string>();
    if (phones.length) {
      const { data: customers } = await supabaseAdmin
        .from("customers")
        .select("phone, name")
        .in("phone", phones);
      for (const c of customers ?? []) names.set(c.phone, c.name);
    }
    return list.map((r) => ({
      id: r.id,
      phone: r.phone,
      platform: r.platform as FollowPlatform,
      minutes: r.minutes,
      createdAt: r.created_at,
      customerName: names.get(r.phone) ?? null,
    }));
  });

export const addFollowReward = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => z.object({ phone, platform }).parse(i))
  .handler(async ({ data, context }): Promise<{ ok: boolean; message?: string }> => {
    if (!(await isStaff(context))) return { ok: false, message: "You cannot add follow rewards." };
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin
      .from("follow_rewards")
      .insert({ phone: data.phone, platform: data.platform, created_by: context.userId });
    if (error) {
      return {
        ok: false,
        message:
          error.code === "23505"
            ? "This number already has that follow reward."
            : "Could not add the follow reward.",
      };
    }
    return { ok: true };
  });

export const removeFollowReward = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => z.object({ id: z.string().uuid() }).parse(i))
  .handler(async ({ data, context }): Promise<{ ok: boolean; message?: string }> => {
    if (!(await isStaff(context))) return { ok: false, message: "You cannot remove follow rewards." };
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("follow_rewards").delete().eq("id", data.id);
    if (error) return { ok: false, message: "Could not remove the follow reward." };
    return { ok: true };
  });
