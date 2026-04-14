import { useEffect, useState } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";

const AdminErrorLog = () => {
  const [logs, setLogs] = useState<any[]>([]);

  useEffect(() => {
    supabase.from("admin_activity_log").select("*").eq("action", "error").order("created_at", { ascending: false }).limit(50).then(({ data }) => {
      if (data) setLogs(data);
    });
  }, []);

  return (
    <AdminLayout>
      <h1 className="text-2xl font-bold text-foreground mb-6">Error Log</h1>
      <div className="space-y-2">
        {logs.map((l) => (
          <div key={l.id} className="glass rounded-lg p-3">
            <p className="text-sm text-destructive">{JSON.stringify(l.details)}</p>
            <p className="text-xs text-muted-foreground mt-1">{new Date(l.created_at).toLocaleString()}</p>
          </div>
        ))}
        {logs.length === 0 && <div className="glass rounded-xl p-6 text-center"><p className="text-sm text-muted-foreground">No errors logged.</p></div>}
      </div>
    </AdminLayout>
  );
};

export default AdminErrorLog;
