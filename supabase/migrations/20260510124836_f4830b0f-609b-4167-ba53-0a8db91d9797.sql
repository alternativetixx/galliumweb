DROP POLICY IF EXISTS "Auth users can insert login history" ON public.login_history;
CREATE POLICY "Anyone can insert login history" ON public.login_history FOR INSERT WITH CHECK (true);