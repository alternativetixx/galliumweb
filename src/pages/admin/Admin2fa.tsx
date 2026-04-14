import AdminLayout from "@/components/admin/AdminLayout";
import { Shield } from "lucide-react";

const Admin2fa = () => (
  <AdminLayout>
    <h1 className="text-2xl font-bold text-foreground mb-6">Two-Factor Authentication</h1>
    <div className="glass rounded-xl p-6">
      <div className="flex items-center gap-3 mb-4">
        <Shield className="w-8 h-8 text-primary" />
        <div>
          <h3 className="font-semibold text-foreground">TOTP-Based 2FA</h3>
          <p className="text-xs text-muted-foreground">Two-factor authentication adds an extra layer of security.</p>
        </div>
      </div>
      <p className="text-sm text-muted-foreground">
        2FA via TOTP (Google Authenticator, Authy, etc.) can be enabled through Supabase MFA. This feature requires Supabase MFA enrollment which is available in the Supabase dashboard.
      </p>
    </div>
  </AdminLayout>
);

export default Admin2fa;
