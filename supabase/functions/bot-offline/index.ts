import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const url = new URL(req.url);
    const authHeader = req.headers.get("Authorization");
    let apiKey = url.searchParams.get("key") || url.searchParams.get("bot_api") || "";
    if (authHeader?.startsWith("Bearer ")) apiKey = authHeader.replace("Bearer ", "");
    if (!apiKey) return new Response(JSON.stringify({ error: "Missing API key" }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });

    const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const { data: bot } = await supabase.from("bot_instances").select("*").eq("api_key", apiKey).maybeSingle();
    if (!bot) return new Response(JSON.stringify({ error: "Invalid API key" }), { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } });

    let body: any = {};
    try { body = await req.json(); } catch { /* */ }
    const reason = body.reason || "Bot reported shutdown";

    await supabase.from("bot_instances").update({ status: "offline" }).eq("id", bot.id);
    await supabase.from("uptime_records").insert({ status: "offline", response_time_ms: 0, api_endpoint: "bot-offline" });
    await supabase.from("downtime_incidents").insert({ bot_id: bot.bot_id, started_at: new Date().toISOString(), reason });

    const { data: webhooks } = await supabase.from("discord_webhooks").select("webhook_url, event_type");
    const targets = (webhooks || []).filter(w => w.event_type === "bot_status_change" || w.event_type === "general");
    const { data: settings } = await supabase.from("site_settings").select("value").eq("key", "webhook_notifications").maybeSingle();
    const enabled = settings?.value && typeof settings.value === "object" && (settings.value as any).bot_status_change !== false;

    if (enabled) {
      for (const wh of targets) {
        try {
          await fetch(wh.webhook_url, {
            method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ embeds: [{ title: "🔴 Bot Offline", description: `**${bot.bot_name || "Gallium"}** went offline.\n\nReason: ${reason}`, color: 0xff3366, timestamp: new Date().toISOString() }] }),
          });
        } catch { /* */ }
      }
    }

    try {
      await supabase.functions.invoke("notify-status-change", { body: { event: "offline", bot_name: bot.bot_name || "Gallium" } });
    } catch { /* */ }

    return new Response(JSON.stringify({ status: "ok" }), { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
});
