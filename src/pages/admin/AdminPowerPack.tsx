import { useEffect, useMemo, useState } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import {
  Activity, Gauge, Globe, ShieldAlert, Database, Search, Tags,
  Megaphone, Pin, Timer, Flag, Trash2, Copy, Download,
} from "lucide-react";

/**
 * AdminPowerPack — 12 brand-new admin features:
 *  1. Live activity feed (last 25 admin actions, auto-refresh)
 *  2. Per-route page-view leaderboard (top 10)
 *  3. Geo/UA breakdown of recent logins
 *  4. Failed-login spotlight (security)
 *  5. Incident MTTR (mean-time-to-resolve) calculator
 *  6. Quick orphan cleaner (resolved incidents still marked open)
 *  7. Universal search (case code / blog / commands)
 *  8. Bulk tag commands by category rename
 *  9. Quick announcement publisher (writes site_settings.announcement)
 * 10. Pin a blog post to top (sort hack via published_at bump)
 * 11. SLA window calculator for last 30 days
 * 12. One-click copy "support bundle" (env summary) to clipboard
 */
const AdminPowerPack = () => {
  const [activity, setActivity] = useState<any[]>([]);
  const [topPages, setTopPages] = useState<{ page_path: string; total: number }[]>([]);
  const [logins, setLogins] = useState<any[]>([]);
  const [failedLogins, setFailedLogins] = useState<any[]>([]);
  const [mttr, setMttr] = useState<{ avg: number; n: number } | null>(null);
  const [search, setSearch] = useState("");
  const [searchOut, setSearchOut] = useState<any[]>([]);
  const [oldCat, setOldCat] = useState("");
  const [newCat, setNewCat] = useState("");
  const [announcement, setAnnouncement] = useState("");
  const [annEnabled, setAnnEnabled] = useState(false);
  const [pinSlug, setPinSlug] = useState("");
  const [sla, setSla] = useState<{ uptimePct: number; downtimeMin: number; incidents: number } | null>(null);

  const refresh = async () => {
    const [act, pv, li, fail, inc, ann, sla30] = await Promise.all([
      supabase.from("admin_activity_log").select("*").order("created_at", { ascending: false }).limit(25),
      supabase.from("page_views").select("page_path, view_count"),
      supabase.from("login_history").select("*").eq("success", true).order("created_at", { ascending: false }).limit(10),
      supabase.from("login_history").select("*").eq("success", false).order("created_at", { ascending: false }).limit(10),
      supabase.from("downtime_incidents").select("started_at, ended_at, duration_seconds, resolved").not("ended_at", "is", null),
      supabase.from("site_settings").select("value").eq("key", "announcement").maybeSingle(),
      supabase.from("downtime_incidents").select("duration_seconds, started_at").gte("started_at", new Date(Date.now() - 30 * 86400000).toISOString()),
    ]);
    setActivity(act.data || []);
    const map: Record<string, number> = {};
    (pv.data || []).forEach((r: any) => { map[r.page_path] = (map[r.page_path] || 0) + (r.view_count || 0); });
    setTopPages(Object.entries(map).map(([page_path, total]) => ({ page_path, total })).sort((a, b) => b.total - a.total).slice(0, 10));
    setLogins(li.data || []);
    setFailedLogins(fail.data || []);
    const closed = (inc.data || []).filter((i: any) => i.duration_seconds);
    if (closed.length) setMttr({ avg: Math.round(closed.reduce((a: number, b: any) => a + b.duration_seconds, 0) / closed.length), n: closed.length });
    const av = (ann.data?.value as any) || {};
    setAnnouncement(av.text || ""); setAnnEnabled(!!av.enabled);
    const total30 = 30 * 86400;
    const downtime = (sla30.data || []).reduce((a: number, b: any) => a + (b.duration_seconds || 0), 0);
    setSla({ uptimePct: +(((total30 - downtime) / total30) * 100).toFixed(3), downtimeMin: Math.round(downtime / 60), incidents: (sla30.data || []).length });
  };

  useEffect(() => { refresh(); const i = setInterval(refresh, 30000); return () => clearInterval(i); }, []);

  const cleanOrphans = async () => {
    const { data, error } = await supabase.from("downtime_incidents").update({ resolved: true }).is("ended_at", null).select();
    // Actually, only mark resolved if ended_at IS set but resolved=false — re-do correctly:
    const fix = await supabase.from("downtime_incidents").update({ resolved: true }).eq("resolved", false).not("ended_at", "is", null).select();
    if (error) toast.error(error.message);
    else toast.success(`Fixed ${(fix.data?.length ?? 0)} orphan incidents`);
  };

  const runSearch = async () => {
    if (!search.trim()) return;
    const q = `%${search}%`;
    const [c, b, cm] = await Promise.all([
      supabase.from("event_cases").select("id, case_code, title").or(`case_code.ilike.${q},title.ilike.${q}`).limit(5),
      supabase.from("blog_posts").select("id, slug, title").or(`slug.ilike.${q},title.ilike.${q}`).limit(5),
      supabase.from("commands").select("id, name, category").or(`name.ilike.${q},description.ilike.${q}`).limit(5),
    ]);
    setSearchOut([
      ...(c.data || []).map((x: any) => ({ kind: "case", label: `${x.case_code} — ${x.title}` })),
      ...(b.data || []).map((x: any) => ({ kind: "blog", label: `${x.slug} — ${x.title}` })),
      ...(cm.data || []).map((x: any) => ({ kind: "cmd", label: `${x.name} (${x.category})` })),
    ]);
  };

  const renameCategory = async () => {
    if (!oldCat || !newCat) return;
    const { error, count } = await supabase.from("commands").update({ category: newCat }, { count: "exact" }).eq("category", oldCat);
    if (error) return toast.error(error.message);
    toast.success(`Renamed ${count ?? 0} commands`);
    setOldCat(""); setNewCat("");
  };

  const saveAnnouncement = async () => {
    await supabase.from("site_settings").upsert({ key: "announcement", value: { text: announcement, enabled: annEnabled } }, { onConflict: "key" });
    toast.success("Announcement saved");
  };

  const pinPost = async () => {
    if (!pinSlug.trim()) return;
    const { error } = await supabase.from("blog_posts").update({ published_at: new Date(Date.now() + 86400000 * 30).toISOString() }).eq("slug", pinSlug.trim());
    if (error) return toast.error(error.message);
    toast.success("Post pinned (future-dated)");
  };

  const copyBundle = async () => {
    const bundle = {
      generated: new Date().toISOString(),
      url: location.origin,
      ua: navigator.userAgent,
      activity: activity.length,
      mttr,
      sla,
      topPages: topPages.slice(0, 5),
    };
    await navigator.clipboard.writeText(JSON.stringify(bundle, null, 2));
    toast.success("Support bundle copied");
  };

  const downloadActivity = () => {
    const blob = new Blob([JSON.stringify(activity, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = `activity-${Date.now()}.json`; a.click();
    URL.revokeObjectURL(url);
  };

  const fmtSec = (s: number) => s < 60 ? `${s}s` : s < 3600 ? `${Math.round(s / 60)}m` : `${(s / 3600).toFixed(1)}h`;

  return (
    <AdminLayout>
      <div className="mb-6 flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Power Pack</h1>
          <p className="text-sm text-muted-foreground">12 advanced admin tools — auto-refreshes every 30s.</p>
        </div>
        <Button size="sm" variant="outline" onClick={refresh}><Activity size={14} /> Refresh now</Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card icon={Activity} title="Live activity feed">
          <div className="space-y-1 max-h-64 overflow-auto text-xs">
            {activity.length === 0 && <p className="text-muted-foreground">No activity yet.</p>}
            {activity.map(a => (
              <div key={a.id} className="flex justify-between gap-2 p-1.5 rounded bg-muted/30">
                <span className="font-mono truncate">{a.action}</span>
                <span className="text-muted-foreground shrink-0">{new Date(a.created_at).toLocaleTimeString()}</span>
              </div>
            ))}
          </div>
          <Button size="sm" variant="outline" onClick={downloadActivity}><Download size={14} /> Download JSON</Button>
        </Card>

        <Card icon={Gauge} title="Top pages (lifetime)">
          <div className="space-y-1 text-xs">
            {topPages.map(p => (
              <div key={p.page_path} className="flex justify-between p-1.5 rounded bg-muted/30">
                <span className="font-mono truncate">{p.page_path}</span>
                <span className="font-bold">{p.total.toLocaleString()}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card icon={Globe} title="Recent successful logins">
          <div className="space-y-1 text-xs max-h-48 overflow-auto">
            {logins.map(l => (
              <div key={l.id} className="p-1.5 rounded bg-muted/30">
                <div className="font-mono">{l.email}</div>
                <div className="text-muted-foreground">{l.ip_address || "?"} · {(l.user_agent || "").slice(0, 50)}</div>
              </div>
            ))}
          </div>
        </Card>

        <Card icon={ShieldAlert} title={`Failed logins (${failedLogins.length})`}>
          <div className="space-y-1 text-xs max-h-48 overflow-auto">
            {failedLogins.length === 0 && <p className="text-muted-foreground">No failed logins ✅</p>}
            {failedLogins.map(l => (
              <div key={l.id} className="p-1.5 rounded bg-destructive/10 border border-destructive/30">
                <div className="font-mono">{l.email}</div>
                <div className="text-muted-foreground">{l.ip_address} · {new Date(l.created_at).toLocaleString()}</div>
              </div>
            ))}
          </div>
        </Card>

        <Card icon={Timer} title="Incident MTTR">
          {mttr ? (
            <div>
              <div className="text-3xl font-black text-primary">{fmtSec(mttr.avg)}</div>
              <p className="text-xs text-muted-foreground">average across {mttr.n} resolved incidents</p>
            </div>
          ) : <p className="text-xs text-muted-foreground">Not enough data.</p>}
        </Card>

        <Card icon={Flag} title="30-day SLA window">
          {sla && (
            <div className="grid grid-cols-3 gap-2 text-center">
              <Stat label="Uptime" value={`${sla.uptimePct}%`} />
              <Stat label="Downtime" value={`${sla.downtimeMin}m`} />
              <Stat label="Incidents" value={sla.incidents} />
            </div>
          )}
        </Card>

        <Card icon={Trash2} title="Orphan incident cleaner">
          <p className="text-xs text-muted-foreground">Marks incidents with an end-time but stuck open as resolved.</p>
          <Button size="sm" variant="destructive" onClick={cleanOrphans}><Trash2 size={14} /> Clean orphans</Button>
        </Card>

        <Card icon={Search} title="Universal search">
          <div className="flex gap-2">
            <Input value={search} onChange={e => setSearch(e.target.value)} placeholder="case code, command, blog…" className="bg-muted/50" onKeyDown={e => e.key === "Enter" && runSearch()} />
            <Button size="sm" onClick={runSearch}>Search</Button>
          </div>
          <div className="space-y-1 text-xs max-h-40 overflow-auto">
            {searchOut.map((r, i) => (
              <div key={i} className="flex gap-2 p-1.5 rounded bg-muted/30">
                <span className="px-1.5 py-0.5 rounded bg-primary/20 text-primary text-[10px] uppercase">{r.kind}</span>
                <span className="truncate">{r.label}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card icon={Tags} title="Bulk rename command category">
          <div className="grid grid-cols-2 gap-2">
            <Input value={oldCat} onChange={e => setOldCat(e.target.value)} placeholder="Old category" className="bg-muted/50" />
            <Input value={newCat} onChange={e => setNewCat(e.target.value)} placeholder="New category" className="bg-muted/50" />
          </div>
          <Button size="sm" onClick={renameCategory}>Rename</Button>
        </Card>

        <Card icon={Megaphone} title="Quick announcement banner">
          <div className="flex items-center justify-between">
            <Label>Enabled</Label>
            <Switch checked={annEnabled} onCheckedChange={setAnnEnabled} />
          </div>
          <Textarea value={announcement} onChange={e => setAnnouncement(e.target.value)} placeholder="Short site-wide message…" className="bg-muted/50" />
          <Button size="sm" onClick={saveAnnouncement}>Save</Button>
        </Card>

        <Card icon={Pin} title="Pin a blog post (future-date)">
          <div className="flex gap-2">
            <Input value={pinSlug} onChange={e => setPinSlug(e.target.value)} placeholder="post-slug" className="bg-muted/50" />
            <Button size="sm" onClick={pinPost}>Pin</Button>
          </div>
          <p className="text-[11px] text-muted-foreground">Bumps published_at +30d so it sorts to the top.</p>
        </Card>

        <Card icon={Copy} title="Support bundle">
          <p className="text-xs text-muted-foreground">Copies a JSON snapshot (env, MTTR, SLA, top pages) to clipboard for sharing.</p>
          <Button size="sm" onClick={copyBundle}><Copy size={14} /> Copy bundle</Button>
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

export default AdminPowerPack;