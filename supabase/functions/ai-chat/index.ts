import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY")!;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405, headers: corsHeaders });

  try {
    const { conversation_id, visitor_id, message } = await req.json();
    if (!message || typeof message !== "string") {
      return json({ error: "Missing message" }, 400);
    }
    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

    // Ensure conversation
    let convId = conversation_id as string | undefined;
    if (!convId) {
      const { data: c, error: cerr } = await supabase
        .from("ai_chat_conversations")
        .insert({ visitor_id: visitor_id || "anon", title: message.slice(0, 60) })
        .select("id").single();
      if (cerr) return json({ error: cerr.message }, 500);
      convId = c.id;
    }

    // Persist user message
    await supabase.from("ai_chat_messages").insert({ conversation_id: convId, role: "user", content: message });

    // Load chat history (last 20)
    const { data: history } = await supabase
      .from("ai_chat_messages")
      .select("role, content")
      .eq("conversation_id", convId)
      .order("created_at", { ascending: true })
      .limit(20);

    // Load knowledge (enabled only, top 80 by recency)
    const { data: kb } = await supabase
      .from("knowledge_base")
      .select("title, content, category")
      .eq("enabled", true)
      .order("updated_at", { ascending: false })
      .limit(80);

    const { data: pages } = await supabase
      .from("ai_page_cache")
      .select("path, title, content")
      .limit(30);

    // Load config
    const { data: cfg } = await supabase.from("ai_settings").select("value").eq("key", "chat_config").maybeSingle();
    const config = (cfg?.value as any) || {};
    const model = config.model || "google/gemini-3-flash-preview";
    const systemPrompt = config.system_prompt || "You are the Gallium Discord Bot assistant.";

    const kbBlock = (kb || []).map((k) => `### ${k.title} (${k.category})\n${k.content}`).join("\n\n");
    const pageBlock = (pages || []).map((p) => `### ${p.path} — ${p.title}\n${p.content.slice(0, 1500)}`).join("\n\n");

    const system = `${systemPrompt}\n\n---\nKNOWLEDGE BASE:\n${kbBlock}\n\n---\nSITE PAGES:\n${pageBlock}\n\n---\nRules: Be concise, friendly, use markdown. If asked about something not in the knowledge, say you don't know and recommend /docs or /support.`;

    const messages = [
      { role: "system", content: system },
      ...(history || []).map((m) => ({ role: m.role, content: m.content })),
    ];

    const resp = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Lovable-API-Key": LOVABLE_API_KEY,
      },
      body: JSON.stringify({ model, messages, temperature: 0.4, max_tokens: 700 }),
    });
    if (!resp.ok) {
      const errText = await resp.text();
      if (resp.status === 429) return json({ error: "Rate limit. Try again in a moment." }, 429);
      if (resp.status === 402) return json({ error: "AI credits exhausted." }, 402);
      return json({ error: `AI gateway error: ${errText}` }, 502);
    }
    const data = await resp.json();
    const reply: string = data?.choices?.[0]?.message?.content || "Sorry, I couldn't generate a response.";

    await supabase.from("ai_chat_messages").insert({ conversation_id: convId, role: "assistant", content: reply });
    await supabase.from("ai_chat_conversations").update({ updated_at: new Date().toISOString() }).eq("id", convId);

    return json({ conversation_id: convId, reply });
  } catch (e) {
    return json({ error: (e as Error).message }, 500);
  }

  function json(body: unknown, status = 200) {
    return new Response(JSON.stringify(body), {
      status,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});