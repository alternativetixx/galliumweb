
-- Bot instances table for heartbeat tracking
CREATE TABLE public.bot_instances (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  bot_id TEXT NOT NULL DEFAULT 'main',
  api_key TEXT NOT NULL,
  last_ping TIMESTAMP WITH TIME ZONE DEFAULT now(),
  status TEXT NOT NULL DEFAULT 'offline',
  bot_name TEXT DEFAULT 'Gallium',
  guild_count INTEGER DEFAULT 0,
  member_count INTEGER DEFAULT 0,
  avatar_url TEXT,
  extra_data JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(bot_id)
);

ALTER TABLE public.bot_instances ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read bot instances" ON public.bot_instances FOR SELECT USING (true);
CREATE POLICY "Auth users can insert bot instances" ON public.bot_instances FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);
CREATE POLICY "Auth users can update bot instances" ON public.bot_instances FOR UPDATE USING (auth.uid() IS NOT NULL);
CREATE POLICY "Auth users can delete bot instances" ON public.bot_instances FOR DELETE USING (auth.uid() IS NOT NULL);

-- Admin notifications table
CREATE TABLE public.admin_notifications (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  message TEXT NOT NULL DEFAULT '',
  type TEXT NOT NULL DEFAULT 'info',
  read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.admin_notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Auth users can read notifications" ON public.admin_notifications FOR SELECT USING (auth.uid() IS NOT NULL);
CREATE POLICY "Auth users can insert notifications" ON public.admin_notifications FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);
CREATE POLICY "Auth users can update notifications" ON public.admin_notifications FOR UPDATE USING (auth.uid() IS NOT NULL);
CREATE POLICY "Auth users can delete notifications" ON public.admin_notifications FOR DELETE USING (auth.uid() IS NOT NULL);

-- Error logs table
CREATE TABLE public.error_logs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  error_message TEXT NOT NULL,
  error_stack TEXT,
  source TEXT DEFAULT 'unknown',
  severity TEXT DEFAULT 'error',
  resolved BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.error_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Auth users can read errors" ON public.error_logs FOR SELECT USING (auth.uid() IS NOT NULL);
CREATE POLICY "Auth users can insert errors" ON public.error_logs FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);
CREATE POLICY "Auth users can update errors" ON public.error_logs FOR UPDATE USING (auth.uid() IS NOT NULL);
CREATE POLICY "Auth users can delete errors" ON public.error_logs FOR DELETE USING (auth.uid() IS NOT NULL);

-- Login history table
CREATE TABLE public.login_history (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  email TEXT NOT NULL,
  ip_address TEXT,
  user_agent TEXT,
  success BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.login_history ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Auth users can read login history" ON public.login_history FOR SELECT USING (auth.uid() IS NOT NULL);
CREATE POLICY "Auth users can insert login history" ON public.login_history FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

-- Admin sessions table
CREATE TABLE public.admin_sessions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID,
  session_token TEXT NOT NULL,
  ip_address TEXT,
  user_agent TEXT,
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.admin_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Auth users can read sessions" ON public.admin_sessions FOR SELECT USING (auth.uid() IS NOT NULL);
CREATE POLICY "Auth users can insert sessions" ON public.admin_sessions FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);
CREATE POLICY "Auth users can delete sessions" ON public.admin_sessions FOR DELETE USING (auth.uid() IS NOT NULL);

-- Storage bucket for logos
INSERT INTO storage.buckets (id, name, public) VALUES ('logos', 'logos', true);

CREATE POLICY "Anyone can view logos" ON storage.objects FOR SELECT USING (bucket_id = 'logos');
CREATE POLICY "Auth users can upload logos" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'logos' AND auth.uid() IS NOT NULL);
CREATE POLICY "Auth users can update logos" ON storage.objects FOR UPDATE USING (bucket_id = 'logos' AND auth.uid() IS NOT NULL);
CREATE POLICY "Auth users can delete logos" ON storage.objects FOR DELETE USING (bucket_id = 'logos' AND auth.uid() IS NOT NULL);

-- Enable realtime for bot_instances
ALTER PUBLICATION supabase_realtime ADD TABLE public.bot_instances;
ALTER PUBLICATION supabase_realtime ADD TABLE public.admin_notifications;

-- Insert default bot instance with the API key
INSERT INTO public.bot_instances (bot_id, api_key, bot_name, status) VALUES ('main', 'gk_edac36f8c64247d5baa331de5dc0f7ec', 'Gallium', 'offline');

-- Add triggers for updated_at
CREATE TRIGGER update_bot_instances_updated_at BEFORE UPDATE ON public.bot_instances FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
