import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";
import { sendWebhooks, makeCaseCode } from "../_shared/webhooks.ts";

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
    if (!apiKey) return new Response(JSON.stringify({ error: "Missing API key" }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });

    const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const { data: bot } = await supabase.from("bot_instances").select("*").eq("api_key", apiKey).maybeSingle();
    if (!bot) return new Response(JSON.stringify({ error: "Invalid API key" }), { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } });

    let bodyData: any = {};
    if (req.method === "POST") { try { bodyData = await req.json(); } catch { /* */ } }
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
      status: "online", response_time_ms: bodyData.websocket_latency_ms || 0, api_endpoint: "bot-heartbeat",
    });

    if (bot.status === "offline") {
      // Only auto-resolve DOWNTIME-related open incidents (those linked
      // to a bot_offline / watchdog_offline case). Manual incidents
      // (e.g. "command X broken") must stay open until an admin resolves
      // them explicitly.
      const { data: openIncidents } = await supabase
        .from("downtime_incidents")
        .select("id, started_at, case_id, event_cases:case_id(source_type)")
        .eq("bot_id", bot.bot_id)
        .is("ended_at", null);

      let caseId: string | null = null;
      for (const inc of openIncidents || []) {
        const src = (inc as any).event_cases?.source_type;
        if (src && src !== "bot_offline" && src !== "watchdog_offline") continue;
        const duration = Math.round((Date.now() - new Date(inc.started_at).getTime()) / 1000);
        await supabase.from("downtime_incidents").update({
          ended_at: new Date().toISOString(), duration_seconds: duration, resolved: true,
        }).eq("id", inc.id);
        if (inc.case_id) {
          caseId = inc.case_id as string;
          await supabase.from("event_cases")
            .update({ status: "resolved", updated_at: new Date().toISOString() })
            .eq("id", inc.case_id);
        }
      }

      // Resolve any lingering open offline cases too.
      await supabase.from("event_cases")
        .update({ status: "resolved", updated_at: new Date().toISOString() })
        .in("source_type", ["bot_offline", "watchdog_offline"])
        .eq("status", "open");

      const caseCode = makeCaseCode("UP");
      const recovery = await supabase.from("event_cases").insert({
        case_code: caseCode,
        source_type: "bot_recovered",
        title: `${bot.bot_name || "Gallium"} recovered`,
        summary: "Heartbeat received again after outage.",
        webhook_title: "🟢 Bot Online",
        webhook_description: `**${bot.bot_name || "Gallium"}** is back online!`,
        status: "resolved",
      }).select("*").single();

      await sendWebhooks(supabase, "bot_status_change", {
        title: recovery.data?.webhook_title || "🟢 Bot Online",
        description: recovery.data?.webhook_description || `**${bot.bot_name || "Gallium"}** is back online!`,
        color: 0x00ff88,
        fields: [
          ...(bodyData.websocket_latency_ms ? [{ name: "Latency", value: `${bodyData.websocket_latency_ms}ms`, inline: true }] : []),
          { name: "Case ID", value: caseCode, inline: true },
          ...(caseId ? [{ name: "Related incident", value: String(caseId), inline: true }] : []),
        ],
        timestamp: new Date().toISOString(),
      });
      await supabase.from("event_cases").update({ webhook_sent: true, webhook_sent_at: new Date().toISOString() }).eq("id", recovery.data?.id);
    }

    return new Response(JSON.stringify({ status: "ok", timestamp: new Date().toISOString(), bot_name: bot.bot_name }), {
      status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
});
