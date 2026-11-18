ALTER TABLE public.bookings
  ADD COLUMN IF NOT EXISTS overflow_minutes integer NOT NULL DEFAULT 0;
ALTER TABLE public.bookings
  ADD CONSTRAINT bookings_overflow_minutes_range CHECK (overflow_minutes BETWEEN 0 AND 600);

CREATE OR REPLACE FUNCTION public.get_slot_availability(_branch_id uuid, _date date)
 RETURNS TABLE(station_id uuid, start_time time without time zone, end_time time without time zone, source text)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT b.station_id, b.start_time, b.end_time, 'booked'::text
  FROM public.bookings b
  WHERE b.branch_id = _branch_id AND b.booking_date = _date
    AND (
      b.status IN ('pending','confirmed','completed','payment_pending')
      OR (b.status = 'awaiting_payment' AND coalesce(b.payment_expires_at, now()) > now())
    )
  UNION ALL
  -- Sessions from the previous day that carry on past midnight (Night Pass).
  SELECT b.station_id, '00:00'::time, ('00:00'::time + make_interval(mins => b.overflow_minutes))::time, 'booked'::text
  FROM public.bookings b
  WHERE b.branch_id = _branch_id AND b.booking_date = _date - 1
    AND b.overflow_minutes > 0 AND b.station_id IS NOT NULL
    AND (
      b.status IN ('pending','confirmed','completed','payment_pending')
      OR (b.status = 'awaiting_payment' AND coalesce(b.payment_expires_at, now()) > now())
    )
  UNION ALL
  SELECT bi.station_id, bi.start_time, bi.end_time, 'booked'::text
  FROM public.booking_items bi
  JOIN public.bookings b2 ON b2.id = bi.booking_id
  WHERE b2.branch_id = _branch_id AND b2.booking_date = _date
    AND (
      b2.status IN ('pending','confirmed','completed','payment_pending')
      OR (b2.status = 'awaiting_payment' AND coalesce(b2.payment_expires_at, now()) > now())
    )
    AND bi.station_id IS NOT NULL AND bi.start_time IS NOT NULL AND bi.end_time IS NOT NULL
  UNION ALL
  SELECT l.station_id, l.start_time, GREATEST(l.end_time, l.start_time + interval '30 minutes')::time, 'locked'::text
  FROM public.reservation_locks l
  WHERE l.branch_id = _branch_id AND l.booking_date = _date
    AND l.released_at IS NULL AND l.expires_at > now();
$function$;

CREATE OR REPLACE FUNCTION public.complete_past_bookings()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  UPDATE public.bookings
     SET status = 'completed', updated_at = now()
   WHERE status = 'confirmed'
     AND station_id IS NOT NULL
     AND end_time IS NOT NULL
     AND (
       CASE WHEN overflow_minutes > 0
         THEN (booking_date + 1) + make_interval(mins => overflow_minutes)
         ELSE booking_date + end_time
       END
     ) <= (now() AT TIME ZONE 'Asia/Kolkata');
END;
$function$;

CREATE OR REPLACE FUNCTION public.issue_membership_passes()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  it record;
  n int;
  v_type public.pass_kind;
  v_prefix text;
  v_hours numeric;
  v_days int;
  v_expires date;
  v_minutes int;
  v_uses int;
  v_label text;
  v_combo int;
  v_start date;
  v_today date := (now() AT TIME ZONE 'Asia/Kolkata')::date;
