import AdminLayout from "@/components/admin/AdminLayout";
import { useNavigate } from "react-router-dom";
import { Activity } from "lucide-react";
import { Button } from "@/components/ui/button";

const AdminApiHealth = () => {
  const navigate = useNavigate();
  return (
    <AdminLayout>
      <h1 className="text-2xl font-bold text-foreground mb-6">API Health</h1>
      <div className="glass rounded-xl p-6 space-y-3">
        <p className="text-sm text-muted-foreground">API health is now tracked under Monitoring → Uptime.</p>
        <Button onClick={() => navigate("/admin/monitoring?tab=uptime")} variant="outline">
          <Activity size={14} /> Open Uptime
        </Button>
      </div>
    </AdminLayout>
  );
};

export default AdminApiHealth;
