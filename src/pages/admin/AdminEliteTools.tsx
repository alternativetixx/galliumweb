import { useEffect, useState } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import {
  Crown, Activity, Power, Heart, RefreshCw, Trash, Tag,
  CalendarClock, FileDown, Wand2, Filter, BarChart3, ListChecks, KeyRound,
} from "lucide-react";

/**
 * AdminEliteTools — 14 fresh admin power-ups (no overlap with PowerPack / ProPack).
 *  1. Bot heartbeat snapshot (status/latency/guilds/members)
 *  2. Force bot offline / online (manual override of bot_instances.status)
 *  3. Reset bot stats counters (guilds=0, members=0)
 *  4. Bulk enable / disable commands by category
 *  5. Duplicate command detector (same name)
 *  6. Schedule a future announcement (writes site_settings)
 *  7. Export incidents (last 90d) to CSV
 *  8. Wipe test webhook log entries
 *  9. API-key rotator (generate + insert random key)
 * 10. Quick-mute notifications (mark all as read)
 * 11. Top error sources breakdown (last 7d)
 * 12. SLA streak counter (consecutive uptime days)
 * 13. FAQ reorder (move-up by id)
 * 14. Bulk-delete unpublished blog drafts older than N days
 */
const AdminEliteTools = () => {
  const [bot, setBot] = useState<any>(null);
  const [dupes, setDupes] = useState<any[]>([]);
  const [bulkCat, setBulkCat] = useState("");
  const [bulkEnable, setBulkEnable] = useState(true);
  const [annText, setAnnText] = useState("");
  const [annAt, setAnnAt] = useState("");
  const [keyName, setKeyName] = useState("");
  const [errBreakdown, setErrBreakdown] = useState<{ source: string; n: number }[]>([]);
  const [streak, setStreak] = useState<number | null>(null);
  const [draftDays, setDraftDays] = useState(30);
  const [faqMoveId, setFaqMoveId] = useState("");

  const refresh = async () => {
    const [b, cmds, errs, inc] = await Promise.all([
      supabase.from("bot_instances").select("*").eq("bot_id", "main").maybeSingle(),
      supabase.from("commands").select("name"),
      supabase.from("error_logs").select("source, created_at").gte("created_at", new Date(Date.now() - 7 * 86400000).toISOString()),
      supabase.from("downtime_incidents").select("started_at").order("started_at", { ascending: false }).limit(1),
    ]);
    setBot(b.data);
    const counts: Record<string, number> = {};
    (cmds.data || []).forEach((c: any) => { counts[c.name] = (counts[c.name] || 0) + 1; });
    setDupes(Object.entries(counts).filter(([, n]) => (n as number) > 1).map(([name, n]) => ({ name, n })));
    const eMap: Record<string, number> = {};
    (errs.data || []).forEach((e: any) => { eMap[e.source || "?"] = (eMap[e.source || "?"] || 0) + 1; });
    setErrBreakdown(Object.entries(eMap).map(([source, n]) => ({ source, n })).sort((a, b) => b.n - a.n));
    const last = inc.data?.[0]?.started_at;
    if (last) setStreak(Math.floor((Date.now() - new Date(last).getTime()) / 86400000));
    else setStreak(null);
  };

  useEffect(() => { refresh(); }, []);

  const setBotStatus = async (status: "online" | "offline") => {
    const { error } = await supabase.from("bot_instances").update({ status, last_ping: new Date().toISOString() }).eq("bot_id", "main");
    if (error) return toast.error(error.message);
    toast.success(`Bot forced ${status}`); refresh();
  };

  const resetCounters = async () => {
    const { error } = await supabase.from("bot_instances").update({ guild_count: 0, member_count: 0 }).eq("bot_id", "main");
    if (error) return toast.error(error.message);
    toast.success("Counters reset"); refresh();
  };

  const bulkToggleCategory = async () => {
    if (!bulkCat.trim()) return;
    const { error, count } = await supabase.from("commands").update({ enabled: bulkEnable }, { count: "exact" }).eq("category", bulkCat.trim());
    if (error) return toast.error(error.message);
    toast.success(`${bulkEnable ? "Enabled" : "Disabled"} ${count ?? 0} commands in "${bulkCat}"`);
  };

  const scheduleAnnouncement = async () => {
    if (!annText || !annAt) return toast.error("Text + time required");
    await supabase.from("site_settings").upsert({
      key: "scheduled_announcement",
      value: { text: annText, scheduled_for: new Date(annAt).toISOString(), enabled: true },
    }, { onConflict: "key" });
    toast.success("Announcement scheduled");
    setAnnText(""); setAnnAt("");
  };

  const exportIncidentsCsv = async () => {
    const since = new Date(Date.now() - 90 * 86400000).toISOString();
    const { data } = await supabase.from("downtime_incidents").select("*").gte("started_at", since).order("started_at", { ascending: false });
    const rows = [["started_at", "ended_at", "duration_seconds", "reason", "resolved"], ...(data || []).map((d: any) => [d.started_at, d.ended_at, d.duration_seconds, d.reason, d.resolved])];
    const csv = rows.map(r => r.map(x => `"${String(x ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `incidents-${Date.now()}.csv`; a.click();
    toast.success("Exported incidents");
  };

  const wipeWebhookLog = async () => {
    const cutoff = new Date(Date.now() - 30 * 86400000).toISOString();
    const { error } = await supabase.from("webhook_send_log").delete().lt("created_at", cutoff);
    if (error) return toast.error(error.message);
    toast.success("Cleared webhook logs older than 30d");
  };

  const generateApiKey = async () => {
    if (!keyName.trim()) return toast.error("Name required");
    const key = "gal_" + crypto.getRandomValues(new Uint8Array(24)).reduce((s, b) => s + b.toString(16).padStart(2, "0"), "");
    const { error } = await supabase.from("api_keys").insert({ name: keyName.trim(), key_value: key, is_active: true });
    if (error) return toast.error(error.message);
    await navigator.clipboard.writeText(key);
    toast.success("Key generated & copied");
    setKeyName("");
  };

  const muteAll = async () => {
    const { error } = await supabase.from("admin_notifications").update({ read: true }).eq("read", false);
    if (error) return toast.error(error.message);
    toast.success("All notifications marked as read");
  };

  const purgeOldDrafts = async () => {
    const cutoff = new Date(Date.now() - draftDays * 86400000).toISOString();
    const { data, error } = await supabase.from("blog_posts").delete().eq("published", false).lt("created_at", cutoff).select();
    if (error) return toast.error(error.message);
    toast.success(`Deleted ${data?.length ?? 0} old drafts`);
  };

  const moveFaqUp = async () => {
    if (!faqMoveId.trim()) return;
    const { data: row } = await supabase.from("faq_entries").select("sort_order").eq("id", faqMoveId.trim()).maybeSingle();
    if (!row) return toast.error("Not found");
    const { error } = await supabase.from("faq_entries").update({ sort_order: Math.max(0, (row.sort_order || 0) - 1) }).eq("id", faqMoveId.trim());
    if (error) return toast.error(error.message);
    toast.success("Moved up");
  };

  return (
    <AdminLayout>
      <div className="mb-6 flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2"><Crown size={20} className="text-primary" /> Elite Tools</h1>
          <p className="text-sm text-muted-foreground">14 sharper admin actions for power users.</p>
        </div>
        <Button size="sm" variant="outline" onClick={refresh}><RefreshCw size={14} /> Refresh</Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card icon={Heart} title="Bot heartbeat">
          {bot ? (
            <div className="grid grid-cols-2 gap-2 text-sm">
              <Stat label="Status" value={bot.status} />
              <Stat label="Latency" value={`${bot.websocket_latency_ms ?? 0}ms`} />
              <Stat label="Guilds" value={bot.guild_count ?? 0} />
              <Stat label="Members" value={bot.member_count ?? 0} />
            </div>
          ) : <p className="text-xs text-muted-foreground">No bot record.</p>}
        </Card>

        <Card icon={Power} title="Force bot status">
          <div className="flex gap-2">
            <Button size="sm" onClick={() => setBotStatus("online")}>Force online</Button>
            <Button size="sm" variant="destructive" onClick={() => setBotStatus("offline")}>Force offline</Button>
            <Button size="sm" variant="outline" onClick={resetCounters}>Reset counters</Button>
          </div>
        </Card>

        <Card icon={ListChecks} title="Bulk enable/disable category">
          <Input value={bulkCat} onChange={e => setBulkCat(e.target.value)} placeholder="Category name" className="bg-muted/50" />
          <div className="flex items-center justify-between">
            <Label className="text-xs">Enable</Label>
            <Switch checked={bulkEnable} onCheckedChange={setBulkEnable} />
          </div>
          <Button size="sm" onClick={bulkToggleCategory}>Apply</Button>
        </Card>

        <Card icon={Filter} title={`Duplicate commands (${dupes.length})`}>
          {dupes.length === 0 && <p className="text-xs text-muted-foreground">No duplicates ✅</p>}
          <div className="space-y-1 text-xs max-h-40 overflow-auto">
            {dupes.map(d => (
              <div key={d.name} className="flex justify-between p-1.5 rounded bg-destructive/10">
                <span className="font-mono">{d.name}</span><span>×{d.n}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card icon={CalendarClock} title="Schedule announcement">
          <Textarea value={annText} onChange={e => setAnnText(e.target.value)} placeholder="Message…" className="bg-muted/50" />
          <Input type="datetime-local" value={annAt} onChange={e => setAnnAt(e.target.value)} className="bg-muted/50" />
          <Button size="sm" onClick={scheduleAnnouncement}>Schedule</Button>
        </Card>

        <Card icon={FileDown} title="Export 90d incidents">
          <Button size="sm" onClick={exportIncidentsCsv}>Download CSV</Button>
        </Card>

        <Card icon={Trash} title="Wipe old webhook logs (>30d)">
          <Button size="sm" variant="destructive" onClick={wipeWebhookLog}>Wipe</Button>
        </Card>

        <Card icon={KeyRound} title="Generate API key">
          <div className="flex gap-2">
            <Input value={keyName} onChange={e => setKeyName(e.target.value)} placeholder="Key name" className="bg-muted/50" />
            <Button size="sm" onClick={generateApiKey}><Wand2 size={14} /> Generate</Button>
          </div>
          <p className="text-[11px] text-muted-foreground">Auto-copied to clipboard.</p>
        </Card>

        <Card icon={Activity} title="Mute all notifications">
          <Button size="sm" onClick={muteAll}>Mark all as read</Button>
        </Card>

        <Card icon={BarChart3} title="Top error sources (7d)">
          {errBreakdown.length === 0 && <p className="text-xs text-muted-foreground">No errors ✅</p>}
          <div className="space-y-1 text-xs">
            {errBreakdown.slice(0, 8).map(e => (
              <div key={e.source} className="flex justify-between p-1.5 rounded bg-muted/30">
                <span className="font-mono">{e.source}</span><span className="font-bold text-primary">{e.n}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card icon={Tag} title="Uptime streak">
          {streak === null ? <p className="text-xs text-muted-foreground">No incidents recorded.</p> : (
            <div>
              <div className="text-3xl font-black text-primary">{streak} day{streak === 1 ? "" : "s"}</div>
              <p className="text-xs text-muted-foreground">since last incident.</p>
            </div>
          )}
        </Card>

        <Card icon={Trash} title="Purge old drafts">
          <div className="flex gap-2 items-center">
            <Input type="number" value={draftDays} onChange={e => setDraftDays(parseInt(e.target.value) || 30)} className="bg-muted/50 w-24" />
            <span className="text-xs text-muted-foreground">days old</span>
            <Button size="sm" variant="destructive" onClick={purgeOldDrafts}>Purge</Button>
          </div>
        </Card>

        <Card icon={ListChecks} title="Bump FAQ entry up">
          <div className="flex gap-2">
            <Input value={faqMoveId} onChange={e => setFaqMoveId(e.target.value)} placeholder="FAQ id (uuid)" className="bg-muted/50" />
            <Button size="sm" onClick={moveFaqUp}>↑ Up</Button>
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

export default AdminEliteTools;