import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

const windows = [
  { label: "24h", hours: 24 },
  { label: "7d", hours: 24 * 7 },
  { label: "30d", hours: 24 * 30 },
];

const SlaBreakdown = () => {
  const [data, setData] = useState<Record<string, { up: number; total: number }>>({});

  useEffect(() => {
    const load = async () => {
      const result: Record<string, { up: number; total: number }> = {};
      for (const w of windows) {
        const since = new Date(Date.now() - w.hours * 3600 * 1000).toISOString();
        const { data: rows } = await supabase
          .from("uptime_records")
          .select("status")
          .gte("checked_at", since)
          .limit(5000);
        const total = rows?.length || 0;
        const up = rows?.filter((r) => r.status === "online").length || 0;
        result[w.label] = { up, total };
      }
      setData(result);
    };
    load();
    const i = setInterval(load, 30000);
    return () => clearInterval(i);
  }, []);

  return (
    <div className="grid grid-cols-3 gap-3">
      {windows.map((w) => {
        const d = data[w.label];
        const pct = d && d.total > 0 ? ((d.up / d.total) * 100).toFixed(2) : "—";
        const color = d && d.total > 0 ? (d.up / d.total >= 0.99 ? "text-neon-green" : d.up / d.total >= 0.95 ? "text-yellow-400" : "text-destructive") : "text-muted-foreground";
        return (
          <div key={w.label} className="glass rounded-xl p-4 text-center">
            <div className="text-xs text-muted-foreground mb-1">SLA · {w.label}</div>
            <div className={`text-2xl font-bold ${color}`}>{pct}{pct !== "—" && "%"}</div>
            <div className="text-[10px] text-muted-foreground/70 mt-1">{d ? `${d.up}/${d.total} checks` : "loading..."}</div>
          </div>
        );
      })}
    </div>
  );
};

export default SlaBreakdown;
