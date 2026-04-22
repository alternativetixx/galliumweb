import { useState } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Trash2, Loader2 } from "lucide-react";

const AdminRetention = () => {
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<Record<string, number> | null>(null);

  const run = async () => {
    setRunning(true);
    try {
      const { data, error } = await supabase.functions.invoke("retention-cleanup", { body: {} });
      if (error) throw error;
      setResult(data?.deleted || {});
      toast.success("Retention cleanup complete");
    } catch (e: any) {
      toast.error(e.message || "Cleanup failed");
    } finally { setRunning(false); }
  };

  const policy = [
    ["Uptime records", "30 days"],
    ["External health checks", "30 days"],
    ["Page views", "180 days"],
    ["Resolved error logs", "60 days"],
    ["Login history", "90 days"],
    ["Expired admin sessions", "Immediately"],
  ];

  return (
    <AdminLayout>
      <h1 className="text-2xl font-bold text-foreground mb-2">Data Retention</h1>
      <p className="text-sm text-muted-foreground mb-6">Removes old logs to keep the database lean. Safe to run anytime.</p>

      <div className="glass rounded-xl p-6 max-w-2xl">
        <h2 className="text-sm font-semibold text-foreground mb-3">Retention policy</h2>
        <ul className="text-sm text-muted-foreground space-y-1 mb-4">
          {policy.map(([k, v]) => <li key={k} className="flex justify-between border-b border-border/20 py-1"><span>{k}</span><span className="text-foreground font-mono text-xs">{v}</span></li>)}
        </ul>
        <Button onClick={run} disabled={running}>
          {running ? <Loader2 className="mr-2 animate-spin" size={14} /> : <Trash2 className="mr-2" size={14} />}
          Run cleanup now
        </Button>

        {result && (
          <div className="mt-6 pt-4 border-t border-border/30">
            <h3 className="text-xs uppercase text-muted-foreground mb-2">Last run deleted</h3>
            <ul className="text-sm space-y-1">
              {Object.entries(result).map(([k, v]) => <li key={k} className="flex justify-between"><span className="text-muted-foreground">{k}</span><span className="text-primary font-mono">{v}</span></li>)}
            </ul>
          </div>
        )}
      </div>
    </AdminLayout>
  );
};

export default AdminRetention;