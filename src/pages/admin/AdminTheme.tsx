import AdminLayout from "@/components/admin/AdminLayout";

const AdminTheme = () => (
  <AdminLayout>
    <h1 className="text-2xl font-bold text-foreground mb-6">Theme Customizer</h1>
    <div className="glass rounded-xl p-6">
      <p className="text-sm text-muted-foreground mb-4">Theme customization is managed via the Custom CSS section. You can override any CSS variable there.</p>
      <div className="space-y-3">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-primary" />
          <span className="text-sm text-foreground">Primary (Neon Blue)</span>
        </div>
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-secondary" />
          <span className="text-sm text-foreground">Secondary (Neon Purple)</span>
        </div>
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-background border border-border" />
          <span className="text-sm text-foreground">Background</span>
        </div>
      </div>
    </div>
  </AdminLayout>
);

export default AdminTheme;
