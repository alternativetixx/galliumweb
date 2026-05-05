import { useEffect, useState } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import {
  Sparkles, Bell, Calendar, FileJson, Database, ShieldCheck,
  TrendingUp, Hash, Clock, Mail, Link2, Eraser, Play, Send,
} from "lucide-react";

/**
 * AdminProPack — 14 additional admin power tools.
 */
const AdminProPack = () => {
  const [stats, setStats] = useState<any>({});
  const [topCmds, setTopCmds] = useState<any[]>([]);
  const [recentIncidents, setRecentIncidents] = useState<any[]>([]);
  const [bcastTitle, setBcastTitle] = useState("");
  const [bcastMsg, setBcastMsg] = useState("");
  const [bcastType, setBcastType] = useState("info");
  const [scheduleAt, setScheduleAt] = useState("");
  const [scheduleTitle, setScheduleTitle] = useState("");
  const [hookEvent, setHookEvent] = useState("test_event");
  const [hookPayload, setHookPayload] = useState('{"hello":"world"}');
  const [csvCmd, setCsvCmd] = useState("");
  const [bulkFlag, setBulkFlag] = useState("");
  const [bulkFlagState, setBulkFlagState] = useState(true);
  const [errorSearch, setErrorSearch] = useState("");
  const [errorRows, setErrorRows] = useState<any[]>([]);
  const [todayBoard, setTodayBoard] = useState<any>({});

  const refresh = async () => {
    const [counts, cmds, inc, today] = await Promise.all([
      supabase.from("commands").select("id", { count: "exact", head: true }),
      supabase.from("commands").select("name, category").limit(100),
      supabase.from("downtime_incidents").select("*").order("started_at", { ascending: false }).limit(5),
      supabase.from("page_views").select("page_path, view_count").eq("view_date", new Date().toISOString().slice(0, 10)),
    ]);
    setStats({ commands: counts.count ?? 0 });
    const byCat: Record<string, number> = {};
    (cmds.data || []).forEach((c: any) => { byCat[c.category] = (byCat[c.category] || 0) + 1; });
    setTopCmds(Object.entries(byCat).map(([k, v]) => ({ k, v })).sort((a, b) => b.v - a.v).slice(0, 8));
    setRecentIncidents(inc.data || []);
    const todays = (today.data || []).reduce((a: number, b: any) => a + (b.view_count || 0), 0);
    setTodayBoard({ views: todays, pages: (today.data || []).length });
  };

  useEffect(() => { refresh(); }, []);

  const sendBroadcast = async () => {
    if (!bcastTitle.trim()) return toast.error("Title required");
    const { error } = await supabase.from("admin_notifications").insert({
      title: bcastTitle, message: bcastMsg, type: bcastType,
    });
    if (error) return toast.error(error.message);
    toast.success("Broadcast sent");
    setBcastTitle(""); setBcastMsg("");
  };

  const scheduleMaintenance = async () => {
    if (!scheduleTitle || !scheduleAt) return toast.error("Title + time required");
    const start = new Date(scheduleAt);
    const end = new Date(start.getTime() + 60 * 60 * 1000);
    const { error } = await supabase.from("maintenance_windows").insert({
      title: scheduleTitle, starts_at: start.toISOString(), ends_at: end.toISOString(), status: "scheduled",
    });
    if (error) return toast.error(error.message);
    toast.success("Maintenance window scheduled (+1h)");
    setScheduleTitle(""); setScheduleAt("");
  };

  const fireHook = async () => {
    try {
      const payload = JSON.parse(hookPayload);
      const { data, error } = await supabase.functions.invoke("test-webhook", {
        body: { event_type: hookEvent, payload },
      });
      if (error) throw error;
      toast.success("Webhook test fired");
      console.log(data);
    } catch (e: any) {
      toast.error(e.message || "Invalid JSON");
    }
  };

  const exportCommandsCsv = async () => {
    const { data } = await supabase.from("commands").select("name, category, description, enabled").order("category");
    const rows = [["name", "category", "description", "enabled"], ...(data || []).map((c: any) => [c.name, c.category, c.description, c.enabled])];
    const csv = rows.map(r => r.map(x => `"${String(x ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `commands-${Date.now()}.csv`; a.click();
    toast.success("Exported");
  };

  const toggleAllFlag = async () => {
    if (!bulkFlag.trim()) return;
    const { error } = await supabase.from("feature_flags").update({ enabled: bulkFlagState }).eq("name", bulkFlag.trim());
    if (error) return toast.error(error.message);
    toast.success(`Flag "${bulkFlag}" set to ${bulkFlagState}`);
  };

  const searchErrors = async () => {
    const q = `%${errorSearch}%`;
    const { data } = await supabase.from("error_logs").select("*").ilike("error_message", q).order("created_at", { ascending: false }).limit(20);
    setErrorRows(data || []);
  };

  const markAllErrorsResolved = async () => {
    const { error } = await supabase.from("error_logs").update({ resolved: true }).eq("resolved", false);
    if (error) return toast.error(error.message);
    toast.success("All errors marked resolved");
    setErrorRows([]);
  };

  const purgeOldViews = async () => {
    const cutoff = new Date(Date.now() - 90 * 86400000).toISOString().slice(0, 10);
    const { error } = await supabase.from("page_views").delete().lt("view_date", cutoff);
    if (error) return toast.error(error.message);
    toast.success(`Purged page_views older than 90 days`);
  };

  const triggerDailyReport = async () => {
    const { error } = await supabase.functions.invoke("daily-report");
    if (error) return toast.error(error.message);
    toast.success("Daily report triggered");
  };

  const triggerWeeklyDigest = async () => {
    const { error } = await supabase.functions.invoke("weekly-digest");
    if (error) return toast.error(error.message);
    toast.success("Weekly digest triggered");
  };

  return (
    <AdminLayout>
      <div className="mb-6 flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2"><Sparkles size={20} className="text-primary" /> Pro Pack</h1>
          <p className="text-sm text-muted-foreground">14 more advanced admin actions.</p>
        </div>
        <Button size="sm" variant="outline" onClick={refresh}>Refresh</Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card icon={TrendingUp} title="Today at a glance">
          <div className="grid grid-cols-3 gap-2 text-center">
            <Stat label="Views today" value={todayBoard.views ?? 0} />
            <Stat label="Pages hit" value={todayBoard.pages ?? 0} />
            <Stat label="Commands" value={stats.commands ?? 0} />
          </div>
        </Card>

        <Card icon={Hash} title="Top command categories">
          <div className="space-y-1 text-xs">
            {topCmds.map(c => (
              <div key={c.k} className="flex justify-between p-1.5 rounded bg-muted/30">
                <span className="font-mono">{c.k}</span>
                <span className="font-bold text-primary">{c.v}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card icon={Bell} title="Send admin broadcast">
          <Input value={bcastTitle} onChange={e => setBcastTitle(e.target.value)} placeholder="Title" className="bg-muted/50" />
          <Textarea value={bcastMsg} onChange={e => setBcastMsg(e.target.value)} placeholder="Message" className="bg-muted/50" />
          <div className="flex gap-2">
            <select value={bcastType} onChange={e => setBcastType(e.target.value)} className="bg-muted/50 rounded px-2 text-sm flex-1">
              <option value="info">info</option><option value="success">success</option>
              <option value="warning">warning</option><option value="error">error</option>
            </select>
            <Button size="sm" onClick={sendBroadcast}><Send size={14} /> Send</Button>
          </div>
        </Card>

        <Card icon={Calendar} title="Schedule maintenance window">
          <Input value={scheduleTitle} onChange={e => setScheduleTitle(e.target.value)} placeholder="Title" className="bg-muted/50" />
          <Input type="datetime-local" value={scheduleAt} onChange={e => setScheduleAt(e.target.value)} className="bg-muted/50" />
          <Button size="sm" onClick={scheduleMaintenance}>Schedule (+1h)</Button>
        </Card>

        <Card icon={FileJson} title="Webhook fire-test (raw JSON)">
          <Input value={hookEvent} onChange={e => setHookEvent(e.target.value)} placeholder="event_type" className="bg-muted/50" />
          <Textarea value={hookPayload} onChange={e => setHookPayload(e.target.value)} placeholder='{"key":"value"}' className="bg-muted/50 font-mono text-xs" rows={4} />
          <Button size="sm" onClick={fireHook}><Play size={14} /> Fire</Button>
        </Card>

        <Card icon={Database} title="Export commands → CSV">
          <p className="text-xs text-muted-foreground">Download all commands as CSV.</p>
          <Button size="sm" onClick={exportCommandsCsv}>Download CSV</Button>
        </Card>

        <Card icon={ShieldCheck} title="Toggle feature flag (by name)">
          <Input value={bulkFlag} onChange={e => setBulkFlag(e.target.value)} placeholder="flag name" className="bg-muted/50" />
          <div className="flex gap-2">
            <Button size="sm" variant={bulkFlagState ? "default" : "outline"} onClick={() => setBulkFlagState(true)}>Enable</Button>
            <Button size="sm" variant={!bulkFlagState ? "default" : "outline"} onClick={() => setBulkFlagState(false)}>Disable</Button>
            <Button size="sm" onClick={toggleAllFlag}>Apply</Button>
          </div>
        </Card>

        <Card icon={Clock} title="Recent incidents">
          <div className="space-y-1 text-xs max-h-48 overflow-auto">
            {recentIncidents.length === 0 && <p className="text-muted-foreground">None.</p>}
            {recentIncidents.map(i => (
              <div key={i.id} className="p-1.5 rounded bg-muted/30">
                <div className="font-mono">{i.reason || "(no reason)"}</div>
                <div className="text-muted-foreground">
                  {new Date(i.started_at).toLocaleString()} · {i.resolved ? "✅ resolved" : "🔴 open"}
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card icon={Hash} title="Search error logs">
          <div className="flex gap-2">
            <Input value={errorSearch} onChange={e => setErrorSearch(e.target.value)} placeholder="message contains…" className="bg-muted/50" onKeyDown={e => e.key === "Enter" && searchErrors()} />
            <Button size="sm" onClick={searchErrors}>Search</Button>
          </div>
          <div className="space-y-1 text-xs max-h-40 overflow-auto">
            {errorRows.map(r => (
              <div key={r.id} className="p-1.5 rounded bg-destructive/10 border border-destructive/30">
                <div className="font-mono truncate">{r.error_message}</div>
                <div className="text-muted-foreground">{r.source} · {new Date(r.created_at).toLocaleString()}</div>
              </div>
            ))}
          </div>
          {errorRows.length > 0 && (
            <Button size="sm" variant="outline" onClick={markAllErrorsResolved}>Mark all resolved</Button>
          )}
        </Card>

        <Card icon={Eraser} title="Purge old page views (>90d)">
          <p className="text-xs text-muted-foreground">Frees space by deleting analytics older than 90 days.</p>
          <Button size="sm" variant="destructive" onClick={purgeOldViews}>Purge now</Button>
        </Card>

        <Card icon={Mail} title="Trigger reports manually">
          <div className="flex gap-2">
            <Button size="sm" onClick={triggerDailyReport}>Run daily report</Button>
            <Button size="sm" variant="outline" onClick={triggerWeeklyDigest}>Run weekly digest</Button>
          </div>
        </Card>

        <Card icon={Link2} title="Quick links">
          <div className="grid grid-cols-2 gap-2 text-xs">
            <a href="/admin/incidents" className="p-2 rounded bg-muted/30 hover:bg-muted">Incidents →</a>
            <a href="/admin/commands" className="p-2 rounded bg-muted/30 hover:bg-muted">Commands →</a>
            <a href="/admin/blog" className="p-2 rounded bg-muted/30 hover:bg-muted">Blog →</a>
            <a href="/admin/error-log" className="p-2 rounded bg-muted/30 hover:bg-muted">Errors →</a>
          </div>
        </Card>
      </div>
    </AdminLayout>
  );
};

const Card = ({ icon: Icon, title, children }: any) => (
  <div className="glass rounded-2xl p-5 space-y-3">
    <h3 className="text-sm font-bold flex items-center gap-2"><Icon size={14} /> {title}</h3>
    {children}
  </div>
);

const Stat = ({ label, value }: { label: string; value: any }) => (
  <div className="p-2 rounded bg-muted/30">
    <div className="text-lg font-black text-primary">{value}</div>
    <div className="text-[10px] text-muted-foreground uppercase">{label}</div>
  </div>
);

export default AdminProPack;