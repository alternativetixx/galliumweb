
-- Downtime incidents
CREATE TABLE IF NOT EXISTS public.downtime_incidents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  bot_id text NOT NULL DEFAULT 'main',
  started_at timestamptz NOT NULL DEFAULT now(),
  ended_at timestamptz,
  duration_seconds integer,
  reason text,
  resolved boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.downtime_incidents ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read incidents" ON public.downtime_incidents FOR SELECT USING (true);
CREATE POLICY "Auth users can insert incidents" ON public.downtime_incidents FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);
CREATE POLICY "Auth users can update incidents" ON public.downtime_incidents FOR UPDATE USING (auth.uid() IS NOT NULL);
CREATE POLICY "Auth users can delete incidents" ON public.downtime_incidents FOR DELETE USING (auth.uid() IS NOT NULL);

-- Scheduled maintenance windows
CREATE TABLE IF NOT EXISTS public.maintenance_windows (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text DEFAULT '',
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL,
  status text NOT NULL DEFAULT 'scheduled',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.maintenance_windows ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read maintenance" ON public.maintenance_windows FOR SELECT USING (true);
CREATE POLICY "Auth users can insert maintenance" ON public.maintenance_windows FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);
CREATE POLICY "Auth users can update maintenance" ON public.maintenance_windows FOR UPDATE USING (auth.uid() IS NOT NULL);
CREATE POLICY "Auth users can delete maintenance" ON public.maintenance_windows FOR DELETE USING (auth.uid() IS NOT NULL);

-- Status page subscribers (email alerts on status change)
CREATE TABLE IF NOT EXISTS public.status_subscribers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL UNIQUE,
  verified boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.status_subscribers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can subscribe" ON public.status_subscribers FOR INSERT WITH CHECK (true);
CREATE POLICY "Auth users can read subscribers" ON public.status_subscribers FOR SELECT USING (auth.uid() IS NOT NULL);
CREATE POLICY "Auth users can delete subscribers" ON public.status_subscribers FOR DELETE USING (auth.uid() IS NOT NULL);

-- Blog / news posts
CREATE TABLE IF NOT EXISTS public.blog_posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  title text NOT NULL,
  excerpt text DEFAULT '',
  content text NOT NULL DEFAULT '',
  cover_url text,
  published boolean NOT NULL DEFAULT false,
  published_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.blog_posts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read published posts" ON public.blog_posts FOR SELECT USING (published = true OR auth.uid() IS NOT NULL);
CREATE POLICY "Auth users can insert posts" ON public.blog_posts FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);
CREATE POLICY "Auth users can update posts" ON public.blog_posts FOR UPDATE USING (auth.uid() IS NOT NULL);
CREATE POLICY "Auth users can delete posts" ON public.blog_posts FOR DELETE USING (auth.uid() IS NOT NULL);

-- Command favorites (per visitor, by localStorage id)
CREATE TABLE IF NOT EXISTS public.command_favorites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  visitor_id text NOT NULL,
  command_id uuid NOT NULL REFERENCES public.commands(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (visitor_id, command_id)
);
ALTER TABLE public.command_favorites ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can manage favorites" ON public.command_favorites FOR ALL USING (true) WITH CHECK (true);

-- Triggers for updated_at
CREATE TRIGGER trg_maintenance_windows_updated BEFORE UPDATE ON public.maintenance_windows
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER trg_blog_posts_updated BEFORE UPDATE ON public.blog_posts
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.downtime_incidents;
ALTER PUBLICATION supabase_realtime ADD TABLE public.maintenance_windows;
ALTER PUBLICATION supabase_realtime ADD TABLE public.blog_posts;
