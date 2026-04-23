import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  LayoutDashboard, Activity, FileText, Settings, Shield, Bell, Database,
  AlertTriangle, BarChart3, LogOut, ChevronLeft, ChevronRight,
} from "lucide-react";
import { useAdminAuth } from "@/hooks/useAdminAuth";

const items = [
  { to: "/admin/dashboard", icon: LayoutDashboard, label: "Dashboard" },
  { to: "/admin/monitoring", icon: Activity, label: "Monitoring" },
  { to: "/admin/cases", icon: AlertTriangle, label: "Cases & Incidents" },
  { to: "/admin/content", icon: FileText, label: "Content" },
  { to: "/admin/appearance", icon: Settings, label: "Appearance & SEO" },
  { to: "/admin/comms", icon: Bell, label: "Communication" },
  { to: "/admin/security", icon: Shield, label: "Security" },
  { to: "/admin/analytics", icon: BarChart3, label: "Analytics" },
  { to: "/admin/system", icon: Database, label: "System" },
];

const AdminSidebar = () => {
  const [collapsed, setCollapsed] = useState(false);
  const location = useLocation();
  const { logout } = useAdminAuth();

  return (
    <aside
      className={`fixed top-0 left-0 h-screen glass-strong border-r border-border/30 z-50 flex flex-col transition-all duration-300 ${
        collapsed ? "w-16" : "w-60"
      }`}
    >
      <div className="flex items-center justify-between p-4 border-b border-border/30">
        {!collapsed && (
          <span className="font-black text-sm text-foreground tracking-tight">
            Gallium<span className="text-primary">Admin</span>
          </span>
        )}
        <button onClick={() => setCollapsed(!collapsed)} className="text-muted-foreground hover:text-foreground transition-colors">
          {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
        </button>
      </div>

      <div className="flex-1 overflow-y-auto py-3 scrollbar-thin">
        {items.map((item) => {
          const active = location.pathname === item.to || location.pathname.startsWith(item.to + "/");
          return (
            <Link
              key={item.to}
              to={item.to}
              className={`flex items-center gap-3 px-4 py-2 mx-2 rounded-lg text-xs font-medium transition-all ${
                active
                  ? "bg-primary/10 text-primary border border-primary/20"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted/50 border border-transparent"
              }`}
              title={collapsed ? item.label : undefined}
            >
              <item.icon size={14} />
              {!collapsed && <span>{item.label}</span>}
            </Link>
          );
        })}
      </div>

      <div className="p-3 border-t border-border/30">
        {!collapsed && (
          <p className="text-[9px] uppercase tracking-wider text-muted-foreground/40 px-1 mb-2">
            Press ⌘K to jump anywhere
          </p>
        )}
        <button
          onClick={logout}
          className="flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium text-destructive hover:bg-destructive/10 transition-all w-full"
          title={collapsed ? "Logout" : undefined}
        >
          <LogOut size={14} />
          {!collapsed && <span>Logout</span>}
        </button>
      </div>
    </aside>
  );
};

export default AdminSidebar;
