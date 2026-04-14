import AdminLayout from "@/components/admin/AdminLayout";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

const AdminSessions = () => {
  const signOutAll = async () => {
    await supabase.auth.signOut({ scope: "global" });
    window.location.href = "/admin";
  };

  return (
    <AdminLayout>
      <h1 className="text-2xl font-bold text-foreground mb-6">Session Manager</h1>
      <div className="glass rounded-xl p-6">
        <p className="text-sm text-muted-foreground mb-4">Manage your active sessions. You can sign out of all devices at once.</p>
        <Button variant="destructive" onClick={signOutAll}>Sign Out All Devices</Button>
      </div>
    </AdminLayout>
  );
};

export default AdminSessions;
