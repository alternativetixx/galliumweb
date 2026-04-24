import { useEffect, useState } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { toast } from "@/hooks/use-toast";
import ConfirmDialog from "@/components/ConfirmDialog";
import { Eye, EyeOff, Info } from "lucide-react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

// Canonical 4-channel routing
const EVENTS = [
  { key: "bot_status_change", label: "Status webhook", help: "Bot online / offline / recovery / maintenance" },
  { key: "error_logged",      label: "Errors & Incidents webhook", help: "Errors logged + manual & auto incidents" },
  { key: "daily_report",      label: "Reports webhook", help: "Daily reports + weekly digests" },
  { key: "new_command",       label: "Changelog webhook", help: "New / removed commands + new changelog releases" },
];

const AdminWebhookNotifications = () => {
  const [settings, setSettings] = useState<Record<string, boolean>>({});
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});
  const [testing, setTesting] = useState<string>("");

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
    toast({ title: "Webhook routing saved" });
    setConfirmOpen(false);
  };

  const test = async (event: string, label: string) => {
    const url = urls[event];
    if (!url) { toast({ title: "Add a webhook URL first", variant: "destructive" }); return; }
    setTesting(event);
    try {
      const { data, error } = await supabase.functions.invoke("test-webhook", { body: { url, label, event } });
      if (error) throw error;
      if ((data as any)?.ok) toast({ title: "Test sent ✓", description: `Discord responded ${(data as any).status}` });
      else toast({ title: "Failed", description: (data as any)?.error || `HTTP ${(data as any)?.status}`, variant: "destructive" });
    } catch (e: any) { toast({ title: "Test failed", description: e.message, variant: "destructive" }); }
    setTesting("");
  };

  const copy = (event: string) => {
    const url = urls[event];
    if (!url) return;
    navigator.clipboard.writeText(url);
    toast({ title: "Webhook URL copied" });
  };

  return (
    <AdminLayout><TooltipProvider>
      <h1 className="text-2xl font-bold text-foreground mb-2">Webhook routing</h1>
      <p className="text-sm text-muted-foreground mb-6">Each event type has one canonical webhook channel. Discord webhooks added in the Discord tab also fire if their event matches.</p>

      <div className="glass rounded-xl p-6 space-y-6 max-w-2xl">
        {EVENTS.map((ev) => (
          <div key={ev.key} className="space-y-2 pb-4 border-b border-border/30 last:border-0">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-foreground flex items-center gap-1.5">
                  {ev.label}
                  <Tooltip>
                    <TooltipTrigger asChild><Info size={12} className="text-muted-foreground cursor-help" /></TooltipTrigger>
                    <TooltipContent className="max-w-xs text-xs">{ev.help}</TooltipContent>
                  </Tooltip>
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">{ev.help}</p>
                <code className="text-[10px] text-muted-foreground/70">{ev.key}</code>
              </div>
              <Switch checked={settings[ev.key] !== false} onCheckedChange={(v) => setSettings(prev => ({ ...prev, [ev.key]: v }))} />
            </div>
            <div className="flex gap-2">
              <Input
                value={urls[ev.key] || ""}
                onChange={(e) => setUrls(prev => ({ ...prev, [ev.key]: e.target.value }))}
                placeholder="https://discord.com/api/webhooks/..."
                className="bg-muted/50 text-xs font-mono"
                type={revealed[ev.key] ? "text" : "password"}
              />
              <Button size="sm" variant="outline" onClick={() => setRevealed({ ...revealed, [ev.key]: !revealed[ev.key] })}>
                {revealed[ev.key] ? <EyeOff size={14} /> : <Eye size={14} />}
              </Button>
              <Button size="sm" variant="outline" onClick={() => copy(ev.key)} disabled={!urls[ev.key]}>Copy</Button>
              <Button size="sm" variant="outline" onClick={() => test(ev.key, ev.label)} disabled={testing === ev.key}>
                {testing === ev.key ? "Testing…" : "Test"}
              </Button>
            </div>
          </div>
        ))}

        <Button onClick={() => setConfirmOpen(true)}>Save routing</Button>
      </div>

      <ConfirmDialog open={confirmOpen} onOpenChange={setConfirmOpen} title="Save webhook routing?" onConfirm={save} />
    </TooltipProvider></AdminLayout>
  );
};

export default AdminWebhookNotifications;
