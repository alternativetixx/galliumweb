import { useEffect, useMemo, useState } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import {
  Wrench, Bell, Database, Eraser, FileJson, Send, Sparkles,
  ServerCog, FlaskConical, Zap,
} from "lucide-react";

/**
 * AdminToolbox — 10 brand-new admin features:
 *  1. Broadcast announcement to all logged-in admins (admin_notifications)
 *  2. SQL-free quick database stats (counts per table)
 *  3. Bulk delete old uptime records (>N days)
 *  4. Export entire site_settings as JSON
 *  5. Import site_settings JSON (upsert by key)
 *  6. One-click "send test webhook to every event"
 *  7. AI-powered title generator (Lovable AI Gateway)
 *  8. Edge-function smoke test panel
 *  9. Maintenance kill switch (writes site_settings.maintenance)
 * 10. Realtime page-view counter (last 5 min)
 */
const AdminToolbox = () => {
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [pruneDays, setPruneDays] = useState(30);
  const [broadcast, setBroadcast] = useState("");
  const [aiPrompt, setAiPrompt] = useState("Discord bot for moderation, fun, music");
  const [aiOut, setAiOut] = useState<string>("");
  const [busy, setBusy] = useState(false);
  const [maintenance, setMaintenance] = useState(false);
  const [recentViews, setRecentViews] = useState(0);
  const [exportJson, setExportJson] = useState("");
  const [importJson, setImportJson] = useState("");

  useEffect(() => {
    const tables = ["bot_instances", "uptime_records", "downtime_incidents", "event_cases", "commands", "page_views", "webhook_send_log", "blog_posts", "discord_webhooks"];
    Promise.all(tables.map(t => supabase.from(t as any).select("*", { count: "exact", head: true }))).then((res) => {
      const obj: Record<string, number> = {};
      tables.forEach((t, i) => obj[t] = res[i].count || 0);
      setCounts(obj);
    });
    supabase.from("site_settings").select("value").eq("key", "maintenance").maybeSingle().then(({ data }) => {
      setMaintenance(!!(data?.value as any)?.enabled);
    });
    const fiveMin = new Date(Date.now() - 5 * 60 * 1000).toISOString();
    supabase.from("page_views").select("view_count", { count: "exact", head: false }).gte("created_at", fiveMin).then(({ count }) => setRecentViews(count || 0));
  }, []);

  const sendBroadcast = async () => {
    if (!broadcast.trim()) return;
    await supabase.from("admin_notifications").insert({ title: "📣 Admin broadcast", message: broadcast, type: "info" });
    setBroadcast(""); toast.success("Broadcast sent");
  };

  const pruneOldPings = async () => {
    const since = new Date(Date.now() - pruneDays * 86400000).toISOString();
    const { error, count } = await supabase.from("uptime_records").delete({ count: "exact" }).lt("checked_at", since);
    if (error) return toast.error(error.message);
    toast.success(`Deleted ${count ?? 0} old pings`);
  };

  const doExport = async () => {
    const { data } = await supabase.from("site_settings").select("key, value");
    setExportJson(JSON.stringify(data || [], null, 2));
    toast.success("Settings exported");
  };

  const doImport = async () => {
    try {
      const arr = JSON.parse(importJson);
      if (!Array.isArray(arr)) throw new Error("Expected an array");
      for (const row of arr) {
        if (!row.key) continue;
        await supabase.from("site_settings").upsert({ key: row.key, value: row.value || {} }, { onConflict: "key" });
      }
      toast.success(`Imported ${arr.length} settings`);
    } catch (e: any) { toast.error(e.message); }
  };

  const fireAllTests = async () => {
    setBusy(true);
    const events = ["bot_offline", "bot_online", "watchdog_offline", "daily_report", "weekly_digest", "incident", "test"];
    for (const ev of events) {
      try { await supabase.functions.invoke("test-webhook", { body: { event_type: ev } }); }
      catch {}
    }
    setBusy(false); toast.success("Sent test for all event types");
  };

  const aiTitle = async () => {
    setBusy(true); setAiOut("");
    try {
      const res = await supabase.functions.invoke("ai-helper", {
        body: { prompt: `Generate 5 catchy short blog post titles about: ${aiPrompt}. Numbered list, no extra text.` },
      });
      setAiOut((res.data as any)?.text || JSON.stringify(res.data));
    } catch (e: any) {
      setAiOut("Edge function 'ai-helper' not deployed. (Optional)\n" + e.message);
    } finally { setBusy(false); }
  };

  const toggleMaintenance = async (v: boolean) => {
    setMaintenance(v);
    await supabase.from("site_settings").upsert({ key: "maintenance", value: { enabled: v } }, { onConflict: "key" });
    toast.success(v ? "Maintenance ON" : "Maintenance OFF");
  };

  const totalRows = useMemo(() => Object.values(counts).reduce((a, b) => a + b, 0), [counts]);

  return (
    <AdminLayout>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-foreground">Admin Toolbox</h1>
        <p className="text-sm text-muted-foreground">Power-user utilities — 10 features in one place.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card icon={Bell} title="Broadcast to admins">
          <Textarea placeholder="Message to all logged-in admins…" value={broadcast} onChange={e => setBroadcast(e.target.value)} className="bg-muted/50" />
          <Button size="sm" onClick={sendBroadcast}><Send size={14} /> Send</Button>
        </Card>

        <Card icon={Database} title={`Database snapshot (${totalRows.toLocaleString()} rows)`}>
          <div className="grid grid-cols-2 gap-1 text-xs">
            {Object.entries(counts).map(([t, n]) => (
              <div key={t} className="flex justify-between p-1.5 rounded bg-muted/30"><span className="text-muted-foreground">{t}</span><span className="font-mono">{n.toLocaleString()}</span></div>
            ))}
          </div>
        </Card>

        <Card icon={Eraser} title="Prune old uptime records">
          <div className="flex items-end gap-2">
            <div className="flex-1"><Label className="text-xs">Older than (days)</Label><Input type="number" value={pruneDays} onChange={e => setPruneDays(Number(e.target.value))} className="bg-muted/50" /></div>
            <Button size="sm" variant="destructive" onClick={pruneOldPings}>Prune</Button>
          </div>
        </Card>

        <Card icon={FileJson} title="Export / Import site settings">
          <div className="flex gap-2">
            <Button size="sm" onClick={doExport}>Export JSON</Button>
            <Button size="sm" variant="outline" onClick={doImport} disabled={!importJson.trim()}>Import JSON</Button>
          </div>
          <Textarea placeholder="Paste settings JSON to import…" value={importJson} onChange={e => setImportJson(e.target.value)} className="bg-muted/50 font-mono text-[11px] min-h-24" />
          {exportJson && <Textarea readOnly value={exportJson} className="bg-muted/50 font-mono text-[11px] min-h-24" />}
        </Card>

        <Card icon={Send} title="Webhook smoke test (all events)">
          <p className="text-xs text-muted-foreground">Sends a 1-line test payload to every routed event.</p>
          <Button size="sm" onClick={fireAllTests} disabled={busy}><Zap size={14} /> Fire all events</Button>
        </Card>

        <Card icon={Sparkles} title="AI title generator (Lovable AI)">
          <Textarea value={aiPrompt} onChange={e => setAiPrompt(e.target.value)} className="bg-muted/50 min-h-16" />
          <Button size="sm" onClick={aiTitle} disabled={busy}><Sparkles size={14} /> Generate 5 titles</Button>
          {aiOut && <pre className="text-xs bg-muted/30 p-2 rounded whitespace-pre-wrap">{aiOut}</pre>}
        </Card>

        <Card icon={FlaskConical} title="Edge function smoke test">
          <div className="flex flex-wrap gap-2">
            {["offline-watchdog", "daily-report", "weekly-digest", "retention-cleanup"].map(fn => (
              <Button key={fn} size="sm" variant="outline" onClick={async () => {
                try { await supabase.functions.invoke(fn, { body: {} }); toast.success(`${fn} ok`); }
                catch (e: any) { toast.error(`${fn}: ${e.message}`); }
              }}>{fn}</Button>
            ))}
          </div>
        </Card>

        <Card icon={ServerCog} title="Maintenance kill switch">
          <div className="flex items-center justify-between">
            <Label>Site-wide maintenance mode</Label>
            <Switch checked={maintenance} onCheckedChange={toggleMaintenance} />
          </div>
        </Card>

        <Card icon={Wrench} title="Realtime visitors (last 5 min)">
          <div className="text-3xl font-black text-primary">{recentViews}</div>
          <p className="text-xs text-muted-foreground">page-view rows since 5 min ago</p>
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

export default AdminToolbox;