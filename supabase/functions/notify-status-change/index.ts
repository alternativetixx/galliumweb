// Notify status subscribers via the lovable_emails queue (if available).
// Falls back to logging when email infra isn't configured yet.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  let body: any = {};
  try { body = await req.json(); } catch { /* */ }

  const event = body.event || "status_change";
  const botName = body.bot_name || "Gallium";

  const { data: subs } = await supabase.from("status_subscribers").select("email").eq("verified", true);
  const list = subs || [];
  const subject = event === "offline" ? `⚠️ ${botName} is offline` : `✅ ${botName} is back online`;
  const html = `
    <div style="font-family: -apple-system, sans-serif; max-width: 520px; margin: auto;">
      <h2 style="color:${event === "offline" ? "#ef4444" : "#22c55e"}">${subject}</h2>
      <p>Hi,</p>
      <p>This is an automated alert from the ${botName} status page.</p>
      <p style="color:#666; font-size:12px;">If you wish to unsubscribe, reply to this email.</p>
    </div>`;

  let queued = 0;
  for (const s of list) {
    try {
      // Try Lovable Emails queue function (auto-deployed when email infra is set up)
      const { error } = await supabase.rpc("send_email" as any, {
        to_email: s.email, subject, html_body: html,
      });
      if (!error) queued++;
    } catch { /* email infra not enabled — silently skip */ }
  }

  // Always create an admin notification
  await supabase.from("admin_notifications").insert({
    title: subject,
    message: `Notified ${queued}/${list.length} subscribers about ${event} event.`,
    type: event === "offline" ? "error" : "success",
  });

  return new Response(JSON.stringify({ ok: true, queued, total: list.length }), {
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
});
