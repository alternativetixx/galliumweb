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
    const [{ data: urlSetting }, { data: enabledSetting }, { data: quietSetting }] = await Promise.all([
      supabase.from("site_settings").select("value").eq("key", "webhook_notification_urls").maybeSingle(),
      supabase.from("site_settings").select("value").eq("key", "webhook_notifications").maybeSingle(),
      supabase.from("site_settings").select("value").eq("key", "webhook_quiet_hours").maybeSingle(),
    ]);
    const urlsObj = (urlSetting?.value && typeof urlSetting.value === "object") ? urlSetting.value as Record<string, string> : {};
    const enabledObj = (enabledSetting?.value && typeof enabledSetting.value === "object") ? enabledSetting.value as Record<string, boolean> : {};
    if (enabledObj[eventType] === false) {
      await logSend(supabase, eventType, embed, 0, 0, "disabled");
      return { sent: 0, total: 0, skipped: "disabled" };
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

    const urls: string[] = [];
    if (urlsObj[eventType]) urls.push(urlsObj[eventType]);

    const { data: webhooks } = await supabase.from("discord_webhooks").select("webhook_url, event_type");
    for (const wh of webhooks || []) {
      const whEvent = canonicalEvent(wh.event_type || "general");
      if (whEvent === eventType || whEvent === "general") urls.push(wh.webhook_url);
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
            body: JSON.stringify({ embeds: [embed] }),
          });
          if (res.ok) { ok = true; break; }
          lastErr = `HTTP ${res.status}`;
          if (res.status < 500 && res.status !== 429) break; // don't retry 4xx (except rate limit)
        } catch (e: any) { lastErr = e.message || "network"; }
        await new Promise(r => setTimeout(r, 500 * (attempt + 1)));
      }
      if (ok) sent++; else failures.push(lastErr);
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
