import { useEffect, useMemo, useState } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Search, Hash, ExternalLink, Copy, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { sendCaseWebhook } from "@/lib/caseWebhook";

const fragmentMatches = (fragment: string, code: string) => {
  const f = fragment.toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (!f) return true;
  const c = code.toUpperCase();
  // every char in fragment must appear in code (any order)
  const chars = c.split("");
  for (const ch of f) {
    const idx = chars.indexOf(ch);
    if (idx === -1) return false;
    chars.splice(idx, 1);
  }
  return true;
};

const sourceLabel: Record<string, string> = {
  bot_offline: "Bot offline",
  bot_online: "Bot recovered",
  watchdog_offline: "Watchdog offline",
  manual_incident: "Manual incident",
  daily_report: "Daily report",
  changelog: "Changelog",
  feature_release: "Feature release",
  maintenance: "Maintenance",
  error: "Error",
};

const AdminCaseSearch = () => {
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [cases, setCases] = useState<any[]>([]);

  useEffect(() => {
    supabase.from("event_cases").select("*").order("created_at", { ascending: false }).limit(500).then(({ data }) => setCases(data || []));
  }, []);

  const filtered = useMemo(() => {
    return cases.filter((c) => {
      if (filter !== "all" && c.source_type !== filter) return false;
      if (statusFilter !== "all" && c.status !== statusFilter) return false;
      if (!q.trim()) return true;
      const codeOnly = (c.case_code || "").split("-").pop() || c.case_code || "";
      return fragmentMatches(q, codeOnly) || (c.title || "").toLowerCase().includes(q.toLowerCase()) || (c.summary || "").toLowerCase().includes(q.toLowerCase());
    });
  }, [cases, q, filter, statusFilter]);

  const types = Array.from(new Set(cases.map((c) => c.source_type))).filter(Boolean);

  return (
    <AdminLayout>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-foreground">Case Search</h1>
        <p className="text-sm text-muted-foreground">Search any incident, error, uptime, changelog or report by its 6-char case code (digits + letters in any order).</p>
      </div>

      <div className="glass rounded-xl p-4 mb-4 flex flex-col md:flex-row gap-2">
        <div className="relative flex-1">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Type any 6 chars from the case ID e.g. A4F2 or 12B" className="pl-9 bg-muted/50" />
        </div>
        <select value={filter} onChange={(e) => setFilter(e.target.value)} className="bg-muted/50 border border-border rounded-md px-3 text-sm">
          <option value="all">All types</option>
          {types.map((t) => <option key={t} value={t}>{sourceLabel[t] || t}</option>)}
        </select>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="bg-muted/50 border border-border rounded-md px-3 text-sm">
          <option value="all">All statuses</option>
          <option value="open">Open</option>
          <option value="investigating">Investigating</option>
          <option value="resolved">Resolved</option>
          <option value="closed">Closed</option>
        </select>
      </div>

      <div className="space-y-2">
        {filtered.map((c) => (
          <div key={c.id} className="glass rounded-lg p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <Hash size={12} className="text-primary" />
                  <span className="font-mono text-xs text-primary">{c.case_code}</span>
                  <Badge variant="outline" className="text-[10px]">{sourceLabel[c.source_type] || c.source_type}</Badge>
                  <Badge variant={c.status === "resolved" || c.status === "closed" ? "default" : "destructive"} className="text-[10px]">{c.status}</Badge>
                </div>
                <p className="text-sm font-medium text-foreground">{c.title}</p>
                {c.summary && <p className="text-xs text-muted-foreground mt-1">{c.summary}</p>}
                {c.public_details && <p className="text-xs text-foreground/70 mt-2 border-l-2 border-primary/40 pl-2">{c.public_details}</p>}
                <p className="text-[10px] text-muted-foreground mt-2">{new Date(c.created_at).toLocaleString()}</p>
              </div>
              <div className="flex flex-col gap-1">
                <Button asChild size="sm" variant="outline" className="h-7"><Link to={`/case/${c.case_code}`} target="_blank"><ExternalLink size={12} /></Link></Button>
                <Button size="sm" variant="outline" className="h-7" onClick={() => { navigator.clipboard.writeText(`${window.location.origin}/case/${c.case_code}`); toast.success("Link copied"); }}><Copy size={12} /></Button>
                <Button size="sm" variant="outline" className="h-7" onClick={async () => { const r = await sendCaseWebhook(c.id); toast.success(`Sent ${r.sent}/${r.total}`); }} title="Resend webhook"><Send size={12} /></Button>
              </div>
            </div>
          </div>
        ))}
        {filtered.length === 0 && <div className="glass rounded-xl p-6 text-center text-sm text-muted-foreground">No cases match.</div>}
      </div>
    </AdminLayout>
  );
};

export default AdminCaseSearch;