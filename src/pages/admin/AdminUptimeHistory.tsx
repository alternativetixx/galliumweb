import { useEffect, useMemo, useState } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Activity, BarChart3 } from "lucide-react";

const AdminUptimeHistory = () => {
  const [records, setRecords] = useState<any[]>([]);
  const [incidents, setIncidents] = useState<any[]>([]);
  const [tab, setTab] = useState<"list" | "graphs">("list");

  const load = () => {
    Promise.all([
      supabase.from("uptime_records").select("*").order("checked_at", { ascending: false }).limit(500),
      supabase.from("downtime_incidents").select("*").order("started_at", { ascending: false }).limit(200),
    ]).then(([r, i]) => {
      if (r.data) setRecords(r.data);
      if (i.data) setIncidents(i.data);
    });
  };

  useEffect(() => {
    load();
    const ch = supabase.channel("admin-uptime-rt")
      .on("postgres_changes", { event: "*", schema: "public", table: "uptime_records" }, load)
      .on("postgres_changes", { event: "*", schema: "public", table: "downtime_incidents" }, load)
      .subscribe();
    const i = setInterval(load, 5000);
    return () => { clearInterval(i); supabase.removeChannel(ch); };
  }, []);

  const onlineCount = records.filter((r) => r.status === "online").length;
  const percentage = records.length > 0 ? ((onlineCount / records.length) * 100).toFixed(2) : "0";
  const avg = useMemo(() => {
    const list = records.filter((r) => r.response_time_ms);
    return list.length ? Math.round(list.reduce((a, r) => a + (r.response_time_ms || 0), 0) / list.length) : 0;
  }, [records]);

  const stats = useMemo(() => {
    const now = Date.now();
    const within = (ms: number) => incidents.filter((i) => now - new Date(i.started_at).getTime() <= ms);
    const totalDowntime = incidents.reduce((a, i) => a + (i.duration_seconds || 0), 0);
    return [
      { label: "Week incidents", value: within(7 * 24 * 3600 * 1000).length },
      { label: "Month incidents", value: within(30 * 24 * 3600 * 1000).length },
      { label: "Year incidents", value: within(365 * 24 * 3600 * 1000).length },
      { label: "Total downtime", value: `${Math.round(totalDowntime / 60)}m` },
    ];
  }, [incidents]);

  return (
    <AdminLayout>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-foreground">Uptime History</h1>
        <div className="flex gap-2">
          <Button size="sm" variant={tab === "list" ? "default" : "outline"} onClick={() => setTab("list")}><Activity size={14} /> List</Button>
          <Button size="sm" variant={tab === "graphs" ? "default" : "outline"} onClick={() => setTab("graphs")}><BarChart3 size={14} /> Graphical view</Button>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3 mb-6">
        <div className="glass rounded-xl p-4 text-center"><div className="text-2xl font-black text-primary">{percentage}%</div><div className="text-xs text-muted-foreground">Uptime</div></div>
        <div className="glass rounded-xl p-4 text-center"><div className="text-2xl font-black text-foreground">{avg}<span className="text-sm">ms</span></div><div className="text-xs text-muted-foreground">Avg latency</div></div>
        <div className="glass rounded-xl p-4 text-center"><div className="text-2xl font-black text-foreground">{records.length}</div><div className="text-xs text-muted-foreground">Checks tracked</div></div>
      </div>

      {tab === "list" ? (
        <div className="glass rounded-xl p-4">
          <div className="flex flex-wrap gap-1">
            {records.map((r) => (
              <div key={r.id} className={`w-3 h-8 rounded-sm ${r.status === "online" ? "bg-[hsl(var(--neon-green))]/60" : "bg-destructive/60"}`} title={`${r.status} - ${new Date(r.checked_at).toLocaleString()}${r.response_time_ms ? ` (${r.response_time_ms}ms)` : ""}`} />
            ))}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {stats.map((s) => (
            <div key={s.label} className="glass rounded-xl p-5 text-center">
              <div className="text-3xl font-black text-primary">{s.value}</div>
              <div className="text-xs text-muted-foreground mt-1">{s.label}</div>
            </div>
          ))}
        </div>
      )}
    </AdminLayout>
  );
};

export default AdminUptimeHistory;
