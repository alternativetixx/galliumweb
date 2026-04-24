
-- Remove email subscribers feature
DROP TABLE IF EXISTS public.status_subscribers CASCADE;

-- New: webhook delivery history (for "Send history" feature)
CREATE TABLE IF NOT EXISTS public.webhook_send_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_type text NOT NULL,
  embed_title text,
  destinations integer NOT NULL DEFAULT 0,
  succeeded integer NOT NULL DEFAULT 0,
  failed integer NOT NULL DEFAULT 0,
  details jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.webhook_send_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Auth users can read webhook log" ON public.webhook_send_log
  FOR SELECT USING (auth.uid() IS NOT NULL);
CREATE POLICY "Service can insert webhook log" ON public.webhook_send_log
  FOR INSERT WITH CHECK (true);
CREATE POLICY "Auth users can delete webhook log" ON public.webhook_send_log
  FOR DELETE USING (auth.uid() IS NOT NULL);

CREATE INDEX IF NOT EXISTS webhook_send_log_created_idx ON public.webhook_send_log (created_at DESC);
