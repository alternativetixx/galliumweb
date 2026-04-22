import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Hash, Home, Activity, Terminal, FileText, Newspaper, Info, LifeBuoy } from "lucide-react";

const NAV = [
  { to: "/", label: "Home", icon: Home },
  { to: "/status", label: "Status", icon: Activity },
  { to: "/commands", label: "Commands", icon: Terminal },
  { to: "/docs", label: "Docs", icon: FileText },
  { to: "/blog", label: "Blog", icon: Newspaper },
  { to: "/about", label: "About", icon: Info },
  { to: "/support", label: "Support", icon: LifeBuoy },
];

const PublicCommandPalette = () => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [cases, setCases] = useState<any[]>([]);
  const navigate = useNavigate();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setOpen((o) => !o); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) { setCases([]); return; }
    const t = setTimeout(async () => {
      const { data } = await supabase.from("event_cases").select("case_code,title").or(`case_code.ilike.%${q}%,title.ilike.%${q}%`).limit(6);
      setCases(data || []);
    }, 200);
    return () => clearTimeout(t);
  }, [query]);

  return (
    <CommandDialog open={open} onOpenChange={setOpen}>
      <CommandInput value={query} onValueChange={setQuery} placeholder="Jump to page or search case code... (⌘K)" />
      <CommandList>
        <CommandEmpty>No results.</CommandEmpty>
        {cases.length > 0 && (
          <CommandGroup heading="Cases">
            {cases.map((c) => (
              <CommandItem key={c.case_code} value={`${c.case_code} ${c.title}`} onSelect={() => { setOpen(false); navigate(`/case/${c.case_code}`); }}>
                <Hash className="mr-2 h-4 w-4 text-primary" />
                <span className="font-mono text-xs mr-2">{c.case_code}</span>
                <span className="truncate">{c.title}</span>
              </CommandItem>
            ))}
          </CommandGroup>
        )}
        <CommandGroup heading="Navigate">
          {NAV.map((n) => (
            <CommandItem key={n.to} onSelect={() => { setOpen(false); navigate(n.to); }} value={n.label}>
              <n.icon className="mr-2 h-4 w-4" /> {n.label}
            </CommandItem>
          ))}
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  );
};

export default PublicCommandPalette;