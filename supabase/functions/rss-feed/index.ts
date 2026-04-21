import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const esc = (s: string) => String(s || "").replace(/[<>&'"]/g, (c) => ({"<":"&lt;",">":"&gt;","&":"&amp;","'":"&apos;",'"':"&quot;"}[c] || c));

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!);
  const url = new URL(req.url);
  const kind = url.searchParams.get("kind") || "all";

  const items: any[] = [];
  if (kind === "all" || kind === "blog") {
    const { data } = await supabase.from("blog_posts").select("*").eq("published", true).order("published_at", { ascending: false }).limit(20);
    for (const p of data || []) items.push({ title: p.title, link: `/blog/${p.slug}`, desc: p.excerpt || "", date: p.published_at || p.created_at });
  }
  if (kind === "all" || kind === "incidents") {
    const { data } = await supabase.from("event_cases").select("*").in("source_type", ["bot_offline", "watchdog_offline", "manual_incident"]).order("created_at", { ascending: false }).limit(20);
    for (const c of data || []) items.push({ title: `[${c.case_code}] ${c.title}`, link: `/case/${c.case_code}`, desc: c.summary || "", date: c.created_at });
  }
  if (kind === "all" || kind === "changelog") {
    const { data } = await supabase.from("changelog_entries").select("*").order("release_date", { ascending: false }).limit(20);
    for (const c of data || []) items.push({ title: `v${c.version} – ${c.title}`, link: `/changelog`, desc: c.description, date: c.release_date });
  }

  items.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  const base = url.origin.replace("supabase.co/functions/v1/rss-feed", "lovable.app");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel>
<title>Gallium ${esc(kind)}</title>
<link>https://galliumweb.lovable.app</link>
<description>Latest Gallium ${esc(kind)} updates</description>
${items.map(i => `<item><title>${esc(i.title)}</title><link>https://galliumweb.lovable.app${esc(i.link)}</link><description>${esc(i.desc)}</description><pubDate>${new Date(i.date).toUTCString()}</pubDate></item>`).join("\n")}
</channel></rss>`;

  return new Response(xml, { headers: { ...corsHeaders, "Content-Type": "application/rss+xml; charset=utf-8" } });
});