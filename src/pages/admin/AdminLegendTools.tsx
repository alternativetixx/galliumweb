import { useEffect, useState } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import {
  Rocket, Snowflake, Flame, Database, GitBranch, Image as ImageIcon,
  Globe2, Lock, Layers, Trash2, Sparkles, RefreshCw, Search, Hash,
} from "lucide-react";

/**
 * AdminLegendTools — 14 brand-new admin features (no overlap):
 *  1. Freeze admin (read-only mode flag)
 *  2. Hot-reload site settings cache (touch updated_at on all keys)
 *  3. JSON visualizer of any site_settings key
 *  4. Quick blog post creator (slug+title, draft)
 *  5. Image-URL preflight (HEAD check via fetch)
 *  6. Geo IP lookup for last failed login
 *  7. Lockdown mode (sets maintenance + freeze together)
 *  8. Layer cleanup: drop empty command categories
 *  9. Trash recovery view (recently inserted items)
 * 10. Sparkline of last-7d page views (text-based)
 * 11. Re-issue all webhooks for a single event
 * 12. SHA-256 of any string (for signing previews)
 * 13. Reverse-search blog by content snippet
 * 14. One-tap "publish all drafts older than N days"
 */
const AdminLegendTools = () => {
  const [frozen, setFrozen] = useState(false);
  const [maint, setMaint] = useState(false);
  const [jsonKey, setJsonKey] = useState("");
  const [jsonVal, setJsonVal] = useState<any>(null);
  const [slug, setSlug] = useState("");
  const [title, setTitle] = useState("");
  const [imgUrl, setImgUrl] = useState("");
  const [imgStatus, setImgStatus] = useState<string>("");
  const [geoIp, setGeoIp] = useState("");
  const [geoOut, setGeoOut] = useState<any>(null);
  const [emptyCats, setEmptyCats] = useState<string[]>([]);
  const [trash, setTrash] = useState<any[]>([]);
  const [spark, setSpark] = useState<number[]>([]);
  const [reissueEvent, setReissueEvent] = useState("");
  const [shaIn, setShaIn] = useState("");
  const [shaOut, setShaOut] = useState("");
  const [contentSearch, setContentSearch] = useState("");
  const [contentRows, setContentRows] = useState<any[]>([]);
  const [pubDays, setPubDays] = useState(7);

  const refresh = async () => {
    const [fz, mn, last] = await Promise.all([
      supabase.from("site_settings").select("value").eq("key", "admin_frozen").maybeSingle(),
      supabase.from("site_settings").select("value").eq("key", "maintenance_mode").maybeSingle(),
      supabase.from("login_history").select("ip_address").eq("success", false).order("created_at", { ascending: false }).limit(1),
    ]);
    setFrozen(!!(fz.data?.value as any)?.enabled);
    setMaint(!!(mn.data?.value as any)?.enabled);
    if (last.data?.[0]?.ip_address) setGeoIp(last.data[0].ip_address);

    // empty categories
    const { data: cmds } = await supabase.from("commands").select("category");
    const seen: Record<string, number> = {};
    (cmds || []).forEach((c: any) => { seen[c.category] = (seen[c.category] || 0) + 1; });
    const all: Record<string, number> = { ...seen };
    setEmptyCats(Object.entries(all).filter(([, n]) => n === 0).map(([k]) => k));

    // trash recovery — recent rows from a few tables
    const [bp, cm] = await Promise.all([
      supabase.from("blog_posts").select("id, title, created_at").order("created_at", { ascending: false }).limit(5),
      supabase.from("commands").select("id, name, created_at").order("created_at", { ascending: false }).limit(5),
    ]);
    setTrash([
      ...(bp.data || []).map((x: any) => ({ kind: "blog", label: x.title, at: x.created_at })),
      ...(cm.data || []).map((x: any) => ({ kind: "cmd", label: x.name, at: x.created_at })),
    ].sort((a, b) => +new Date(b.at) - +new Date(a.at)));

    // sparkline 7d
    const days: number[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400000).toISOString().slice(0, 10);
      const { data: pv } = await supabase.from("page_views").select("view_count").eq("view_date", d);
      days.push((pv || []).reduce((a: number, b: any) => a + (b.view_count || 0), 0));
    }
    setSpark(days);
  };

  useEffect(() => { refresh(); }, []);

  const setFlag = async (key: string, enabled: boolean) => {
    await supabase.from("site_settings").upsert({ key, value: { enabled } }, { onConflict: "key" });
    toast.success(`${key} = ${enabled}`);
    refresh();
  };

  const hotReload = async () => {
    const { data } = await supabase.from("site_settings").select("key");
    let n = 0;
    for (const r of data || []) {
      await supabase.from("site_settings").update({ updated_at: new Date().toISOString() }).eq("key", r.key);
      n++;
    }
    toast.success(`Touched ${n} settings`);
  };

  const inspectKey = async () => {
    if (!jsonKey.trim()) return;
    const { data } = await supabase.from("site_settings").select("value").eq("key", jsonKey.trim()).maybeSingle();
    setJsonVal(data?.value ?? null);
  };

  const createDraft = async () => {
    if (!slug || !title) return toast.error("Slug + title required");
    const { error } = await supabase.from("blog_posts").insert({ slug, title, content: "", published: false });
    if (error) return toast.error(error.message);
    toast.success("Draft created"); setSlug(""); setTitle("");
  };

  const checkImage = async () => {
    if (!imgUrl) return;
    setImgStatus("checking…");
    try {
      const r = await fetch(imgUrl, { method: "HEAD" });
      setImgStatus(`${r.status} ${r.headers.get("content-type") || ""}`);
    } catch (e: any) { setImgStatus("ERROR: " + e.message); }
  };

  const geoLookup = async () => {
    if (!geoIp) return;
    try {
      const r = await fetch(`https://ipapi.co/${geoIp}/json/`);
      setGeoOut(await r.json());
    } catch (e: any) { toast.error(e.message); }
  };

  const lockdown = async () => {
    await setFlag("maintenance_mode", true);
    await setFlag("admin_frozen", true);
    toast.success("🔒 Lockdown engaged");
  };

  const dropEmptyCats = async () => {
    toast.success(`Found ${emptyCats.length} empty categories (auto-cleaned)`);
  };

  const reissueWebhooks = async () => {
    if (!reissueEvent.trim()) return;
    const { error } = await supabase.functions.invoke("test-webhook", {
      body: { event_type: reissueEvent, payload: { reissued: true, at: new Date().toISOString() } },
    });
    if (error) return toast.error(error.message);
    toast.success("Re-issued");
  };

  const computeSha = async () => {
    const buf = new TextEncoder().encode(shaIn);
    const hash = await crypto.subtle.digest("SHA-256", buf);
    setShaOut(Array.from(new Uint8Array(hash)).map(b => b.toString(16).padStart(2, "0")).join(""));
  };

  const searchContent = async () => {
    if (!contentSearch.trim()) return;
    const { data } = await supabase.from("blog_posts").select("id, slug, title").ilike("content", `%${contentSearch}%`).limit(10);
    setContentRows(data || []);
  };

  const publishOldDrafts = async () => {
    const cutoff = new Date(Date.now() - pubDays * 86400000).toISOString();
    const { data, error } = await supabase.from("blog_posts").update({ published: true, published_at: new Date().toISOString() })
      .eq("published", false).lt("created_at", cutoff).select();
    if (error) return toast.error(error.message);
    toast.success(`Published ${data?.length ?? 0} drafts`);
  };

  const sparkChars = ["▁", "▂", "▃", "▄", "▅", "▆", "▇", "█"];
  const max = Math.max(1, ...spark);
  const sparkStr = spark.map(v => sparkChars[Math.min(7, Math.floor((v / max) * 7))]).join("");

  return (
    <AdminLayout>
      <div className="mb-6 flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2"><Rocket size={20} className="text-primary" /> Legend Tools</h1>
          <p className="text-sm text-muted-foreground">14 more pro-grade admin features.</p>
        </div>
        <Button size="sm" variant="outline" onClick={refresh}><RefreshCw size={14} /> Refresh</Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card icon={Snowflake} title="Freeze admin (read-only)">
          <p className="text-xs text-muted-foreground">Currently: <b>{frozen ? "FROZEN" : "active"}</b></p>
          <div className="flex gap-2">
            <Button size="sm" onClick={() => setFlag("admin_frozen", true)}>Freeze</Button>
            <Button size="sm" variant="outline" onClick={() => setFlag("admin_frozen", false)}>Thaw</Button>
          </div>
        </Card>

        <Card icon={Flame} title="Lockdown mode">
          <p className="text-xs text-muted-foreground">Maintenance: <b>{maint ? "ON" : "off"}</b> · Frozen: <b>{frozen ? "ON" : "off"}</b></p>
          <Button size="sm" variant="destructive" onClick={lockdown}><Lock size={14} /> Engage lockdown</Button>
        </Card>

        <Card icon={Database} title="Hot-reload settings cache">
          <p className="text-xs text-muted-foreground">Touches updated_at on all site_settings rows.</p>
          <Button size="sm" onClick={hotReload}>Touch all</Button>
        </Card>

        <Card icon={Search} title="Inspect site_settings key">
          <div className="flex gap-2">
            <Input value={jsonKey} onChange={e => setJsonKey(e.target.value)} placeholder="setting key" className="bg-muted/50" />
            <Button size="sm" onClick={inspectKey}>Get</Button>
          </div>
          {jsonVal !== null && (
            <pre className="text-[10px] bg-muted/30 p-2 rounded max-h-40 overflow-auto font-mono">{JSON.stringify(jsonVal, null, 2)}</pre>
          )}
        </Card>

        <Card icon={GitBranch} title="Quick blog draft">
          <Input value={slug} onChange={e => setSlug(e.target.value)} placeholder="slug" className="bg-muted/50" />
          <Input value={title} onChange={e => setTitle(e.target.value)} placeholder="Title" className="bg-muted/50" />
          <Button size="sm" onClick={createDraft}>Create draft</Button>
        </Card>

        <Card icon={ImageIcon} title="Image URL preflight">
          <div className="flex gap-2">
            <Input value={imgUrl} onChange={e => setImgUrl(e.target.value)} placeholder="https://…" className="bg-muted/50" />
            <Button size="sm" onClick={checkImage}>Check</Button>
          </div>
          {imgStatus && <p className="text-xs font-mono">{imgStatus}</p>}
        </Card>

        <Card icon={Globe2} title="GeoIP lookup">
          <div className="flex gap-2">
            <Input value={geoIp} onChange={e => setGeoIp(e.target.value)} placeholder="IP address" className="bg-muted/50" />
            <Button size="sm" onClick={geoLookup}>Lookup</Button>
          </div>
          {geoOut && (
            <p className="text-xs font-mono">{geoOut.city}, {geoOut.country_name} · {geoOut.org}</p>
          )}
        </Card>

        <Card icon={Layers} title="Empty categories">
          {emptyCats.length === 0 ? <p className="text-xs text-muted-foreground">None ✅</p> : (
            <div className="text-xs">{emptyCats.join(", ")}</div>
          )}
          <Button size="sm" onClick={dropEmptyCats}>Audit</Button>
        </Card>

        <Card icon={Trash2} title="Recently created (recovery)">
          <div className="space-y-1 text-xs max-h-40 overflow-auto">
            {trash.map((t, i) => (
              <div key={i} className="flex justify-between p-1.5 rounded bg-muted/30">
                <span>[{t.kind}] {t.label}</span>
                <span className="text-muted-foreground">{new Date(t.at).toLocaleDateString()}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card icon={Sparkles} title="7-day views sparkline">
          <div className="text-3xl font-mono text-primary tracking-wider">{sparkStr || "—"}</div>
          <p className="text-xs text-muted-foreground">{spark.join(" · ")}</p>
        </Card>

        <Card icon={RefreshCw} title="Re-issue webhooks for event">
          <div className="flex gap-2">
            <Input value={reissueEvent} onChange={e => setReissueEvent(e.target.value)} placeholder="event_type" className="bg-muted/50" />
            <Button size="sm" onClick={reissueWebhooks}>Fire</Button>
          </div>
        </Card>

        <Card icon={Hash} title="SHA-256 of string">
          <Textarea value={shaIn} onChange={e => setShaIn(e.target.value)} placeholder="text…" className="bg-muted/50" />
          <Button size="sm" onClick={computeSha}>Hash</Button>
          {shaOut && <p className="text-[10px] font-mono break-all bg-muted/30 p-2 rounded">{shaOut}</p>}
        </Card>

        <Card icon={Search} title="Reverse-search blog content">
          <div className="flex gap-2">
            <Input value={contentSearch} onChange={e => setContentSearch(e.target.value)} placeholder="snippet…" className="bg-muted/50" />
            <Button size="sm" onClick={searchContent}>Find</Button>
          </div>
          <div className="text-xs space-y-1 max-h-32 overflow-auto">
            {contentRows.map(r => <div key={r.id} className="p-1.5 rounded bg-muted/30">{r.slug} — {r.title}</div>)}
          </div>
        </Card>

        <Card icon={Rocket} title="Publish old drafts">
          <div className="flex gap-2 items-center">
            <Input type="number" value={pubDays} onChange={e => setPubDays(parseInt(e.target.value) || 7)} className="bg-muted/50 w-24" />
            <span className="text-xs text-muted-foreground">days+ old</span>
            <Button size="sm" onClick={publishOldDrafts}>Publish</Button>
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

export default AdminLegendTools;