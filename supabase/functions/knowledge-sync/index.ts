import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const SITE_BASE = "https://galliumdc.vercel.app";
const PAGES_TO_CRAWL = ["/", "/commands", "/docs", "/about", "/support", "/privacy", "/terms", "/status", "/blog"];

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
  const results = { commands: 0, faq: 0, blog: 0, changelog: 0, pages: 0, errors: [] as string[] };

  // 1) Sync commands
  try {
    const { data: cmds } = await supabase.from("commands").select("name, description, usage, category, enabled");
    for (const c of cmds || []) {
      await supabase.from("knowledge_base").upsert({
        title: `Command: ${c.name}`,
        content: `Category: ${c.category}\nUsage: ${c.usage}\n${c.description}`,
        category: "commands",
        source: "sync",
        source_key: `command:${c.name}`,
        enabled: !!c.enabled,
      }, { onConflict: "source,source_key" });
      results.commands++;
    }
  } catch (e) { results.errors.push("commands: " + (e as Error).message); }

  // 2) Sync FAQ
  try {
    const { data: faqs } = await supabase.from("faq_entries").select("question, answer");
    for (const f of faqs || []) {
      await supabase.from("knowledge_base").upsert({
        title: `FAQ: ${f.question}`,
        content: f.answer,
        category: "faq",
        source: "sync",
        source_key: `faq:${f.question.slice(0, 80)}`,
        enabled: true,
      }, { onConflict: "source,source_key" });
      results.faq++;
    }
  } catch (e) { results.errors.push("faq: " + (e as Error).message); }

  // 3) Sync published blog posts
  try {
    const { data: posts } = await supabase.from("blog_posts").select("slug, title, excerpt, content, published").eq("published", true);
    for (const p of posts || []) {
      await supabase.from("knowledge_base").upsert({
        title: `Blog: ${p.title}`,
        content: `${p.excerpt}\n\n${(p.content || "").slice(0, 4000)}`,
        category: "blog",
        source: "sync",
        source_key: `blog:${p.slug}`,
        enabled: true,
      }, { onConflict: "source,source_key" });
      results.blog++;
    }
  } catch (e) { results.errors.push("blog: " + (e as Error).message); }

  // 4) Sync changelog
  try {
    const { data: cl } = await supabase.from("changelog_entries").select("version, title, description, release_date");
    for (const e of cl || []) {
      await supabase.from("knowledge_base").upsert({
        title: `Changelog ${e.version}: ${e.title}`,
        content: `Released ${e.release_date}\n${e.description}`,
        category: "changelog",
        source: "sync",
        source_key: `changelog:${e.version}`,
        enabled: true,
      }, { onConflict: "source,source_key" });
      results.changelog++;
    }
  } catch (e) { results.errors.push("changelog: " + (e as Error).message); }

  // 5) Crawl public pages
  for (const path of PAGES_TO_CRAWL) {
    try {
      const r = await fetch(SITE_BASE + path, { headers: { "User-Agent": "GalliumKnowledgeSync/1.0" } });
      if (!r.ok) continue;
      const html = await r.text();
      const titleMatch = html.match(/<title>([^<]*)<\/title>/i);
      const title = titleMatch?.[1]?.trim() || path;
      // crude text extraction
      const text = html
        .replace(/<script[\s\S]*?<\/script>/gi, " ")
        .replace(/<style[\s\S]*?<\/style>/gi, " ")
        .replace(/<[^>]+>/g, " ")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 8000);
      await supabase.from("ai_page_cache").upsert({
        path, title, content: text, last_sync_at: new Date().toISOString(),
      }, { onConflict: "path" });
      results.pages++;
    } catch (e) {
      results.errors.push(`page ${path}: ${(e as Error).message}`);
    }
  }

  return new Response(JSON.stringify({ ok: true, ...results, ran_at: new Date().toISOString() }), {
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
});