import { useEffect, useState } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { toast } from "@/hooks/use-toast";
import ConfirmDialog from "@/components/ConfirmDialog";

const AdminWebhookNotifications = () => {
  const [settings, setSettings] = useState({
    bot_status_change: false,
    daily_report: false,
    error_alerts: false,
    new_command_added: false,
  });
  const [confirmOpen, setConfirmOpen] = useState(false);

  useEffect(() => {
    supabase.from("site_settings").select("value").eq("key", "webhook_notifications").maybeSingle().then(({ data }) => {
      if (data?.value && typeof data.value === "object") {
        setSettings(prev => ({ ...prev, ...(data.value as any) }));
      }
    });
  }, []);

  const save = async () => {
    await supabase.from("site_settings").upsert({ key: "webhook_notifications", value: settings }, { onConflict: "key" });
    toast({ title: "Notification settings saved" });
    setConfirmOpen(false);
  };

  return (
    <AdminLayout>
      <h1 className="text-2xl font-bold text-foreground mb-6">Webhook Notification Settings</h1>
      <div className="glass rounded-xl p-6 space-y-4 max-w-md">
        <p className="text-sm text-muted-foreground">Configure which events trigger Discord webhook notifications.</p>
        
        {Object.entries(settings).map(([key, value]) => (
          <div key={key} className="flex items-center justify-between py-2">
            <span className="text-sm text-foreground capitalize">{key.replace(/_/g, " ")}</span>
            <Switch checked={value} onCheckedChange={(v) => setSettings(prev => ({ ...prev, [key]: v }))} />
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
