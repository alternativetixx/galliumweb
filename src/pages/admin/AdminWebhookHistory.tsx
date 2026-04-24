import { useEffect, useMemo, useState } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { History, RefreshCcw, CheckCircle2, XCircle, Clock, Download, ChevronDown } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";

const eventMeta: Record<string, { label: string; cls: string }> = {
  bot_status_change: { label: "Status",             cls: "bg-[hsl(var(--neon-green))]/15 text-[hsl(var(--neon-green))]" },
  error_logged:      { label: "Errors / Incidents", cls: "bg-destructive/15 text-destructive" },
  daily_report:      { label: "Reports",            cls: "bg-secondary/20 text-secondary" },
  new_command:       { label: "Changelog",          cls: "bg-primary/15 text-primary" },
};
const ALL_EVENTS = Object.keys(eventMeta);

const AdminWebhookHistory = () => {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [eventFilter, setEventFilter] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<"all" | "success" | "failed" | "skipped">("all");
  const [autoRefresh, setAutoRefresh] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    const { data } = await supabase
      .from("webhook_send_log" as any)
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100);
    setItems((data as any[]) || []);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);
  useEffect(() => {
    if (!autoRefresh) return;
    const t = setInterval(load, 30000);
    return () => clearInterval(t);
  }, [autoRefresh]);

  const filtered = useMemo(() => items.filter((i) => {
    if (eventFilter && i.event_type !== eventFilter) return false;
    if (statusFilter === "success" && !(i.failed === 0 && i.destinations > 0)) return false;
    if (statusFilter === "failed"  && !(i.failed > 0)) return false;
    if (statusFilter === "skipped" && !(i.destinations === 0)) return false;
    return true;
  }), [items, eventFilter, statusFilter]);

  const successRate = filtered.length === 0 ? 100 :
    Math.round((filtered.reduce((a, i) => a + (i.succeeded || 0), 0) / Math.max(1, filtered.reduce((a, i) => a + (i.destinations || 0), 0))) * 100);

  // Trend over last 20 entries (oldest→newest, displayed L→R)
  const trend = useMemo(() => {
    const slice = [...filtered].slice(0, 20).reverse();
    return slice.map((i) => i.destinations === 0 ? 50 : Math.round(((i.succeeded || 0) / Math.max(1, i.destinations)) * 100));
  }, [filtered]);

  const exportCsv = () => {
    const rows = [["created_at", "event_type", "embed_title", "destinations", "succeeded", "failed", "note"]];
    for (const i of filtered) {
      rows.push([
        i.created_at, i.event_type, (i.embed_title || "").replaceAll('"', '""'),
        String(i.destinations || 0), String(i.succeeded || 0), String(i.failed || 0),
        (i.details?.note || "").toString().replaceAll('"', '""'),
      ]);
    }
    const csv = rows.map((r) => r.map((c) => `"${c}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = `webhook-history-${Date.now()}.csv`; a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AdminLayout>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
          <History size={22} className="text-primary" /> Webhook send history
        </h1>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Switch checked={autoRefresh} onCheckedChange={setAutoRefresh} />
            <Label className="text-xs">Auto 30s</Label>
          </div>
          <Button onClick={exportCsv} size="sm" variant="outline" disabled={!filtered.length}><Download size={14} className="mr-1" /> CSV</Button>
          <Button onClick={load} size="sm" variant="outline"><RefreshCcw size={14} className="mr-1" /> Refresh</Button>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6 max-w-3xl">
        <div className="glass rounded-lg p-4">
          <div className="text-xs text-muted-foreground">Showing</div>
          <div className="text-2xl font-bold text-foreground">{filtered.length}<span className="text-xs text-muted-foreground font-normal">/{items.length}</span></div>
        </div>
        <div className="glass rounded-lg p-4">
          <div className="text-xs text-muted-foreground">Success rate</div>
          <div className="text-2xl font-bold text-[hsl(var(--neon-green))]">{successRate}%</div>
        </div>
        <div className="glass rounded-lg p-4">
          <div className="text-xs text-muted-foreground">Failures</div>
          <div className="text-2xl font-bold text-destructive">{filtered.reduce((a, i) => a + (i.failed || 0), 0)}</div>
        </div>
        <div className="glass rounded-lg p-4">
          <div className="text-xs text-muted-foreground mb-1">Trend</div>
          <svg viewBox="0 0 100 24" className="w-full h-6">
            <polyline fill="none" stroke="hsl(var(--primary))" strokeWidth="1.5"
              points={trend.map((v, i) => `${(i / Math.max(1, trend.length - 1)) * 100},${24 - (v / 100) * 22}`).join(" ")} />
          </svg>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 mb-3">
        <select value={eventFilter} onChange={(e) => setEventFilter(e.target.value)}
          className="bg-muted/50 border border-border rounded-md px-2 py-1 text-xs">
          <option value="">All events</option>
          {ALL_EVENTS.map((k) => <option key={k} value={k}>{eventMeta[k].label}</option>)}
        </select>
        <div className="flex rounded-md border border-border overflow-hidden text-xs">
          {(["all","success","failed","skipped"] as const).map((s) => (
            <button key={s} onClick={() => setStatusFilter(s)}
              className={`px-3 py-1 capitalize ${statusFilter === s ? "bg-primary/15 text-primary" : "text-muted-foreground hover:text-foreground"}`}>
              {s}
            </button>
          ))}
        </div>
      </div>

      {loading && (
        <div className="space-y-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="glass rounded-lg p-3 h-12 animate-pulse opacity-60" />
          ))}
        </div>
      )}

      <div className="space-y-2">
        <AnimatePresence>
          {filtered.map((i) => {
            const meta = eventMeta[i.event_type] || { label: i.event_type, cls: "bg-muted/50 text-muted-foreground" };
            const isOpen = openId === i.id;
            const note = i.details?.note;
            return (
              <motion.div key={i.id} layout
                initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
                className="glass rounded-lg overflow-hidden"
              >
                <button onClick={() => setOpenId(isOpen ? null : i.id)}
                  className="w-full p-3 flex items-center justify-between gap-3 text-left hover:bg-muted/10 transition-colors">
                  <div className="flex items-center gap-3 min-w-0">
                    {i.destinations === 0
                      ? <Clock size={14} className="text-muted-foreground shrink-0" />
                      : i.failed === 0 ? <CheckCircle2 size={14} className="text-[hsl(var(--neon-green))] shrink-0" />
                      : i.succeeded > 0 ? <Clock size={14} className="text-[hsl(var(--neon-orange))] shrink-0" />
                      : <XCircle size={14} className="text-destructive shrink-0" />}
                    <div className="min-w-0">
                      <div className="text-sm text-foreground truncate flex items-center gap-2">
                        <span className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${meta.cls}`}>{meta.label}</span>
                        <span className="truncate">{i.embed_title || "(no title)"}</span>
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {new Date(i.created_at).toLocaleString()}
                        {note && <span className="ml-2 text-[hsl(var(--neon-orange))]">· {note}</span>}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-xs text-muted-foreground">{i.succeeded}/{i.destinations} sent</span>
                    <ChevronDown size={14} className={`text-muted-foreground transition-transform ${isOpen ? "rotate-180" : ""}`} />
                  </div>
                </button>
                {isOpen && (
                  <div className="border-t border-border/30 px-4 py-3 bg-muted/10 text-xs text-muted-foreground space-y-1">
                    <div><span className="text-foreground/70">Event:</span> <code>{i.event_type}</code></div>
                    <div><span className="text-foreground/70">Destinations:</span> {i.destinations} · succeeded {i.succeeded} · failed {i.failed}</div>
                    {i.details && Object.keys(i.details).length > 0 && (
                      <pre className="mt-2 bg-background/40 rounded p-2 overflow-auto text-[11px]">{JSON.stringify(i.details, null, 2)}</pre>
                    )}
                  </div>
                )}
              </motion.div>
            );
          })}
        </AnimatePresence>
        {!loading && filtered.length === 0 && (
          <div className="glass rounded-xl p-8 text-center text-sm text-muted-foreground">
            <History size={28} className="mx-auto mb-2 opacity-40" />
            {items.length === 0 ? "No webhook sends recorded yet." : "No entries match the current filters."}
          </div>
        )}
      </div>
    </AdminLayout>
  );
};

export default AdminWebhookHistory;