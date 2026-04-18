import { useEffect, useState } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { RefreshCw, Activity, Globe, CheckCircle, XCircle } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import ConfirmDialog from "@/components/ConfirmDialog";

const AdminExternalHealth = () => {
  const [url, setUrl] = useState("");
  const [checks, setChecks] = useState<any[]>([]);
  const [autoCheck, setAutoCheck] = useState(true);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const load = () => {
    supabase.from("site_settings").select("value").eq("key", "external_health_url").maybeSingle().then(({ data }) => {
      if (data?.value && typeof data.value === "object" && "url" in data.value) setUrl((data.value as any).url);
    });
    supabase.from("external_health_checks").select("*").order("checked_at", { ascending: false }).limit(50).then(({ data }) => {
      if (data) setChecks(data);
    });
  };

  useEffect(() => {
    load();
    const ch = supabase
      .channel(`ext-health-rt-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "external_health_checks" }, () => load())
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, []);

  useEffect(() => {
    if (!autoCheck) return;
    const i = setInterval(() => { runCheck(); }, 60000);
    return () => clearInterval(i);
  }, [autoCheck, url]);

  const save = async () => {
    await supabase.from("site_settings").upsert({ key: "external_health_url", value: { url } }, { onConflict: "key" });
    toast({ title: "URL saved" });
    setConfirmOpen(false);
  };

  const runCheck = async () => {
    if (!url) return;
    try {
      const { data, error } = await supabase.functions.invoke("external-health-check");
      if (error) toast({ title: "Check failed", description: error.message, variant: "destructive" });
      else toast({ title: `Status: ${(data as any)?.status}`, description: `${(data as any)?.response_time_ms}ms` });
    } catch (e: any) {
      toast({ title: "Network error", description: e.message, variant: "destructive" });
    }
  };

  const successCount = checks.filter(c => c.status === "online").length;
  const successRate = checks.length > 0 ? ((successCount / checks.length) * 100).toFixed(1) : "0";
  const avg = checks.filter(c => c.response_time_ms).reduce((a, c) => a + c.response_time_ms, 0) / Math.max(1, checks.filter(c => c.response_time_ms).length);

  return (
    <AdminLayout>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-foreground">External API Health</h1>
        <Button onClick={runCheck} size="sm"><RefreshCw size={14} /> Check now</Button>
      </div>

      <div className="glass rounded-xl p-6 mb-4 space-y-3">
        <h3 className="text-sm font-semibold text-foreground flex items-center gap-2"><Globe size={14} className="text-primary" /> External endpoint URL</h3>
        <p className="text-xs text-muted-foreground">The URL the bot exposes (e.g. the bot-online edge function). Pings every 60s automatically.</p>
        <div className="flex gap-2">
          <Input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://gjkybznosvnkgvaxyjkx.supabase.co/functions/v1/bot-online?bot_api=..." className="bg-muted/50 font-mono text-xs" />
          <Button onClick={() => setConfirmOpen(true)} size="sm">Save</Button>
        </div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <input type="checkbox" checked={autoCheck} onChange={(e) => setAutoCheck(e.target.checked)} /> Auto-check every 60s
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3 mb-4">
        <div className="glass rounded-xl p-4 text-center"><div className="text-2xl font-black text-primary">{successRate}%</div><div className="text-xs text-muted-foreground">Success rate</div></div>
        <div className="glass rounded-xl p-4 text-center"><div className="text-2xl font-black text-foreground">{Math.round(avg) || 0}<span className="text-sm">ms</span></div><div className="text-xs text-muted-foreground">Avg response</div></div>
        <div className="glass rounded-xl p-4 text-center"><div className="text-2xl font-black text-foreground">{checks.length}</div><div className="text-xs text-muted-foreground">Checks (recent)</div></div>
      </div>

      <div className="glass rounded-xl p-4">
        <h3 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2"><Activity size={14} className="text-primary" /> Recent checks</h3>
        <div className="space-y-1 max-h-96 overflow-y-auto">
          {checks.map(c => (
            <div key={c.id} className="flex items-center justify-between text-xs p-2 rounded-lg bg-muted/30">
              <div className="flex items-center gap-2">
                {c.status === "online" ? <CheckCircle size={12} className="text-[hsl(var(--neon-green))]" /> : <XCircle size={12} className="text-destructive" />}
                <span className="capitalize text-foreground font-medium">{c.status}</span>
                {c.status_code && <span className="text-muted-foreground">[{c.status_code}]</span>}
                {c.response_time_ms !== null && <span className="text-muted-foreground">{c.response_time_ms}ms</span>}
                {c.error_message && <span className="text-destructive truncate max-w-xs">{c.error_message}</span>}
              </div>
              <span className="text-muted-foreground">{new Date(c.checked_at).toLocaleTimeString()}</span>
            </div>
          ))}
          {checks.length === 0 && <p className="text-xs text-muted-foreground text-center py-6">No checks yet — click "Check now" or save a URL.</p>}
        </div>
      </div>

      <ConfirmDialog open={confirmOpen} onOpenChange={setConfirmOpen} title="Save external URL?" onConfirm={save} />
    </AdminLayout>
  );
};

export default AdminExternalHealth;
