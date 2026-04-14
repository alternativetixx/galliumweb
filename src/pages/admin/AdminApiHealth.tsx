import AdminLayout from "@/components/admin/AdminLayout";

const AdminApiHealth = () => (
  <AdminLayout>
    <h1 className="text-2xl font-bold text-foreground mb-6">API Health Check</h1>
    <div className="glass rounded-xl p-6">
      <p className="text-sm text-muted-foreground">API health data is shown on the Uptime page. Configure your bot API endpoint there to see real-time health status.</p>
    </div>
  </AdminLayout>
);

export default AdminApiHealth;
