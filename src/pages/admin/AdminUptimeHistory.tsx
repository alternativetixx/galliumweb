import { useEffect, useState } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";

const AdminUptimeHistory = () => {
  const [records, setRecords] = useState<any[]>([]);

  useEffect(() => {
    supabase.from("uptime_records").select("*").order("checked_at", { ascending: false }).limit(100).then(({ data }) => {
      if (data) setRecords(data);
    });
  }, []);

  const onlineCount = records.filter((r) => r.status === "online").length;
  const percentage = records.length > 0 ? ((onlineCount / records.length) * 100).toFixed(1) : "0";

  return (
    <AdminLayout>
      <h1 className="text-2xl font-bold text-foreground mb-6">Uptime History</h1>
      <div className="glass rounded-xl p-6 mb-6">
        <div className="text-3xl font-bold text-primary">{percentage}%</div>
        <div className="text-sm text-muted-foreground">Uptime over last {records.length} checks</div>
      </div>
      <div className="flex flex-wrap gap-1">
        {records.map((r) => (
          <div key={r.id} className={`w-4 h-8 rounded-sm ${r.status === "online" ? "bg-neon-green/60" : "bg-destructive/60"}`} title={`${r.status} - ${new Date(r.checked_at).toLocaleString()}`} />
        ))}
      </div>
    </AdminLayout>
  );
};

export default AdminUptimeHistory;
