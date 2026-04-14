import AdminLayout from "@/components/admin/AdminLayout";

const AdminLoginHistory = () => (
  <AdminLayout>
    <h1 className="text-2xl font-bold text-foreground mb-6">Login History</h1>
    <div className="glass rounded-xl p-6">
      <p className="text-sm text-muted-foreground">Login history is tracked via the Activity Log. Check the Activity Log page for login events.</p>
    </div>
  </AdminLayout>
);

export default AdminLoginHistory;
