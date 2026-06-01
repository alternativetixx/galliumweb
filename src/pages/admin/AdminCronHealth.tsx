import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Clock, CheckCircle2, XCircle, RefreshCw } from "lucide-react";
import { toast } from "sonner";

// Known scheduled functions in the project — we infer health from the latest
// activity each one writes into the DB.
const JOBS = [
  { name: "knowledge-sync", schedule: "every 5 min", check: async () => {
      const { data } = await supabase.from("ai_page_cache").select("last_sync_at").order("last_sync_at", { ascending: false }).limit(1);
      return data?.[0]?.last_sync_at;
    },
    threshold: 10 * 60 * 1000,
  },
  { name: "offline-watchdog", schedule: "every 1 min", check: async () => {
      const { data } = await supabase.from("bot_instances").select("last_ping").order("last_ping", { ascending: false }).limit(1);
      return data?.[0]?.last_ping;
    },
    threshold: 5 * 60 * 1000,
  },
  { name: "daily-report", schedule: "daily", check: async () => {
      const { data } = await supabase.from("report_settings").select("last_run_at").eq("key", "daily").maybeSingle();
      return data?.last_run_at;
    },
    threshold: 26 * 60 * 60 * 1000,
  },
  { name: "weekly-digest", schedule: "weekly", check: async () => {
      const { data } = await supabase.from("report_settings").select("last_run_at").eq("key", "weekly").maybeSingle();
      return data?.last_run_at;
    },
    threshold: 8 * 24 * 60 * 60 * 1000,
  },
  { name: "retention-cleanup", schedule: "daily", check: async () => {
      const { data } = await supabase.from("report_settings").select("last_run_at").eq("key", "retention").maybeSingle();
      return data?.last_run_at;
    },
    threshold: 26 * 60 * 60 * 1000,
  },
];

const AdminCronHealth = () => {
  const [rows, setRows] = useState<{ name: string; schedule: string; last: string | null; ok: boolean }[]>([]);
  const [loading, setLoading] = useState(false);

  const load = async () => {
    setLoading(true);
    const out: any[] = [];
    for (const j of JOBS) {
      const last = await j.check();
      const ok = last ? (Date.now() - new Date(last).getTime()) < j.threshold : false;
      out.push({ name: j.name, schedule: j.schedule, last, ok });
    }
    setRows(out); setLoading(false);
  };
  useEffect(() => { load(); }, []);

  const trigger = async (name: string) => {
    try {
      const r = await supabase.functions.invoke(name);
      if (r.error) throw r.error;
      toast.success(`${name} triggered`); load();
    } catch (e: any) { toast.error(e.message || "Failed"); }
  };

  return (
    <div className="glass rounded-xl p-4">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-bold flex items-center gap-2"><Clock size={14} /> Cron Health</h3>
        <button onClick={load} disabled={loading} className="text-xs flex items-center gap-1 px-2 py-1 hover:bg-muted/40 rounded">
          <RefreshCw size={12} className={loading ? "animate-spin" : ""} /> Refresh
        </button>
      </div>
      <div className="space-y-2">
        {rows.map(r => (
          <div key={r.name} className="flex items-center gap-3 p-3 rounded bg-muted/20 text-xs">
            {r.ok ? <CheckCircle2 size={16} className="text-green-400" /> : <XCircle size={16} className="text-red-400" />}
            <div className="flex-1">
              <div className="font-mono font-semibold">{r.name}</div>
              <div className="text-[10px] text-muted-foreground">{r.schedule} · last: {r.last ? new Date(r.last).toLocaleString() : "never"}</div>
            </div>
            <button onClick={() => trigger(r.name)} className="px-2 py-1 bg-primary/10 text-primary rounded text-[10px] hover:bg-primary/20">Run now</button>
          </div>
        ))}
      </div>
    </div>
  );
};
export default AdminCronHealth;