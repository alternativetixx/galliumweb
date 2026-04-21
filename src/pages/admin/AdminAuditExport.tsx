import AdminLayout from "@/components/admin/AdminLayout";
import { Button } from "@/components/ui/button";
import { Download } from "lucide-react";

const tables = [
  { table: "event_cases", label: "All cases" },
  { table: "downtime_incidents", label: "Downtime incidents" },
  { table: "uptime_records", label: "Uptime records" },
  { table: "error_logs", label: "Error logs" },
  { table: "admin_activity_log", label: "Admin activity" },
  { table: "login_history", label: "Login history" },
  { table: "page_views", label: "Page views" },
];

const base = `https://gjkybznosvnkgvaxyjkx.supabase.co/functions/v1/audit-export`;

const AdminAuditExport = () => (
  <AdminLayout>
    <h1 className="text-2xl font-bold text-foreground mb-2">Audit Export</h1>
    <p className="text-sm text-muted-foreground mb-6">Download CSV / JSON snapshots of audit and operational logs.</p>
    <div className="grid md:grid-cols-2 gap-3">
      {tables.map((t) => (
        <div key={t.table} className="glass rounded-xl p-4 flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold text-foreground">{t.label}</p>
            <p className="text-xs text-muted-foreground">{t.table}</p>
          </div>
          <div className="flex gap-2">
            <Button asChild size="sm" variant="outline"><a href={`${base}?table=${t.table}&format=csv`}><Download size={14} className="mr-1" /> CSV</a></Button>
            <Button asChild size="sm" variant="outline"><a href={`${base}?table=${t.table}&format=json`}><Download size={14} className="mr-1" /> JSON</a></Button>
          </div>
        </div>
      ))}
    </div>
  </AdminLayout>
);

export default AdminAuditExport;