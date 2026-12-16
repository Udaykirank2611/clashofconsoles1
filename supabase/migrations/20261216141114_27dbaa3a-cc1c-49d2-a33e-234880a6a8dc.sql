CREATE TABLE public.follow_rewards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  phone text NOT NULL CHECK (phone ~ '^[6-9][0-9]{9}$'),
  platform text NOT NULL CHECK (platform IN ('instagram', 'youtube')),
  minutes integer NOT NULL DEFAULT 30 CHECK (minutes > 0),
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (phone, platform)
);
GRANT ALL ON public.follow_rewards TO service_role;
ALTER TABLE public.follow_rewards ENABLE ROW LEVEL SECURITY;
CREATE POLICY "follow_rewards server only" ON public.follow_rewards FOR ALL TO authenticated USING (false) WITH CHECK (false);