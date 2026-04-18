ALTER TABLE public.discord_webhooks ADD COLUMN IF NOT EXISTS event_type text DEFAULT 'general';
ALTER TABLE public.bot_instances ADD COLUMN IF NOT EXISTS websocket_latency_ms integer DEFAULT 0;

CREATE TABLE IF NOT EXISTS public.external_health_checks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  endpoint_url text NOT NULL,
  status text NOT NULL DEFAULT 'unknown',
  response_time_ms integer,
  status_code integer,
  error_message text,
  response_body jsonb,
  checked_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.external_health_checks ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  CREATE POLICY "Anyone can read external checks" ON public.external_health_checks FOR SELECT USING (true);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  CREATE POLICY "Anyone can insert external checks" ON public.external_health_checks FOR INSERT WITH CHECK (true);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  CREATE POLICY "Auth can delete external checks" ON public.external_health_checks FOR DELETE USING (auth.uid() IS NOT NULL);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE INDEX IF NOT EXISTS idx_external_health_checked ON public.external_health_checks(checked_at DESC);
CREATE INDEX IF NOT EXISTS idx_uptime_checked_at ON public.uptime_records(checked_at DESC);
CREATE INDEX IF NOT EXISTS idx_downtime_started ON public.downtime_incidents(started_at DESC);

DO $$
DECLARE t text;
BEGIN
  FOR t IN SELECT unnest(ARRAY['external_health_checks','uptime_records','downtime_incidents','maintenance_windows','site_settings','commands','blog_posts','admin_notifications','discord_webhooks'])
  LOOP
    BEGIN
      EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', t);
    EXCEPTION WHEN duplicate_object THEN NULL;
    END;
  END LOOP;
END$$;