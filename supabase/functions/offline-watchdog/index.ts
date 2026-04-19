// Marks bots offline if no ping in last 5min 30s. Fires Discord webhooks + email alerts.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const THRESHOLD_MS = 5 * 60 * 1000 + 30 * 1000; // 5min 30s

async function sendWebhooks(supabase: any, eventType: string, embed: any) {
  // 1) per-event URLs from site_settings.webhook_notification_urls
  const { data: urlSetting } = await supabase
    .from("site_settings").select("value").eq("key", "webhook_notification_urls").maybeSingle();
  const { data: enabledSetting } = await supabase
    .from("site_settings").select("value").eq("key", "webhook_notifications").maybeSingle();

  const urlsObj = (urlSetting?.value && typeof urlSetting.value === "object") ? urlSetting.value as any : {};
  const enabledObj = (enabledSetting?.value && typeof enabledSetting.value === "object") ? enabledSetting.value as any : {};
  const isEnabled = enabledObj[eventType] !== false;

  const urls: string[] = [];
  if (isEnabled && urlsObj[eventType]) urls.push(urlsObj[eventType]);

  // 2) discord_webhooks table entries matching event_type or general
  const { data: webhooks } = await supabase
    .from("discord_webhooks").select("webhook_url, event_type");
  for (const wh of webhooks || []) {
    if (wh.event_type === eventType || wh.event_type === "general") urls.push(wh.webhook_url);
  }

  for (const url of [...new Set(urls)]) {
    try {
      await fetch(url, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ embeds: [embed] }),
      });
    } catch { /* */ }
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const cutoff = new Date(Date.now() - THRESHOLD_MS).toISOString();

  // Bots currently marked online but with no ping recently
  const { data: stale } = await supabase
    .from("bot_instances")
    .select("*")
    .eq("status", "online")
    .lt("last_ping", cutoff);

  const flagged: any[] = [];
  for (const bot of stale || []) {
    await supabase.from("bot_instances").update({ status: "offline" }).eq("id", bot.id);
    await supabase.from("uptime_records").insert({
      status: "offline", response_time_ms: 0, api_endpoint: "watchdog",
    });

    // open incident if none active
    const { data: openInc } = await supabase
      .from("downtime_incidents").select("id").eq("bot_id", bot.bot_id).is("ended_at", null).maybeSingle();
    if (!openInc) {
      await supabase.from("downtime_incidents").insert({
        bot_id: bot.bot_id,
        started_at: bot.last_ping || new Date().toISOString(),
        reason: "No heartbeat for 5m30s",
      });
    }

    await sendWebhooks(supabase, "bot_status_change", {
      title: "🔴 Bot Offline (no heartbeat)",
      description: `**${bot.bot_name || "Gallium"}** has not pinged in over 5m30s.`,
      color: 0xff3366,
      fields: [{ name: "Last ping", value: bot.last_ping || "unknown", inline: true }],
      timestamp: new Date().toISOString(),
    });

    try {
      await supabase.functions.invoke("notify-status-change", {
        body: { event: "offline", bot_name: bot.bot_name || "Gallium" },
      });
    } catch { /* */ }

    flagged.push(bot.bot_id);
  }

  return new Response(JSON.stringify({ checked_at: new Date().toISOString(), flagged_offline: flagged }), {
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
});
