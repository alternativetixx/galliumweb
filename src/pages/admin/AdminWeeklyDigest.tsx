import { useEffect, useState } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Send, Save, CalendarRange, Loader2, CalendarClock } from "lucide-react";
import ConfirmDialog from "@/components/ConfirmDialog";

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

const AdminWeeklyDigest = () => {
  const [s, setS] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  const [last, setLast] = useState<any>(null);
  const [confirmSend, setConfirmSend] = useState(false);

  const load = async () => {
    const { data } = await supabase.from("report_settings").select("*").eq("key", "weekly_digest").maybeSingle();
    setS(data || { key: "weekly_digest", enabled: true, weekday: 1, hour_local: 9, minute_local: 0, timezone: Intl.DateTimeFormat().resolvedOptions().timeZone });
  };

  useEffect(() => { load(); }, []);

  const save = async () => {
    setBusy(true);
    const payload = { enabled: s.enabled, weekday: s.weekday, hour_local: s.hour_local, minute_local: s.minute_local, timezone: s.timezone };
    if (s.id) await supabase.from("report_settings").update(payload).eq("id", s.id);
    else await supabase.from("report_settings").insert({ key: "weekly_digest", ...payload });
    toast.success("Weekly digest schedule saved");
    setBusy(false);
    load();
  };

  const sendNow = async () => {
    setConfirmSend(false);
    setBusy(true);
    try {
      const { data, error } = await supabase.functions.invoke("weekly-digest", { body: { manual: true } });
      if (error) throw error;
      setLast(data);
      toast.success(`Digest sent · case ${(data as any)?.case_code || ""}`);
    } catch (e: any) { toast.error(e.message || "Failed"); }
    setBusy(false);
    load();
  };

  if (!s) return <AdminLayout><div className="glass rounded-xl p-6">Loading…</div></AdminLayout>;

  const tzOptions = Array.from(new Set([
    "UTC", "America/New_York", "America/Los_Angeles", "America/Chicago",
    "Europe/London", "Europe/Berlin", "Europe/Paris", "Europe/Madrid",
    "Asia/Kathmandu", "Asia/Kolkata", "Asia/Tokyo", "Asia/Singapore", "Australia/Sydney",
    Intl.DateTimeFormat().resolvedOptions().timeZone,
  ]));

  const hh = String(s.hour_local).padStart(2, "0");
  const mm = String(s.minute_local).padStart(2, "0");

  return (
    <AdminLayout>
      <h1 className="text-2xl font-bold text-foreground mb-2 flex items-center gap-2">
        <CalendarRange size={22} className="text-primary" /> Weekly Digest
      </h1>
      <p className="text-sm text-muted-foreground mb-6">
        Sends a 7-day summary (uptime, incidents, errors, releases) to the <span className="text-primary">Reports</span> webhook.
      </p>

      <div className="glass rounded-xl p-6 space-y-4 max-w-xl">
        <div className="flex items-center justify-between">
          <Label>Enabled</Label>
          <Switch checked={s.enabled} onCheckedChange={(v) => setS({ ...s, enabled: v })} />
        </div>
        <div>
          <Label>Day of week</Label>
          <select value={s.weekday} onChange={(e) => setS({ ...s, weekday: +e.target.value })} className="bg-muted/50 border border-border rounded-md px-3 py-2 text-sm w-full mt-1">
            {WEEKDAYS.map((d, i) => <option key={i} value={i}>{d}</option>)}
          </select>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label>Hour (local)</Label>
            <Input type="number" min={0} max={23} value={s.hour_local} onChange={(e) => setS({ ...s, hour_local: +e.target.value })} className="bg-muted/50 mt-1" />
          </div>
          <div>
            <Label>Minute</Label>
            <Input type="number" min={0} max={59} value={s.minute_local} onChange={(e) => setS({ ...s, minute_local: +e.target.value })} className="bg-muted/50 mt-1" />
          </div>
        </div>
        <div>
          <Label>Timezone</Label>
          <select value={s.timezone} onChange={(e) => setS({ ...s, timezone: e.target.value })} className="bg-muted/50 border border-border rounded-md px-3 py-2 text-sm w-full mt-1">
            {tzOptions.map((tz) => <option key={tz} value={tz}>{tz}</option>)}
          </select>
        </div>

        <div className="rounded-md border border-primary/20 bg-primary/5 p-3 text-xs text-foreground">
          Will send every <span className="font-semibold text-primary">{WEEKDAYS[s.weekday]}</span> at{" "}
          <span className="font-semibold text-primary">{hh}:{mm}</span> ({s.timezone}).
        </div>
        {s.last_run_at && <p className="text-xs text-muted-foreground">Last sent: {new Date(s.last_run_at).toLocaleString()}</p>}

        <div className="rounded-md border border-border/40 p-3 text-xs flex items-center gap-1.5 text-muted-foreground">
          <CalendarClock size={12} /> Next run will dispatch via the cron-driven self-gating function (poll every minute).
        </div>

        <div className="flex gap-2 pt-2">
          <Button onClick={save} disabled={busy} size="sm"><Save size={14} className="mr-1" /> Save</Button>
          <Button onClick={() => setConfirmSend(true)} disabled={busy} size="sm" variant="outline">
            {busy ? <Loader2 size={14} className="mr-1 animate-spin" /> : <Send size={14} className="mr-1" />}
            Send digest now
          </Button>
        </div>
        {last && <pre className="mt-2 text-xs bg-muted/40 rounded p-3 overflow-auto text-muted-foreground">{JSON.stringify(last, null, 2)}</pre>}
      </div>

      <ConfirmDialog open={confirmSend} onOpenChange={setConfirmSend}
        title="Send weekly digest now?"
        description="This fires a webhook to the Reports channel immediately."
        onConfirm={sendNow} />
    </AdminLayout>
  );
};

export default AdminWeeklyDigest;