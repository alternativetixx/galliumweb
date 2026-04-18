import { useEffect, useState } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { Shield, LogIn, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

const AdminActivityLog = () => {
  const [logs, setLogs] = useState<any[]>([]);
  const [logins, setLogins] = useState<any[]>([]);

  const load = () => {
    supabase.from("admin_activity_log").select("*").order("created_at", { ascending: false }).limit(100).then(({ data }) => { if (data) setLogs(data); });
    supabase.from("login_history").select("*").order("created_at", { ascending: false }).limit(50).then(({ data }) => { if (data) setLogins(data); });
  };

  useEffect(() => {
    load();
    const ch = supabase
      .channel(`activity-rt-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "admin_activity_log" }, load)
      .on("postgres_changes", { event: "*", schema: "public", table: "login_history" }, load)
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, []);

  return (
    <AdminLayout>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-foreground">Activity Log</h1>
        <Button onClick={load} size="sm" variant="outline"><RefreshCw size={14} /> Refresh</Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div>
          <h2 className="text-sm font-semibold text-foreground mb-2 flex items-center gap-2"><Shield size={14} className="text-primary" /> Admin actions ({logs.length})</h2>
          <div className="space-y-2 max-h-[600px] overflow-y-auto">
            {logs.map(l => (
              <div key={l.id} className="glass rounded-lg p-3">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-foreground capitalize">{l.action}</p>
                  <span className="text-xs text-muted-foreground">{new Date(l.created_at).toLocaleString()}</span>
                </div>
                {l.details && <p className="text-xs text-muted-foreground mt-1 font-mono break-all">{JSON.stringify(l.details)}</p>}
              </div>
            ))}
            {logs.length === 0 && <div className="glass rounded-xl p-6 text-center"><p className="text-sm text-muted-foreground">No admin actions yet — they'll appear here as you use the dashboard.</p></div>}
          </div>
        </div>

        <div>
          <h2 className="text-sm font-semibold text-foreground mb-2 flex items-center gap-2"><LogIn size={14} className="text-primary" /> Login history ({logins.length})</h2>
          <div className="space-y-2 max-h-[600px] overflow-y-auto">
            {logins.map(l => (
              <div key={l.id} className="glass rounded-lg p-3 flex items-center justify-between">
                <div>
                  <p className="text-sm text-foreground">{l.email}</p>
                  <p className="text-xs text-muted-foreground">{l.ip_address || "unknown ip"}</p>
                </div>
                <div className="text-right">
                  <span className={`text-xs font-bold ${l.success ? "text-[hsl(var(--neon-green))]" : "text-destructive"}`}>{l.success ? "Success" : "Failed"}</span>
                  <p className="text-xs text-muted-foreground">{new Date(l.created_at).toLocaleString()}</p>
                </div>
              </div>
            ))}
            {logins.length === 0 && <div className="glass rounded-xl p-6 text-center"><p className="text-sm text-muted-foreground">No logins recorded yet.</p></div>}
          </div>
        </div>
      </div>
    </AdminLayout>
  );
};

export default AdminActivityLog;
