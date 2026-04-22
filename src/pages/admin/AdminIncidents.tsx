import { useEffect, useState } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import ConfirmDialog from "@/components/ConfirmDialog";
import { useGuardedAction } from "@/hooks/useConfirmSetting";
import { motion, AnimatePresence } from "framer-motion";
import { AlertTriangle, CheckCircle2, Save, Send, Trash2, Link as LinkIcon } from "lucide-react";
import { toast } from "sonner";
import { sendCaseWebhook } from "@/lib/caseWebhook";

const fmtDur = (s: number | null) => {
  if (!s) return "—";
  if (s < 60) return `${s}s`;
  if (s < 3600) return `${Math.round(s / 60)}m`;
  return `${(s / 3600).toFixed(1)}h`;
};

const makeCaseCode = () => `INC-${new Date().toISOString().replace(/\D/g, "").slice(0, 14)}-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;

const AdminIncidents = () => {
  const [items, setItems] = useState<any[]>([]);
  const [reason, setReason] = useState("");
  const [confirm, setConfirm] = useState<{ title: string; run: () => void } | null>(null);
  const guard = useGuardedAction();

  const load = async () => {
    const [incidents, cases] = await Promise.all([
      supabase.from("downtime_incidents").select("*").order("started_at", { ascending: false }).limit(100),
      supabase.from("event_cases" as any).select("*").order("created_at", { ascending: false }).limit(200),
    ]);
    const caseMap = new Map((cases.data || []).map((c: any) => [c.id, c]));
    setItems((incidents.data || []).map((i: any) => ({ ...i, case: i.case_id ? caseMap.get(i.case_id) : null })));
  };

  useEffect(() => {
    load();
    const ch = supabase.channel("admin-incidents-rt")
      .on("postgres_changes", { event: "*", schema: "public", table: "downtime_incidents" }, load)
      .on("postgres_changes", { event: "*", schema: "public", table: "event_cases" }, load)
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, []);

  const ask = (title: string, run: () => void) => setConfirm({ title, run });

  const addManual = () => guard("save", async () => {
    const caseRow: any = await supabase.from("event_cases" as any).insert({
      case_code: makeCaseCode(),
      source_type: "manual_incident",
      title: reason || "Manual incident",
      summary: reason || "Manual incident",
      webhook_title: "🔴 Manual Incident",
      webhook_description: reason || "Manual incident",
    } as any).select("*").single();

    await supabase.from("downtime_incidents").insert({ reason: reason || "Manual entry", started_at: new Date().toISOString(), case_id: caseRow.data?.id } as any);
    if (caseRow.data?.id) {
      const r = await sendCaseWebhook(caseRow.data.id);
      if (r?.sent) toast.success(`Webhook sent (${r.sent}/${r.total})`);
    }
    setReason("");
    toast.success("Incident logged");
    load();
  }, (run) => ask("Log a manual incident?", run));

  const saveCase = async (item: any) => {
    if (!item.case) return;
    await supabase.from("event_cases" as any).update({
      title: item.case.title,
      summary: item.case.summary,
      public_details: item.case.public_details,
      internal_notes: item.case.internal_notes,
      webhook_title: item.case.webhook_title,
      webhook_description: item.case.webhook_description,
    } as any).eq("id", item.case.id);
    toast.success("Case details saved");
    load();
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
    if (i.case?.id) await supabase.from("event_cases" as any).update({ status: "resolved" } as any).eq("id", i.case.id);
    toast.success("Incident resolved");
    load();
  }, (run) => ask("Mark this incident resolved?", run));

  const remove = (i: any) => guard("destructive", async () => {
    await supabase.from("downtime_incidents").delete().eq("id", i.id);
    if (i.case?.id) await supabase.from("event_cases" as any).delete().eq("id", i.case.id);
    toast.success("Incident deleted");
    load();
  }, (run) => ask("Delete this incident permanently?", run));

  const updateItemCase = (id: string, patch: Record<string, any>) => setItems((prev) => prev.map((item) => item.id === id ? { ...item, case: { ...(item.case || {}), ...patch } } : item));
  const totalDown = items.reduce((a, i) => a + (i.duration_seconds || 0), 0);

  return (
    <AdminLayout>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Downtime Incidents</h1>
          <p className="text-sm text-muted-foreground">Total downtime tracked: {fmtDur(totalDown)}</p>
        </div>
      </div>

      <div className="glass rounded-xl p-4 mb-6 flex gap-2">
        <Input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Reason for manual incident" className="bg-muted/50" />
        <Button onClick={addManual} size="sm">Log incident</Button>
      </div>

      <div className="space-y-3">
        <AnimatePresence>
          {items.map((i) => (
            <motion.div key={i.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: -20 }} layout className="glass rounded-lg p-4 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  {i.resolved ? <CheckCircle2 className="text-[hsl(var(--neon-green))]" size={16} /> : <AlertTriangle className="text-destructive" size={16} />}
                  <div>
                    <p className="text-sm text-foreground font-medium">{i.reason || "—"}</p>
                    <p className="text-xs text-muted-foreground">{new Date(i.started_at).toLocaleString()} {i.ended_at && `→ ${new Date(i.ended_at).toLocaleString()}`} · {fmtDur(i.duration_seconds)}</p>
                    {i.case?.case_code && <p className="text-xs text-primary font-mono mt-1">Case ID: {i.case.case_code}</p>}
                  </div>
                </div>
                <div className="flex gap-2">
                  {!i.resolved && <Button size="sm" variant="outline" onClick={() => resolve(i)}>Resolve</Button>}
                  <Button size="sm" variant="outline" onClick={() => saveCase(i)}><Save size={14} /></Button>
                  {i.case && <Button size="sm" variant="outline" onClick={() => saveAndResend(i)} title="Save & resend Discord webhook"><Send size={14} /></Button>}
                  {i.case?.case_code && <Button size="sm" variant="outline" onClick={() => { navigator.clipboard.writeText(`${window.location.origin}/case/${i.case.case_code}`); toast.success("Public link copied"); }} title="Copy public case link"><LinkIcon size={14} /></Button>}
                  <Button size="sm" variant="ghost" onClick={() => remove(i)}><Trash2 size={14} /></Button>
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-3">
                <Input value={i.case?.title || ""} onChange={(e) => updateItemCase(i.id, { title: e.target.value })} placeholder="Case title" className="bg-muted/50" />
                <Input value={i.case?.summary || ""} onChange={(e) => updateItemCase(i.id, { summary: e.target.value })} placeholder="Case summary" className="bg-muted/50" />
                <Input value={i.case?.webhook_title || ""} onChange={(e) => updateItemCase(i.id, { webhook_title: e.target.value })} placeholder="Webhook title" className="bg-muted/50" />
                <Input value={i.case?.webhook_description || ""} onChange={(e) => updateItemCase(i.id, { webhook_description: e.target.value })} placeholder="Webhook description" className="bg-muted/50" />
                <Textarea value={i.case?.public_details || ""} onChange={(e) => updateItemCase(i.id, { public_details: e.target.value })} placeholder="Public explanation shown for this case" className="bg-muted/50 md:col-span-2" />
                <Textarea value={i.case?.internal_notes || ""} onChange={(e) => updateItemCase(i.id, { internal_notes: e.target.value })} placeholder="Internal admin notes" className="bg-muted/50 md:col-span-2" />
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
        {items.length === 0 && <div className="glass rounded-xl p-6 text-center text-sm text-muted-foreground">No incidents recorded.</div>}
      </div>

      <ConfirmDialog open={!!confirm} onOpenChange={() => setConfirm(null)} title={confirm?.title || ""} description="Are you sure you want to proceed?" onConfirm={() => { confirm?.run(); setConfirm(null); }} />
    </AdminLayout>
  );
};

export default AdminIncidents;
