import { useEffect, useState } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Link } from "react-router-dom";
import { CheckCircle2, ExternalLink, Trash2, Hash } from "lucide-react";
import { toast } from "sonner";

const sevColor = (s?: string | null) => s === "critical" ? "destructive" : s === "warning" ? "secondary" : "outline";

const AdminErrorLog = () => {
  const [logs, setLogs] = useState<any[]>([]);
  const [filter, setFilter] = useState<"all" | "open" | "resolved">("open");

  const load = async () => {
    const { data } = await supabase.from("error_logs").select("*, event_cases(case_code,title,status)").order("created_at", { ascending: false }).limit(200);
    setLogs(data || []);
  };

  useEffect(() => {
    load();
    const ch = supabase.channel("admin-error-rt").on("postgres_changes", { event: "*", schema: "public", table: "error_logs" }, load).subscribe();
    return () => { supabase.removeChannel(ch); };
  }, []);

  const filtered = logs.filter((l) => filter === "all" ? true : filter === "resolved" ? l.resolved : !l.resolved);

  const resolve = async (id: string, caseId?: string | null) => {
    await supabase.from("error_logs").update({ resolved: true } as any).eq("id", id);
    if (caseId) await supabase.from("event_cases").update({ status: "resolved" } as any).eq("id", caseId);
    toast.success("Error resolved");
    load();
  };

  const remove = async (id: string) => {
    await supabase.from("error_logs").delete().eq("id", id);
    toast.success("Deleted");
    load();
  };

  return (
    <AdminLayout>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-foreground">Error Log</h1>
        <div className="flex gap-2">
          {(["open", "resolved", "all"] as const).map((f) => (
            <Button key={f} size="sm" variant={filter === f ? "default" : "outline"} onClick={() => setFilter(f)} className="capitalize">{f}</Button>
          ))}
        </div>
      </div>
      <div className="space-y-2">
        {filtered.map((l) => (
          <div key={l.id} className="glass rounded-lg p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1 flex-wrap">
                  <Badge variant={sevColor(l.severity)} className="text-[10px] capitalize">{l.severity || "error"}</Badge>
                  <Badge variant="outline" className="text-[10px]">{l.source || "unknown"}</Badge>
                  {l.resolved && <Badge variant="default" className="text-[10px]"><CheckCircle2 size={10} className="mr-1" /> Resolved</Badge>}
                  {l.event_cases?.case_code && <Link to={`/case/${l.event_cases.case_code}`} target="_blank" className="text-[10px] font-mono text-primary inline-flex items-center gap-1"><Hash size={10} />{l.event_cases.case_code}</Link>}
                </div>
                <p className="text-sm text-foreground break-words">{l.error_message}</p>
                {l.error_stack && <pre className="text-[10px] text-muted-foreground mt-2 overflow-auto max-h-32 bg-muted/30 rounded p-2">{l.error_stack}</pre>}
                <p className="text-xs text-muted-foreground mt-2">{new Date(l.created_at).toLocaleString()}</p>
              </div>
              <div className="flex flex-col gap-1">
                {!l.resolved && <Button size="sm" variant="outline" onClick={() => resolve(l.id, l.case_id)} title="Mark resolved"><CheckCircle2 size={12} /></Button>}
                {l.event_cases?.case_code && <Button size="sm" variant="outline" asChild><Link to={`/case/${l.event_cases.case_code}`} target="_blank"><ExternalLink size={12} /></Link></Button>}
                <Button size="sm" variant="ghost" onClick={() => remove(l.id)} className="text-destructive"><Trash2 size={12} /></Button>
              </div>
            </div>
          </div>
        ))}
        {filtered.length === 0 && <div className="glass rounded-xl p-6 text-center"><p className="text-sm text-muted-foreground">No errors{filter !== "all" ? ` (${filter})` : ""}.</p></div>}
      </div>
    </AdminLayout>
  );
};

export default AdminErrorLog;
