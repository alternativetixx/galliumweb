import { useEffect, useState } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import ConfirmDialog from "@/components/ConfirmDialog";
import { useGuardedAction } from "@/hooks/useConfirmSetting";
import { motion, AnimatePresence } from "framer-motion";
import { Trash2, Mail } from "lucide-react";
import { toast } from "sonner";

const AdminSubscribers = () => {
  const [items, setItems] = useState<any[]>([]);
  const [confirm, setConfirm] = useState<{ title: string; run: () => void } | null>(null);
  const guard = useGuardedAction();

  const load = () => supabase.from("status_subscribers").select("*").order("created_at", { ascending: false }).then(({ data }) => data && setItems(data));

  useEffect(() => { load(); }, []);

  const remove = (id: string) => guard("destructive", async () => {
    await supabase.from("status_subscribers").delete().eq("id", id);
    toast.success("Removed"); load();
  }, (run) => setConfirm({ title: "Remove subscriber?", run }));

  const exportCsv = () => {
    const csv = "email,verified,created_at\n" + items.map((s) => `${s.email},${s.verified},${s.created_at}`).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = "subscribers.csv"; a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AdminLayout>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-foreground">Status Subscribers ({items.length})</h1>
        <Button onClick={exportCsv} size="sm" variant="outline">Export CSV</Button>
      </div>

      <div className="space-y-2">
        <AnimatePresence>
          {items.map((s) => (
            <motion.div key={s.id}
              initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: -20 }} layout
              className="glass rounded-lg p-3 flex items-center justify-between"
            >
              <div className="flex items-center gap-3">
                <Mail size={14} className="text-primary" />
                <span className="text-sm text-foreground">{s.email}</span>
                <span className="text-xs text-muted-foreground">{new Date(s.created_at).toLocaleString()}</span>
              </div>
              <Button size="sm" variant="ghost" onClick={() => remove(s.id)}><Trash2 size={14} /></Button>
            </motion.div>
          ))}
        </AnimatePresence>
        {items.length === 0 && <div className="glass rounded-xl p-6 text-center text-sm text-muted-foreground">No subscribers yet.</div>}
      </div>

      <ConfirmDialog open={!!confirm} onOpenChange={() => setConfirm(null)} title={confirm?.title || ""} description="Confirm action." onConfirm={() => { confirm?.run(); setConfirm(null); }} />
    </AdminLayout>
  );
};

export default AdminSubscribers;
