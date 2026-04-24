import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import {
  LayoutDashboard, Terminal, Activity, ToggleLeft, BarChart3, Flag, AlertTriangle,
  CalendarClock, Type, FileText, Megaphone, Clock, Users, Image, Newspaper,
  Settings, Search, Link2, Globe, Navigation, Shield, Key, Webhook,
  BellRing, Bell, Wrench, Mail, ShieldCheck, Download, Code, Hash, Send,
} from "lucide-react";

const items = [
  { group: "Hubs", to: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { group: "Hubs", to: "/admin/monitoring", label: "Monitoring hub", icon: Activity },
  { group: "Hubs", to: "/admin/cases", label: "Cases & Incidents hub", icon: AlertTriangle },
  { group: "Hubs", to: "/admin/content", label: "Content hub", icon: FileText },
  { group: "Hubs", to: "/admin/appearance", label: "Appearance hub", icon: Settings },
  { group: "Hubs", to: "/admin/comms", label: "Communication hub", icon: Bell },
  { group: "Hubs", to: "/admin/security", label: "Security hub", icon: Shield },
  { group: "Hubs", to: "/admin/analytics", label: "Analytics hub", icon: BarChart3 },
  { group: "Hubs", to: "/admin/system", label: "System hub", icon: Code },

  { group: "Monitoring", to: "/admin/monitoring?tab=uptime", label: "Uptime", icon: Activity },
  { group: "Monitoring", to: "/admin/monitoring?tab=bot", label: "Bot status", icon: ToggleLeft },
  { group: "Monitoring", to: "/admin/monitoring?tab=incidents", label: "Incidents", icon: AlertTriangle },
  { group: "Monitoring", to: "/admin/monitoring?tab=errors", label: "Error log", icon: FileText },
  { group: "Monitoring", to: "/admin/monitoring?tab=badge", label: "Status badge", icon: ShieldCheck },
  { group: "Monitoring", to: "/admin/monitoring?tab=history", label: "Uptime history", icon: BarChart3 },

  { group: "Cases", to: "/admin/cases?tab=search", label: "Case search", icon: Search },
  { group: "Cases", to: "/admin/cases?tab=audit", label: "Audit export", icon: Download },
  { group: "Cases", to: "/admin/cases?tab=maintenance-mode", label: "Maintenance mode", icon: Wrench },
  { group: "Cases", to: "/admin/cases?tab=maintenance", label: "Maintenance windows", icon: CalendarClock },

  { group: "Content", to: "/admin/content?tab=hero", label: "Hero", icon: Type },
  { group: "Content", to: "/admin/content?tab=commands", label: "Commands", icon: Terminal },
  { group: "Content", to: "/admin/content?tab=changelog", label: "Changelog", icon: Clock },
  { group: "Content", to: "/admin/content?tab=blog", label: "Blog", icon: Newspaper },
  { group: "Content", to: "/admin/content?tab=faq", label: "FAQ", icon: FileText },
  { group: "Content", to: "/admin/content?tab=announcement", label: "Announcement", icon: Megaphone },
  { group: "Content", to: "/admin/content?tab=team", label: "Team", icon: Users },
  { group: "Content", to: "/admin/content?tab=logo", label: "Logo", icon: Image },
  { group: "Content", to: "/admin/content?tab=flags", label: "Feature flags", icon: Flag },

  { group: "Appearance", to: "/admin/appearance?tab=theme", label: "Theme", icon: Settings },
  { group: "Appearance", to: "/admin/appearance?tab=seo", label: "SEO", icon: Search },
  { group: "Appearance", to: "/admin/appearance?tab=nav", label: "Nav links", icon: Navigation },
  { group: "Appearance", to: "/admin/appearance?tab=footer", label: "Footer", icon: Globe },
  { group: "Appearance", to: "/admin/appearance?tab=social", label: "Social links", icon: Link2 },
  { group: "Appearance", to: "/admin/appearance?tab=privacy", label: "Privacy/TOS", icon: Shield },
  { group: "Appearance", to: "/admin/appearance?tab=css", label: "Custom CSS", icon: Code },

  { group: "Communication", to: "/admin/comms?tab=routing", label: "Webhook routing", icon: BellRing },
  { group: "Communication", to: "/admin/comms?tab=discord", label: "Discord webhooks", icon: Webhook },
  { group: "Communication", to: "/admin/comms?tab=tester", label: "Webhook tester", icon: Send },
  { group: "Communication", to: "/admin/comms?tab=daily", label: "Daily report", icon: Mail },
  { group: "Communication", to: "/admin/comms?tab=weekly", label: "Weekly digest", icon: CalendarClock },
  { group: "Communication", to: "/admin/comms?tab=history", label: "Send history", icon: Mail },
  { group: "Communication", to: "/admin/comms?tab=quiet", label: "Quiet hours", icon: Bell },
  { group: "Communication", to: "/admin/comms?tab=notifications", label: "Notifications", icon: Bell },

  { group: "Security", to: "/admin/security?tab=activity", label: "Activity log", icon: Shield },
  { group: "Security", to: "/admin/security?tab=sessions", label: "Sessions", icon: Key },
  { group: "Security", to: "/admin/security?tab=logins", label: "Login history", icon: Clock },
  { group: "Security", to: "/admin/security?tab=2fa", label: "2FA", icon: ShieldCheck },
  { group: "Security", to: "/admin/security?tab=password", label: "Password", icon: Key },
  { group: "Security", to: "/admin/security?tab=api-keys", label: "API keys", icon: Key },
  { group: "Security", to: "/admin/security?tab=confirms", label: "Confirmations", icon: ShieldCheck },

  { group: "Analytics", to: "/admin/analytics?tab=views", label: "Page views", icon: BarChart3 },
  { group: "Analytics", to: "/admin/analytics?tab=visitors", label: "Visitors", icon: Users },
  { group: "Analytics", to: "/admin/analytics?tab=stats", label: "Server stats", icon: BarChart3 },

  { group: "System", to: "/admin/system?tab=backup", label: "Backup", icon: Download },
  { group: "System", to: "/admin/system?tab=export", label: "Export", icon: Download },
  { group: "System", to: "/admin/system?tab=cron", label: "Cron jobs", icon: Clock },
  { group: "System", to: "/admin/system?tab=retention", label: "Data retention", icon: Code },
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
