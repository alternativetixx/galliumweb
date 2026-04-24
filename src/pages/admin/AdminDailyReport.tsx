import { useEffect, useMemo, useState } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Send, Save, Loader2, Mail, CalendarClock } from "lucide-react";
import ConfirmDialog from "@/components/ConfirmDialog";

const AdminDailyReport = () => {
  const [s, setS] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  const [sections, setSections] = useState<Record<string, boolean>>({ uptime: true, incidents: true, errors: true, downtime: true });
  const [confirmSend, setConfirmSend] = useState(false);
  const [now, setNow] = useState(new Date());

  useEffect(() => { const t = setInterval(() => setNow(new Date()), 30_000); return () => clearInterval(t); }, []);

  const load = async () => {
    const { data } = await supabase.from("report_settings" as any).select("*").eq("key", "daily_status").maybeSingle();
    setS(data || { key: "daily_status", enabled: true, hour_local: 9, minute_local: 0, timezone: Intl.DateTimeFormat().resolvedOptions().timeZone });
    const { data: sec } = await supabase.from("site_settings").select("value").eq("key", "daily_report_sections").maybeSingle();
    if (sec?.value && typeof sec.value === "object") setSections(sec.value as any);
  };

  useEffect(() => { load(); }, []);

  const save = async () => {
    setBusy(true);
    const payload = { enabled: s.enabled, hour_local: s.hour_local, minute_local: s.minute_local, timezone: s.timezone };
    if (s.id) await supabase.from("report_settings" as any).update(payload).eq("id", s.id);
    else await supabase.from("report_settings" as any).insert({ key: "daily_status", ...payload });
    await supabase.from("site_settings").upsert({ key: "daily_report_sections", value: sections as any }, { onConflict: "key" });
    toast.success("Daily report settings saved");
    setBusy(false);
    load();
  };

  const sendNow = async () => {
    setConfirmSend(false);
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

  // Server-tz current time + next 5 runs
  const tzNow = (() => {
    try { return new Intl.DateTimeFormat("en-GB", { timeZone: s.timezone, hour: "2-digit", minute: "2-digit", second: "2-digit" }).format(now); }
    catch { return now.toISOString().slice(11, 19); }
  })();
  const nextRuns = useMemo(() => {
    const out: Date[] = []; const probe = new Date();
    for (let day = 0; day < 14 && out.length < 5; day++) {
      const d = new Date(probe.getTime() + day * 24 * 3600 * 1000);
      try {
        const [hStr] = new Intl.DateTimeFormat("en-GB", { timeZone: s.timezone, hour: "2-digit", hour12: false }).format(d).split(":");
        const candidate = new Date(d); candidate.setHours(candidate.getHours() + (s.hour_local - parseInt(hStr || "0")));
        candidate.setMinutes(s.minute_local, 0, 0);
        if (candidate.getTime() > Date.now()) out.push(candidate);
      } catch { /* */ }
    }
    return out;
  }, [s, now]);

  return (
    <AdminLayout>
      <h1 className="text-2xl font-bold text-foreground mb-2 flex items-center gap-2"><Mail size={22} className="text-primary" /> Daily Report</h1>
      <p className="text-sm text-muted-foreground mb-6">Sends a 24-hour summary (uptime, incidents, errors) to the <span className="text-primary">Reports</span> webhook.</p>

      <div className="glass rounded-xl p-6 space-y-4 max-w-xl">
        <div className="flex items-center justify-between">
          <Label>Enabled</Label>
          <Switch checked={s.enabled} onCheckedChange={(v) => setS({ ...s, enabled: v })} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label>Hour (local)</Label>
            <Input type="number" min={0} max={23} value={s.hour_local} onChange={(e) => setS({ ...s, hour_local: +e.target.value })} className="bg-muted/50 mt-1" />
          </div>
          <div>
            <Label>Minute (local)</Label>
            <Input type="number" min={0} max={59} value={s.minute_local} onChange={(e) => setS({ ...s, minute_local: +e.target.value })} className="bg-muted/50 mt-1" />
          </div>
        </div>
        <div>
          <Label>Timezone</Label>
          <select value={s.timezone} onChange={(e) => setS({ ...s, timezone: e.target.value })} className="bg-muted/50 border border-border rounded-md px-3 py-2 text-sm w-full mt-1">
            {uniqueTz.map((tz) => <option key={tz} value={tz}>{tz}</option>)}
          </select>
          <p className="text-xs text-muted-foreground mt-1">Current time in <code>{s.timezone}</code>: <span className="text-primary font-mono">{tzNow}</span></p>
        </div>

        <div className="rounded-md border border-border/40 p-3 bg-muted/10">
          <Label className="text-xs">Sections to include</Label>
          <div className="grid grid-cols-2 gap-2 mt-2">
            {(["uptime","incidents","errors","downtime"] as const).map((k) => (
              <label key={k} className="flex items-center gap-2 text-xs text-foreground capitalize cursor-pointer">
                <Switch checked={sections[k] !== false} onCheckedChange={(v) => setSections({ ...sections, [k]: v })} />
                {k}
              </label>
            ))}
          </div>
        </div>

        {s.last_run_at && <p className="text-xs text-muted-foreground">Last sent: {new Date(s.last_run_at).toLocaleString()}</p>}
        <div className="rounded-md border border-primary/20 bg-primary/5 p-3 text-xs text-foreground">
          Will send daily at <span className="font-semibold text-primary">{hh}:{mm}</span> ({s.timezone}).
        </div>

        {nextRuns.length > 0 && (
          <div className="rounded-md border border-border/40 p-3 text-xs">
            <div className="flex items-center gap-1.5 text-foreground/80 mb-1.5"><CalendarClock size={12} /> Next runs</div>
            <ul className="space-y-0.5 text-muted-foreground">
              {nextRuns.map((d, i) => <li key={i}>· {d.toLocaleString()}</li>)}
            </ul>
          </div>
        )}

        <div className="flex gap-2 pt-2">
          <Button onClick={save} disabled={busy} size="sm">
            {busy ? <Loader2 size={14} className="mr-1 animate-spin" /> : <Save size={14} className="mr-1" />} Save
          </Button>
          <Button onClick={() => setConfirmSend(true)} disabled={busy} size="sm" variant="outline">
            {busy ? <Loader2 size={14} className="mr-1 animate-spin" /> : <Send size={14} className="mr-1" />} Send now
          </Button>
        </div>
      </div>

      <ConfirmDialog open={confirmSend} onOpenChange={setConfirmSend}
        title="Send daily report now?"
        description="This will fire a webhook to the Reports channel right now, regardless of schedule."
        onConfirm={sendNow} />
    </AdminLayout>
  );
};

export default AdminDailyReport;