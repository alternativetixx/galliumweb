import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";
import { sendWebhooks, makeCaseCode } from "../_shared/webhooks.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const { message, stack, source = "client", severity = "error" } = await req.json();
    if (!message) return new Response(JSON.stringify({ error: "message required" }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });

    const code = makeCaseCode("ERR");
    const c = await supabase.from("event_cases").insert({
      case_code: code, source_type: "error",
      title: String(message).slice(0, 120),
      summary: String(message).slice(0, 500),
      webhook_title: "🐛 Error logged",
      webhook_description: `\`\`\`\n${String(message).slice(0, 800)}\n\`\`\``,
      status: "open",
    }).select("*").single();

    await supabase.from("error_logs").insert({ error_message: message, error_stack: stack, source, severity, case_id: c.data?.id });

    await sendWebhooks(supabase, "error_logged", {
      title: "🐛 Error logged",
      description: `\`\`\`\n${String(message).slice(0, 800)}\n\`\`\``,
      color: 0xff3366,
      fields: [{ name: "Source", value: source, inline: true }, { name: "Severity", value: severity, inline: true }, { name: "Case ID", value: code, inline: true }],
      timestamp: new Date().toISOString(),
    });
    await supabase.from("event_cases").update({ webhook_sent: true, webhook_sent_at: new Date().toISOString() }).eq("id", c.data?.id);

    return new Response(JSON.stringify({ ok: true, case_code: code }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
});