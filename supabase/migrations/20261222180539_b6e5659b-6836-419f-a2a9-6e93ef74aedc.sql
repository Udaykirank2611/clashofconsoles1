CREATE TABLE public.whatsapp_settings (
  id boolean PRIMARY KEY DEFAULT true CHECK (id),
  enabled boolean NOT NULL DEFAULT true,
  linked boolean NOT NULL DEFAULT false,
  booking_enabled boolean NOT NULL DEFAULT true,
  thanks_enabled boolean NOT NULL DEFAULT true,
  reminder_enabled boolean NOT NULL DEFAULT true,
  reminder_days integer NOT NULL DEFAULT 5 CHECK (reminder_days BETWEEN 1 AND 90),
  language text NOT NULL DEFAULT 'en',
  booking_template text NOT NULL DEFAULT 'coc_booking_confirmation',
  thanks_template text NOT NULL DEFAULT 'coc_thank_you',
  reminder_template text NOT NULL DEFAULT 'coc_visit_reminder',
  promo_template text NOT NULL DEFAULT 'coc_offer',
  last_reminder_run_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.whatsapp_settings TO service_role;
ALTER TABLE public.whatsapp_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "whatsapp_settings no client access" ON public.whatsapp_settings FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);
INSERT INTO public.whatsapp_settings (id) VALUES (true);

CREATE TABLE public.whatsapp_optouts (
  phone text PRIMARY KEY CHECK (phone ~ '^[6-9][0-9]{9}$'),
  note text,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.whatsapp_optouts TO service_role;
ALTER TABLE public.whatsapp_optouts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "whatsapp_optouts no client access" ON public.whatsapp_optouts FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);

CREATE TABLE public.whatsapp_campaigns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  message text NOT NULL,
  from_date date NOT NULL,
  to_date date NOT NULL,
  branch_id uuid REFERENCES public.branches(id) ON DELETE SET NULL,
  recipients integer NOT NULL DEFAULT 0,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX whatsapp_campaigns_branch_idx ON public.whatsapp_campaigns (branch_id);
GRANT ALL ON public.whatsapp_campaigns TO service_role;
ALTER TABLE public.whatsapp_campaigns ENABLE ROW LEVEL SECURITY;
CREATE POLICY "whatsapp_campaigns no client access" ON public.whatsapp_campaigns FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);

CREATE TABLE public.whatsapp_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind text NOT NULL CHECK (kind IN ('booking_confirmation','thank_you','reminder','promotion')),
  phone text NOT NULL CHECK (phone ~ '^[6-9][0-9]{9}$'),
  customer_name text,
  booking_id uuid REFERENCES public.bookings(id) ON DELETE SET NULL,
  campaign_id uuid REFERENCES public.whatsapp_campaigns(id) ON DELETE CASCADE,
  dedupe_key text NOT NULL UNIQUE,
  status text NOT NULL DEFAULT 'queued' CHECK (status IN ('queued','sending','accepted','sent','delivered','read','failed','skipped')),
  template_name text,
  params jsonb,
  provider_message_id text,
  error text,
  created_at timestamptz NOT NULL DEFAULT now(),
  claimed_at timestamptz,
  accepted_at timestamptz,
  sent_at timestamptz,
  delivered_at timestamptz,
  read_at timestamptz,
  failed_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX whatsapp_messages_status_idx ON public.whatsapp_messages (status, created_at);
CREATE INDEX whatsapp_messages_created_idx ON public.whatsapp_messages (created_at DESC);
CREATE INDEX whatsapp_messages_provider_idx ON public.whatsapp_messages (provider_message_id);
CREATE INDEX whatsapp_messages_booking_idx ON public.whatsapp_messages (booking_id);
CREATE INDEX whatsapp_messages_campaign_idx ON public.whatsapp_messages (campaign_id);
CREATE INDEX whatsapp_messages_phone_idx ON public.whatsapp_messages (phone);
GRANT ALL ON public.whatsapp_messages TO service_role;
ALTER TABLE public.whatsapp_messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "whatsapp_messages no client access" ON public.whatsapp_messages FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);

