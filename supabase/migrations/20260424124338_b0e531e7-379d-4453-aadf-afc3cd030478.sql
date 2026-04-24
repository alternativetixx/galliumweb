
DROP POLICY IF EXISTS "Service can insert webhook log" ON public.webhook_send_log;
CREATE POLICY "Auth users can insert webhook log" ON public.webhook_send_log
  FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);
