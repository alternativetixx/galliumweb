import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const days = (n: number) => new Date(Date.now() - n * 24 * 60 * 60 * 1000).toISOString();

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const r: Record<string, number> = {};
    const tasks: Array<[string, Promise<any>]> = [
      ["uptime_records", supabase.from("uptime_records").delete().lt("checked_at", days(30)).select("id")],
      ["external_health_checks", supabase.from("external_health_checks").delete().lt("checked_at", days(30)).select("id")],
      ["page_views", supabase.from("page_views").delete().lt("view_date", days(180).slice(0, 10)).select("id")],
      ["error_logs_resolved", supabase.from("error_logs").delete().eq("resolved", true).lt("created_at", days(60)).select("id")],
      ["login_history", supabase.from("login_history").delete().lt("created_at", days(90)).select("id")],
      ["admin_sessions_expired", supabase.from("admin_sessions").delete().lt("expires_at", new Date().toISOString()).select("id")],
    ];
    for (const [name, p] of tasks) {
      const { data } = await p;
      r[name] = (data || []).length;
    }
    return new Response(JSON.stringify({ ok: true, deleted: r }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
});