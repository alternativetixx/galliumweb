import { useEffect, useMemo, useState } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Link } from "react-router-dom";
import ConfirmDialog from "@/components/ConfirmDialog";
import { useGuardedAction } from "@/hooks/useConfirmSetting";
import { motion, AnimatePresence } from "framer-motion";
import { AlertTriangle, CheckCircle2, Save, Send, Trash2, Link as LinkIcon, FileText, Hash, ExternalLink, Plus } from "lucide-react";
import { toast } from "sonner";
import { sendCaseWebhook } from "@/lib/caseWebhook";

const fmtDur = (s: number | null) => {
  if (!s) return "—";
  if (s < 60) return `${s}s`;
  if (s < 3600) return `${Math.round(s / 60)}m`;
  return `${(s / 3600).toFixed(1)}h`;
};
const makeCaseCode = () => `INC-${new Date().toISOString().replace(/\D/g, "").slice(0, 14)}-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;
const sevColor = (s?: string | null) => s === "critical" ? "destructive" : s === "warning" ? "secondary" : "outline";

type View = "all" | "incidents" | "errors" | "open" | "resolved";
type Kind = "downtime" | "feature" | "command" | "performance" | "other";

const KINDS: { value: Kind; label: string; emoji: string }[] = [
  { value: "downtime", label: "Downtime", emoji: "🔴" },
  { value: "command", label: "Command broken", emoji: "⚙️" },
  { value: "feature", label: "Feature degraded", emoji: "⚠️" },
  { value: "performance", label: "Performance", emoji: "🐢" },
  { value: "other", label: "Other", emoji: "📌" },
];

const AdminIncidentsErrors = () => {
  const [incidents, setIncidents] = useState<any[]>([]);
  const [errors, setErrors] = useState<any[]>([]);
  const [view, setView] = useState<View>("open");
  const [title, setTitle] = useState("");
  const [reason, setReason] = useState("");
  const [kind, setKind] = useState<Kind>("command");
  const [confirm, setConfirm] = useState<{ title: string; run: () => void } | null>(null);
  const guard = useGuardedAction();

  const load = async () => {
    const [inc, cases, err] = await Promise.all([
      supabase.from("downtime_incidents").select("*").order("started_at", { ascending: false }).limit(100),
      supabase.from("event_cases").select("*").order("created_at", { ascending: false }).limit(300),
      supabase.from("error_logs").select("*, event_cases(case_code,title,status)").order("created_at", { ascending: false }).limit(200),
    ]);
    const caseMap = new Map((cases.data || []).map((c: any) => [c.id, c]));
    setIncidents((inc.data || []).map((i: any) => ({ ...i, case: i.case_id ? caseMap.get(i.case_id) : null })));
    setErrors(err.data || []);
  };

  useEffect(() => {
    load();
    const ch = supabase.channel("admin-incerr-rt")
      .on("postgres_changes", { event: "*", schema: "public", table: "downtime_incidents" }, load)
      .on("postgres_changes", { event: "*", schema: "public", table: "event_cases" }, load)
      .on("postgres_changes", { event: "*", schema: "public", table: "error_logs" }, load)
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, []);

  const ask = (t: string, run: () => void) => setConfirm({ title: t, run });

  const addManual = () => guard("save", async () => {
    const t = title.trim();
    if (!t) { toast.error("Please enter an incident title"); return; }
    const meta = KINDS.find(k => k.value === kind)!;
    const caseRow: any = await supabase.from("event_cases").insert({
      case_code: makeCaseCode(),
      source_type: kind === "downtime" ? "manual_downtime" : "manual_incident",
      title: t,
      summary: reason || t,
      webhook_title: `${meta.emoji} ${t}`,
      webhook_description: reason || t,
    } as any).select("*").single();

    await supabase.from("downtime_incidents").insert({
      reason: reason || t,
      started_at: new Date().toISOString(),
      case_id: caseRow.data?.id,
    } as any);

    if (caseRow.data?.id) {
      const r = await sendCaseWebhook(caseRow.data.id);
      if (r?.sent) toast.success(`Webhook sent (${r.sent}/${r.total})`);
    }
    setTitle(""); setReason("");
    toast.success("Incident logged");
    load();
  }, (run) => ask("Log this incident?", run));

  const saveCase = async (item: any) => {
    if (!item.case) return;
    await supabase.from("event_cases").update({
      title: item.case.title, summary: item.case.summary,
      public_details: item.case.public_details, internal_notes: item.case.internal_notes,
      webhook_title: item.case.webhook_title, webhook_description: item.case.webhook_description,
    } as any).eq("id", item.case.id);
    toast.success("Case saved"); load();
  };

  const saveAndResend = async (item: any) => {
    if (!item.case) return;
    await saveCase(item);
    try {
      const { data, error } = await supabase.functions.invoke("resend-webhook", { body: { case_id: item.case.id } });
      if (error) throw error;
      toast.success(`Webhook resent (${data?.sent || 0}/${data?.total || 0})`);
    } catch (e: any) { toast.error(e.message || "Resend failed"); }
  };

  const resolve = (i: any) => guard("save", async () => {
    const dur = Math.round((Date.now() - new Date(i.started_at).getTime()) / 1000);
    await supabase.from("downtime_incidents").update({ ended_at: new Date().toISOString(), duration_seconds: dur, resolved: true } as any).eq("id", i.id);
    if (i.case?.id) await supabase.from("event_cases").update({ status: "resolved" } as any).eq("id", i.case.id);
    toast.success("Resolved"); load();
  }, (run) => ask("Mark resolved?", run));

  const removeInc = (i: any) => guard("destructive", async () => {
    await supabase.from("downtime_incidents").delete().eq("id", i.id);
    if (i.case?.id) await supabase.from("event_cases").delete().eq("id", i.case.id);
    toast.success("Deleted"); load();
  }, (run) => ask("Delete incident permanently?", run));

  const resolveErr = async (id: string, caseId?: string | null) => {
    await supabase.from("error_logs").update({ resolved: true } as any).eq("id", id);
    if (caseId) await supabase.from("event_cases").update({ status: "resolved" } as any).eq("id", caseId);
    toast.success("Error resolved"); load();
  };
  const removeErr = async (id: string) => { await supabase.from("error_logs").delete().eq("id", id); toast.success("Deleted"); load(); };

  const updateItemCase = (id: string, patch: Record<string, any>) =>
    setIncidents((prev) => prev.map((item) => item.id === id ? { ...item, case: { ...(item.case || {}), ...patch } } : item));

  const filteredIncidents = useMemo(() => incidents.filter(i => {
    if (view === "errors") return false;
    if (view === "open") return !i.resolved;
    if (view === "resolved") return i.resolved;
    return true;
  }), [incidents, view]);
  const filteredErrors = useMemo(() => errors.filter(e => {
    if (view === "incidents") return false;
    if (view === "open") return !e.resolved;
    if (view === "resolved") return e.resolved;
    return true;
  }), [errors, view]);

  const openIncCount = incidents.filter(i => !i.resolved).length;
  const openErrCount = errors.filter(e => !e.resolved).length;

  return (
    <AdminLayout>
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Incidents &amp; Errors</h1>
          <p className="text-sm text-muted-foreground">
            {openIncCount} open incident{openIncCount === 1 ? "" : "s"} · {openErrCount} open error{openErrCount === 1 ? "" : "s"}
          </p>
        </div>
        <div className="flex gap-1 flex-wrap">
          {(["open", "all", "incidents", "errors", "resolved"] as View[]).map(v => (
            <Button key={v} size="sm" variant={view === v ? "default" : "outline"} onClick={() => setView(v)} className="capitalize">{v}</Button>
          ))}
        </div>
      </div>

      <div className="glass rounded-xl p-4 mb-6 grid md:grid-cols-[180px_1fr_1fr_auto] gap-2">
        <Select value={kind} onValueChange={(v) => setKind(v as Kind)}>
          <SelectTrigger className="bg-muted/50"><SelectValue /></SelectTrigger>
          <SelectContent>
            {KINDS.map(k => <SelectItem key={k.value} value={k.value}>{k.emoji} {k.label}</SelectItem>)}
          </SelectContent>
        </Select>
        <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Incident title (e.g. /play command failing)" className="bg-muted/50" />
        <Input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Details / reason (optional)" className="bg-muted/50" />
        <Button onClick={addManual} size="sm"><Plus size={14} /> Log</Button>
      </div>

      {view !== "errors" && (
        <>
          <h2 className="text-sm font-bold text-muted-foreground uppercase tracking-wider mb-2 flex items-center gap-2"><AlertTriangle size={14} /> Incidents</h2>
          <div className="space-y-3 mb-8">
            <AnimatePresence>
              {filteredIncidents.map((i) => {
                const src = i.case?.source_type;
                const isDowntime = src === "bot_offline" || src === "watchdog_offline" || src === "manual_downtime";
                return (
                  <motion.div key={i.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: -20 }} layout className="glass rounded-lg p-4 space-y-3">
                    <div className="flex items-start justify-between gap-3 flex-wrap">
                      <div className="flex items-center gap-3 min-w-0">
                        {i.resolved ? <CheckCircle2 className="text-[hsl(var(--neon-green))] shrink-0" size={16} /> : <AlertTriangle className="text-destructive shrink-0" size={16} />}
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="text-sm text-foreground font-medium truncate">{i.case?.title || i.reason || "—"}</p>
                            <Badge variant={isDowntime ? "destructive" : "outline"} className="text-[10px]">{isDowntime ? "downtime" : (src || "manual").replace(/_/g, " ")}</Badge>
                          </div>
                          <p className="text-xs text-muted-foreground">{new Date(i.started_at).toLocaleString()} {i.ended_at && `→ ${new Date(i.ended_at).toLocaleString()}`} · {fmtDur(i.duration_seconds)}</p>
                          {i.case?.case_code && <p className="text-xs text-primary font-mono mt-1">Case: {i.case.case_code}</p>}
                        </div>
                      </div>
                      <div className="flex gap-2">
                        {!i.resolved && <Button size="sm" variant="outline" onClick={() => resolve(i)}>Resolve</Button>}
                        <Button size="sm" variant="outline" onClick={() => saveCase(i)}><Save size={14} /></Button>
                        {i.case && <Button size="sm" variant="outline" onClick={() => saveAndResend(i)} title="Save & resend webhook"><Send size={14} /></Button>}
                        {i.case?.case_code && <Button size="sm" variant="outline" onClick={() => { navigator.clipboard.writeText(`${window.location.origin}/case/${i.case.case_code}`); toast.success("Link copied"); }}><LinkIcon size={14} /></Button>}
                        <Button size="sm" variant="ghost" onClick={() => removeInc(i)}><Trash2 size={14} /></Button>
                      </div>
                    </div>
                    {i.case && (
                      <div className="grid md:grid-cols-2 gap-2">
                        <Input value={i.case?.title || ""} onChange={(e) => updateItemCase(i.id, { title: e.target.value })} placeholder="Case title" className="bg-muted/50" />
                        <Input value={i.case?.summary || ""} onChange={(e) => updateItemCase(i.id, { summary: e.target.value })} placeholder="Case summary" className="bg-muted/50" />
                        <Input value={i.case?.webhook_title || ""} onChange={(e) => updateItemCase(i.id, { webhook_title: e.target.value })} placeholder="Webhook title" className="bg-muted/50" />
                        <Input value={i.case?.webhook_description || ""} onChange={(e) => updateItemCase(i.id, { webhook_description: e.target.value })} placeholder="Webhook description" className="bg-muted/50" />
                        <Textarea value={i.case?.public_details || ""} onChange={(e) => updateItemCase(i.id, { public_details: e.target.value })} placeholder="Public explanation" className="bg-muted/50 md:col-span-2" />
                        <Textarea value={i.case?.internal_notes || ""} onChange={(e) => updateItemCase(i.id, { internal_notes: e.target.value })} placeholder="Internal admin notes" className="bg-muted/50 md:col-span-2" />
                      </div>
                    )}
                  </motion.div>
                );
              })}
            </AnimatePresence>
            {filteredIncidents.length === 0 && <div className="glass rounded-xl p-6 text-center text-sm text-muted-foreground">No incidents.</div>}
          </div>
        </>
      )}

      {view !== "incidents" && (
        <>
          <h2 className="text-sm font-bold text-muted-foreground uppercase tracking-wider mb-2 flex items-center gap-2"><FileText size={14} /> Errors</h2>
          <div className="space-y-2">
            {filteredErrors.map((l) => (
              <div key={l.id} className="glass rounded-lg p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <Badge variant={sevColor(l.severity)} className="text-[10px] capitalize">{l.severity || "error"}</Badge>
                      <Badge variant="outline" className="text-[10px]">{l.source || "unknown"}</Badge>
                      {l.resolved && <Badge variant="default" className="text-[10px]"><CheckCircle2 size={10} className="mr-1" /> Resolved</Badge>}
                      {l.event_cases?.case_code && <Link to={`/case/${l.event_cases.case_code}`} target="_blank" className="text-[10px] font-mono text-primary inline-flex items-center gap-1"><Hash size={10} />{l.event_cases.case_code}</Link>}
                    </div>
                    <p className="text-sm text-foreground break-words">{l.error_message}</p>
                    {l.error_stack && <pre className="text-[10px] text-muted-foreground mt-2 overflow-auto max-h-32 bg-muted/30 rounded p-2">{l.error_stack}</pre>}
                    <p className="text-xs text-muted-foreground mt-2">{new Date(l.created_at).toLocaleString()}</p>
                  </div>
                  <div className="flex flex-col gap-1">
                    {!l.resolved && <Button size="sm" variant="outline" onClick={() => resolveErr(l.id, l.case_id)}><CheckCircle2 size={12} /></Button>}
                    {l.event_cases?.case_code && <Button size="sm" variant="outline" asChild><Link to={`/case/${l.event_cases.case_code}`} target="_blank"><ExternalLink size={12} /></Link></Button>}
                    <Button size="sm" variant="ghost" onClick={() => removeErr(l.id)} className="text-destructive"><Trash2 size={12} /></Button>
                  </div>
                </div>
              </div>
            ))}
            {filteredErrors.length === 0 && <div className="glass rounded-xl p-6 text-center text-sm text-muted-foreground">No errors.</div>}
          </div>
        </>
      )}

      <ConfirmDialog open={!!confirm} onOpenChange={() => setConfirm(null)} title={confirm?.title || ""} description="Are you sure?" onConfirm={() => { confirm?.run(); setConfirm(null); }} />
    </AdminLayout>
  );
};

export default AdminIncidentsErrors;