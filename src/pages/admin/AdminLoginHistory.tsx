import { useEffect, useState } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { LogIn } from "lucide-react";

const AdminLoginHistory = () => {
  const [logins, setLogins] = useState<any[]>([]);
  useEffect(() => {
    supabase.from("login_history").select("*").order("created_at", { ascending: false }).limit(100).then(({ data }) => {
      if (data) setLogins(data);
    });
  }, []);
  return (
    <AdminLayout>
      <h1 className="text-2xl font-bold text-foreground mb-6 flex items-center gap-2"><LogIn size={20} className="text-primary" /> Login History</h1>
      <div className="space-y-2">
        {logins.map(l => (
          <div key={l.id} className="glass rounded-lg p-3 flex items-center justify-between">
            <div>
              <p className="text-sm text-foreground">{l.email}</p>
              <p className="text-xs text-muted-foreground">{l.ip_address || "unknown ip"} · {(l.user_agent || "").slice(0, 60)}</p>
            </div>
            <div className="text-right">
              <span className={`text-xs font-bold ${l.success ? "text-[hsl(var(--neon-green))]" : "text-destructive"}`}>{l.success ? "Success" : "Failed"}</span>
              <p className="text-xs text-muted-foreground">{new Date(l.created_at).toLocaleString()}</p>
            </div>
          </div>
        ))}
        {logins.length === 0 && <p className="text-sm text-muted-foreground text-center py-8">No logins recorded yet.</p>}
      </div>
    </AdminLayout>
  );
};

export default AdminLoginHistory;
