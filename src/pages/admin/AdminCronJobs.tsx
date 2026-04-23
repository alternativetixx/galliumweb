import { useEffect, useState } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { Activity, Mail, CalendarRange, RefreshCw, Trash2 } from "lucide-react";

const AdminCronJobs = () => {
  const [recentUptime, setRecentUptime] = useState<any[]>([]);
  const [reportSettings, setReportSettings] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const load = async () => {
    setLoading(true);
    const [up, rs] = await Promise.all([
      supabase.from("uptime_records").select("*").eq("api_endpoint", "watchdog").order("checked_at", { ascending: false }).limit(10),
      supabase.from("report_settings").select("*"),
    ]);
    setRecentUptime(up.data || []);
    setReportSettings(rs.data || []);
    setLoading(false);
  };

  useEffect(() => { load(); const i = setInterval(load, 5000); return () => clearInterval(i); }, []);

  const daily = reportSettings.find((r) => r.key === "daily_status");
  const weekly = reportSettings.find((r) => r.key === "weekly_digest");
  const fmtTime = (h: number, m: number) => `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;

  const jobs = [
    {
      name: "offline-watchdog",
      schedule: "Every 1 minute",
      icon: Activity,
      lastRun: recentUptime[0]?.checked_at,
      lastResult: recentUptime[0] ? `${recentUptime.length} watchdog flags in last 10 records` : "No flags yet",
    },
    {
      name: "daily-report",
      schedule: daily ? `${fmtTime(daily.hour_local, daily.minute_local)} ${daily.timezone} (checked every minute)` : "Configure in Communication → Daily report",
      icon: Mail,
      lastRun: daily?.last_run_at,
      lastResult: daily?.enabled === false ? "Disabled" : daily?.last_run_at ? "Sent" : "Not yet sent",
    },
    {
      name: "weekly-digest",
      schedule: weekly ? `Wkday ${weekly.weekday ?? 1} at ${fmtTime(weekly.hour_local, weekly.minute_local)} ${weekly.timezone}` : "Configure in Communication → Weekly digest",
      icon: CalendarRange,
      lastRun: weekly?.last_run_at,
      lastResult: weekly?.enabled === false ? "Disabled" : weekly?.last_run_at ? "Sent" : "Not yet sent",
    },
    {
      name: "retention-cleanup",
      schedule: "On demand",
      icon: Trash2,
      lastRun: null,
      lastResult: "Trigger from System → Data retention",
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
        Watchdog and report dispatchers run every minute via the database scheduler. Reports self-gate on the schedule you save in Communication.
      </div>
    </AdminLayout>
  );
};

export default AdminCronJobs;
