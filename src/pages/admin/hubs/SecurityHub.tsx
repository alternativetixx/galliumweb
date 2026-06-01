import HubShell from "./HubShell";
import { Shield, Key, Clock, ShieldCheck, Globe } from "lucide-react";
import AdminActivityLog from "../AdminActivityLog";
import AdminSessions from "../AdminSessions";
import Admin2fa from "../Admin2fa";
import AdminPassword from "../AdminPassword";
import AdminLoginHistory from "../AdminLoginHistory";
import AdminApiKeys from "../AdminApiKeys";
import AdminConfirmSettings from "../AdminConfirmSettings";
import AdminIpAllowlist from "../AdminIpAllowlist";

const SecurityHub = () => (
  <HubShell
    title="Security"
    description="Account, sessions, API keys and activity audit."
    tabs={[
      { key: "activity", label: "Activity log", icon: Shield, render: () => <AdminActivityLog /> },
      { key: "sessions", label: "Sessions", icon: Key, render: () => <AdminSessions /> },
      { key: "logins", label: "Login history", icon: Clock, render: () => <AdminLoginHistory /> },
      { key: "2fa", label: "2FA", icon: Shield, render: () => <Admin2fa /> },
      { key: "password", label: "Password", icon: Key, render: () => <AdminPassword /> },
      { key: "api-keys", label: "API keys", icon: Key, render: () => <AdminApiKeys /> },
      { key: "confirms", label: "Confirmations", icon: ShieldCheck, render: () => <AdminConfirmSettings /> },
      { key: "ip-allow", label: "IP allowlist", icon: Globe, render: () => <AdminIpAllowlist /> },
    ]}
  />
);

export default SecurityHub;
