import { useEffect, useState } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Power, Play, RotateCcw, Trash2, AlertTriangle, Bot, Clock } from "lucide-react";

/**
 * Admin Uptime Controls — operator-only buttons for the uptime pipeline.
 */
const AdminUptimeControls = () => {
  const [manual, setManual] = useState<string>("auto");
  const [thresholdSec, setThresholdSec] = useState(330);
  const [autoResolve, setAutoResolve] = useState(true);
  const [synthetic, setSynthetic] = useState(120);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    supabase.from("site_settings").select("value").eq("key", "bot_status").maybeSingle().then(({ data }) => {
      const v = (data?.value as any) || {};
      setManual(v.status || "auto");
    });
    supabase.from("site_settings").select("value").eq("key", "uptime_config").maybeSingle().then(({ data }) => {
      const v = (data?.value as any) || {};
      if (typeof v.threshold_seconds === "number") setThresholdSec(v.threshold_seconds);
      if (typeof v.auto_resolve === "boolean") setAutoResolve(v.auto_resolve);
    });
  }, []);

  const setStatus = async (status: string) => {
    setBusy(true);
    await supabase.from("site_settings").upsert({ key: "bot_status", value: { status } }, { onConflict: "key" });
    setManual(status); setBusy(false);
    toast.success(`Status forced: ${status}`);
  };

  const saveConfig = async () => {
    await supabase.from("site_settings").upsert({
      key: "uptime_config",
      value: { threshold_seconds: thresholdSec, auto_resolve: autoResolve },
    }, { onConflict: "key" });
    toast.success("Uptime config saved");
  };

  const openIncident = async () => {
    await supabase.from("downtime_incidents").insert({
      bot_id: "main", reason: "Manually opened by admin", started_at: new Date().toISOString(),
    });
    toast.success("Incident opened");
  };

  const closeOpenIncidents = async () => {
    const { data } = await supabase.from("downtime_incidents").select("id, started_at").eq("resolved", false);
    if (!data?.length) { toast.message("No open incidents"); return; }
    for (const inc of data) {
      const dur = Math.round((Date.now() - new Date(inc.started_at).getTime()) / 1000);
      await supabase.from("downtime_incidents").update({
        resolved: true, ended_at: new Date().toISOString(), duration_seconds: dur,
      }).eq("id", inc.id);
    }
    toast.success(`Closed ${data.length} incident(s)`);
  };

  const wipeRecent = async () => {
    const since = new Date(Date.now() - 86400000).toISOString();
    await supabase.from("uptime_records").delete().gte("checked_at", since);
    toast.success("Wiped last 24h of pings");
  };

  const injectSynthetic = async () => {
    const rows = Array.from({ length: 30 }).map((_, i) => ({
      status: "online", api_endpoint: "synthetic",
      response_time_ms: Math.round(synthetic + (Math.random() - 0.5) * 40),
      checked_at: new Date(Date.now() - i * 60000).toISOString(),
    }));
    await supabase.from("uptime_records").insert(rows);
    toast.success("Injected 30 synthetic pings");
  };

  const triggerWatchdog = async () => {
    setBusy(true);
    try {
      await supabase.functions.invoke("offline-watchdog", { body: {} });
      toast.success("Watchdog ran");
    } catch (e: any) { toast.error(e.message || "Watchdog failed"); }
    finally { setBusy(false); }
  };

  return (
    <AdminLayout>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-foreground">Uptime Controls</h1>
        <p className="text-sm text-muted-foreground">Operator overrides for the uptime + incident pipeline.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="glass rounded-2xl p-5 space-y-3">
          <h3 className="text-sm font-bold flex items-center gap-2"><Power size={14} /> Force status</h3>
          <p className="text-xs text-muted-foreground">Currently: <span className="text-primary font-mono">{manual}</span></p>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" disabled={busy} onClick={() => setStatus("auto")}>Auto</Button>
            <Button size="sm" variant="outline" disabled={busy} onClick={() => setStatus("online")}>Force online</Button>
            <Button size="sm" variant="outline" disabled={busy} onClick={() => setStatus("maintenance")}>Maintenance</Button>
            <Button size="sm" variant="destructive" disabled={busy} onClick={() => setStatus("offline")}>Force offline</Button>
          </div>
        </div>

        <div className="glass rounded-2xl p-5 space-y-3">
          <h3 className="text-sm font-bold flex items-center gap-2"><AlertTriangle size={14} /> Incidents</h3>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" onClick={openIncident}><Play size={14} /> Open incident</Button>
            <Button size="sm" variant="outline" onClick={closeOpenIncidents}><RotateCcw size={14} /> Close all open</Button>
          </div>
        </div>

        <div className="glass rounded-2xl p-5 space-y-3">
          <h3 className="text-sm font-bold flex items-center gap-2"><Clock size={14} /> Watchdog & thresholds</h3>
          <div className="space-y-2">
            <Label className="text-xs">Offline threshold (seconds)</Label>
            <Input type="number" value={thresholdSec} onChange={e => setThresholdSec(Number(e.target.value))} className="bg-muted/50" />
            <div className="flex items-center justify-between">
              <Label className="text-xs">Auto-resolve when bot recovers</Label>
              <Switch checked={autoResolve} onCheckedChange={setAutoResolve} />
            </div>
            <div className="flex gap-2 pt-1">
              <Button size="sm" onClick={saveConfig}>Save</Button>
              <Button size="sm" variant="outline" onClick={triggerWatchdog} disabled={busy}><Bot size={14} /> Run watchdog now</Button>
            </div>
          </div>
        </div>

        <div className="glass rounded-2xl p-5 space-y-3">
          <h3 className="text-sm font-bold flex items-center gap-2"><Trash2 size={14} /> Maintenance tools</h3>
          <Button size="sm" variant="destructive" onClick={wipeRecent}><Trash2 size={14} /> Wipe last 24h pings</Button>
          <div className="flex items-end gap-2 pt-2">
            <div className="flex-1">
              <Label className="text-xs">Synthetic latency baseline (ms)</Label>
              <Input type="number" value={synthetic} onChange={e => setSynthetic(Number(e.target.value))} className="bg-muted/50" />
            </div>
            <Button size="sm" onClick={injectSynthetic}>Inject 30 pings</Button>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
};

export default AdminUptimeControls;