import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  LayoutDashboard, Terminal, Activity, ToggleLeft, Settings, FileText,
  MessageSquare, Megaphone, Clock, Users, Flag, BarChart3, Shield,
  Key, Download, Code, Webhook, Bell, Wrench, LogOut, ChevronLeft, ChevronRight,
  Globe, Link2, Navigation, Type, Search as SearchIcon, Image, BellRing, Bot,
  AlertTriangle, Newspaper, Mail, ShieldCheck, CalendarClock, Trash2, BadgeCheck
} from "lucide-react";
import { useAdminAuth } from "@/hooks/useAdminAuth";

const sections = [
  {
    title: "Bot Management",
    items: [
      { to: "/admin/dashboard", icon: LayoutDashboard, label: "Dashboard" },
      { to: "/admin/commands", icon: Terminal, label: "Commands" },
      { to: "/admin/uptime", icon: Activity, label: "Uptime" },
      { to: "/admin/bot-status", icon: ToggleLeft, label: "Bot Status" },
      { to: "/admin/stats", icon: BarChart3, label: "Server Stats" },
      { to: "/admin/feature-flags", icon: Flag, label: "Feature Flags" },
      { to: "/admin/incidents", icon: AlertTriangle, label: "Incidents" },
      { to: "/admin/maintenance-windows", icon: CalendarClock, label: "Maintenance Plan" },
      { to: "/admin/case-search", icon: SearchIcon, label: "Case Search" },
      { to: "/admin/daily-report", icon: Mail, label: "Daily Report" },
      { to: "/admin/weekly-digest", icon: CalendarClock, label: "Weekly Digest" },
    ],
  },
  {
    title: "Content",
    items: [
      { to: "/admin/hero", icon: Type, label: "Hero Editor" },
      { to: "/admin/faq", icon: FileText, label: "FAQ Manager" },
      { to: "/admin/announcement", icon: Megaphone, label: "Announcement" },
      { to: "/admin/changelog", icon: Clock, label: "Changelog" },
      { to: "/admin/team", icon: Users, label: "Team Members" },
      { to: "/admin/logo", icon: Image, label: "Logo" },
      { to: "/admin/blog", icon: Newspaper, label: "Blog / News" },
    ],
  },
  {
    title: "Site Settings",
    items: [
      { to: "/admin/theme", icon: Settings, label: "Theme" },
      { to: "/admin/seo", icon: SearchIcon, label: "SEO" },
      { to: "/admin/social-links", icon: Link2, label: "Social Links" },
      { to: "/admin/footer", icon: Globe, label: "Footer" },
      { to: "/admin/nav-links", icon: Navigation, label: "Nav Links" },
      { to: "/admin/privacy-links", icon: Shield, label: "Privacy/TOS Links" },
    ],
  },
  {
    title: "Analytics",
    items: [
      { to: "/admin/page-views", icon: BarChart3, label: "Page Views" },
      { to: "/admin/uptime-history", icon: Activity, label: "Uptime History" },
      { to: "/admin/api-health", icon: Bot, label: "API Health" },
      { to: "/admin/external-health", icon: Globe, label: "External Health" },
      { to: "/admin/error-log", icon: FileText, label: "Error Log" },
      { to: "/admin/visitors", icon: Users, label: "Visitors" },
    ],
  },
  {
    title: "Security",
    items: [
      { to: "/admin/activity-log", icon: Shield, label: "Activity Log" },
      { to: "/admin/sessions", icon: Key, label: "Sessions" },
      { to: "/admin/2fa", icon: Shield, label: "2FA Setup" },
      { to: "/admin/password", icon: Key, label: "Password" },
      { to: "/admin/login-history", icon: Clock, label: "Login History" },
    ],
  },
  {
    title: "Communication",
    items: [
      { to: "/admin/discord-webhook", icon: Webhook, label: "Discord Webhook" },
      { to: "/admin/webhook-notifications", icon: BellRing, label: "Webhook Alerts" },
      { to: "/admin/webhook-tester", icon: Webhook, label: "Webhook Tester" },
      { to: "/admin/notifications", icon: Bell, label: "Notifications" },
      { to: "/admin/maintenance", icon: Wrench, label: "Maintenance" },
      { to: "/admin/subscribers", icon: Mail, label: "Subscribers" },
    ],
  },
  {
    title: "Preferences",
    items: [
      { to: "/admin/confirm-settings", icon: ShieldCheck, label: "Confirmations" },
    ],
  },
  {
    title: "Advanced",
    items: [
      { to: "/admin/api-keys", icon: Key, label: "API Keys" },
      { to: "/admin/export", icon: Download, label: "Data Export" },
      { to: "/admin/audit-export", icon: Download, label: "Audit Export" },
      { to: "/admin/backup", icon: Download, label: "Backup/Restore" },
      { to: "/admin/custom-css", icon: Code, label: "Custom CSS" },
      { to: "/admin/cron-jobs", icon: Clock, label: "Cron Jobs" },
      { to: "/admin/retention", icon: Trash2, label: "Data Retention" },
      { to: "/admin/status-badge", icon: BadgeCheck, label: "Status Badge" },
    ],
  },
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

      <div className="flex-1 overflow-y-auto py-2 scrollbar-thin">
        {sections.map((section) => (
          <div key={section.title} className="mb-2">
            {!collapsed && (
              <p className="text-[10px] uppercase tracking-wider text-muted-foreground/60 font-bold px-4 py-1">
                {section.title}
              </p>
            )}
            {section.items.map((item) => {
              const active = location.pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`flex items-center gap-3 px-4 py-1.5 mx-2 rounded-lg text-xs font-medium transition-all ${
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
        ))}
      </div>

      <div className="p-3 border-t border-border/30">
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
