import { useEffect, useState } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import ConfirmDialog from "@/components/ConfirmDialog";
import { useGuardedAction } from "@/hooks/useConfirmSetting";
import { motion, AnimatePresence } from "framer-motion";
import { Trash2, Wrench } from "lucide-react";
import { toast } from "sonner";

const AdminMaintenanceWindows = () => {
  const [items, setItems] = useState<any[]>([]);
  const [form, setForm] = useState({ title: "", description: "", starts_at: "", ends_at: "" });
  const [confirm, setConfirm] = useState<{ title: string; run: () => void } | null>(null);
  const guard = useGuardedAction();

  const load = () => supabase.from("maintenance_windows").select("*").order("starts_at", { ascending: false }).then(({ data }) => data && setItems(data));

  useEffect(() => {
    load();
    const ch = supabase.channel("admin-maint-rt")
      .on("postgres_changes", { event: "*", schema: "public", table: "maintenance_windows" }, () => load())
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, []);

  const ask = (title: string, run: () => void) => setConfirm({ title, run });

  const create = () => guard("save", async () => {
    if (!form.title || !form.starts_at || !form.ends_at) { toast.error("Title, start and end required"); return; }
    await supabase.from("maintenance_windows").insert({ ...form, status: "scheduled" });
    setForm({ title: "", description: "", starts_at: "", ends_at: "" });
    toast.success("Maintenance scheduled"); load();
  }, (run) => ask("Schedule this maintenance window?", run));

  const remove = (id: string) => guard("destructive", async () => {
    await supabase.from("maintenance_windows").delete().eq("id", id);
    toast.success("Removed"); load();
  }, (run) => ask("Delete this maintenance window?", run));

  return (
    <AdminLayout>
      <h1 className="text-2xl font-bold text-foreground mb-6">Scheduled Maintenance</h1>

      <div className="glass rounded-xl p-4 mb-6 space-y-3">
        <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Title" className="bg-muted/50" />
        <Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Description" className="bg-muted/50" />
        <div className="grid grid-cols-2 gap-2">
          <Input type="datetime-local" value={form.starts_at} onChange={(e) => setForm({ ...form, starts_at: e.target.value })} className="bg-muted/50" />
          <Input type="datetime-local" value={form.ends_at} onChange={(e) => setForm({ ...form, ends_at: e.target.value })} className="bg-muted/50" />
        </div>
        <Button onClick={create} size="sm">Schedule</Button>
      </div>

      <div className="space-y-2">
        <AnimatePresence>
          {items.map((m) => (
            <motion.div
              key={m.id}
              initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: -20 }} layout
              className="glass rounded-lg p-3 flex items-center justify-between"
            >
              <div className="flex items-start gap-3">
                <Wrench className="text-[hsl(var(--neon-orange))] mt-0.5" size={16} />
                <div>
                  <p className="text-sm font-medium text-foreground">{m.title}</p>
                  <p className="text-xs text-muted-foreground">{new Date(m.starts_at).toLocaleString()} → {new Date(m.ends_at).toLocaleString()}</p>
                  {m.description && <p className="text-xs text-muted-foreground mt-1">{m.description}</p>}
                </div>
              </div>
              <Button size="sm" variant="ghost" onClick={() => remove(m.id)}><Trash2 size={14} /></Button>
            </motion.div>
          ))}
        </AnimatePresence>
        {items.length === 0 && <div className="glass rounded-xl p-6 text-center text-sm text-muted-foreground">No maintenance scheduled.</div>}
      </div>

      <ConfirmDialog open={!!confirm} onOpenChange={() => setConfirm(null)} title={confirm?.title || ""} description="Confirm action." onConfirm={() => { confirm?.run(); setConfirm(null); }} />
    </AdminLayout>
  );
};

export default AdminMaintenanceWindows;
