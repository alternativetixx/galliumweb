import { useEffect, useState } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";

const AdminActivityLog = () => {
  const [logs, setLogs] = useState<any[]>([]);

  useEffect(() => {
    supabase.from("admin_activity_log").select("*").order("created_at", { ascending: false }).limit(50).then(({ data }) => {
      if (data) setLogs(data);
    });
  }, []);

  return (
    <AdminLayout>
      <h1 className="text-2xl font-bold text-foreground mb-6">Activity Log</h1>
      <div className="space-y-2">
        {logs.map((l) => (
          <div key={l.id} className="glass rounded-lg p-3 flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-foreground">{l.action}</p>
              {l.details && <p className="text-xs text-muted-foreground">{JSON.stringify(l.details)}</p>}
            </div>
            <span className="text-xs text-muted-foreground">{new Date(l.created_at).toLocaleString()}</span>
          </div>
        ))}
        {logs.length === 0 && <div className="glass rounded-xl p-6 text-center"><p className="text-sm text-muted-foreground">No activity logged yet.</p></div>}
      </div>
    </AdminLayout>
  );
};

export default AdminActivityLog;
