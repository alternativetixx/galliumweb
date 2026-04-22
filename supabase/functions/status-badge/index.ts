import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const badge = (label: string, value: string, color: string) => {
  const labelW = label.length * 7 + 12;
  const valueW = value.length * 7 + 14;
  const total = labelW + valueW;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${total}" height="22" role="img">
  <linearGradient id="g" x2="0" y2="100%"><stop offset="0" stop-color="#fff" stop-opacity=".1"/><stop offset="1" stop-opacity=".1"/></linearGradient>
  <rect width="${total}" height="22" rx="4" fill="#222"/>
  <rect x="${labelW}" width="${valueW}" height="22" rx="4" fill="${color}"/>
  <rect width="${total}" height="22" rx="4" fill="url(#g)"/>
  <g fill="#fff" font-family="Verdana,DejaVu Sans,sans-serif" font-size="11">
    <text x="${labelW / 2}" y="15" text-anchor="middle">${label}</text>
    <text x="${labelW + valueW / 2}" y="15" text-anchor="middle" font-weight="bold">${value}</text>
  </g>
</svg>`;
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const { data: bot } = await supabase.from("bot_instances").select("status,last_ping").order("updated_at", { ascending: false }).limit(1).maybeSingle();
    const fresh = bot?.last_ping && (Date.now() - new Date(bot.last_ping).getTime()) < 5.5 * 60 * 1000;
    const status = bot?.status === "online" && fresh ? "online" : "offline";
    const color = status === "online" ? "#22c55e" : "#ef4444";
    return new Response(badge("gallium", status, color), {
      headers: { ...corsHeaders, "Content-Type": "image/svg+xml; charset=utf-8", "Cache-Control": "public, max-age=60" },
    });
  } catch {
    return new Response(badge("gallium", "unknown", "#737373"), { headers: { ...corsHeaders, "Content-Type": "image/svg+xml" } });
  }
});