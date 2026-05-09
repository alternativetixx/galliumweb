import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";
import { sendWebhooks, makeCaseCode } from "../_shared/webhooks.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const DEFAULT_THRESHOLD_MS = 6 * 60 * 1000;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { data: cfg } = await supabase.from("site_settings").select("value").eq("key", "uptime_config").maybeSingle();
  const cfgSec = Number((cfg?.value as any)?.threshold_seconds);
  const thresholdMs = Number.isFinite(cfgSec) && cfgSec > 0 ? cfgSec * 1000 : DEFAULT_THRESHOLD_MS;
  const cutoff = new Date(Date.now() - thresholdMs).toISOString();

  const { data: stale } = await supabase
    .from("bot_instances")
    .select("*")
    .eq("status", "online")
    .lt("last_ping", cutoff);

  const flagged: any[] = [];
  for (const bot of stale || []) {
    await supabase.from("bot_instances").update({ status: "offline" }).eq("id", bot.id);

    const caseCode = makeCaseCode("INC");
    const caseRow = await supabase.from("event_cases").insert({
      case_code: caseCode,
      source_type: "watchdog_offline",
      title: `${bot.bot_name || "Gallium"} offline`,
      summary: `No heartbeat received within the ${Math.round(thresholdMs / 60000)}m threshold.`,
      webhook_title: "🔴 Bot Offline (no heartbeat)",
      webhook_description: `**${bot.bot_name || "Gallium"}** has not pinged in over ${Math.round(thresholdMs / 60000)} minutes.`,
      status: "open",
    }).select("*").single();

    await supabase.from("uptime_records").insert({
      status: "offline", response_time_ms: 0, api_endpoint: "watchdog", case_id: caseRow.data?.id,
    });

    const { data: openInc } = await supabase
      .from("downtime_incidents").select("id").eq("bot_id", bot.bot_id).is("ended_at", null).maybeSingle();
    if (!openInc) {
      await supabase.from("downtime_incidents").insert({
        bot_id: bot.bot_id,
        started_at: bot.last_ping || new Date().toISOString(),
        reason: `No heartbeat for ${Math.round(thresholdMs / 60000)} minutes`,
        case_id: caseRow.data?.id,
      });
    }

    await sendWebhooks(supabase, "error_logged", {
      title: caseRow.data?.webhook_title || "🔴 Bot Offline (no heartbeat)",
      description: caseRow.data?.webhook_description || `**${bot.bot_name || "Gallium"}** has not pinged in over 5m30s.`,
      color: 0xff3366,
      fields: [
        { name: "Last ping", value: bot.last_ping || "unknown", inline: true },
        { name: "Threshold", value: `${Math.round(thresholdMs / 60000)} min`, inline: true },
        { name: "Case ID", value: caseCode, inline: true },
      ],
      timestamp: new Date().toISOString(),
    });

    await supabase.from("event_cases").update({ webhook_sent: true, webhook_sent_at: new Date().toISOString() }).eq("id", caseRow.data?.id);

    flagged.push({ bot_id: bot.bot_id, case_code: caseCode });
  }

  return new Response(JSON.stringify({ checked_at: new Date().toISOString(), flagged_offline: flagged }), {
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
});
