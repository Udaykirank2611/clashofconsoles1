import { createFileRoute } from "@tanstack/react-router";
import { verifyWebhookRequest } from "@lovable.dev/webhooks-js";
import type { Json } from "@/integrations/supabase/types";

/** Receives WhatsApp delivery reports and incoming messages forwarded by Lovable. */
export const Route = createFileRoute("/api/public/whatsapp/webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const secret = process.env["WHATSAPP_API_KEY"];
        if (!secret) return new Response("WhatsApp is not linked", { status: 401 });

        let verified: { body: string; payload: unknown };
        try {
          verified = await verifyWebhookRequest({ req: request, secret, maxBodyBytes: 4 * 1024 * 1024 });
        } catch {
          return new Response("Invalid signature", { status: 401 });
        }
        const deliveryId = request.headers.get("x-lovable-delivery")?.trim();
        const event = request.headers.get("x-lovable-event")?.trim();
        if (!deliveryId || !event) return new Response("Missing delivery headers", { status: 400 });

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { processWebhookEvent, recoverWebhookEvents } = await import("@/lib/whatsapp/dispatch.server");

        const payload = (
          verified.payload && typeof verified.payload === "object" ? verified.payload : { raw: verified.body }
        ) as NonNullable<Json>;
        const { error: insertError } = await supabaseAdmin
          .from("whatsapp_webhook_events")
          .upsert({ delivery_id: deliveryId, event, payload }, { onConflict: "delivery_id", ignoreDuplicates: true });
        if (insertError) {
          console.error(`WhatsApp inbox write failed: ${insertError.message}`);
          return new Response("Could not store delivery", { status: 500 });
        }
        const { data: row, error: readError } = await supabaseAdmin
          .from("whatsapp_webhook_events")
          .select("id, event, payload, received_at, attempts, processed_at")
          .eq("delivery_id", deliveryId)
          .maybeSingle();
        if (readError || !row) {
          console.error(`WhatsApp inbox read failed: ${readError?.message ?? "row missing"}`);
          return new Response("Could not store delivery", { status: 500 });
        }

        // Stored: from here the answer is always 200; the row itself is the retry.
        try {
          if (!row.processed_at) await processWebhookEvent(row);
          await recoverWebhookEvents(3, row.id);
        } catch (error) {
          console.error(`WhatsApp delivery processing failed: ${String(error)}`);
        }
        return new Response("ok");
      },
    },
  },
});
