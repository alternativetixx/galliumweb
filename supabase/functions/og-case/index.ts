import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const wrap = (s: string, n: number) => {
  const words = s.split(" "); const lines: string[] = []; let cur = "";
  for (const w of words) { if ((cur + " " + w).trim().length > n) { lines.push(cur.trim()); cur = w; } else cur += " " + w; }
  if (cur.trim()) lines.push(cur.trim());
  return lines.slice(0, 4);
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    const url = new URL(req.url);
    const code = url.searchParams.get("code") || "";
    const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const { data: c } = await supabase.from("event_cases").select("*").eq("case_code", code).maybeSingle();
    const title = esc(c?.title || "Case");
    const codeStr = esc(c?.case_code || code || "—");
    const status = esc(c?.status || "open");
    const lines = wrap(title, 36);

    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#0a0e1a"/><stop offset="1" stop-color="#1a1033"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="630" fill="url(#bg)"/>
  <circle cx="1050" cy="120" r="180" fill="#00d4ff" opacity="0.12"/>
  <circle cx="150" cy="520" r="220" fill="#9b87f5" opacity="0.12"/>
  <text x="80" y="120" fill="#00d4ff" font-family="Verdana,sans-serif" font-size="28" font-weight="bold">GALLIUM · CASE</text>
  <text x="80" y="180" fill="#888" font-family="monospace" font-size="36">${codeStr}</text>
  ${lines.map((l, i) => `<text x="80" y="${280 + i * 70}" fill="#fff" font-family="Verdana,sans-serif" font-size="56" font-weight="bold">${esc(l)}</text>`).join("")}
  <rect x="80" y="540" width="${status.length * 18 + 40}" height="50" rx="25" fill="${status === "resolved" ? "#22c55e" : "#ef4444"}" opacity="0.2" stroke="${status === "resolved" ? "#22c55e" : "#ef4444"}"/>
  <text x="${100}" y="572" fill="${status === "resolved" ? "#22c55e" : "#ef4444"}" font-family="Verdana,sans-serif" font-size="24" font-weight="bold">${status.toUpperCase()}</text>
</svg>`;
    return new Response(svg, { headers: { ...corsHeaders, "Content-Type": "image/svg+xml; charset=utf-8", "Cache-Control": "public, max-age=300" } });
  } catch (err) {
    return new Response(String(err), { status: 500, headers: corsHeaders });
  }
});