BEGIN
  IF NEW.status NOT IN ('confirmed','completed') THEN RETURN NEW; END IF;
  IF OLD.status IS NOT DISTINCT FROM NEW.status THEN RETURN NEW; END IF;
  IF EXISTS (SELECT 1 FROM public.membership_passes p WHERE p.source_booking_id = NEW.id) THEN
    RETURN NEW;
  END IF;

  FOR it IN
    SELECT label, quantity, unit_price
    FROM public.booking_items
    WHERE booking_id = NEW.id AND kind = 'addon' AND station_id IS NULL
  LOOP
    v_label := lower(it.label);

    IF v_label LIKE 'gta vi pass%' OR v_label LIKE 'gta vi day pass%' OR v_label LIKE 'gta vi night pass%' THEN
      v_type := 'gta'; v_prefix := 'GT';
    ELSIF v_label LIKE '%bronze%' THEN v_type := 'bronze'; v_prefix := 'BR';
    ELSIF v_label LIKE '%silver%' THEN v_type := 'silver'; v_prefix := 'SL';
    ELSIF v_label LIKE '%gold%' THEN v_type := 'gold'; v_prefix := 'GD';
    ELSIF v_label LIKE '%combo%' THEN v_type := 'combo'; v_prefix := 'CB';
    ELSIF v_label LIKE '%unlimited%' THEN v_type := 'unlimited'; v_prefix := 'UP';
    ELSIF v_label LIKE '%member%' THEN v_type := 'membership'; v_prefix := 'MB';
    ELSE CONTINUE;
    END IF;

    v_hours := NULL;
    v_days := NULL;
    v_combo := NULL;
    IF v_type = 'gta' THEN
      -- GTA VI passes carry their hours, validity and start day in the line label,
      -- e.g. "GTA VI Pass · 10 Hours · 15 Days · From 2026-11-20".
      v_hours := NULLIF(substring(v_label from '(\d+)\s*hours?'), '')::numeric;
      v_days := NULLIF(substring(v_label from '(\d+)\s*days?'), '')::int;
    ELSE
      SELECT mp.hours_included,
             NULLIF(regexp_replace(coalesce(mp.validity, ''), '[^0-9]', '', 'g'), '')::int
        INTO v_hours, v_days
      FROM public.membership_plans mp
      WHERE mp.branch_id = NEW.branch_id
        AND lower(it.label) LIKE '%' || lower(mp.name) || '%'
      ORDER BY length(mp.name) DESC
      LIMIT 1;
    END IF;

    IF v_type = 'combo' THEN
      v_expires := NEW.booking_date;
      v_minutes := NULL;
      v_uses := NULL;
      v_combo := 60;
    ELSIF v_type = 'unlimited' THEN
      v_expires := v_today + 30;
      v_minutes := NULL;
      v_uses := NULL;
    ELSIF v_type = 'gta' THEN
      IF v_label LIKE 'gta vi day pass%' OR v_label LIKE 'gta vi night pass%' THEN
        -- Day / Night Pass: no expiry; its 6 hours are used in one session.
        v_expires := DATE '2099-12-31';
      ELSE
        -- Validity starts on the day the customer chose (never before launch day or today).
        v_start := greatest(
          v_today,
          DATE '2026-11-19',
          coalesce(NULLIF(substring(v_label from 'from (\d{4}-\d{2}-\d{2})'), '')::date, DATE '2026-11-19')
        );
        v_expires := v_start + coalesce(v_days, 15);
      END IF;
      v_minutes := (coalesce(v_hours, 0) * 60)::int;
      v_uses := NULL;
    ELSE
      v_expires := v_today + coalesce(v_days, 15);
      v_minutes := (coalesce(v_hours, 0) * 60)::int;
      v_uses := NULL;
    END IF;

    FOR n IN 1..greatest(it.quantity, 1) LOOP
      INSERT INTO public.membership_passes (
        code, branch_id, phone, customer_name, pass_type, plan_name, source_booking_id,
        expires_on, total_minutes, remaining_minutes, total_uses, remaining_uses, price, status,
        combo_console_minutes, combo_vr_minutes, combo_sim_minutes
      ) VALUES (
        public.next_pass_code(v_prefix), NEW.branch_id, NEW.customer_phone, NEW.customer_name,
        v_type, it.label, NEW.id, v_expires, v_minutes, v_minutes, v_uses, v_uses,
        coalesce(it.unit_price, 0), 'active',
        v_combo, v_combo, v_combo
      );
    END LOOP;
  END LOOP;

  RETURN NEW;
END;
$function$;