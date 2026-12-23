ALTER TABLE public.whatsapp_settings ADD COLUMN IF NOT EXISTS notice text;

-- Delivery reports and outbound message ids can arrive in either order; apply whichever comes second.
CREATE OR REPLACE FUNCTION public.whatsapp_on_status_event()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM public.whatsapp_apply_statuses(NEW.provider_message_id);
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.whatsapp_on_status_event() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER whatsapp_status_events_apply
AFTER INSERT ON public.whatsapp_status_events
FOR EACH ROW EXECUTE FUNCTION public.whatsapp_on_status_event();

CREATE OR REPLACE FUNCTION public.whatsapp_on_message_id()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM public.whatsapp_apply_statuses(NEW.provider_message_id);
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.whatsapp_on_message_id() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER whatsapp_messages_apply_statuses
AFTER UPDATE OF provider_message_id ON public.whatsapp_messages
FOR EACH ROW WHEN (NEW.provider_message_id IS NOT NULL)
EXECUTE FUNCTION public.whatsapp_on_message_id();