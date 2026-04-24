import { useEffect, useState } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Send, Save } from "lucide-react";

const AdminDailyReport = () => {
  const [s, setS] = useState<any>(null);
  const [busy, setBusy] = useState(false);

  const load = async () => {
    const { data } = await supabase.from("report_settings" as any).select("*").eq("key", "daily_status").maybeSingle();
    setS(data || { key: "daily_status", enabled: true, hour_local: 9, minute_local: 0, timezone: Intl.DateTimeFormat().resolvedOptions().timeZone });
  };

  useEffect(() => { load(); }, []);

  const save = async () => {
    setBusy(true);
    const payload = { enabled: s.enabled, hour_local: s.hour_local, minute_local: s.minute_local, timezone: s.timezone };
    if (s.id) await supabase.from("report_settings" as any).update(payload).eq("id", s.id);
    else await supabase.from("report_settings" as any).insert({ key: "daily_status", ...payload });
    toast.success("Daily report settings saved");
    setBusy(false);
    load();
  };

  const sendNow = async () => {
    setBusy(true);
    try {
      const { data, error } = await supabase.functions.invoke("daily-report", { body: { force: true } });
      if (error) throw error;
      toast.success(`Report sent · case ${data?.case_code || ""}`);
    } catch (e: any) { toast.error(e.message || "Failed"); }
    setBusy(false);
    load();
  };

  if (!s) return <AdminLayout><div className="glass rounded-xl p-6">Loading...</div></AdminLayout>;

  const tzOptions = ["UTC", "America/New_York", "America/Los_Angeles", "America/Chicago", "Europe/London", "Europe/Berlin", "Europe/Paris", "Asia/Kathmandu", "Asia/Kolkata", "Asia/Tokyo", "Asia/Singapore", "Australia/Sydney", Intl.DateTimeFormat().resolvedOptions().timeZone];
  const uniqueTz = Array.from(new Set(tzOptions));
  const hh = String(s.hour_local).padStart(2, "0");
  const mm = String(s.minute_local).padStart(2, "0");

  return (
    <AdminLayout>
      <h1 className="text-2xl font-bold text-foreground mb-2">Daily Report</h1>
      <p className="text-sm text-muted-foreground mb-6">Sends a 24-hour summary (uptime, incidents, errors) to the <span className="text-primary">Reports</span> webhook.</p>

      <div className="glass rounded-xl p-6 space-y-4 max-w-xl">
        <div className="flex items-center justify-between">
          <Label>Enabled</Label>
          <Switch checked={s.enabled} onCheckedChange={(v) => setS({ ...s, enabled: v })} />
        </div>
        <div>
          <Label>Hour (local)</Label>
          <Input type="number" min={0} max={23} value={s.hour_local} onChange={(e) => setS({ ...s, hour_local: +e.target.value })} className="bg-muted/50 mt-1" />
        </div>
        <div>
          <Label>Minute (local)</Label>
          <Input type="number" min={0} max={59} value={s.minute_local} onChange={(e) => setS({ ...s, minute_local: +e.target.value })} className="bg-muted/50 mt-1" />
        </div>
        <div>
          <Label>Timezone</Label>
          <select value={s.timezone} onChange={(e) => setS({ ...s, timezone: e.target.value })} className="bg-muted/50 border border-border rounded-md px-3 py-2 text-sm w-full mt-1">
            {uniqueTz.map((tz) => <option key={tz} value={tz}>{tz}</option>)}
          </select>
        </div>
        {s.last_run_at && <p className="text-xs text-muted-foreground">Last sent: {new Date(s.last_run_at).toLocaleString()}</p>}
        <div className="rounded-md border border-primary/20 bg-primary/5 p-3 text-xs text-foreground">
          Will send daily at <span className="font-semibold text-primary">{hh}:{mm}</span> ({s.timezone}).
        </div>
        <div className="flex gap-2 pt-2">
          <Button onClick={save} disabled={busy} size="sm"><Save size={14} className="mr-1" /> Save</Button>
          <Button onClick={sendNow} disabled={busy} size="sm" variant="outline"><Send size={14} className="mr-1" /> Send now</Button>
        </div>
      </div>
    </AdminLayout>
  );
};

export default AdminDailyReport;