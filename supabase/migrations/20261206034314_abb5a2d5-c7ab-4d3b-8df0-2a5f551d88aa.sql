ALTER TABLE public.gaming_stations ADD COLUMN IF NOT EXISTS is_gta_enabled boolean NOT NULL DEFAULT false;
UPDATE public.gaming_stations s SET is_gta_enabled = true FROM public.branches b WHERE s.branch_id = b.id AND s.station_type = 'console' AND ((b.slug = 'vanasthalipuram' AND lower(trim(s.name)) IN ('console 1','console 3')) OR (b.slug = 'sheriguda-ibp' AND lower(trim(s.name)) IN ('console 1','console 2')));
DO $migration$
DECLARE definition text; updated_definition text;
BEGIN
 definition := pg_get_functiondef('public.reserve_console_visit_reward()'::regprocedure);
 updated_definition := replace(definition, 'NEW.reward_minutes <> (v_reward->>''minutes'')::integer', 'NEW.reward_minutes NOT IN (0, (v_reward->>''minutes'')::integer)');
 IF definition = updated_definition THEN RAISE EXCEPTION 'Expected reward minute validation; no changes applied'; END IF;
 EXECUTE updated_definition;
 definition := pg_get_functiondef('public.apply_booking_completion()'::regprocedure);
 updated_definition := replace(definition, 'SET status = ''used'' WHERE booking_id = NEW.id AND status = ''available''', 'SET status = CASE WHEN minutes > 0 AND NEW.reward_minutes = 0 THEN ''expired''::public.reward_status ELSE ''used''::public.reward_status END WHERE booking_id = NEW.id AND status = ''available''');
 IF definition = updated_definition THEN RAISE EXCEPTION 'Expected reward completion update; no changes applied'; END IF;
 EXECUTE updated_definition;
END;
$migration$;