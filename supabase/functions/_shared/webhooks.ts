// Canonical event types:
// - bot_status_change : online/offline/recovery (Status webhook)
// - error_logged      : errors + incidents      (Errors/Incidents webhook)
// - daily_report      : daily + weekly summaries (Reports webhook)
// - new_command       : new/removed commands + changelog (Changelog webhook)
const ALIAS: Record<string, string> = {
  // legacy → canonical
  error_alerts: "error_logged",
  incident: "error_logged",
  incident_logged: "error_logged",
  weekly_digest: "daily_report",
  changelog_published: "new_command",
  new_command_added: "new_command",
  command_removed: "new_command",
};

export function canonicalEvent(t: string) {
  return ALIAS[t] || t;
}

export async function sendWebhooks(supabase: any, eventTypeRaw: string, embed: any) {
  const eventType = canonicalEvent(eventTypeRaw);
  try {
    const [{ data: urlSetting }, { data: enabledSetting }, { data: quietSetting }, { data: killSetting }, { data: colorSetting }, { data: mentionSetting }, { data: rateSetting }, { data: deadSetting }] = await Promise.all([
      supabase.from("site_settings").select("value").eq("key", "webhook_notification_urls").maybeSingle(),
      supabase.from("site_settings").select("value").eq("key", "webhook_notifications").maybeSingle(),
      supabase.from("site_settings").select("value").eq("key", "webhook_quiet_hours").maybeSingle(),
      supabase.from("site_settings").select("value").eq("key", "webhook_kill_switch").maybeSingle(),
      supabase.from("site_settings").select("value").eq("key", "webhook_colors").maybeSingle(),
      supabase.from("site_settings").select("value").eq("key", "webhook_mentions").maybeSingle(),
      supabase.from("site_settings").select("value").eq("key", "webhook_rate_limits").maybeSingle(),
      supabase.from("site_settings").select("value").eq("key", "webhook_dead_routes").maybeSingle(),
    ]);

    // Global kill switch
    if (killSetting?.value && (killSetting.value as any).enabled === true) {
      await logSend(supabase, eventType, embed, 0, 0, "kill_switch");
      return { sent: 0, total: 0, skipped: "kill_switch" };
    }

    const urlsObj = (urlSetting?.value && typeof urlSetting.value === "object") ? urlSetting.value as Record<string, string> : {};
    const enabledObj = (enabledSetting?.value && typeof enabledSetting.value === "object") ? enabledSetting.value as Record<string, boolean> : {};
    if (enabledObj[eventType] === false) {
      await logSend(supabase, eventType, embed, 0, 0, "disabled");
      return { sent: 0, total: 0, skipped: "disabled" };
    }

    // Per-channel rate limiting (max sends per minute)
    const rates = (rateSetting?.value && typeof rateSetting.value === "object") ? rateSetting.value as Record<string, number> : {};
    const limit = rates[eventType];
    if (limit && limit > 0) {
      const since = new Date(Date.now() - 60_000).toISOString();
      const { count: recentCount } = await supabase
        .from("webhook_send_log").select("id", { count: "exact", head: true })
        .eq("event_type", eventType).gte("created_at", since);
      if ((recentCount || 0) >= limit) {
        await logSend(supabase, eventType, embed, 0, 0, "rate_limited");
        return { sent: 0, total: 0, skipped: "rate_limited" };
      }
    }

    // Quiet hours: { enabled, start_hour, end_hour, timezone, allow_critical }
    const quiet = (quietSetting?.value && typeof quietSetting.value === "object") ? quietSetting.value as any : null;
    if (quiet?.enabled && !(quiet.allow_critical && eventType === "error_logged")) {
      try {
        const fmt = new Intl.DateTimeFormat("en-US", { timeZone: quiet.timezone || "UTC", hour12: false, hour: "2-digit" });
        const h = parseInt(fmt.format(new Date()));
        const s = quiet.start_hour ?? 22, e = quiet.end_hour ?? 7;
        const inWindow = s <= e ? (h >= s && h < e) : (h >= s || h < e);
        if (inWindow) {
          await logSend(supabase, eventType, embed, 0, 0, "quiet_hours");
          return { sent: 0, total: 0, skipped: "quiet_hours" };
        }
      } catch { /* */ }
    }

    // Apply customizable color overrides
    const colorMap = (colorSetting?.value && typeof colorSetting.value === "object") ? colorSetting.value as Record<string, number> : {};
    if (colorMap[eventType]) embed = { ...embed, color: colorMap[eventType] };

    // Build content (role mentions) for critical channels
    const mentions = (mentionSetting?.value && typeof mentionSetting.value === "object") ? mentionSetting.value as Record<string, string> : {};
    const content = mentions[eventType] || undefined;

    // Routing rule: if a route URL is configured for this event in
    // webhook_notification_urls, that is the SOLE destination. Otherwise
    // fall back to discord_webhooks rows whose event_type matches (or "general").
    const urls: string[] = [];
    const routedUrl = urlsObj[eventType];
    let usedFallback = false;
    const deadList: string[] = (deadSetting?.value && Array.isArray((deadSetting.value as any).urls)) ? (deadSetting.value as any).urls : [];
    const routedIsDead = !!routedUrl && deadList.includes(routedUrl);
    if (routedUrl && !routedIsDead) {
      urls.push(routedUrl);
    } else {
      // Either no routed URL, or the configured one is known-dead → use fallback rows
      const { data: webhooks } = await supabase.from("discord_webhooks").select("webhook_url, event_type");
      for (const wh of webhooks || []) {
        const whEvent = canonicalEvent(wh.event_type || "general");
        if (whEvent === eventType || whEvent === "general") urls.push(wh.webhook_url);
      }
      if (routedIsDead) usedFallback = true;
    }

    const unique = [...new Set(urls)].filter(Boolean);
    let sent = 0;
    const failures: string[] = [];
    for (const url of unique) {
      // Retry up to 3 times with backoff for 5xx / network errors
      let ok = false; let lastErr = "";
      for (let attempt = 0; attempt < 3 && !ok; attempt++) {
        try {
          const res = await fetch(url, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(content ? { content, embeds: [embed], allowed_mentions: { parse: ["roles", "users"] } } : { embeds: [embed] }),
          });
          if (res.ok) { ok = true; break; }
          lastErr = `HTTP ${res.status}`;
          if (res.status < 500 && res.status !== 429) break; // don't retry 4xx (except rate limit)
        } catch (e: any) { lastErr = e.message || "network"; }
        await new Promise(r => setTimeout(r, 500 * (attempt + 1)));
      }
      if (ok) sent++; else failures.push(lastErr);
    }

    // Auto-fallback: if the routed URL failed permanently (404/410 = dead Discord webhook),
    // try discord_webhooks rows so the message still gets through. This avoids
    // silent drops when an admin-saved URL has been deleted on Discord's side.
    if (routedUrl && sent === 0 && failures.some(f => /HTTP 40[0-9]|HTTP 410/.test(f))) {
      const { data: webhooks } = await supabase.from("discord_webhooks").select("webhook_url, event_type");
      const fallbackUrls: string[] = [];
      for (const wh of webhooks || []) {
        const whEvent = canonicalEvent(wh.event_type || "general");
        if ((whEvent === eventType || whEvent === "general") && wh.webhook_url !== routedUrl) {
          fallbackUrls.push(wh.webhook_url);
        }
      }
      const uniqueFb = [...new Set(fallbackUrls)].filter(Boolean);
      for (const url of uniqueFb) {
        try {
          const res = await fetch(url, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(content ? { content: `⚠️ (fallback) ${content || ""}`, embeds: [embed], allowed_mentions: { parse: ["roles", "users"] } } : { embeds: [embed] }),
          });
          if (res.ok) { sent++; usedFallback = true; }
        } catch { /* */ }
      }
      if (usedFallback) failures.push("routed URL dead → fallback used");

      // Auto-disable dead routes so we stop hitting them every cycle.
      // Persist a marker into webhook_dead_routes so the admin UI can show it.
      try {
        const { data: dead } = await supabase.from("site_settings").select("value").eq("key", "webhook_dead_routes").maybeSingle();
        const list: string[] = (dead?.value && Array.isArray((dead.value as any).urls)) ? (dead.value as any).urls : [];
        if (!list.includes(routedUrl)) {
          list.push(routedUrl);
          await supabase.from("site_settings").upsert({ key: "webhook_dead_routes", value: { urls: list, updated_at: new Date().toISOString() } }, { onConflict: "key" });
        }
      } catch { /* */ }
    }

    await logSend(supabase, eventType, embed, unique.length, sent, failures.length ? failures.join(", ") : null);
    return { sent, total: unique.length };
  } catch { return { sent: 0, total: 0 }; }
}

async function logSend(supabase: any, eventType: string, embed: any, total: number, sent: number, note: string | null) {
  try {
    await supabase.from("webhook_send_log").insert({
      event_type: eventType,
      embed_title: (embed?.title || "").toString().slice(0, 200),
      destinations: total,
      succeeded: sent,
      failed: Math.max(0, total - sent),
      details: note ? { note } : {},
    });
  } catch { /* */ }
}

export function makeCaseCode(prefix: string) {
  const stamp = new Date().toISOString().replace(/\D/g, "").slice(0, 14);
  const rand = crypto.randomUUID().slice(0, 6).toUpperCase();
  return `${prefix}-${stamp}-${rand}`;
}
