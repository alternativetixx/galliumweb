import AdminLayout from "@/components/admin/AdminLayout";

const AdminNotifications = () => (
  <AdminLayout>
    <h1 className="text-2xl font-bold text-foreground mb-6">Notifications</h1>
    <div className="glass rounded-xl p-6">
      <p className="text-sm text-muted-foreground">In-app notifications only. Activity is tracked in the Activity Log. No email notifications are sent.</p>
    </div>
  </AdminLayout>
);

export default AdminNotifications;
