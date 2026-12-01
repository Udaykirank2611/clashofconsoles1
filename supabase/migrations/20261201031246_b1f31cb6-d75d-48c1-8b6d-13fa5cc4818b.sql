ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS loyalty_visit integer, ADD COLUMN IF NOT EXISTS loyalty_percent integer NOT NULL DEFAULT 0, ADD COLUMN IF NOT EXISTS loyalty_discount_amount numeric NOT NULL DEFAULT 0, ADD COLUMN IF NOT EXISTS loyalty_counted boolean NOT NULL DEFAULT false;
UPDATE public.bookings SET loyalty_counted = true WHERE status = 'completed' AND loyalty_counted = false;
CREATE OR REPLACE FUNCTION public.console_visit_reward(_visit integer) RETURNS jsonb LANGUAGE sql IMMUTABLE SET search_path = public AS $$
SELECT CASE ((_visit - 1) % 10) + 1 WHEN 2 THEN '{"minutes":15,"percent":0}'::jsonb WHEN 3 THEN '{"minutes":0,"percent":10}'::jsonb WHEN 4 THEN '{"minutes":15,"percent":0}'::jsonb WHEN 5 THEN '{"minutes":0,"percent":0,"item":"soft_drink"}'::jsonb WHEN 6 THEN '{"minutes":0,"percent":15}'::jsonb WHEN 7 THEN '{"minutes":30,"percent":0}'::jsonb WHEN 8 THEN '{"minutes":0,"percent":0,"item":"snack"}'::jsonb WHEN 9 THEN '{"minutes":0,"percent":20}'::jsonb WHEN 10 THEN '{"minutes":60,"percent":0}'::jsonb ELSE NULL END;
$$;
REVOKE ALL ON FUNCTION public.console_visit_reward(integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.console_visit_reward(integer) TO service_role;
CREATE OR REPLACE FUNCTION public.sync_console_visit_reward() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE target integer := NEW.total_visits + 1; reward jsonb;
BEGIN
reward := public.console_visit_reward(target);
UPDATE public.rewards SET status = 'expired' WHERE phone = NEW.phone AND status = 'available' AND booking_id IS NULL;
IF reward IS NOT NULL THEN
INSERT INTO public.rewards(phone, status, minutes, earned_at_visit, expires_at_visit) VALUES (NEW.phone, 'available', (reward->>'minutes')::integer, NEW.total_visits, target);
END IF;
RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.sync_console_visit_reward() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.sync_console_visit_reward() TO service_role;
CREATE TRIGGER customers_console_visit_reward AFTER INSERT OR UPDATE OF total_visits ON public.customers FOR EACH ROW EXECUTE FUNCTION public.sync_console_visit_reward();
CREATE OR REPLACE FUNCTION public.reserve_console_visit_reward() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_phone text; v_visits integer; v_reward jsonb; v_reward_id uuid;
BEGIN
IF NEW.loyalty_visit IS NULL THEN RETURN NEW; END IF;
IF NEW.booking_type = 'group' OR NEW.pass_id IS NOT NULL OR NEW.pass_minutes > 0 OR NOT EXISTS (SELECT 1 FROM public.gaming_stations s WHERE s.id = NEW.station_id AND s.station_type = 'console') THEN RAISE EXCEPTION 'LOYALTY_VISIT_CHANGED'; END IF;
v_phone := right(regexp_replace(NEW.customer_phone, '[^0-9]', '', 'g'), 10);
INSERT INTO public.customers(phone, name, total_visits) VALUES (v_phone, NEW.customer_name, 0) ON CONFLICT DO NOTHING;
SELECT total_visits INTO v_visits FROM public.customers c WHERE c.phone = v_phone FOR UPDATE;
IF NEW.loyalty_visit <> v_visits + 1 THEN RAISE EXCEPTION 'LOYALTY_VISIT_CHANGED'; END IF;
v_reward := public.console_visit_reward(NEW.loyalty_visit);
IF v_reward IS NULL THEN RETURN NEW; END IF;
IF NEW.reward_minutes <> (v_reward->>'minutes')::integer OR NEW.loyalty_percent <> (v_reward->>'percent')::integer THEN RAISE EXCEPTION 'LOYALTY_VISIT_CHANGED'; END IF;
IF EXISTS (SELECT 1 FROM public.rewards r JOIN public.bookings b ON b.id = r.booking_id WHERE r.phone = v_phone AND r.expires_at_visit = NEW.loyalty_visit AND r.status = 'available' AND b.status NOT IN ('cancelled', 'expired', 'completed')) THEN RAISE EXCEPTION 'LOYALTY_VISIT_RESERVED'; END IF;
SELECT id INTO v_reward_id FROM public.rewards r WHERE r.phone = v_phone AND status = 'available' AND booking_id IS NULL AND expires_at_visit = NEW.loyalty_visit ORDER BY created_at DESC LIMIT 1;
IF v_reward_id IS NULL THEN
INSERT INTO public.rewards(phone, status, minutes, earned_at_visit, expires_at_visit, booking_id) VALUES (v_phone, 'available', (v_reward->>'minutes')::integer, v_visits, NEW.loyalty_visit, NEW.id);
ELSE UPDATE public.rewards SET booking_id = NEW.id WHERE id = v_reward_id;
END IF;
RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.reserve_console_visit_reward() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.reserve_console_visit_reward() TO service_role;
CREATE TRIGGER bookings_loyalty_reservation AFTER INSERT ON public.bookings FOR EACH ROW EXECUTE FUNCTION public.reserve_console_visit_reward();
CREATE OR REPLACE FUNCTION public.apply_booking_completion() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_phone text; v_visits integer; v_qualifies boolean;
BEGIN
IF NEW.status <> 'completed' OR NEW.loyalty_counted THEN RETURN NEW; END IF;
IF TG_OP = 'UPDATE' AND OLD.status = 'completed' THEN RETURN NEW; END IF;
v_phone := right(regexp_replace(coalesce(NEW.customer_phone, ''), '[^0-9]', '', 'g'), 10);
IF length(v_phone) <> 10 THEN RETURN NEW; END IF;
v_qualifies := NEW.pass_id IS NULL AND coalesce(NEW.pass_minutes, 0) = 0 AND coalesce(NEW.booking_type, 'single') <> 'group' AND EXISTS (SELECT 1 FROM public.gaming_stations s WHERE s.id = NEW.station_id AND s.station_type = 'console');
IF NOT v_qualifies THEN RETURN NEW; END IF;
UPDATE public.bookings SET loyalty_counted = true WHERE id = NEW.id;
UPDATE public.rewards SET status = 'used' WHERE booking_id = NEW.id AND status = 'available';
INSERT INTO public.customers(phone, name, total_visits) VALUES (v_phone, NEW.customer_name, 1) ON CONFLICT (phone) DO UPDATE SET total_visits = public.customers.total_visits + 1 RETURNING total_visits INTO v_visits;
UPDATE public.rewards SET status = 'expired' WHERE phone = v_phone AND status = 'available' AND expires_at_visit <= v_visits;
RETURN NEW;
END;
$$;
UPDATE public.rewards SET status = 'expired' WHERE status = 'available' AND booking_id IS NULL;
INSERT INTO public.rewards(phone, status, minutes, earned_at_visit, expires_at_visit) SELECT c.phone, 'available', (public.console_visit_reward(c.total_visits + 1)->>'minutes')::integer, c.total_visits, c.total_visits + 1 FROM public.customers c WHERE public.console_visit_reward(c.total_visits + 1) IS NOT NULL;
DO $$ BEGIN EXECUTE replace(pg_get_functiondef('public.notify_booking_updated()'::regprocedure), 'Free 30 minute reward used', 'Console visit reward used'); END $$;