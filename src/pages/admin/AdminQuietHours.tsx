import { useEffect, useState } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Moon, Save } from "lucide-react";
import { toast } from "sonner";

type Quiet = { enabled: boolean; start_hour: number; end_hour: number; timezone: string; allow_critical: boolean };

const AdminQuietHours = () => {
  const [q, setQ] = useState<Quiet>({ enabled: false, start_hour: 22, end_hour: 7, timezone: Intl.DateTimeFormat().resolvedOptions().timeZone, allow_critical: true });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    supabase.from("site_settings").select("value").eq("key", "webhook_quiet_hours").maybeSingle().then(({ data }) => {
      if (data?.value && typeof data.value === "object") setQ({ ...q, ...(data.value as any) });
    });
    // eslint-disable-next-line
  }, []);

  const save = async () => {
    setBusy(true);
    const { error } = await supabase.from("site_settings").upsert({ key: "webhook_quiet_hours", value: q as any }, { onConflict: "key" });
    setBusy(false);
    if (error) toast.error(error.message); else toast.success("Quiet hours saved");
  };

  return (
    <AdminLayout>
      <h1 className="text-2xl font-bold text-foreground mb-2 flex items-center gap-2">
        <Moon size={22} className="text-primary" /> Quiet hours
      </h1>
      <p className="text-sm text-muted-foreground mb-6">Suppress non-critical webhook deliveries during a daily window. Critical errors can still pass through.</p>

      <div className="glass rounded-xl p-6 space-y-4 max-w-xl">
        <div className="flex items-center justify-between">
          <Label>Enabled</Label>
          <Switch checked={q.enabled} onCheckedChange={(v) => setQ({ ...q, enabled: v })} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label>Start hour (0-23)</Label>
            <Input type="number" min={0} max={23} value={q.start_hour} onChange={(e) => setQ({ ...q, start_hour: +e.target.value })} className="bg-muted/50 mt-1" />
          </div>
          <div>
            <Label>End hour (0-23)</Label>
            <Input type="number" min={0} max={23} value={q.end_hour} onChange={(e) => setQ({ ...q, end_hour: +e.target.value })} className="bg-muted/50 mt-1" />
          </div>
        </div>
        <div>
          <Label>Timezone</Label>
          <Input value={q.timezone} onChange={(e) => setQ({ ...q, timezone: e.target.value })} className="bg-muted/50 mt-1" placeholder="UTC, Europe/Madrid, …" />
        </div>
        <div className="flex items-center justify-between">
          <div>
            <Label>Always allow critical errors</Label>
            <p className="text-xs text-muted-foreground mt-1">Errors & incidents bypass quiet hours.</p>
          </div>
          <Switch checked={q.allow_critical} onCheckedChange={(v) => setQ({ ...q, allow_critical: v })} />
        </div>
        <Button onClick={save} disabled={busy} size="sm"><Save size={14} className="mr-1" /> Save</Button>
      </div>
    </AdminLayout>
  );
};

export default AdminQuietHours;