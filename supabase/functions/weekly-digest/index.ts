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

  let body: any = {};
  try { body = await req.json(); } catch { /* */ }
  const manual = body.manual === true || body.force === true;

  // Self-gating from report_settings (key=weekly_digest)
  const { data: settings } = await supabase.from("report_settings").select("*").eq("key", "weekly_digest").maybeSingle();
  const cfg = settings || { enabled: true, hour_local: 9, minute_local: 0, timezone: "UTC", weekday: 1 };

  if (!manual) {
    if (!cfg.enabled) return new Response(JSON.stringify({ skipped: "disabled" }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    const now = new Date();
    let h = 0, m = 0, wd = 0;
    try {
      const fmt = new Intl.DateTimeFormat("en-US", { timeZone: cfg.timezone, hour12: false, hour: "2-digit", minute: "2-digit", weekday: "short" });
      const parts = fmt.formatToParts(now);
      h = parseInt(parts.find(p => p.type === "hour")?.value || "0");
      m = parseInt(parts.find(p => p.type === "minute")?.value || "0");
      const wmap: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
      wd = wmap[parts.find(p => p.type === "weekday")?.value || "Mon"] ?? 1;
    } catch { /* */ }
    const targetWd = (cfg as any).weekday ?? 1;
    if (wd !== targetWd) return new Response(JSON.stringify({ skipped: "wrong_weekday", wd, targetWd }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    const target = cfg.hour_local * 60 + cfg.minute_local;
    const cur = h * 60 + m;
    if (Math.abs(cur - target) > 5) return new Response(JSON.stringify({ skipped: "not_time", cur, target }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    if (cfg.last_run_at) {
      const ageH = (Date.now() - new Date(cfg.last_run_at).getTime()) / 3.6e6;
      if (ageH < 24 * 6) return new Response(JSON.stringify({ skipped: "already_ran" }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }
  }

  const since = new Date(Date.now() - 7 * 24 * 3600 * 1000).toISOString();

  const [{ data: incidents, count: incCount }, { data: uptime }, { count: errCount }, { data: changelogs }, { data: topErrors }] = await Promise.all([
    supabase.from("downtime_incidents").select("duration_seconds", { count: "exact" }).gte("started_at", since),
    supabase.from("uptime_records").select("status").gte("checked_at", since),
    supabase.from("error_logs").select("*", { count: "exact", head: true }).gte("created_at", since),
    supabase.from("changelog_entries").select("version, title").gte("release_date", since.slice(0, 10)).limit(5),
    supabase.from("error_logs").select("error_message").gte("created_at", since).limit(500),
  ]);

  // Build top-5 error leaderboard
  const counts = new Map<string, number>();
  for (const e of (topErrors || [])) {
    const key = ((e as any).error_message || "").slice(0, 80);
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  const top = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  const topText = top.length ? top.map(([m, c]) => `\`${c}×\` ${m}`).join("\n") : "None 🎉";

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
      { name: "Releases", value: (changelogs || []).map((c: any) => `v${c.version} ${c.title}`).join("\n") || "None", inline: false },
      { name: "Top errors", value: topText, inline: false },
      { name: "Case ID", value: code, inline: true },
    ],
    timestamp: new Date().toISOString(),
  });

  if (settings?.id) {
    await supabase.from("report_settings").update({ last_run_at: new Date().toISOString() }).eq("id", settings.id);
  } else {
    await supabase.from("report_settings").insert({ key: "weekly_digest", enabled: true, hour_local: cfg.hour_local, minute_local: cfg.minute_local, timezone: cfg.timezone, last_run_at: new Date().toISOString() });
  }

  return new Response(JSON.stringify({ ok: true, case_code: code }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
});