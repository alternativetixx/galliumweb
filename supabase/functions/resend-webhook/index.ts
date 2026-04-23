import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";
import { sendWebhooks } from "../_shared/webhooks.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const eventTypeFor = (sourceType: string) => {
  if (sourceType.includes("offline") || sourceType.includes("incident") || sourceType.includes("error") || sourceType.includes("watchdog")) return "error_logged";
  if (sourceType.includes("online") || sourceType.includes("recovery") || sourceType.includes("status") || sourceType.includes("maintenance")) return "bot_status_change";
  if (sourceType.includes("changelog") || sourceType.includes("command") || sourceType.includes("feature")) return "new_command";
  if (sourceType.includes("daily_report") || sourceType.includes("weekly") || sourceType.includes("digest") || sourceType.includes("report")) return "daily_report";
  return "bot_status_change";
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const { case_id } = await req.json();
    if (!case_id) return new Response(JSON.stringify({ error: "case_id required" }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });

    const { data: c } = await supabase.from("event_cases").select("*").eq("id", case_id).maybeSingle();
    if (!c) return new Response(JSON.stringify({ error: "case not found" }), { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } });

    const eventType = eventTypeFor(c.source_type || "");
    const color = eventType === "error_logged" ? 0xff3366 : eventType === "bot_status_change" ? 0x00d4ff : 0x9b87f5;
    const fields: any[] = [{ name: "Case ID", value: c.case_code, inline: true }, { name: "Status", value: c.status || "open", inline: true }];
    if (c.public_details) fields.push({ name: "Details", value: String(c.public_details).slice(0, 1000) });

    const result = await sendWebhooks(supabase, eventType, {
      title: c.webhook_title || c.title || "Case update",
      description: c.webhook_description || c.summary || "",
      color, fields, timestamp: new Date().toISOString(),
      footer: { text: `Resent · ${c.case_code}` },
    });

    await supabase.from("event_cases").update({ webhook_sent: true, webhook_sent_at: new Date().toISOString() }).eq("id", case_id);
    return new Response(JSON.stringify({ ok: true, ...result }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
});