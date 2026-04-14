
-- Create update_updated_at function if not exists
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Site Settings (key-value store)
CREATE TABLE public.site_settings (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  key TEXT NOT NULL UNIQUE,
  value JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read settings" ON public.site_settings FOR SELECT USING (true);
CREATE POLICY "Auth users can insert settings" ON public.site_settings FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);
CREATE POLICY "Auth users can update settings" ON public.site_settings FOR UPDATE USING (auth.uid() IS NOT NULL);
CREATE POLICY "Auth users can delete settings" ON public.site_settings FOR DELETE USING (auth.uid() IS NOT NULL);
CREATE TRIGGER update_site_settings_updated_at BEFORE UPDATE ON public.site_settings FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Commands
CREATE TABLE public.commands (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  usage TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'General',
  sort_order INT NOT NULL DEFAULT 0,
  enabled BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.commands ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read commands" ON public.commands FOR SELECT USING (true);
CREATE POLICY "Auth users can insert commands" ON public.commands FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);
CREATE POLICY "Auth users can update commands" ON public.commands FOR UPDATE USING (auth.uid() IS NOT NULL);
CREATE POLICY "Auth users can delete commands" ON public.commands FOR DELETE USING (auth.uid() IS NOT NULL);
CREATE TRIGGER update_commands_updated_at BEFORE UPDATE ON public.commands FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- FAQ Entries
CREATE TABLE public.faq_entries (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  question TEXT NOT NULL,
  answer TEXT NOT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.faq_entries ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read faqs" ON public.faq_entries FOR SELECT USING (true);
CREATE POLICY "Auth users can insert faqs" ON public.faq_entries FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);
CREATE POLICY "Auth users can update faqs" ON public.faq_entries FOR UPDATE USING (auth.uid() IS NOT NULL);
CREATE POLICY "Auth users can delete faqs" ON public.faq_entries FOR DELETE USING (auth.uid() IS NOT NULL);
CREATE TRIGGER update_faq_entries_updated_at BEFORE UPDATE ON public.faq_entries FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Changelog
CREATE TABLE public.changelog_entries (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  version TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  release_date DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.changelog_entries ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read changelog" ON public.changelog_entries FOR SELECT USING (true);
CREATE POLICY "Auth users can insert changelog" ON public.changelog_entries FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);
CREATE POLICY "Auth users can update changelog" ON public.changelog_entries FOR UPDATE USING (auth.uid() IS NOT NULL);
CREATE POLICY "Auth users can delete changelog" ON public.changelog_entries FOR DELETE USING (auth.uid() IS NOT NULL);
CREATE TRIGGER update_changelog_updated_at BEFORE UPDATE ON public.changelog_entries FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Team Members
CREATE TABLE public.team_members (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT '',
  avatar_url TEXT,
  bio TEXT,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.team_members ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read team" ON public.team_members FOR SELECT USING (true);
CREATE POLICY "Auth users can insert team" ON public.team_members FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);
CREATE POLICY "Auth users can update team" ON public.team_members FOR UPDATE USING (auth.uid() IS NOT NULL);
CREATE POLICY "Auth users can delete team" ON public.team_members FOR DELETE USING (auth.uid() IS NOT NULL);
CREATE TRIGGER update_team_members_updated_at BEFORE UPDATE ON public.team_members FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Feature Flags
CREATE TABLE public.feature_flags (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL DEFAULT '',
  enabled BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.feature_flags ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read flags" ON public.feature_flags FOR SELECT USING (true);
CREATE POLICY "Auth users can insert flags" ON public.feature_flags FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);
CREATE POLICY "Auth users can update flags" ON public.feature_flags FOR UPDATE USING (auth.uid() IS NOT NULL);
CREATE POLICY "Auth users can delete flags" ON public.feature_flags FOR DELETE USING (auth.uid() IS NOT NULL);
CREATE TRIGGER update_feature_flags_updated_at BEFORE UPDATE ON public.feature_flags FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Admin Activity Log
CREATE TABLE public.admin_activity_log (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  details JSONB,
  ip_address TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.admin_activity_log ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Auth users can read log" ON public.admin_activity_log FOR SELECT USING (auth.uid() IS NOT NULL);
CREATE POLICY "Auth users can insert log" ON public.admin_activity_log FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

-- Uptime Records
CREATE TABLE public.uptime_records (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  status TEXT NOT NULL DEFAULT 'online',
  response_time_ms INT,
  api_endpoint TEXT,
  checked_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.uptime_records ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read uptime" ON public.uptime_records FOR SELECT USING (true);
CREATE POLICY "Auth users can insert uptime" ON public.uptime_records FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);
CREATE POLICY "Auth users can delete uptime" ON public.uptime_records FOR DELETE USING (auth.uid() IS NOT NULL);

-- Page Views
CREATE TABLE public.page_views (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  page_path TEXT NOT NULL,
  view_count INT NOT NULL DEFAULT 1,
  view_date DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(page_path, view_date)
);
ALTER TABLE public.page_views ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read views" ON public.page_views FOR SELECT USING (true);
CREATE POLICY "Anyone can insert views" ON public.page_views FOR INSERT WITH CHECK (true);
CREATE POLICY "Anyone can update views" ON public.page_views FOR UPDATE USING (true);

-- Discord Webhooks
CREATE TABLE public.discord_webhooks (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  webhook_url TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.discord_webhooks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Auth users can read webhooks" ON public.discord_webhooks FOR SELECT USING (auth.uid() IS NOT NULL);
CREATE POLICY "Auth users can insert webhooks" ON public.discord_webhooks FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);
CREATE POLICY "Auth users can update webhooks" ON public.discord_webhooks FOR UPDATE USING (auth.uid() IS NOT NULL);
CREATE POLICY "Auth users can delete webhooks" ON public.discord_webhooks FOR DELETE USING (auth.uid() IS NOT NULL);
CREATE TRIGGER update_discord_webhooks_updated_at BEFORE UPDATE ON public.discord_webhooks FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- API Keys
CREATE TABLE public.api_keys (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  key_value TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.api_keys ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Auth users can read keys" ON public.api_keys FOR SELECT USING (auth.uid() IS NOT NULL);
CREATE POLICY "Auth users can insert keys" ON public.api_keys FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);
CREATE POLICY "Auth users can update keys" ON public.api_keys FOR UPDATE USING (auth.uid() IS NOT NULL);
CREATE POLICY "Auth users can delete keys" ON public.api_keys FOR DELETE USING (auth.uid() IS NOT NULL);
CREATE TRIGGER update_api_keys_updated_at BEFORE UPDATE ON public.api_keys FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
