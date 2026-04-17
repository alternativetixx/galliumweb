import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    // Extract API key from header or query param
    const url = new URL(req.url);
    const authHeader = req.headers.get("Authorization");
    let apiKey = url.searchParams.get("key") || "";
    
    if (authHeader?.startsWith("Bearer ")) {
      apiKey = authHeader.replace("Bearer ", "");
    }

    if (!apiKey) {
      return new Response(JSON.stringify({ error: "Missing API key" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Validate API key against bot_instances
    const { data: bot, error: fetchError } = await supabase
      .from("bot_instances")
      .select("*")
      .eq("api_key", apiKey)
      .maybeSingle();

    if (fetchError || !bot) {
      return new Response(JSON.stringify({ error: "Invalid API key" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Parse body for optional extra data
    let bodyData: any = {};
    if (req.method === "POST") {
      try {
        bodyData = await req.json();
      } catch { /* no body is fine */ }
    }

    const updatePayload: any = {
      last_ping: new Date().toISOString(),
      status: "online",
    };

    if (bodyData.bot_name) updatePayload.bot_name = bodyData.bot_name;
    if (bodyData.guild_count !== undefined) updatePayload.guild_count = bodyData.guild_count;
    if (bodyData.member_count !== undefined) updatePayload.member_count = bodyData.member_count;
    if (bodyData.avatar_url) updatePayload.avatar_url = bodyData.avatar_url;
    if (bodyData.extra_data) updatePayload.extra_data = bodyData.extra_data;

    const { error: updateError } = await supabase
      .from("bot_instances")
      .update(updatePayload)
      .eq("id", bot.id);

    if (updateError) {
      return new Response(JSON.stringify({ error: "Failed to update" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Also insert uptime record
    await supabase.from("uptime_records").insert({
      status: "online",
      response_time_ms: 0,
      api_endpoint: "bot-heartbeat",
    });

    // If recovering from offline: close open incident + notify
    if (bot.status === "offline") {
      const { data: openIncident } = await supabase
        .from("downtime_incidents")
        .select("*")
        .eq("bot_id", bot.bot_id)
        .is("ended_at", null)
        .order("started_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (openIncident) {
        const startedMs = new Date(openIncident.started_at).getTime();
        const duration = Math.round((Date.now() - startedMs) / 1000);
        await supabase.from("downtime_incidents").update({
          ended_at: new Date().toISOString(),
          duration_seconds: duration,
          resolved: true,
        }).eq("id", openIncident.id);
      }
    }
    if (bot.status === "offline") {
      const { data: webhooks } = await supabase
        .from("discord_webhooks")
        .select("webhook_url")
        .limit(10);

      if (webhooks && webhooks.length > 0) {
        const { data: settings } = await supabase
          .from("site_settings")
          .select("value")
          .eq("key", "webhook_notifications")
          .maybeSingle();

        const notifEnabled = settings?.value && typeof settings.value === "object" && (settings.value as any).bot_status_change;

        if (notifEnabled) {
          for (const wh of webhooks) {
            try {
              await fetch(wh.webhook_url, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  embeds: [{
                    title: "🟢 Bot Online",
                    description: `**${bot.bot_name || "Gallium"}** is back online!`,
                    color: 0x00ff88,
                    timestamp: new Date().toISOString(),
                  }],
                }),
              });
            } catch { /* ignore webhook failures */ }
          }
        }
      }
    }

    return new Response(JSON.stringify({ status: "ok", timestamp: new Date().toISOString() }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
