import AdminLayout from "@/components/admin/AdminLayout";

const AdminVisitors = () => (
  <AdminLayout>
    <h1 className="text-2xl font-bold text-foreground mb-6">Visitor Breakdown</h1>
    <div className="glass rounded-xl p-6">
      <p className="text-sm text-muted-foreground">Visitor analytics are tracked via page views. For detailed country-level breakdowns, consider integrating a third-party analytics tool.</p>
    </div>
  </AdminLayout>
);

export default AdminVisitors;
