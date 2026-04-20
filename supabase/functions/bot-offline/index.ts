import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";
import { sendWebhooks, makeCaseCode } from "../_shared/webhooks.ts";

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

    const caseCode = makeCaseCode("INC");
    const caseRow = await supabase.from("event_cases").insert({
      case_code: caseCode,
      source_type: "bot_offline",
      title: `${bot.bot_name || "Gallium"} reported offline`,
      summary: reason,
      webhook_title: "🔴 Bot Offline",
      webhook_description: `**${bot.bot_name || "Gallium"}** went offline.\n\nReason: ${reason}`,
      status: "open",
    }).select("*").single();

    await supabase.from("bot_instances").update({ status: "offline" }).eq("id", bot.id);
    await supabase.from("uptime_records").insert({ status: "offline", response_time_ms: 0, api_endpoint: "bot-offline", case_id: caseRow.data?.id });
    await supabase.from("downtime_incidents").insert({ bot_id: bot.bot_id, started_at: new Date().toISOString(), reason, case_id: caseRow.data?.id });

    await sendWebhooks(supabase, "bot_status_change", {
      title: caseRow.data?.webhook_title || "🔴 Bot Offline",
      description: caseRow.data?.webhook_description || `**${bot.bot_name || "Gallium"}** went offline.\n\nReason: ${reason}`,
      color: 0xff3366,
      fields: [{ name: "Case ID", value: caseCode, inline: true }],
      timestamp: new Date().toISOString(),
    });
    await supabase.from("event_cases").update({ webhook_sent: true, webhook_sent_at: new Date().toISOString() }).eq("id", caseRow.data?.id);

    try {
      await supabase.functions.invoke("notify-status-change", { body: { event: "offline", bot_name: bot.bot_name || "Gallium", case_code: caseCode } });
    } catch { /* */ }

    return new Response(JSON.stringify({ status: "ok", case_code: caseCode }), { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
});
