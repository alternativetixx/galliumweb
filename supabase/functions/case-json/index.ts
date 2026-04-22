import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    const url = new URL(req.url);
    const code = url.searchParams.get("code");
    const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

    if (code) {
      const { data: c } = await supabase.from("event_cases").select("case_code,title,summary,public_details,status,source_type,created_at,updated_at").eq("case_code", code).maybeSingle();
      if (!c) return new Response(JSON.stringify({ error: "not found" }), { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      const [inc, errs] = await Promise.all([
        supabase.from("downtime_incidents").select("started_at,ended_at,duration_seconds,reason,resolved").eq("case_id", (await supabase.from("event_cases").select("id").eq("case_code", code).single()).data?.id || ""),
        supabase.from("error_logs").select("error_message,severity,created_at").eq("case_id", (await supabase.from("event_cases").select("id").eq("case_code", code).single()).data?.id || ""),
      ]);
      return new Response(JSON.stringify({ ...c, incidents: inc.data || [], errors: errs.data || [] }, null, 2), { headers: { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "public, max-age=60" } });
    }

    const { data } = await supabase.from("event_cases").select("case_code,title,status,source_type,created_at").order("created_at", { ascending: false }).limit(50);
    return new Response(JSON.stringify({ cases: data || [] }, null, 2), { headers: { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "public, max-age=60" } });
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
});