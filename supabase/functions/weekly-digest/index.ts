import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";
import { sendWebhooks, makeCaseCode } from "../_shared/webhooks.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const fmtDur = (s: number) => s < 3600 ? `${Math.round(s/60)}m` : `${(s/3600).toFixed(1)}h`;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const since = new Date(Date.now() - 7 * 24 * 3600 * 1000).toISOString();

  const [{ data: incidents, count: incCount }, { data: uptime }, { count: errCount }, { count: subCount }, { data: changelogs }] = await Promise.all([
    supabase.from("downtime_incidents").select("duration_seconds", { count: "exact" }).gte("started_at", since),
    supabase.from("uptime_records").select("status").gte("checked_at", since),
    supabase.from("error_logs").select("*", { count: "exact", head: true }).gte("created_at", since),
    supabase.from("status_subscribers").select("*", { count: "exact", head: true }).gte("created_at", since),
    supabase.from("changelog_entries").select("version, title").gte("release_date", since.slice(0, 10)).limit(5),
  ]);

  const totalDown = (incidents || []).reduce((a, i: any) => a + (i.duration_seconds || 0), 0);
  const onlineCount = (uptime || []).filter((u: any) => u.status === "online").length;
  const upPct = ((onlineCount / Math.max(1, (uptime || []).length)) * 100).toFixed(2);

  const code = makeCaseCode("WK");
  await supabase.from("event_cases").insert({
    case_code: code, source_type: "weekly_digest", status: "closed",
    title: "Weekly digest", summary: `${incCount || 0} incidents · ${upPct}% uptime`,
  });

  await sendWebhooks(supabase, "daily_report", {
    title: "📅 Weekly Digest",
    description: "Past 7 days summary",
    color: 0x00d4ff,
    fields: [
      { name: "Uptime", value: `${upPct}%`, inline: true },
      { name: "Incidents", value: `${incCount || 0}`, inline: true },
      { name: "Errors", value: `${errCount || 0}`, inline: true },
      { name: "Downtime", value: fmtDur(totalDown), inline: true },
      { name: "New subscribers", value: `${subCount || 0}`, inline: true },
      { name: "Releases", value: (changelogs || []).map((c: any) => `v${c.version} ${c.title}`).join("\n") || "None", inline: false },
      { name: "Case ID", value: code, inline: true },
    ],
    timestamp: new Date().toISOString(),
  });

  return new Response(JSON.stringify({ ok: true, case_code: code }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
});