CREATE TABLE public.whatsapp_status_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider_message_id text NOT NULL,
  status text NOT NULL,
  status_at timestamptz NOT NULL,
  recipient text,
  errors jsonb,
  applied boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (provider_message_id, status, status_at)
);
GRANT ALL ON public.whatsapp_status_events TO service_role;
ALTER TABLE public.whatsapp_status_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "whatsapp_status_events no client access" ON public.whatsapp_status_events FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);

CREATE TABLE public.whatsapp_webhook_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  delivery_id text NOT NULL UNIQUE,
  event text NOT NULL,
  payload jsonb NOT NULL,
  received_at timestamptz NOT NULL DEFAULT now(),
  processed_at timestamptz,
  processing_error text,
  attempts integer NOT NULL DEFAULT 0,
  next_attempt_at timestamptz
);
CREATE INDEX whatsapp_webhook_events_pending_idx ON public.whatsapp_webhook_events (next_attempt_at) WHERE processed_at IS NULL;
GRANT ALL ON public.whatsapp_webhook_events TO service_role;
ALTER TABLE public.whatsapp_webhook_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "whatsapp_webhook_events no client access" ON public.whatsapp_webhook_events FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);

-- Queue a confirmation / thank-you when a booking becomes confirmed / completed.
CREATE OR REPLACE FUNCTION public.whatsapp_enqueue_booking()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  s public.whatsapp_settings;
  v_phone text;
  v_kind text;
BEGIN
  IF NEW.status::text NOT IN ('confirmed','completed') THEN RETURN NEW; END IF;
  IF TG_OP = 'UPDATE' AND OLD.status = NEW.status THEN RETURN NEW; END IF;
  SELECT * INTO s FROM public.whatsapp_settings WHERE id;
  IF NOT FOUND OR NOT s.enabled OR NOT s.linked THEN RETURN NEW; END IF;
  v_kind := CASE WHEN NEW.status::text = 'confirmed' THEN 'booking_confirmation' ELSE 'thank_you' END;
  IF v_kind = 'booking_confirmation' AND NOT s.booking_enabled THEN RETURN NEW; END IF;
  IF v_kind = 'thank_you' AND NOT s.thanks_enabled THEN RETURN NEW; END IF;
  v_phone := right(regexp_replace(coalesce(NEW.customer_phone, ''), '\D', '', 'g'), 10);
  IF v_phone !~ '^[6-9][0-9]{9}$' THEN RETURN NEW; END IF;
  INSERT INTO public.whatsapp_messages (kind, phone, customer_name, booking_id, dedupe_key)
  VALUES (v_kind, v_phone, NEW.customer_name, NEW.id, v_kind || ':' || NEW.reference)
  ON CONFLICT (dedupe_key) DO NOTHING;
  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  -- Messaging must never block a booking.
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.whatsapp_enqueue_booking() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER bookings_whatsapp_enqueue
AFTER INSERT OR UPDATE OF status ON public.bookings
FOR EACH ROW EXECUTE FUNCTION public.whatsapp_enqueue_booking();

-- Customers whose last completed visit was p_days ago (2-day grace) with nothing upcoming.
CREATE OR REPLACE FUNCTION public.whatsapp_due_reminders(p_days integer)
RETURNS TABLE (phone text, name text, last_visit date)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  WITH t AS (SELECT (now() AT TIME ZONE 'Asia/Kolkata')::date AS today),
  x AS (
    SELECT right(regexp_replace(coalesce(b.customer_phone, ''), '\D', '', 'g'), 10) AS phone,
           (array_agg(b.customer_name ORDER BY b.booking_date DESC))[1] AS name,
           max(b.booking_date) FILTER (WHERE b.status::text = 'completed') AS last_visit,
           bool_or(b.status::text IN ('confirmed','pending','awaiting_payment','payment_pending')
                   AND b.booking_date >= (SELECT today FROM t)) AS upcoming
    FROM public.bookings b
    GROUP BY 1
  )
  SELECT x.phone, x.name, x.last_visit FROM x, t
  WHERE x.phone ~ '^[6-9][0-9]{9}$'
    AND NOT x.upcoming
    AND x.last_visit BETWEEN t.today - (p_days + 2) AND t.today - p_days
