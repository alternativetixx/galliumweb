import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const url = new URL(req.url);
    const authHeader = req.headers.get("Authorization");
    let apiKey = url.searchParams.get("key") || url.searchParams.get("bot_api") || "";
    if (authHeader?.startsWith("Bearer ")) apiKey = authHeader.replace("Bearer ", "");

    if (!apiKey) {
      return new Response(JSON.stringify({ error: "Missing API key" }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

    const { data: bot } = await supabase.from("bot_instances").select("*").eq("api_key", apiKey).maybeSingle();
    if (!bot) {
      return new Response(JSON.stringify({ error: "Invalid API key" }), { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    let bodyData: any = {};
    if (req.method === "POST") {
      try { bodyData = await req.json(); } catch { /* */ }
    }
    // also accept query params
    if (url.searchParams.get("websocket_latency_ms")) bodyData.websocket_latency_ms = parseInt(url.searchParams.get("websocket_latency_ms")!);
    if (url.searchParams.get("guild_count")) bodyData.guild_count = parseInt(url.searchParams.get("guild_count")!);
    if (url.searchParams.get("member_count")) bodyData.member_count = parseInt(url.searchParams.get("member_count")!);

    const updatePayload: any = { last_ping: new Date().toISOString(), status: "online" };
    if (bodyData.bot_name) updatePayload.bot_name = bodyData.bot_name;
    if (bodyData.guild_count !== undefined) updatePayload.guild_count = bodyData.guild_count;
    if (bodyData.member_count !== undefined) updatePayload.member_count = bodyData.member_count;
    if (bodyData.avatar_url) updatePayload.avatar_url = bodyData.avatar_url;
    if (bodyData.websocket_latency_ms !== undefined) updatePayload.websocket_latency_ms = bodyData.websocket_latency_ms;
    if (bodyData.extra_data) updatePayload.extra_data = bodyData.extra_data;

    await supabase.from("bot_instances").update(updatePayload).eq("id", bot.id);

    await supabase.from("uptime_records").insert({
      status: "online",
      response_time_ms: bodyData.websocket_latency_ms || 0,
      api_endpoint: "bot-heartbeat",
    });

    // recovering from offline
    if (bot.status === "offline") {
      const { data: openIncident } = await supabase
        .from("downtime_incidents").select("*").eq("bot_id", bot.bot_id).is("ended_at", null)
        .order("started_at", { ascending: false }).limit(1).maybeSingle();
      if (openIncident) {
        const duration = Math.round((Date.now() - new Date(openIncident.started_at).getTime()) / 1000);
        await supabase.from("downtime_incidents").update({
          ended_at: new Date().toISOString(), duration_seconds: duration, resolved: true,
        }).eq("id", openIncident.id);
      }

      // notify via webhooks scoped to bot_status_change event
      const { data: webhooks } = await supabase.from("discord_webhooks").select("webhook_url, event_type");
      const targets = (webhooks || []).filter(w => w.event_type === "bot_status_change" || w.event_type === "general");

      const { data: settings } = await supabase.from("site_settings").select("value").eq("key", "webhook_notifications").maybeSingle();
      const notifEnabled = settings?.value && typeof settings.value === "object" && (settings.value as any).bot_status_change !== false;

      if (notifEnabled) {
        for (const wh of targets) {
          try {
            await fetch(wh.webhook_url, {
              method: "POST", headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                embeds: [{
                  title: "🟢 Bot Online",
                  description: `**${bot.bot_name || "Gallium"}** is back online!`,
                  color: 0x00ff88,
                  fields: bodyData.websocket_latency_ms ? [{ name: "Latency", value: `${bodyData.websocket_latency_ms}ms`, inline: true }] : undefined,
                  timestamp: new Date().toISOString(),
                }],
              }),
            });
          } catch { /* */ }
        }
      }

      // queue email notifications
      try {
        await supabase.functions.invoke("notify-status-change", {
          body: { event: "online", bot_name: bot.bot_name || "Gallium" },
        });
      } catch { /* */ }
    }

    return new Response(JSON.stringify({ status: "ok", timestamp: new Date().toISOString(), bot_name: bot.bot_name }), {
      status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
});
