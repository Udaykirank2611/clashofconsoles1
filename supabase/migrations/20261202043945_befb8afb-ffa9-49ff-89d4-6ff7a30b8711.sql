DO $$
DECLARE definition text; updated_definition text;
BEGIN
  definition := pg_get_functiondef('public.reserve_console_visit_reward()'::regprocedure);
  updated_definition := replace(definition,
    'IF NEW.booking_type = ''group'' OR NEW.pass_id IS NOT NULL',
    'IF NEW.start_time IS NULL OR NEW.start_time < time ''16:00'' OR NEW.booking_type = ''group'' OR NEW.pass_id IS NOT NULL');
  IF definition = updated_definition THEN RAISE EXCEPTION 'Reservation eligibility definition changed; migration stopped without applying changes'; END IF;
  EXECUTE updated_definition;

  definition := pg_get_functiondef('public.apply_booking_completion()'::regprocedure);
  updated_definition := replace(definition,
    'v_qualifies := NEW.pass_id IS NULL',
    'v_qualifies := NEW.start_time IS NOT NULL AND NEW.start_time >= time ''16:00'' AND NEW.pass_id IS NULL');
  IF definition = updated_definition THEN RAISE EXCEPTION 'Visit eligibility definition changed; migration stopped without applying changes'; END IF;
  updated_definition := replace(updated_definition,
    'IF NOT v_qualifies THEN RETURN NEW; END IF;',
    'IF NOT v_qualifies THEN
       UPDATE public.rewards SET booking_id = NULL WHERE booking_id = NEW.id AND status = ''available'';
       RETURN NEW;
     END IF;');
  EXECUTE updated_definition;
END $$;