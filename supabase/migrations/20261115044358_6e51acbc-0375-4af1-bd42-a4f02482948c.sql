-- Payment settings: only branch admins (via existing branch write policy) and server code may read.
DROP POLICY IF EXISTS "payment settings public read" ON public.payment_settings;
REVOKE SELECT ON public.payment_settings FROM anon;

-- Station rates: the public sees only active rates; branch admins see all rates for their branches.
DROP POLICY IF EXISTS "station_rates_public_read" ON public.station_rates;
CREATE POLICY "station_rates_public_read_active" ON public.station_rates
  FOR SELECT TO anon, authenticated
  USING (is_active);
CREATE POLICY "admins read station rates" ON public.station_rates
  FOR SELECT TO authenticated
  USING (private.has_branch_access(auth.uid(), branch_id));

-- Site media: the public sees only entries that actually have a published link; the owner sees all via the existing owner policy.
DROP POLICY IF EXISTS "site_media public read" ON public.site_media;
CREATE POLICY "site_media_public_read_published" ON public.site_media
  FOR SELECT TO anon, authenticated
  USING (url IS NOT NULL AND btrim(url) <> '');