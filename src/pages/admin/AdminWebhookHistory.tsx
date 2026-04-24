import { useEffect, useState } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { History, RefreshCcw, CheckCircle2, XCircle, Clock } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

const eventLabel: Record<string, string> = {
  bot_status_change: "Status",
  error_logged: "Errors / Incidents",
  daily_report: "Reports",
  new_command: "Changelog",
};

const AdminWebhookHistory = () => {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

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

  const successRate = items.length === 0 ? 100 :
    Math.round((items.reduce((a, i) => a + (i.succeeded || 0), 0) / Math.max(1, items.reduce((a, i) => a + (i.destinations || 0), 0))) * 100);

  return (
    <AdminLayout>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
          <History size={22} className="text-primary" /> Webhook send history
        </h1>
        <Button onClick={load} size="sm" variant="outline"><RefreshCcw size={14} className="mr-1" /> Refresh</Button>
      </div>

      <div className="grid grid-cols-3 gap-3 mb-6 max-w-2xl">
        <div className="glass rounded-lg p-4">
          <div className="text-xs text-muted-foreground">Last 100 sends</div>
          <div className="text-2xl font-bold text-foreground">{items.length}</div>
        </div>
        <div className="glass rounded-lg p-4">
          <div className="text-xs text-muted-foreground">Success rate</div>
          <div className="text-2xl font-bold text-[hsl(var(--neon-green))]">{successRate}%</div>
        </div>
        <div className="glass rounded-lg p-4">
          <div className="text-xs text-muted-foreground">Failures</div>
          <div className="text-2xl font-bold text-destructive">{items.reduce((a, i) => a + (i.failed || 0), 0)}</div>
        </div>
      </div>

      {loading && <div className="glass rounded-xl p-6 text-sm text-muted-foreground">Loading…</div>}

      <div className="space-y-2">
        <AnimatePresence>
          {items.map((i) => (
            <motion.div key={i.id} layout
              initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
              className="glass rounded-lg p-3 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                {i.failed === 0 ? <CheckCircle2 size={14} className="text-[hsl(var(--neon-green))] shrink-0" /> :
                  i.succeeded > 0 ? <Clock size={14} className="text-[hsl(var(--neon-orange))] shrink-0" /> :
                  <XCircle size={14} className="text-destructive shrink-0" />}
                <div className="min-w-0">
                  <div className="text-sm text-foreground truncate">{i.embed_title || "(no title)"}</div>
                  <div className="text-xs text-muted-foreground">
                    {eventLabel[i.event_type] || i.event_type} · {new Date(i.created_at).toLocaleString()}
                  </div>
                </div>
              </div>
              <div className="text-xs text-muted-foreground shrink-0">{i.succeeded}/{i.destinations} sent</div>
            </motion.div>
          ))}
        </AnimatePresence>
        {!loading && items.length === 0 && <div className="glass rounded-xl p-6 text-center text-sm text-muted-foreground">No sends yet.</div>}
      </div>
    </AdminLayout>
  );
};

export default AdminWebhookHistory;