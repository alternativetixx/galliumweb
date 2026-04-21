
-- Daily report settings
CREATE TABLE IF NOT EXISTS public.report_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  key text NOT NULL UNIQUE,
  enabled boolean NOT NULL DEFAULT true,
  hour_local int NOT NULL DEFAULT 9,
  minute_local int NOT NULL DEFAULT 0,
  timezone text NOT NULL DEFAULT 'UTC',
  last_run_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.report_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read report settings" ON public.report_settings FOR SELECT USING (true);
CREATE POLICY "Auth users can insert report settings" ON public.report_settings FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);
CREATE POLICY "Auth users can update report settings" ON public.report_settings FOR UPDATE USING (auth.uid() IS NOT NULL);
CREATE POLICY "Auth users can delete report settings" ON public.report_settings FOR DELETE USING (auth.uid() IS NOT NULL);

INSERT INTO public.report_settings (key, enabled, hour_local, minute_local, timezone)
VALUES ('daily_status', true, 9, 0, 'UTC')
ON CONFLICT (key) DO NOTHING;

-- Add case_id to changelog and error_logs for unified case search
ALTER TABLE public.changelog_entries ADD COLUMN IF NOT EXISTS case_id uuid REFERENCES public.event_cases(id);
ALTER TABLE public.error_logs ADD COLUMN IF NOT EXISTS case_id uuid REFERENCES public.event_cases(id);

-- Index for case search
CREATE INDEX IF NOT EXISTS event_cases_case_code_idx ON public.event_cases (case_code);
CREATE INDEX IF NOT EXISTS event_cases_source_type_idx ON public.event_cases (source_type);

-- Trigger to keep updated_at fresh
CREATE TRIGGER set_report_settings_updated_at
  BEFORE UPDATE ON public.report_settings
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
