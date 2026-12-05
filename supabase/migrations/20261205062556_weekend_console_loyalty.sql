-- Reservation and completion both use the local date stored on the booking.
DO $migration$
DECLARE
  cutoff CONSTANT text := $sql$(CASE WHEN EXTRACT(ISODOW FROM NEW.booking_date) IN (6, 7)
    THEN time '00:00' ELSE time '16:00' END)$sql$;
  definition text;
  updated_definition text;
BEGIN
  definition := pg_get_functiondef('public.reserve_console_visit_reward()'::regprocedure);
  updated_definition := replace(definition,
    'NEW.start_time < time ''16:00''',
    'NEW.start_time < ' || cutoff);
  IF definition = updated_definition THEN
    RAISE EXCEPTION 'Expected the 4 PM cutoff in reserve_console_visit_reward()';
  END IF;
  EXECUTE updated_definition;

  definition := pg_get_functiondef('public.apply_booking_completion()'::regprocedure);
  updated_definition := replace(definition,
    'NEW.start_time >= time ''16:00''',
    'NEW.start_time >= ' || cutoff);
  IF definition = updated_definition THEN
    RAISE EXCEPTION 'Expected the 4 PM cutoff in apply_booking_completion()';
  END IF;
  EXECUTE updated_definition;
END;
$migration$;
