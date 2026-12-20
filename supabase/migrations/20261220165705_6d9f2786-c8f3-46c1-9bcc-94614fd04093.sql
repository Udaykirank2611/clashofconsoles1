ALTER TABLE public.bookings ADD COLUMN loyalty_reward_selected boolean NOT NULL DEFAULT true;
DO $migration$
DECLARE definition text;
BEGIN
  SELECT pg_get_functiondef('public.reserve_console_visit_reward()'::regprocedure) INTO definition;
  definition := replace(definition,
    'OR NEW.loyalty_percent <> (v_reward->>''percent'')::integer',
    'OR NEW.loyalty_percent <> (CASE WHEN NEW.loyalty_reward_selected THEN (v_reward->>''percent'')::integer ELSE 0 END)');
  EXECUTE definition;
  SELECT pg_get_functiondef('public.apply_booking_completion()'::regprocedure) INTO definition;
  definition := replace(definition,
    'CASE WHEN minutes > 0 AND (NEW.reward_minutes - NEW.follow_reward_minutes) <= 0 THEN',
    'CASE WHEN NOT NEW.loyalty_reward_selected OR (minutes > 0 AND (NEW.reward_minutes - NEW.follow_reward_minutes) <= 0) THEN');
  EXECUTE definition;
END;
$migration$;