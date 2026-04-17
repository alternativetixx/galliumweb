import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Activity, Clock, Bot, CheckCircle, XCircle, BarChart3, AlertTriangle, CalendarClock } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import BotStatusBadge from "@/components/BotStatusBadge";
import StatusSubscribeForm from "@/components/StatusSubscribeForm";

const StatusPage = () => {
  const [botData, setBotData] = useState<any>(null);
  const [records, setRecords] = useState<any[]>([]);
  const [incidents, setIncidents] = useState<any[]>([]);
  const [maintenance, setMaintenance] = useState<any[]>([]);

  const load = () => {
    Promise.all([
      supabase.from("bot_instances").select("*").eq("bot_id", "main").maybeSingle(),
      supabase.from("uptime_records").select("*").order("checked_at", { ascending: false }).limit(100),
      supabase.from("downtime_incidents").select("*").order("started_at", { ascending: false }).limit(10),
      supabase.from("maintenance_windows").select("*").gte("ends_at", new Date().toISOString()).order("starts_at").limit(5),
    ]).then(([botRes, recordsRes, incRes, mRes]) => {
      if (botRes.data) setBotData(botRes.data);
      if (recordsRes.data) setRecords(recordsRes.data);
      if (incRes.data) setIncidents(incRes.data);
      if (mRes.data) setMaintenance(mRes.data);
    });
  };

  useEffect(() => {
    load();
    const interval = setInterval(load, 15000);
    const channel = supabase
      .channel(`status-page-rt-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "bot_instances" }, () => load())
      .on("postgres_changes", { event: "*", schema: "public", table: "uptime_records" }, () => load())
      .on("postgres_changes", { event: "*", schema: "public", table: "downtime_incidents" }, () => load())
      .on("postgres_changes", { event: "*", schema: "public", table: "maintenance_windows" }, () => load())
      .subscribe();
    return () => { clearInterval(interval); supabase.removeChannel(channel); };
  }, []);

  const onlineCount = records.filter(r => r.status === "online").length;
  const uptimePercent = records.length > 0 ? ((onlineCount / records.length) * 100).toFixed(1) : "0";
  const responseRecords = records.filter(r => r.response_time_ms);
  const avgResponse = responseRecords.length > 0 ? Math.round(responseRecords.reduce((a, r) => a + (r.response_time_ms || 0), 0) / responseRecords.length) : 0;
  const lastPing = botData?.last_ping ? new Date(botData.last_ping) : null;
  const timeSincePing = lastPing ? Math.round((Date.now() - lastPing.getTime()) / 60000) : null;

  return (
    <div className="min-h-screen pt-24 pb-16 relative">
      <div className="container mx-auto px-4 max-w-4xl relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-12"
        >
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", stiffness: 300, delay: 0.1 }}
            className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-primary/10 border border-primary/30 mb-6"
          >
            <Activity className="w-8 h-8 text-primary" />
          </motion.div>
          <h1 className="text-5xl md:text-6xl font-black mb-4 tracking-tight">
            <span className="gradient-text">Status</span>
          </h1>
          <p className="text-muted-foreground text-lg">Real-time monitoring of Gallium Bot</p>
        </motion.div>

        {/* Main status card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="glass rounded-2xl p-8 mb-8 relative overflow-hidden"
        >
          <motion.div
            className="absolute inset-0 bg-gradient-to-r from-primary/3 to-secondary/3"
            animate={{ opacity: [0.5, 1, 0.5] }}
            transition={{ duration: 4, repeat: Infinity }}
          />
          <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-5">
              <motion.div
                className="w-20 h-20 rounded-2xl bg-gradient-to-br from-primary/20 to-secondary/20 border border-primary/30 flex items-center justify-center"
                animate={{ rotate: [0, 3, -3, 0] }}
                transition={{ duration: 6, repeat: Infinity }}
              >
                <Bot className="w-10 h-10 text-primary" />
              </motion.div>
              <div>
                <h2 className="text-2xl font-black text-foreground">{botData?.bot_name || "Gallium"}</h2>
                <div className="mt-1">
                  <BotStatusBadge size="lg" />
                </div>
                {lastPing && (
                  <p className="text-xs text-muted-foreground mt-2">
                    Last ping: {timeSincePing === 0 ? "just now" : `${timeSincePing}m ago`} ({lastPing.toLocaleString()})
                  </p>
                )}
              </div>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
              <div>
                <div className="text-3xl font-black text-primary">{uptimePercent}%</div>
                <div className="text-xs text-muted-foreground">Uptime</div>
              </div>
              <div>
                <div className="text-3xl font-black text-foreground">{avgResponse}<span className="text-sm">ms</span></div>
                <div className="text-xs text-muted-foreground">Avg latency</div>
              </div>
              <div>
                <div className="text-3xl font-black text-foreground">{botData?.guild_count || 0}</div>
                <div className="text-xs text-muted-foreground">Servers</div>
              </div>
              <div>
                <div className="text-3xl font-black text-foreground">{botData?.member_count || 0}</div>
                <div className="text-xs text-muted-foreground">Users</div>
              </div>
            </div>
          </div>
        </motion.div>

        <div className="mb-8"><StatusSubscribeForm /></div>

        {maintenance.length > 0 && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass rounded-2xl p-6 mb-8 border border-[hsl(var(--neon-orange))]/30">
            <h3 className="text-lg font-bold text-foreground mb-4 flex items-center gap-2"><CalendarClock className="w-5 h-5 text-[hsl(var(--neon-orange))]" />Scheduled Maintenance</h3>
            <div className="space-y-2">
              {maintenance.map((m) => (
                <div key={m.id} className="rounded-xl bg-card/30 p-3">
                  <p className="text-sm font-semibold text-foreground">{m.title}</p>
                  <p className="text-xs text-muted-foreground">{new Date(m.starts_at).toLocaleString()} → {new Date(m.ends_at).toLocaleString()}</p>
                  {m.description && <p className="text-xs text-foreground/70 mt-1">{m.description}</p>}
                </div>
              ))}
            </div>
          </motion.div>
        )}

        {incidents.length > 0 && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass rounded-2xl p-6 mb-8">
            <h3 className="text-lg font-bold text-foreground mb-4 flex items-center gap-2"><AlertTriangle className="w-5 h-5 text-destructive" />Recent Incidents</h3>
            <div className="space-y-2">
              {incidents.map((i) => (
                <div key={i.id} className="rounded-xl bg-card/30 p-3 flex items-center justify-between">
                  <div>
                    <p className="text-sm text-foreground">{i.reason || "Downtime"}</p>
                    <p className="text-xs text-muted-foreground">{new Date(i.started_at).toLocaleString()}{i.ended_at && ` · ${Math.round((i.duration_seconds || 0) / 60)}m`}</p>
                  </div>
                  <span className={`text-xs font-bold ${i.resolved ? "text-[hsl(var(--neon-green))]" : "text-destructive"}`}>{i.resolved ? "Resolved" : "Ongoing"}</span>
                </div>
              ))}
            </div>
          </motion.div>
        )}

        {/* Uptime bar chart */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="glass rounded-2xl p-6 mb-8"
        >
          <h3 className="text-lg font-bold text-foreground mb-4 flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-primary" />
            Uptime History (Last {records.length} checks)
          </h3>
          <div className="flex flex-wrap gap-1">
            {records.map((r, i) => (
              <motion.div
                key={r.id}
                initial={{ scaleY: 0 }}
                animate={{ scaleY: 1 }}
                transition={{ delay: i * 0.01 }}
                className={`w-3 h-10 rounded-sm transition-all hover:scale-y-125 ${
                  r.status === "online" ? "bg-[hsl(var(--neon-green))]/60 hover:bg-[hsl(var(--neon-green))]" : "bg-destructive/60 hover:bg-destructive"
                }`}
                title={`${r.status} — ${new Date(r.checked_at).toLocaleString()}${r.response_time_ms ? ` (${r.response_time_ms}ms)` : ""}`}
              />
            ))}
          </div>
          {records.length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-4">No uptime records yet.</p>
          )}
        </motion.div>

        {/* Recent ping log */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="glass rounded-2xl p-6"
        >
          <h3 className="text-lg font-bold text-foreground mb-4 flex items-center gap-2">
            <Clock className="w-5 h-5 text-primary" />
            Recent Pings
          </h3>
          <div className="space-y-2 max-h-[400px] overflow-y-auto scrollbar-thin">
            {records.slice(0, 30).map((r, i) => (
              <motion.div
                key={r.id}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.02 }}
                className="flex items-center justify-between py-2.5 px-4 rounded-xl bg-card/30 hover:bg-card/50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  {r.status === "online" ? (
                    <CheckCircle className="w-4 h-4 text-[hsl(var(--neon-green))]" />
                  ) : (
                    <XCircle className="w-4 h-4 text-destructive" />
                  )}
                  <span className="text-sm font-medium text-foreground capitalize">{r.status}</span>
                  {r.response_time_ms !== null && (
                    <span className="text-xs text-muted-foreground">{r.response_time_ms}ms</span>
                  )}
                </div>
                <span className="text-xs text-muted-foreground">{new Date(r.checked_at).toLocaleString()}</span>
              </motion.div>
            ))}
            {records.length === 0 && (
              <p className="text-sm text-muted-foreground text-center py-8">No ping records available.</p>
            )}
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default StatusPage;
