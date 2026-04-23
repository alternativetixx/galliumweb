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
    const [{ data: urlSetting }, { data: enabledSetting }] = await Promise.all([
      supabase.from("site_settings").select("value").eq("key", "webhook_notification_urls").maybeSingle(),
      supabase.from("site_settings").select("value").eq("key", "webhook_notifications").maybeSingle(),
    ]);
    const urlsObj = (urlSetting?.value && typeof urlSetting.value === "object") ? urlSetting.value as Record<string, string> : {};
    const enabledObj = (enabledSetting?.value && typeof enabledSetting.value === "object") ? enabledSetting.value as Record<string, boolean> : {};
    if (enabledObj[eventType] === false) return { sent: 0, total: 0 };

    const urls: string[] = [];
    if (urlsObj[eventType]) urls.push(urlsObj[eventType]);

    const { data: webhooks } = await supabase.from("discord_webhooks").select("webhook_url, event_type");
    for (const wh of webhooks || []) {
      const whEvent = canonicalEvent(wh.event_type || "general");
      if (whEvent === eventType || whEvent === "general") urls.push(wh.webhook_url);
    }

    const unique = [...new Set(urls)].filter(Boolean);
    let sent = 0;
    for (const url of unique) {
      try {
        const res = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ embeds: [embed] }),
        });
        if (res.ok) sent++;
      } catch { /* */ }
    }
    return { sent, total: unique.length };
  } catch { return { sent: 0, total: 0 }; }
}

export function makeCaseCode(prefix: string) {
  const stamp = new Date().toISOString().replace(/\D/g, "").slice(0, 14);
  const rand = crypto.randomUUID().slice(0, 6).toUpperCase();
  return `${prefix}-${stamp}-${rand}`;
}
