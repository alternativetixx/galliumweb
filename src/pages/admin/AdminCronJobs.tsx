import { useEffect, useState } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { Activity, Globe, RefreshCw } from "lucide-react";

const AdminCronJobs = () => {
  const [latestExternal, setLatestExternal] = useState<any>(null);
  const [recentUptime, setRecentUptime] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const load = async () => {
    setLoading(true);
    const [ext, up] = await Promise.all([
      supabase.from("external_health_checks").select("*").order("checked_at", { ascending: false }).limit(1).maybeSingle(),
      supabase.from("uptime_records").select("*").eq("api_endpoint", "watchdog").order("checked_at", { ascending: false }).limit(10),
    ]);
    setLatestExternal(ext.data);
    setRecentUptime(up.data || []);
    setLoading(false);
  };

  useEffect(() => { load(); const i = setInterval(load, 5000); return () => clearInterval(i); }, []);

  const jobs = [
    {
      name: "offline-watchdog",
      schedule: "Every 1 minute",
      icon: Activity,
      lastRun: recentUptime[0]?.checked_at,
      lastResult: recentUptime[0] ? `${recentUptime.length} watchdog flags in last 10 records` : "No flags yet",
    },
    {
      name: "external-health-check",
      schedule: "Every 1 minute",
      icon: Globe,
      lastRun: latestExternal?.checked_at,
      lastResult: latestExternal ? `${latestExternal.status} (${latestExternal.response_time_ms || 0}ms)` : "No data yet",
    },
  ];

  return (
    <AdminLayout>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-foreground">Scheduled Jobs</h1>
        <button onClick={load} disabled={loading} className="flex items-center gap-2 px-3 py-2 rounded-lg glass text-xs hover:bg-primary/10">
          <RefreshCw size={12} className={loading ? "animate-spin" : ""} /> Refresh
        </button>
      </div>
      <div className="grid gap-4">
        {jobs.map((j) => (
          <div key={j.name} className="glass rounded-xl p-5">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-primary/10"><j.icon className="w-5 h-5 text-primary" /></div>
                <div>
                  <div className="font-semibold text-foreground">{j.name}</div>
                  <div className="text-xs text-muted-foreground">{j.schedule}</div>
                </div>
              </div>
              <div className="text-right">
                <div className="text-xs text-muted-foreground">Last run</div>
                <div className="text-sm text-foreground">{j.lastRun ? new Date(j.lastRun).toLocaleTimeString() : "—"}</div>
              </div>
            </div>
            <div className="mt-3 text-xs text-muted-foreground border-t border-border/30 pt-3">
              <span className="text-foreground/70">Result:</span> {j.lastResult}
            </div>
          </div>
        ))}
      </div>
      <div className="glass rounded-xl p-5 mt-6 text-xs text-muted-foreground">
        Both jobs run on the database scheduler (pg_cron) every minute. Watchdog marks bots offline after 5m30s of no heartbeat. External health pings the public API and logs latency.
      </div>
    </AdminLayout>
  );
};

export default AdminCronJobs;
