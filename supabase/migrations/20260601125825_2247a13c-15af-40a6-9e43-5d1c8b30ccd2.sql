
-- command_ratings
CREATE TABLE public.command_ratings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  command_id uuid NOT NULL,
  visitor_id text NOT NULL,
  rating smallint NOT NULL CHECK (rating IN (-1, 1)),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (command_id, visitor_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.command_ratings TO anon, authenticated;
GRANT ALL ON public.command_ratings TO service_role;
ALTER TABLE public.command_ratings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "anyone rw command_ratings" ON public.command_ratings FOR ALL USING (true) WITH CHECK (true);

-- page_bookmarks
CREATE TABLE public.page_bookmarks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  visitor_id text NOT NULL,
  path text NOT NULL,
  title text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (visitor_id, path)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.page_bookmarks TO anon, authenticated;
GRANT ALL ON public.page_bookmarks TO service_role;
ALTER TABLE public.page_bookmarks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "anyone rw page_bookmarks" ON public.page_bookmarks FOR ALL USING (true) WITH CHECK (true);

-- broadcast_schedule
CREATE TABLE public.broadcast_schedule (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  message text NOT NULL DEFAULT '',
  variant text NOT NULL DEFAULT 'info',
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.broadcast_schedule TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.broadcast_schedule TO authenticated;
GRANT ALL ON public.broadcast_schedule TO service_role;
ALTER TABLE public.broadcast_schedule ENABLE ROW LEVEL SECURITY;
CREATE POLICY "anyone reads broadcasts" ON public.broadcast_schedule FOR SELECT USING (true);
CREATE POLICY "auth manages broadcasts" ON public.broadcast_schedule FOR ALL USING (auth.uid() IS NOT NULL) WITH CHECK (auth.uid() IS NOT NULL);

-- admin_ip_allowlist
CREATE TABLE public.admin_ip_allowlist (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ip text NOT NULL UNIQUE,
  label text NOT NULL DEFAULT '',
  enabled boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.admin_ip_allowlist TO authenticated;
GRANT ALL ON public.admin_ip_allowlist TO service_role;
ALTER TABLE public.admin_ip_allowlist ENABLE ROW LEVEL SECURITY;
CREATE POLICY "auth manages allowlist" ON public.admin_ip_allowlist FOR ALL USING (auth.uid() IS NOT NULL) WITH CHECK (auth.uid() IS NOT NULL);

-- ai_chat_feedback
CREATE TABLE public.ai_chat_feedback (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id uuid NOT NULL,
  visitor_id text NOT NULL,
  rating smallint NOT NULL CHECK (rating IN (-1, 1)),
  comment text DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (message_id, visitor_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.ai_chat_feedback TO anon, authenticated;
GRANT ALL ON public.ai_chat_feedback TO service_role;
ALTER TABLE public.ai_chat_feedback ENABLE ROW LEVEL SECURITY;
CREATE POLICY "anyone rw ai feedback" ON public.ai_chat_feedback FOR ALL USING (true) WITH CHECK (true);

-- ai_chat_citations
CREATE TABLE public.ai_chat_citations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id uuid NOT NULL,
  knowledge_id uuid,
  knowledge_title text NOT NULL DEFAULT '',
  source text NOT NULL DEFAULT 'manual',
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.ai_chat_citations TO anon, authenticated;
GRANT ALL ON public.ai_chat_citations TO service_role;
ALTER TABLE public.ai_chat_citations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "anyone reads citations" ON public.ai_chat_citations FOR SELECT USING (true);
CREATE POLICY "anyone inserts citations" ON public.ai_chat_citations FOR INSERT WITH CHECK (true);
CREATE POLICY "auth deletes citations" ON public.ai_chat_citations FOR DELETE USING (auth.uid() IS NOT NULL);

-- ai_chat_shares
CREATE TABLE public.ai_chat_shares (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  share_code text NOT NULL UNIQUE,
  conversation_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, DELETE ON public.ai_chat_shares TO anon, authenticated;
GRANT ALL ON public.ai_chat_shares TO service_role;
ALTER TABLE public.ai_chat_shares ENABLE ROW LEVEL SECURITY;
CREATE POLICY "anyone reads shares" ON public.ai_chat_shares FOR SELECT USING (true);
CREATE POLICY "anyone creates shares" ON public.ai_chat_shares FOR INSERT WITH CHECK (true);
CREATE POLICY "auth deletes shares" ON public.ai_chat_shares FOR DELETE USING (auth.uid() IS NOT NULL);

CREATE INDEX idx_command_ratings_command ON public.command_ratings(command_id);
CREATE INDEX idx_bookmarks_visitor ON public.page_bookmarks(visitor_id);
CREATE INDEX idx_ai_citations_message ON public.ai_chat_citations(message_id);
CREATE INDEX idx_ai_citations_kb ON public.ai_chat_citations(knowledge_id);
CREATE INDEX idx_ai_feedback_message ON public.ai_chat_feedback(message_id);
