// External health check — pings the configured external bot endpoint and stores result.
// Call this on a schedule (e.g. every 60s) or manually from the admin UI.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

  const { data: setting } = await supabase
    .from("site_settings").select("value").eq("key", "external_health_url").maybeSingle();

  const url = setting?.value && typeof setting.value === "object" && "url" in (setting.value as any)
    ? (setting.value as any).url as string
    : null;

  if (!url) {
    return new Response(JSON.stringify({ error: "no external_health_url configured" }), {
      status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const start = Date.now();
  let status = "offline";
  let statusCode = 0;
  let responseBody: any = null;
  let errorMessage: string | null = null;

  try {
    const res = await fetch(url, { method: "GET" });
    const ms = Date.now() - start;
    statusCode = res.status;
    try { responseBody = await res.json(); } catch { responseBody = null; }
    status = res.ok ? "online" : "offline";

    await supabase.from("external_health_checks").insert({
      endpoint_url: url, status, response_time_ms: ms, status_code: statusCode, response_body: responseBody,
    });
    await supabase.from("uptime_records").insert({ status, response_time_ms: ms, api_endpoint: "external" });

    return new Response(JSON.stringify({ status, response_time_ms: ms, status_code: statusCode, body: responseBody }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    errorMessage = String(err);
    const ms = Date.now() - start;
    await supabase.from("external_health_checks").insert({
      endpoint_url: url, status: "offline", response_time_ms: ms, error_message: errorMessage,
    });
    await supabase.from("uptime_records").insert({ status: "offline", response_time_ms: ms, api_endpoint: "external" });
    return new Response(JSON.stringify({ status: "offline", error: errorMessage }), {
      status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
