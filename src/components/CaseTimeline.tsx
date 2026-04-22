import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Activity, AlertTriangle, CheckCircle2, Clock, FileText, Wrench, Zap } from "lucide-react";

type Event = { id: string; at: string; label: string; icon: any; tone: string };

const iconFor = (sourceType: string) => {
  if (sourceType.includes("offline")) return { icon: AlertTriangle, tone: "text-destructive" };
  if (sourceType.includes("online") || sourceType.includes("recovery")) return { icon: CheckCircle2, tone: "text-[hsl(var(--neon-green))]" };
  if (sourceType.includes("maintenance")) return { icon: Wrench, tone: "text-yellow-400" };
  if (sourceType.includes("changelog") || sourceType.includes("feature")) return { icon: Zap, tone: "text-primary" };
  if (sourceType.includes("error")) return { icon: AlertTriangle, tone: "text-destructive" };
  return { icon: Activity, tone: "text-muted-foreground" };
};

const CaseTimeline = ({ caseId, sourceType }: { caseId: string; sourceType: string }) => {
  const [events, setEvents] = useState<Event[]>([]);

  useEffect(() => {
    (async () => {
      const list: Event[] = [];
      const [inc, up, err] = await Promise.all([
        supabase.from("downtime_incidents").select("*").eq("case_id", caseId),
        supabase.from("uptime_records").select("*").eq("case_id", caseId).order("checked_at", { ascending: true }),
        supabase.from("error_logs").select("*").eq("case_id", caseId),
      ]);
      for (const i of inc.data || []) {
        list.push({ id: `inc-s-${i.id}`, at: i.started_at, label: `Incident started: ${i.reason || "—"}`, icon: AlertTriangle, tone: "text-destructive" });
        if (i.ended_at) list.push({ id: `inc-e-${i.id}`, at: i.ended_at, label: `Incident resolved · ${i.duration_seconds}s downtime`, icon: CheckCircle2, tone: "text-[hsl(var(--neon-green))]" });
      }
      for (const u of up.data || []) {
        const m = iconFor(u.status);
        list.push({ id: `up-${u.id}`, at: u.checked_at, label: `Status check: ${u.status}${u.response_time_ms ? ` (${u.response_time_ms}ms)` : ""}`, icon: m.icon, tone: m.tone });
      }
      for (const e of err.data || []) {
        list.push({ id: `err-${e.id}`, at: e.created_at, label: `Error logged: ${String(e.error_message).slice(0, 80)}`, icon: AlertTriangle, tone: "text-destructive" });
      }
      list.sort((a, b) => new Date(a.at).getTime() - new Date(b.at).getTime());
      setEvents(list);
    })();
  }, [caseId]);

  if (!events.length) return null;

  return (
    <div className="mt-6">
      <p className="text-xs uppercase tracking-wider text-muted-foreground mb-3 flex items-center gap-2"><Clock size={12} /> Timeline</p>
      <div className="space-y-3 relative pl-6 border-l border-border/40">
        {events.map((e) => (
          <div key={e.id} className="relative">
            <div className="absolute -left-[27px] top-0 w-4 h-4 rounded-full bg-card border border-border/60 flex items-center justify-center">
              <e.icon size={10} className={e.tone} />
            </div>
            <p className="text-sm text-foreground">{e.label}</p>
            <p className="text-xs text-muted-foreground">{new Date(e.at).toLocaleString()}</p>
          </div>
        ))}
      </div>
    </div>
  );
};

export default CaseTimeline;