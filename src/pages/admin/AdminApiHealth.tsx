import AdminLayout from "@/components/admin/AdminLayout";
import { useNavigate } from "react-router-dom";
import { Activity, Globe } from "lucide-react";
import { Button } from "@/components/ui/button";

const AdminApiHealth = () => {
  const navigate = useNavigate();
  return (
    <AdminLayout>
      <h1 className="text-2xl font-bold text-foreground mb-6">API Health</h1>
      <div className="glass rounded-xl p-6 space-y-3">
        <p className="text-sm text-muted-foreground">API health is now tracked in two places:</p>
        <div className="flex flex-col sm:flex-row gap-3">
          <Button onClick={() => navigate("/admin/uptime")} variant="outline"><Activity size={14} /> Internal heartbeat (Uptime)</Button>
          <Button onClick={() => navigate("/admin/external-health")}><Globe size={14} /> External endpoint check</Button>
        </div>
      </div>
    </AdminLayout>
  );
};

export default AdminApiHealth;
