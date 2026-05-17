
-- Knowledge base entries (admin-curated + synced)
CREATE TABLE public.knowledge_base (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  content TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'general',
  source TEXT NOT NULL DEFAULT 'manual', -- 'manual' | 'sync' | 'crawl'
  source_key TEXT, -- e.g. command name, page path, for dedupe on sync
  enabled BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX kb_source_key_uniq ON public.knowledge_base(source, source_key) WHERE source_key IS NOT NULL;
ALTER TABLE public.knowledge_base ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone reads enabled kb" ON public.knowledge_base FOR SELECT USING (enabled = true OR auth.uid() IS NOT NULL);
CREATE POLICY "Auth insert kb" ON public.knowledge_base FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);
CREATE POLICY "Auth update kb" ON public.knowledge_base FOR UPDATE USING (auth.uid() IS NOT NULL);
CREATE POLICY "Auth delete kb" ON public.knowledge_base FOR DELETE USING (auth.uid() IS NOT NULL);
CREATE TRIGGER kb_updated BEFORE UPDATE ON public.knowledge_base FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Chat conversations
CREATE TABLE public.ai_chat_conversations (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  visitor_id TEXT NOT NULL,
  title TEXT NOT NULL DEFAULT 'New chat',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.ai_chat_conversations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone manages conversations" ON public.ai_chat_conversations FOR ALL USING (true) WITH CHECK (true);
CREATE TRIGGER aiconv_updated BEFORE UPDATE ON public.ai_chat_conversations FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Chat messages
CREATE TABLE public.ai_chat_messages (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  conversation_id UUID NOT NULL REFERENCES public.ai_chat_conversations(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('user','assistant','system')),
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX aimsg_conv_idx ON public.ai_chat_messages(conversation_id, created_at);
ALTER TABLE public.ai_chat_messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone reads messages" ON public.ai_chat_messages FOR SELECT USING (true);
CREATE POLICY "Anyone inserts messages" ON public.ai_chat_messages FOR INSERT WITH CHECK (true);
CREATE POLICY "Auth deletes messages" ON public.ai_chat_messages FOR DELETE USING (auth.uid() IS NOT NULL);

-- Page content cache (crawl results)
CREATE TABLE public.ai_page_cache (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  path TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL DEFAULT '',
  content TEXT NOT NULL DEFAULT '',
  last_sync_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.ai_page_cache ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone reads page cache" ON public.ai_page_cache FOR SELECT USING (true);
CREATE POLICY "Auth writes page cache" ON public.ai_page_cache FOR ALL USING (auth.uid() IS NOT NULL) WITH CHECK (auth.uid() IS NOT NULL);

-- AI settings
CREATE TABLE public.ai_settings (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  key TEXT NOT NULL UNIQUE,
  value JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.ai_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone reads ai settings" ON public.ai_settings FOR SELECT USING (true);
CREATE POLICY "Auth writes ai settings" ON public.ai_settings FOR ALL USING (auth.uid() IS NOT NULL) WITH CHECK (auth.uid() IS NOT NULL);

INSERT INTO public.ai_settings (key, value) VALUES
  ('chat_config', '{"enabled": true, "model": "google/gemini-3-flash-preview", "system_prompt": "You are the Gallium Discord Bot assistant. Use the provided knowledge base to answer accurately. If unsure, say so and suggest checking /docs or /support.", "welcome": "Hi! I''m the Gallium AI assistant. Ask me anything about commands, setup, or status."}'::jsonb);
