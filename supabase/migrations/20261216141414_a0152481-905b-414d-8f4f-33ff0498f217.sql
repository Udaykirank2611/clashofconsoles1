ALTER TABLE public.bookings ADD COLUMN follow_reward_minutes integer NOT NULL DEFAULT 0 CHECK (follow_reward_minutes >= 0);
ALTER TABLE public.follow_rewards ADD COLUMN used_booking_id uuid REFERENCES public.bookings(id) ON DELETE SET NULL;
CREATE INDEX follow_rewards_used_booking_id_idx ON public.follow_rewards (used_booking_id);

CREATE OR REPLACE FUNCTION public.reserve_console_visit_reward()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE v_phone text; v_visits integer; v_reward jsonb; v_reward_id uuid;
BEGIN
IF NEW.loyalty_visit IS NULL THEN RETURN NEW; END IF;
IF NEW.start_time IS NULL OR NEW.start_time < (CASE WHEN EXTRACT(ISODOW FROM NEW.booking_date) IN (6, 7)
    THEN time '00:00' ELSE time '16:00' END) OR NEW.booking_type = 'group' OR NEW.pass_id IS NOT NULL OR NEW.pass_minutes > 0 OR NOT EXISTS (SELECT 1 FROM public.gaming_stations s WHERE s.id = NEW.station_id AND s.station_type = 'console') THEN RAISE EXCEPTION 'LOYALTY_VISIT_CHANGED'; END IF;
v_phone := right(regexp_replace(NEW.customer_phone, '[^0-9]', '', 'g'), 10);
INSERT INTO public.customers(phone, name, total_visits) VALUES (v_phone, NEW.customer_name, 0) ON CONFLICT DO NOTHING;
SELECT total_visits INTO v_visits FROM public.customers c WHERE c.phone = v_phone FOR UPDATE;
IF NEW.loyalty_visit <> v_visits + 1 THEN RAISE EXCEPTION 'LOYALTY_VISIT_CHANGED'; END IF;
v_reward := public.console_visit_reward(NEW.loyalty_visit);
IF v_reward IS NULL THEN RETURN NEW; END IF;
-- Follow-reward minutes ride on reward_minutes; compare only the loyalty part.
IF (NEW.reward_minutes - NEW.follow_reward_minutes) NOT IN (0, (v_reward->>'minutes')::integer) OR NEW.loyalty_percent <> (v_reward->>'percent')::integer THEN RAISE EXCEPTION 'LOYALTY_VISIT_CHANGED'; END IF;
IF EXISTS (SELECT 1 FROM public.rewards r JOIN public.bookings b ON b.id = r.booking_id WHERE r.phone = v_phone AND r.expires_at_visit = NEW.loyalty_visit AND r.status = 'available' AND b.status NOT IN ('cancelled', 'expired', 'completed')) THEN RAISE EXCEPTION 'LOYALTY_VISIT_RESERVED'; END IF;
SELECT id INTO v_reward_id FROM public.rewards r WHERE r.phone = v_phone AND status = 'available' AND booking_id IS NULL AND expires_at_visit = NEW.loyalty_visit ORDER BY created_at DESC LIMIT 1;
IF v_reward_id IS NULL THEN
INSERT INTO public.rewards(phone, status, minutes, earned_at_visit, expires_at_visit, booking_id) VALUES (v_phone, 'available', (v_reward->>'minutes')::integer, v_visits, NEW.loyalty_visit, NEW.id);
ELSE UPDATE public.rewards SET booking_id = NEW.id WHERE id = v_reward_id;
END IF;
RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.apply_booking_completion()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE v_phone text; v_visits integer; v_qualifies boolean;
BEGIN
IF NEW.status <> 'completed' OR NEW.loyalty_counted THEN RETURN NEW; END IF;
IF TG_OP = 'UPDATE' AND OLD.status = 'completed' THEN RETURN NEW; END IF;
v_phone := right(regexp_replace(coalesce(NEW.customer_phone, ''), '[^0-9]', '', 'g'), 10);
IF length(v_phone) <> 10 THEN RETURN NEW; END IF;
v_qualifies := NEW.start_time IS NOT NULL AND NEW.start_time >= (CASE WHEN EXTRACT(ISODOW FROM NEW.booking_date) IN (6, 7)
    THEN time '00:00' ELSE time '16:00' END) AND NEW.pass_id IS NULL AND coalesce(NEW.pass_minutes, 0) = 0 AND coalesce(NEW.booking_type, 'single') <> 'group' AND EXISTS (SELECT 1 FROM public.gaming_stations s WHERE s.id = NEW.station_id AND s.station_type = 'console');
IF NOT v_qualifies THEN
       UPDATE public.rewards SET booking_id = NULL WHERE booking_id = NEW.id AND status = 'available';
       RETURN NEW;
     END IF;
UPDATE public.bookings SET loyalty_counted = true WHERE id = NEW.id;
UPDATE public.rewards SET status = CASE WHEN minutes > 0 AND (NEW.reward_minutes - NEW.follow_reward_minutes) <= 0 THEN 'expired'::public.reward_status ELSE 'used'::public.reward_status END WHERE booking_id = NEW.id AND status = 'available';
INSERT INTO public.customers(phone, name, total_visits) VALUES (v_phone, NEW.customer_name, 1) ON CONFLICT (phone) DO UPDATE SET total_visits = public.customers.total_visits + 1 RETURNING total_visits INTO v_visits;
UPDATE public.rewards SET status = 'expired' WHERE phone = v_phone AND status = 'available' AND expires_at_visit <= v_visits;
RETURN NEW;
END;
$function$;