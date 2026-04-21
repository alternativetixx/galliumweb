import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const csv = (rows: any[]) => {
  if (!rows.length) return "";
  const cols = Object.keys(rows[0]);
  const esc = (v: any) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  return [cols.join(","), ...rows.map(r => cols.map(c => esc(r[c])).join(","))].join("\n");
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const url = new URL(req.url);
  const table = url.searchParams.get("table") || "event_cases";
  const format = url.searchParams.get("format") || "csv";
  const allowed = ["event_cases", "downtime_incidents", "uptime_records", "error_logs", "admin_activity_log", "login_history", "page_views"];
  if (!allowed.includes(table)) return new Response("forbidden", { status: 403, headers: corsHeaders });

  const { data } = await supabase.from(table).select("*").order("created_at", { ascending: false }).limit(5000);
  const body = format === "json" ? JSON.stringify(data || [], null, 2) : csv(data || []);
  const ct = format === "json" ? "application/json" : "text/csv";
  return new Response(body, { headers: { ...corsHeaders, "Content-Type": ct, "Content-Disposition": `attachment; filename="${table}.${format}"` } });
});