$$;
REVOKE ALL ON FUNCTION public.whatsapp_due_reminders(integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.whatsapp_due_reminders(integer) TO service_role;

-- Customers who booked between two dates (optionally one branch).
CREATE OR REPLACE FUNCTION public.whatsapp_audience(p_from date, p_to date, p_branch uuid)
RETURNS TABLE (phone text, name text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT right(regexp_replace(coalesce(b.customer_phone, ''), '\D', '', 'g'), 10) AS phone,
         (array_agg(b.customer_name ORDER BY b.booking_date DESC))[1] AS name
  FROM public.bookings b
  WHERE b.booking_date BETWEEN p_from AND p_to
    AND b.status::text IN ('confirmed','completed')
    AND (p_branch IS NULL OR b.branch_id = p_branch)
  GROUP BY 1
  HAVING right(regexp_replace(coalesce(max(b.customer_phone), ''), '\D', '', 'g'), 10) ~ '^[6-9][0-9]{9}$'
$$;
REVOKE ALL ON FUNCTION public.whatsapp_audience(date, date, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.whatsapp_audience(date, date, uuid) TO service_role;

CREATE OR REPLACE FUNCTION public.whatsapp_status_rank(p_status text)
RETURNS integer LANGUAGE sql IMMUTABLE SET search_path = public AS $$
  SELECT CASE p_status
    WHEN 'accepted' THEN 1 WHEN 'sent' THEN 2 WHEN 'failed' THEN 3
    WHEN 'delivered' THEN 4 WHEN 'read' THEN 5 ELSE 0 END
$$;

-- Applies every stored, not yet applied delivery report to its outbound message.
CREATE OR REPLACE FUNCTION public.whatsapp_apply_statuses(p_provider_id text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  s record;
  m_id uuid;
BEGIN
  SELECT id INTO m_id FROM public.whatsapp_messages WHERE provider_message_id = p_provider_id LIMIT 1;
  IF m_id IS NULL THEN RETURN; END IF;
  FOR s IN SELECT * FROM public.whatsapp_status_events
           WHERE provider_message_id = p_provider_id AND NOT applied ORDER BY status_at LOOP
    UPDATE public.whatsapp_messages m SET
      sent_at = CASE WHEN s.status = 'sent' THEN least(coalesce(m.sent_at, s.status_at), s.status_at) ELSE m.sent_at END,
      delivered_at = CASE WHEN s.status = 'delivered' THEN least(coalesce(m.delivered_at, s.status_at), s.status_at) ELSE m.delivered_at END,
      read_at = CASE WHEN s.status = 'read' THEN least(coalesce(m.read_at, s.status_at), s.status_at) ELSE m.read_at END,
      failed_at = CASE WHEN s.status = 'failed' THEN least(coalesce(m.failed_at, s.status_at), s.status_at) ELSE m.failed_at END,
      error = CASE WHEN s.status = 'failed' AND s.errors IS NOT NULL THEN s.errors::text ELSE m.error END,
      status = CASE WHEN public.whatsapp_status_rank(s.status) > public.whatsapp_status_rank(m.status) THEN s.status ELSE m.status END,
      updated_at = now()
    WHERE m.id = m_id;
    UPDATE public.whatsapp_status_events SET applied = true WHERE id = s.id;
  END LOOP;
END $$;
REVOKE ALL ON FUNCTION public.whatsapp_apply_statuses(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.whatsapp_apply_statuses(text) TO service_role;