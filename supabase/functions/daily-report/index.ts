import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";
import { sendWebhooks, makeCaseCode } from "../_shared/webhooks.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const fmtDur = (s: number) => {
  if (s < 60) return `${s}s`;
  if (s < 3600) return `${Math.round(s / 60)}m`;
  return `${(s / 3600).toFixed(1)}h`;
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  let body: any = {};
  try { body = await req.json(); } catch { /* */ }
  const force = body.force === true;

  const { data: settings } = await supabase.from("report_settings").select("*").eq("key", "daily_status").maybeSingle();
  if (!settings) return new Response(JSON.stringify({ error: "no settings" }), { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  if (!settings.enabled && !force) return new Response(JSON.stringify({ skipped: "disabled" }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });

  // Determine local time in admin TZ
  const now = new Date();
  let nowLocal: Date;
  try {
    const fmt = new Intl.DateTimeFormat("en-US", { timeZone: settings.timezone, hour12: false, hour: "2-digit", minute: "2-digit" });
    const parts = fmt.formatToParts(now);
    const h = parseInt(parts.find(p => p.type === "hour")?.value || "0");
    const m = parseInt(parts.find(p => p.type === "minute")?.value || "0");
    nowLocal = new Date(0); nowLocal.setUTCHours(h, m, 0, 0);
  } catch { nowLocal = now; }

  if (!force) {
    const targetMin = settings.hour_local * 60 + settings.minute_local;
    const curMin = nowLocal.getUTCHours() * 60 + nowLocal.getUTCMinutes();
    if (Math.abs(curMin - targetMin) > 5) {
      return new Response(JSON.stringify({ skipped: "not_time", curMin, targetMin }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }
    if (settings.last_run_at) {
      const ageH = (Date.now() - new Date(settings.last_run_at).getTime()) / 3.6e6;
      if (ageH < 20) return new Response(JSON.stringify({ skipped: "already_ran" }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }
  }

  const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
  const [{ count: incCount }, { data: incidents }, { data: uptime }, { count: errCount }, { data: sectionsCfg }] = await Promise.all([
    supabase.from("downtime_incidents").select("*", { count: "exact", head: true }).gte("started_at", since),
    supabase.from("downtime_incidents").select("duration_seconds, resolved").gte("started_at", since),
    supabase.from("uptime_records").select("status").gte("checked_at", since),
    supabase.from("error_logs").select("*", { count: "exact", head: true }).gte("created_at", since),
    supabase.from("site_settings").select("value").eq("key", "daily_report_sections").maybeSingle(),
  ]);
  const sec = (sectionsCfg?.data?.value || sectionsCfg?.value || { uptime: true, incidents: true, errors: true, downtime: true }) as any;
  const sections = (sectionsCfg as any)?.value || { uptime: true, incidents: true, errors: true, downtime: true };

  const totalDown = (incidents || []).reduce((a, i: any) => a + (i.duration_seconds || 0), 0);
  const onlineCount = (uptime || []).filter((u: any) => u.status === "online").length;
  const totalChecks = (uptime || []).length || 1;
  const uptimePct = ((onlineCount / totalChecks) * 100).toFixed(2);

  const caseCode = makeCaseCode("RPT");
  await supabase.from("event_cases").insert({
    case_code: caseCode,
    source_type: "daily_report",
    title: "Daily status report",
    summary: `${incCount || 0} incidents · ${uptimePct}% uptime · ${fmtDur(totalDown)} downtime`,
    status: "closed",
  });

  const fields: any[] = [];
  if (sections.uptime !== false)    fields.push({ name: "Uptime",        value: `${uptimePct}%`,         inline: true });
  if (sections.incidents !== false) fields.push({ name: "Incidents",     value: `${incCount || 0}`,      inline: true });
  if (sections.errors !== false)    fields.push({ name: "Errors logged", value: `${errCount || 0}`,      inline: true });
  if (sections.downtime !== false)  fields.push({ name: "Total downtime", value: fmtDur(totalDown),      inline: true });
  fields.push({ name: "Case ID", value: caseCode, inline: true });

  await sendWebhooks(supabase, "daily_report", {
    title: "📊 Daily Status Report",
    description: `Last 24 hours summary for Gallium`,
    color: 0x9b87f5,
    fields,
    timestamp: new Date().toISOString(),
  });

  await supabase.from("report_settings").update({ last_run_at: new Date().toISOString() }).eq("id", settings.id);

  return new Response(JSON.stringify({ ok: true, case_code: caseCode, uptimePct, incCount, errCount }), {
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
});