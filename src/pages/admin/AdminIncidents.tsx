import { useEffect, useState } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import ConfirmDialog from "@/components/ConfirmDialog";
import { useGuardedAction } from "@/hooks/useConfirmSetting";
import { motion, AnimatePresence } from "framer-motion";
import { AlertTriangle, CheckCircle2, Trash2 } from "lucide-react";
import { toast } from "sonner";

const fmtDur = (s: number | null) => {
  if (!s) return "—";
  if (s < 60) return `${s}s`;
  if (s < 3600) return `${Math.round(s / 60)}m`;
  return `${(s / 3600).toFixed(1)}h`;
};

const AdminIncidents = () => {
  const [items, setItems] = useState<any[]>([]);
  const [reason, setReason] = useState("");
  const [confirm, setConfirm] = useState<{ title: string; run: () => void } | null>(null);
  const guard = useGuardedAction();

  const load = () => {
    supabase.from("downtime_incidents").select("*").order("started_at", { ascending: false }).limit(100).then(({ data }) => {
      if (data) setItems(data);
    });
  };

  useEffect(() => {
    load();
    const ch = supabase.channel("admin-incidents-rt")
      .on("postgres_changes", { event: "*", schema: "public", table: "downtime_incidents" }, () => load())
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, []);

  const ask = (title: string, run: () => void) => setConfirm({ title, run });

  const addManual = () => guard("save", async () => {
    await supabase.from("downtime_incidents").insert({ reason: reason || "Manual entry", started_at: new Date().toISOString() });
    setReason(""); toast.success("Incident logged"); load();
  }, (run) => ask("Log a manual incident?", run));

  const resolve = (i: any) => guard("save", async () => {
    const dur = Math.round((Date.now() - new Date(i.started_at).getTime()) / 1000);
    await supabase.from("downtime_incidents").update({ ended_at: new Date().toISOString(), duration_seconds: dur, resolved: true }).eq("id", i.id);
    toast.success("Incident resolved"); load();
  }, (run) => ask("Mark this incident resolved?", run));

  const remove = (id: string) => guard("destructive", async () => {
    await supabase.from("downtime_incidents").delete().eq("id", id);
    toast.success("Incident deleted"); load();
  }, (run) => ask("Delete this incident permanently?", run));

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

      <div className="space-y-2">
        <AnimatePresence>
          {items.map((i) => (
            <motion.div
              key={i.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, x: -20 }}
              layout
              className="glass rounded-lg p-3 flex items-center justify-between"
            >
              <div className="flex items-center gap-3">
                {i.resolved ? <CheckCircle2 className="text-[hsl(var(--neon-green))]" size={16} /> : <AlertTriangle className="text-destructive" size={16} />}
                <div>
                  <p className="text-sm text-foreground font-medium">{i.reason || "—"}</p>
                  <p className="text-xs text-muted-foreground">
                    {new Date(i.started_at).toLocaleString()} {i.ended_at && `→ ${new Date(i.ended_at).toLocaleString()}`} · {fmtDur(i.duration_seconds)}
                  </p>
                </div>
              </div>
              <div className="flex gap-2">
                {!i.resolved && <Button size="sm" variant="outline" onClick={() => resolve(i)}>Resolve</Button>}
                <Button size="sm" variant="ghost" onClick={() => remove(i.id)}><Trash2 size={14} /></Button>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
        {items.length === 0 && <div className="glass rounded-xl p-6 text-center text-sm text-muted-foreground">No incidents recorded.</div>}
      </div>

      <ConfirmDialog
        open={!!confirm}
        onOpenChange={() => setConfirm(null)}
        title={confirm?.title || ""}
        description="Are you sure you want to proceed?"
        onConfirm={() => { confirm?.run(); setConfirm(null); }}
      />
    </AdminLayout>
  );
};

export default AdminIncidents;
