import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import {
  LayoutDashboard, Terminal, Activity, ToggleLeft, BarChart3, Flag, AlertTriangle,
  CalendarClock, Type, FileText, Megaphone, Clock, Users, Image, Newspaper,
  Settings, Search, Link2, Globe, Navigation, Shield, Bot, Key, Webhook,
  BellRing, Bell, Wrench, Mail, ShieldCheck, Download, Code, Hash,
} from "lucide-react";

const items = [
  { group: "Bot", to: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { group: "Bot", to: "/admin/commands", label: "Commands", icon: Terminal },
  { group: "Bot", to: "/admin/uptime", label: "Uptime", icon: Activity },
  { group: "Bot", to: "/admin/bot-status", label: "Bot Status", icon: ToggleLeft },
  { group: "Bot", to: "/admin/stats", label: "Server Stats", icon: BarChart3 },
  { group: "Bot", to: "/admin/feature-flags", label: "Feature Flags", icon: Flag },
  { group: "Bot", to: "/admin/incidents", label: "Incidents", icon: AlertTriangle },
  { group: "Bot", to: "/admin/maintenance-windows", label: "Maintenance Plan", icon: CalendarClock },
  { group: "Content", to: "/admin/hero", label: "Hero Editor", icon: Type },
  { group: "Content", to: "/admin/faq", label: "FAQ Manager", icon: FileText },
  { group: "Content", to: "/admin/announcement", label: "Announcement", icon: Megaphone },
  { group: "Content", to: "/admin/changelog", label: "Changelog", icon: Clock },
  { group: "Content", to: "/admin/team", label: "Team", icon: Users },
  { group: "Content", to: "/admin/logo", label: "Logo", icon: Image },
  { group: "Content", to: "/admin/blog", label: "Blog", icon: Newspaper },
  { group: "Settings", to: "/admin/theme", label: "Theme", icon: Settings },
  { group: "Settings", to: "/admin/seo", label: "SEO", icon: Search },
  { group: "Settings", to: "/admin/social-links", label: "Social Links", icon: Link2 },
  { group: "Settings", to: "/admin/footer", label: "Footer", icon: Globe },
  { group: "Settings", to: "/admin/nav-links", label: "Nav Links", icon: Navigation },
  { group: "Settings", to: "/admin/privacy-links", label: "Privacy/TOS Links", icon: Shield },
  { group: "Analytics", to: "/admin/page-views", label: "Page Views", icon: BarChart3 },
  { group: "Analytics", to: "/admin/uptime-history", label: "Uptime History", icon: Activity },
  { group: "Analytics", to: "/admin/api-health", label: "API Health", icon: Bot },
  { group: "Analytics", to: "/admin/external-health", label: "External Health", icon: Globe },
  { group: "Analytics", to: "/admin/error-log", label: "Error Log", icon: FileText },
  { group: "Analytics", to: "/admin/visitors", label: "Visitors", icon: Users },
  { group: "Security", to: "/admin/activity-log", label: "Activity Log", icon: Shield },
  { group: "Security", to: "/admin/sessions", label: "Sessions", icon: Key },
  { group: "Security", to: "/admin/2fa", label: "2FA Setup", icon: Shield },
  { group: "Security", to: "/admin/password", label: "Password", icon: Key },
  { group: "Security", to: "/admin/login-history", label: "Login History", icon: Clock },
  { group: "Comms", to: "/admin/discord-webhook", label: "Discord Webhooks", icon: Webhook },
  { group: "Comms", to: "/admin/webhook-notifications", label: "Webhook Alerts", icon: BellRing },
  { group: "Comms", to: "/admin/notifications", label: "Notifications", icon: Bell },
  { group: "Comms", to: "/admin/maintenance", label: "Maintenance", icon: Wrench },
  { group: "Comms", to: "/admin/subscribers", label: "Subscribers", icon: Mail },
  { group: "Prefs", to: "/admin/confirm-settings", label: "Confirmations", icon: ShieldCheck },
  { group: "Advanced", to: "/admin/api-keys", label: "API Keys", icon: Key },
  { group: "Advanced", to: "/admin/export", label: "Data Export", icon: Download },
  { group: "Advanced", to: "/admin/backup", label: "Backup/Restore", icon: Download },
  { group: "Advanced", to: "/admin/custom-css", label: "Custom CSS", icon: Code },
];

const AdminCommandPalette = () => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [cases, setCases] = useState<any[]>([]);
  const navigate = useNavigate();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) { setCases([]); return; }
    const t = setTimeout(async () => {
      const { data } = await supabase.from("event_cases").select("case_code,title,status").or(`case_code.ilike.%${q}%,title.ilike.%${q}%`).limit(8);
      setCases(data || []);
    }, 200);
    return () => clearTimeout(t);
  }, [query]);

  const groups = Array.from(new Set(items.map((i) => i.group)));

  return (
    <CommandDialog open={open} onOpenChange={setOpen}>
      <CommandInput placeholder="Jump to page or search case code... (⌘K)" value={query} onValueChange={setQuery} />
      <CommandList>
        <CommandEmpty>No results.</CommandEmpty>
        {cases.length > 0 && (
          <CommandGroup heading="Cases">
            {cases.map((c) => (
              <CommandItem key={c.case_code} onSelect={() => { setOpen(false); navigate(`/case/${c.case_code}`); }} value={`case ${c.case_code} ${c.title}`}>
                <Hash className="mr-2 h-4 w-4 text-primary" />
                <span className="font-mono text-xs mr-2">{c.case_code}</span>
                <span className="truncate">{c.title}</span>
              </CommandItem>
            ))}
          </CommandGroup>
        )}
        {groups.map((g) => (
          <CommandGroup key={g} heading={g}>
            {items.filter((i) => i.group === g).map((i) => (
              <CommandItem
                key={i.to}
                onSelect={() => { setOpen(false); navigate(i.to); }}
                value={`${i.group} ${i.label}`}
              >
                <i.icon className="mr-2 h-4 w-4" />
                {i.label}
              </CommandItem>
            ))}
          </CommandGroup>
        ))}
      </CommandList>
    </CommandDialog>
  );
};

export default AdminCommandPalette;
