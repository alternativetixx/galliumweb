import AdminLayout from "@/components/admin/AdminLayout";

const AdminNavLinks = () => (
  <AdminLayout>
    <h1 className="text-2xl font-bold text-foreground mb-6">Navigation Links</h1>
    <div className="glass rounded-xl p-6">
      <p className="text-sm text-muted-foreground">Navigation links are managed in the codebase. To add or modify navigation links, update the Navbar component.</p>
    </div>
  </AdminLayout>
);

export default AdminNavLinks;
