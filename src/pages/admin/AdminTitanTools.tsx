import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/hooks/use-toast";
import { Loader2, Activity, Database, Bell, Hammer, FileJson, Globe, Shield, Tag, Eye, Calendar, Trash, Archive, Send, RefreshCw } from "lucide-react";

const Card = ({ title, icon: Icon, children }: any) => (
  <div className="rounded-lg border border-border/50 bg-card/40 p-4">
    <div className="flex items-center gap-2 mb-3 text-sm font-semibold">
      {Icon && <Icon size={14} className="text-primary" />} {title}
    </div>
    {children}
  </div>
);

const AdminTitanTools = () => {
  const [busy, setBusy] = useState<string | null>(null);
  const [stats, setStats] = useState<{ commands: number; cases: number; flags: number; webhooks: number } | null>(null);
  const [keyName, setKeyName] = useState("");
  const [tagName, setTagName] = useState("");
  const [bcMessage, setBcMessage] = useState("");
  const [bcType, setBcType] = useState("info");
  const [redirectFrom, setRedirectFrom] = useState("");
  const [redirectTo, setRedirectTo] = useState("");
  const [healthUrl, setHealthUrl] = useState("https://discord.com");
  const [healthResult, setHealthResult] = useState<string>("");
  const [recentLogins, setRecentLogins] = useState<any[]>([]);
  const [bigOps, setBigOps] = useState<any[]>([]);

  const load = async () => {
    const [c, e, f, w, l] = await Promise.all([
      supabase.from("commands").select("id", { count: "exact", head: true }),
      supabase.from("event_cases").select("id", { count: "exact", head: true }),
      supabase.from("feature_flags").select("id", { count: "exact", head: true }),
      supabase.from("discord_webhooks").select("id", { count: "exact", head: true }),
      supabase.from("login_history").select("*").order("created_at", { ascending: false }).limit(8),
    ]);
    setStats({ commands: c.count || 0, cases: e.count || 0, flags: f.count || 0, webhooks: w.count || 0 });
    setRecentLogins(l.data || []);
    const { data: ws } = await supabase.from("webhook_send_log").select("event_type, destinations, succeeded, failed, created_at").gte("destinations", 5).order("created_at", { ascending: false }).limit(10);
    setBigOps(ws || []);
  };

  useEffect(() => { load(); }, []);

  const run = async (key: string, fn: () => Promise<void>) => {
    setBusy(key);
    try { await fn(); } catch (e: any) { toast({ title: "Failed", description: e?.message, variant: "destructive" }); }
    setBusy(null);
  };

  const renameTag = () => run("tag", async () => {
    const tag = tagName.trim(); if (!tag) return;
    await supabase.from("site_settings").upsert({ key: "release_tag", value: { tag, set_at: new Date().toISOString() } as any }, { onConflict: "key" });
    toast({ title: "Release tag set", description: tag });
    setTagName("");
  });

  const broadcast = () => run("bc", async () => {
    if (!bcMessage.trim()) return;
    await supabase.from("admin_notifications").insert({ title: "Broadcast", message: bcMessage, type: bcType });
    toast({ title: "Broadcast sent" });
    setBcMessage("");
  });

  const addRedirect = () => run("rd", async () => {
    if (!redirectFrom.trim() || !redirectTo.trim()) return;
    const { data: cur } = await supabase.from("site_settings").select("value").eq("key", "redirects").maybeSingle();
    const list: any[] = (cur?.value as any)?.list || [];
    list.push({ from: redirectFrom, to: redirectTo, created_at: new Date().toISOString() });
    await supabase.from("site_settings").upsert({ key: "redirects", value: { list } as any }, { onConflict: "key" });
    toast({ title: "Redirect added", description: `${redirectFrom} → ${redirectTo}` });
    setRedirectFrom(""); setRedirectTo("");
  });

  const checkHealth = () => run("hc", async () => {
    const t = performance.now();
    try {
      await fetch(healthUrl, { mode: "no-cors" });
      const ms = Math.round(performance.now() - t);
      setHealthResult(`✓ Reachable in ${ms}ms`);
      await supabase.from("external_health_checks").insert({ endpoint_url: healthUrl, status: "online", response_time_ms: ms });
    } catch (e: any) {
      setHealthResult(`✗ ${e?.message || "Failed"}`);
    }
  });

  const issueKey = () => run("key", async () => {
    if (!keyName.trim()) return;
    const value = "gal_" + crypto.randomUUID().replace(/-/g, "");
    await supabase.from("api_keys").insert({ name: keyName, key_value: value });
    toast({ title: "Key issued", description: value.slice(0, 16) + "…" });
    setKeyName("");
  });

  const archiveOldCases = () => run("arch", async () => {
    const cutoff = new Date(Date.now() - 180 * 86400000).toISOString();
    const { data } = await supabase.from("event_cases").select("id").lt("created_at", cutoff).eq("status", "closed").limit(500);
    if (!data?.length) { toast({ title: "Nothing to archive" }); return; }
    await supabase.from("event_cases").update({ status: "archived" }).in("id", data.map(d => d.id));
    toast({ title: "Archived", description: `${data.length} cases` });
  });

  const clearReadNotifs = () => run("clr", async () => {
    const { data } = await supabase.from("admin_notifications").select("id").eq("read", true).limit(1000);
    if (!data?.length) { toast({ title: "No read notifications" }); return; }
    await supabase.from("admin_notifications").delete().in("id", data.map(d => d.id));
    toast({ title: "Cleared", description: `${data.length} notifications` });
  });

  const pingBot = () => run("ping", async () => {
    await supabase.from("bot_instances").update({ last_ping: new Date().toISOString() }).eq("bot_id", "main");
    toast({ title: "Bot pinged" });
  });

  const flushWebhookFailures = () => run("wf", async () => {
    const { data } = await supabase.from("webhook_send_log").select("id").gt("failed", 0).limit(500);
    if (!data?.length) { toast({ title: "No failures to flush" }); return; }
    await supabase.from("webhook_send_log").delete().in("id", data.map(d => d.id));
    toast({ title: "Flushed", description: `${data.length} failure rows` });
  });

  const recomputeUptime = () => run("up", async () => {
    const { data } = await supabase.from("uptime_records").select("status").gte("checked_at", new Date(Date.now() - 86400000).toISOString());
    const total = data?.length || 0;
    const online = data?.filter((r) => r.status === "online").length || 0;
    const pct = total ? ((online / total) * 100).toFixed(2) : "100.00";
    toast({ title: "24h uptime", description: `${pct}% (${online}/${total})` });
  });

  const reseedFlag = () => run("seed", async () => {
    const required = ["maintenance", "blog", "commands", "status", "support"];
    const { data: cur } = await supabase.from("feature_flags").select("name");
    const have = new Set((cur || []).map((f) => f.name));
    const missing = required.filter((n) => !have.has(n));
    if (!missing.length) { toast({ title: "All core flags present" }); return; }
    await supabase.from("feature_flags").insert(missing.map((n) => ({ name: n, enabled: true, description: "Seeded core flag" })));
    toast({ title: "Seeded flags", description: missing.join(", ") });
  });

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="rounded-lg border border-border/40 bg-card/30 p-3"><div className="text-xs text-muted-foreground">Commands</div><div className="text-2xl font-bold text-primary">{stats?.commands ?? "—"}</div></div>
        <div className="rounded-lg border border-border/40 bg-card/30 p-3"><div className="text-xs text-muted-foreground">Cases</div><div className="text-2xl font-bold text-primary">{stats?.cases ?? "—"}</div></div>
        <div className="rounded-lg border border-border/40 bg-card/30 p-3"><div className="text-xs text-muted-foreground">Flags</div><div className="text-2xl font-bold text-primary">{stats?.flags ?? "—"}</div></div>
        <div className="rounded-lg border border-border/40 bg-card/30 p-3"><div className="text-xs text-muted-foreground">Webhooks</div><div className="text-2xl font-bold text-primary">{stats?.webhooks ?? "—"}</div></div>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <Card title="Release tag" icon={Tag}>
          <div className="flex gap-2"><Input value={tagName} onChange={(e) => setTagName(e.target.value)} placeholder="v1.4.0" /><Button onClick={renameTag} disabled={busy === "tag"}>{busy === "tag" ? <Loader2 className="animate-spin" size={14} /> : "Set"}</Button></div>
          <p className="text-xs text-muted-foreground mt-2">Stored in site_settings.release_tag.</p>
        </Card>
        <Card title="Admin broadcast" icon={Bell}>
          <Textarea value={bcMessage} onChange={(e) => setBcMessage(e.target.value)} placeholder="Message to admins…" className="mb-2" />
          <div className="flex gap-2">
            <select value={bcType} onChange={(e) => setBcType(e.target.value)} className="bg-background border border-border/50 rounded px-2 text-sm">
              <option value="info">info</option><option value="warning">warning</option><option value="error">error</option>
            </select>
            <Button onClick={broadcast} disabled={busy === "bc"}>{busy === "bc" ? <Loader2 className="animate-spin" size={14} /> : "Send"}</Button>
          </div>
        </Card>
        <Card title="Add redirect" icon={Globe}>
          <div className="space-y-2">
            <Input value={redirectFrom} onChange={(e) => setRedirectFrom(e.target.value)} placeholder="/old-path" />
            <Input value={redirectTo} onChange={(e) => setRedirectTo(e.target.value)} placeholder="/new-path" />
            <Button onClick={addRedirect} disabled={busy === "rd"} className="w-full">{busy === "rd" ? <Loader2 className="animate-spin" size={14} /> : "Add redirect"}</Button>
          </div>
        </Card>
        <Card title="External URL health" icon={Activity}>
          <div className="flex gap-2"><Input value={healthUrl} onChange={(e) => setHealthUrl(e.target.value)} /><Button onClick={checkHealth} disabled={busy === "hc"}>{busy === "hc" ? <Loader2 className="animate-spin" size={14} /> : "Check"}</Button></div>
          {healthResult && <p className="text-xs mt-2 font-mono text-muted-foreground">{healthResult}</p>}
        </Card>
        <Card title="Issue API key" icon={Shield}>
          <div className="flex gap-2"><Input value={keyName} onChange={(e) => setKeyName(e.target.value)} placeholder="Integration name" /><Button onClick={issueKey} disabled={busy === "key"}>{busy === "key" ? <Loader2 className="animate-spin" size={14} /> : "Issue"}</Button></div>
        </Card>
        <Card title="Quick maintenance" icon={Hammer}>
          <div className="grid grid-cols-2 gap-2">
            <Button variant="outline" size="sm" onClick={archiveOldCases} disabled={busy === "arch"}><Archive size={12} className="mr-1" />Archive 180d closed</Button>
            <Button variant="outline" size="sm" onClick={clearReadNotifs} disabled={busy === "clr"}><Trash size={12} className="mr-1" />Clear read notifs</Button>
            <Button variant="outline" size="sm" onClick={pingBot} disabled={busy === "ping"}><Send size={12} className="mr-1" />Ping bot heartbeat</Button>
            <Button variant="outline" size="sm" onClick={flushWebhookFailures} disabled={busy === "wf"}><Trash size={12} className="mr-1" />Flush webhook fails</Button>
            <Button variant="outline" size="sm" onClick={recomputeUptime} disabled={busy === "up"}><RefreshCw size={12} className="mr-1" />Recompute 24h uptime</Button>
            <Button variant="outline" size="sm" onClick={reseedFlag} disabled={busy === "seed"}><Database size={12} className="mr-1" />Seed core flags</Button>
          </div>
        </Card>
      </div>

      <Card title="Recent login attempts" icon={Eye}>
        {recentLogins.length === 0 ? <p className="text-xs text-muted-foreground">No data.</p> : (
          <div className="space-y-1 text-xs font-mono">
            {recentLogins.map((l) => (
              <div key={l.id} className="flex justify-between border-b border-border/30 py-1">
                <span className={l.success ? "text-green-400" : "text-red-400"}>{l.success ? "✓" : "✗"} {l.email}</span>
                <span className="text-muted-foreground">{new Date(l.created_at).toLocaleString()}</span>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card title="Heavy webhook fan-outs (≥5 destinations)" icon={FileJson}>
        {bigOps.length === 0 ? <p className="text-xs text-muted-foreground">No bulk fan-outs recorded.</p> : (
          <div className="space-y-1 text-xs">
            {bigOps.map((b, i) => (
              <div key={i} className="flex justify-between border-b border-border/30 py-1">
                <span className="font-mono">{b.event_type}</span>
                <span className="text-muted-foreground">{b.succeeded}✓ / {b.failed}✗ of {b.destinations}</span>
              </div>
            ))}
          </div>
        )}
      </Card>

      <div className="flex justify-end">
        <Button variant="outline" size="sm" onClick={load}><RefreshCw size={12} className="mr-1" />Refresh</Button>
      </div>
    </div>
  );
};

export default AdminTitanTools;