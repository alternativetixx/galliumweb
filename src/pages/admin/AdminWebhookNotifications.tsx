import { useEffect, useState } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { toast } from "@/hooks/use-toast";
import ConfirmDialog from "@/components/ConfirmDialog";

const EVENTS = [
  { key: "bot_status_change", label: "Bot status change (online/offline)" },
  { key: "daily_report", label: "Daily report" },
  { key: "error_alerts", label: "Error alerts" },
  { key: "new_command_added", label: "New command added" },
];

const AdminWebhookNotifications = () => {
  const [settings, setSettings] = useState<Record<string, boolean>>({});
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [confirmOpen, setConfirmOpen] = useState(false);

  useEffect(() => {
    supabase.from("site_settings").select("value").eq("key", "webhook_notifications").maybeSingle().then(({ data }) => {
      if (data?.value && typeof data.value === "object") setSettings(data.value as any);
    });
    supabase.from("site_settings").select("value").eq("key", "webhook_notification_urls").maybeSingle().then(({ data }) => {
      if (data?.value && typeof data.value === "object") setUrls(data.value as any);
    });
  }, []);

  const save = async () => {
    await supabase.from("site_settings").upsert({ key: "webhook_notifications", value: settings }, { onConflict: "key" });
    await supabase.from("site_settings").upsert({ key: "webhook_notification_urls", value: urls }, { onConflict: "key" });
    toast({ title: "Webhook notification settings saved" });
    setConfirmOpen(false);
  };

  const test = async (event: string) => {
    const url = urls[event];
    if (!url) { toast({ title: "Add a webhook URL first", variant: "destructive" }); return; }
    try {
      const res = await fetch(url, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ embeds: [{ title: `🧪 Test: ${event}`, description: "This is a test notification.", color: 0x00d4ff, timestamp: new Date().toISOString() }] }),
      });
      toast({ title: res.ok ? "Test sent ✓" : `Failed: ${res.status}` });
    } catch (e: any) { toast({ title: "Network error", description: e.message, variant: "destructive" }); }
  };

  return (
    <AdminLayout>
      <h1 className="text-2xl font-bold text-foreground mb-6">Webhook Notification Settings</h1>
      <div className="glass rounded-xl p-6 space-y-6 max-w-2xl">
        <p className="text-sm text-muted-foreground">Configure a Discord webhook URL for each event type. When the event fires, the bot/site will automatically POST an embed to that URL.</p>

        {EVENTS.map((ev) => (
          <div key={ev.key} className="space-y-2 pb-4 border-b border-border/30 last:border-0">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-foreground">{ev.label}</span>
              <Switch checked={settings[ev.key] !== false} onCheckedChange={(v) => setSettings(prev => ({ ...prev, [ev.key]: v }))} />
            </div>
            <div className="flex gap-2">
              <Input
                value={urls[ev.key] || ""}
                onChange={(e) => setUrls(prev => ({ ...prev, [ev.key]: e.target.value }))}
                placeholder="https://discord.com/api/webhooks/..."
                className="bg-muted/50 text-xs"
              />
              <Button size="sm" variant="outline" onClick={() => test(ev.key)}>Test</Button>
            </div>
          </div>
        ))}

        <Button onClick={() => setConfirmOpen(true)}>Save Settings</Button>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Save notification settings?"
        onConfirm={save}
      />
    </AdminLayout>
  );
};

export default AdminWebhookNotifications;
