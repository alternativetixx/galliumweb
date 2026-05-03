import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Activity, Clock, Bot, CheckCircle, XCircle, BarChart3, AlertTriangle, CalendarClock, Wifi, History, ChevronLeft } from "lucide-react";
import {
  ResponsiveContainer, AreaChart, Area, LineChart, Line, BarChart, Bar,
  PieChart, Pie, Cell, RadialBarChart, RadialBar, XAxis, YAxis,
  CartesianGrid, Tooltip, Legend
} from "recharts";
import { supabase } from "@/integrations/supabase/client";
import BotStatusBadge from "@/components/BotStatusBadge";
import StatusShareButtons from "@/components/StatusShareButtons";
import SlaBreakdown from "@/components/SlaBreakdown";
import { Button } from "@/components/ui/button";
import PageSeo from "@/components/PageSeo";
import { getEffectiveBotStatus } from "@/lib/status";
import PublicCaseLookup from "@/components/PublicCaseLookup";
import RssCard from "@/components/RssCard";

const StatusPage = () => {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const fullView = params.get("view") === "full";
  const activeTab = params.get("tab") === "graphs" ? "graphs" : "list";
  const [botData, setBotData] = useState<any>(null);
  const [records, setRecords] = useState<any[]>([]);
  const [incidents, setIncidents] = useState<any[]>([]);
  const [maintenance, setMaintenance] = useState<any[]>([]);
  const [manualStatus, setManualStatus] = useState<string | null>(null);

  const limit = fullView ? 1000 : 100;
  const load = () => {
    Promise.all([
      supabase.from("bot_instances").select("*").eq("bot_id", "main").maybeSingle(),
      supabase.from("uptime_records").select("*").order("checked_at", { ascending: false }).limit(limit),
      supabase.from("downtime_incidents").select("*").order("started_at", { ascending: false }).limit(fullView ? 100 : 10),
      supabase.from("maintenance_windows").select("*").gte("ends_at", new Date().toISOString()).order("starts_at").limit(5),
      supabase.from("site_settings").select("value").eq("key", "bot_status").maybeSingle(),
    ]).then(([bot, recs, inc, m, statusSetting]) => {
      if (bot.data) setBotData(bot.data);
      if (recs.data) setRecords(recs.data);
      if (inc.data) setIncidents(inc.data);
      if (m.data) setMaintenance(m.data);
      const nextManual = statusSetting.data?.value && typeof statusSetting.data.value === "object" && "status" in statusSetting.data.value ? (statusSetting.data.value as any).status : null;
      setManualStatus(nextManual);
    });
  };

  useEffect(() => {
    load();
    const interval = setInterval(load, 1000);
    const channel = supabase.channel(`status-page-rt-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "bot_instances" }, load)
      .on("postgres_changes", { event: "*", schema: "public", table: "uptime_records" }, load)
      .on("postgres_changes", { event: "*", schema: "public", table: "downtime_incidents" }, load)
      .on("postgres_changes", { event: "*", schema: "public", table: "maintenance_windows" }, load)
      .on("postgres_changes", { event: "*", schema: "public", table: "site_settings" }, load)
      .subscribe();
    return () => { clearInterval(interval); supabase.removeChannel(channel); };
  }, [fullView]);

  const onlineCount = records.filter((r) => r.status === "online").length;
  const uptimePercent = records.length > 0 ? ((onlineCount / records.length) * 100).toFixed(2) : "0";
  const responseRecords = records.filter((r) => r.response_time_ms);
  const avgResponse = responseRecords.length > 0 ? Math.round(responseRecords.reduce((a, r) => a + (r.response_time_ms || 0), 0) / responseRecords.length) : 0;
  const lastPing = botData?.last_ping ? new Date(botData.last_ping) : null;
  const wsLatency = botData?.websocket_latency_ms || 0;
  const chartData = records.slice(0, 60).reverse();
  const max = Math.max(...chartData.map((r) => r.response_time_ms || 0), 100);
  const effectiveStatus = getEffectiveBotStatus(botData, manualStatus);

  const graphStats = useMemo(() => {
    const now = Date.now();
    const byWindow = (ms: number) => incidents.filter((i) => now - new Date(i.started_at).getTime() <= ms);
    const week = byWindow(7 * 24 * 60 * 60 * 1000);
    const month = byWindow(30 * 24 * 60 * 60 * 1000);
    const year = byWindow(365 * 24 * 60 * 60 * 1000);
    const downtimeMinutes = Math.round(records.filter((r) => r.status !== "online").length);
    return [
      { label: "Week incidents", value: week.length },
      { label: "Month incidents", value: month.length },
      { label: "Year incidents", value: year.length },
      { label: "Recorded downtime", value: `${downtimeMinutes}m` },
    ];
  }, [incidents, records]);

  const chartFull = useMemo(() => {
    return records.slice(0, 200).reverse().map((r, i) => ({
      i,
      time: new Date(r.checked_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      latency: r.response_time_ms || 0,
      online: r.status === "online" ? 1 : 0,
    }));
  }, [records]);

  const statusPie = useMemo(() => {
    const on = records.filter((r) => r.status === "online").length;
    const off = records.length - on;
    return [
      { name: "Online", value: on, color: "hsl(150 80% 50%)" },
      { name: "Offline", value: off, color: "hsl(0 80% 60%)" },
    ];
  }, [records]);

  const incidentByDay = useMemo(() => {
    const map = new Map<string, number>();
    incidents.forEach((i) => {
      const d = new Date(i.started_at).toISOString().slice(0, 10);
      map.set(d, (map.get(d) || 0) + 1);
    });
    return Array.from(map.entries()).slice(-14).map(([day, count]) => ({ day: day.slice(5), count }));
  }, [incidents]);

  const uptimeRadial = useMemo(() => [{
    name: "Uptime", value: parseFloat(uptimePercent), fill: "hsl(187 100% 50%)",
  }], [uptimePercent]);

  return (
    <div className="min-h-screen pt-24 pb-16 relative">
      <PageSeo pageKey="status" title={`Status | Gallium ${effectiveStatus === "online" ? "Online" : effectiveStatus === "maintenance" ? "Maintenance" : "Offline"}`} description="Live uptime, incidents, external checks, and service health for Gallium." path="/status" />
      <div className="container mx-auto px-4 max-w-5xl relative z-10">
        <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} className="text-center mb-12">
          <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 300, delay: 0.1 }} className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-primary/10 border border-primary/30 mb-6"><Activity className="w-8 h-8 text-primary" /></motion.div>
          <h1 className="text-5xl md:text-6xl font-black mb-4 tracking-tight"><span className="gradient-text">Status</span></h1>
          <p className="text-muted-foreground text-lg">Real-time monitoring of Gallium Bot</p>
          <div className="flex flex-wrap justify-center items-center gap-3 mt-4">
            {fullView ? <Button size="sm" variant="outline" onClick={() => navigate("/status")}><ChevronLeft size={14} /> Back to summary</Button> : <Button size="sm" variant="outline" onClick={() => navigate("/status?view=full")}><History size={14} /> Full uptime history</Button>}
            <StatusShareButtons status={effectiveStatus} />
          </div>
          {fullView && (
            <div className="flex justify-center gap-2 mt-4">
              <Button size="sm" variant={activeTab === "list" ? "default" : "outline"} onClick={() => navigate("/status?view=full&tab=list")}>List view</Button>
              <Button size="sm" variant={activeTab === "graphs" ? "default" : "outline"} onClick={() => navigate("/status?view=full&tab=graphs")}>Graphical view</Button>
            </div>
          )}
        </motion.div>

        <div className="mb-8"><SlaBreakdown /></div>
        <div className="mb-8"><PublicCaseLookup /></div>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass rounded-2xl p-8 mb-8 relative overflow-hidden">
          <motion.div className="absolute inset-0 bg-gradient-to-r from-primary/3 to-secondary/3" animate={{ opacity: [0.5, 1, 0.5] }} transition={{ duration: 4, repeat: Infinity }} />
          <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-5">
              <motion.div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-primary/20 to-secondary/20 border border-primary/30 flex items-center justify-center" animate={{ rotate: [0, 3, -3, 0] }} transition={{ duration: 6, repeat: Infinity }}><Bot className="w-10 h-10 text-primary" /></motion.div>
              <div>
                <h2 className="text-2xl font-black text-foreground">{botData?.bot_name || "Gallium"}</h2>
                <BotStatusBadge size="lg" />
                {lastPing && <p className="text-xs text-muted-foreground mt-2">Last ping: {lastPing.toLocaleString()}</p>}
              </div>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-5 text-center">
              <div><div className="text-3xl font-black text-primary">{uptimePercent}%</div><div className="text-xs text-muted-foreground">Uptime</div></div>
              <div><div className="text-3xl font-black text-foreground">{avgResponse}<span className="text-sm">ms</span></div><div className="text-xs text-muted-foreground">Avg latency</div></div>
              <div><div className="text-3xl font-black text-foreground flex items-center justify-center gap-1"><Wifi size={18} />{wsLatency}<span className="text-sm">ms</span></div><div className="text-xs text-muted-foreground">WS latency</div></div>
              <div><div className="text-3xl font-black text-foreground">{botData?.guild_count || 0}</div><div className="text-xs text-muted-foreground">Servers</div></div>
              <div><div className={`text-3xl font-black ${effectiveStatus === "online" ? "text-[hsl(var(--neon-green))]" : effectiveStatus === "maintenance" ? "text-[hsl(var(--neon-orange))]" : "text-destructive"}`}>{effectiveStatus}</div><div className="text-xs text-muted-foreground">Live state</div></div>
            </div>
          </div>
        </motion.div>

        <div className="mb-8"><RssCard /></div>

        {(!fullView || activeTab === "list") && chartData.length > 0 && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass rounded-2xl p-6 mb-8">
            <h3 className="text-lg font-bold text-foreground mb-4 flex items-center gap-2"><BarChart3 className="w-5 h-5 text-primary" />Response time</h3>
            <div className="flex items-end gap-1 h-32">{chartData.map((r, i) => <motion.div key={r.id} initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ delay: i * 0.005 }} className={`flex-1 rounded-t-sm origin-bottom ${r.status === "online" ? "bg-primary/60 hover:bg-primary" : "bg-destructive/60 hover:bg-destructive"}`} style={{ height: `${Math.max(4, ((r.response_time_ms || 0) / max) * 100)}%` }} title={`${r.response_time_ms || 0}ms · ${new Date(r.checked_at).toLocaleString()}`} />)}</div>
          </motion.div>
        )}

        {fullView && activeTab === "graphs" && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6 mb-8">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {graphStats.map((item) => (
                <div key={item.label} className="glass rounded-2xl p-5 text-center">
                  <div className="text-3xl font-black text-primary">{item.value}</div>
                  <div className="text-xs text-muted-foreground mt-1">{item.label}</div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="glass rounded-2xl p-6">
                <h3 className="text-sm font-bold mb-3 flex items-center gap-2"><BarChart3 className="w-4 h-4 text-primary" />Latency over time (area)</h3>
                <ResponsiveContainer width="100%" height={220}>
                  <AreaChart data={chartFull}>
                    <defs>
                      <linearGradient id="lat" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="hsl(187 100% 50%)" stopOpacity={0.7} />
                        <stop offset="100%" stopColor="hsl(187 100% 50%)" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis dataKey="time" hide />
                    <YAxis stroke="hsl(var(--muted-foreground))" fontSize={11} />
                    <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }} />
                    <Area type="monotone" dataKey="latency" stroke="hsl(187 100% 50%)" fill="url(#lat)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>

              <div className="glass rounded-2xl p-6">
                <h3 className="text-sm font-bold mb-3 flex items-center gap-2"><Activity className="w-4 h-4 text-primary" />Online vs Offline (pie)</h3>
                <ResponsiveContainer width="100%" height={220}>
                  <PieChart>
                    <Pie data={statusPie} dataKey="value" nameKey="name" innerRadius={50} outerRadius={80} paddingAngle={3}>
                      {statusPie.map((e, i) => <Cell key={i} fill={e.color} />)}
                    </Pie>
                    <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }} />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="glass rounded-2xl p-6">
                <h3 className="text-sm font-bold mb-3 flex items-center gap-2"><AlertTriangle className="w-4 h-4 text-destructive" />Incidents per day (bar)</h3>
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={incidentByDay}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis dataKey="day" stroke="hsl(var(--muted-foreground))" fontSize={11} />
                    <YAxis stroke="hsl(var(--muted-foreground))" fontSize={11} allowDecimals={false} />
                    <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }} />
                    <Bar dataKey="count" fill="hsl(0 80% 60%)" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="glass rounded-2xl p-6">
                <h3 className="text-sm font-bold mb-3 flex items-center gap-2"><CheckCircle className="w-4 h-4 text-[hsl(var(--neon-green))]" />Uptime % (radial)</h3>
                <ResponsiveContainer width="100%" height={220}>
                  <RadialBarChart data={uptimeRadial} innerRadius={60} outerRadius={100} startAngle={90} endAngle={-270}>
                    <RadialBar dataKey="value" background={{ fill: "hsl(var(--muted))" }} cornerRadius={10} />
                    <text x="50%" y="50%" textAnchor="middle" dominantBaseline="middle" className="fill-foreground font-black text-2xl">
                      {uptimePercent}%
                    </text>
                  </RadialBarChart>
                </ResponsiveContainer>
              </div>

              <div className="glass rounded-2xl p-6 lg:col-span-2">
                <h3 className="text-sm font-bold mb-3 flex items-center gap-2"><Clock className="w-4 h-4 text-primary" />Online state timeline (line)</h3>
                <ResponsiveContainer width="100%" height={180}>
                  <LineChart data={chartFull}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis dataKey="time" stroke="hsl(var(--muted-foreground))" fontSize={11} />
                    <YAxis domain={[0, 1]} ticks={[0, 1]} stroke="hsl(var(--muted-foreground))" fontSize={11} />
                    <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }} />
                    <Line type="stepAfter" dataKey="online" stroke="hsl(150 80% 50%)" strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </motion.div>
        )}

        {maintenance.length > 0 && <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass rounded-2xl p-6 mb-8 border border-[hsl(var(--neon-orange))]/30"><h3 className="text-lg font-bold text-foreground mb-4 flex items-center gap-2"><CalendarClock className="w-5 h-5 text-[hsl(var(--neon-orange))]" />Scheduled Maintenance</h3><div className="space-y-2">{maintenance.map((m) => <div key={m.id} className="rounded-xl bg-card/30 p-3"><p className="text-sm font-semibold text-foreground">{m.title}</p><p className="text-xs text-muted-foreground">{new Date(m.starts_at).toLocaleString()} → {new Date(m.ends_at).toLocaleString()}</p>{m.description && <p className="text-xs text-foreground/70 mt-1">{m.description}</p>}</div>)}</div></motion.div>}

        {incidents.length > 0 && <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass rounded-2xl p-6 mb-8"><h3 className="text-lg font-bold text-foreground mb-4 flex items-center gap-2"><AlertTriangle className="w-5 h-5 text-destructive" />{fullView ? "All Incidents" : "Recent Incidents"}</h3><div className="space-y-2 max-h-96 overflow-y-auto">{incidents.map((i) => <div key={i.id} className="rounded-xl bg-card/30 p-3 flex items-center justify-between"><div><p className="text-sm text-foreground">{i.reason || "Downtime"}</p><p className="text-xs text-muted-foreground">{new Date(i.started_at).toLocaleString()}{i.ended_at && ` · ${Math.round((i.duration_seconds || 0) / 60)}m`}</p></div><span className={`text-xs font-bold ${i.resolved ? "text-[hsl(var(--neon-green))]" : "text-destructive"}`}>{i.resolved ? "Resolved" : "Ongoing"}</span></div>)}</div></motion.div>}

        {(!fullView || activeTab === "list") && <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass rounded-2xl p-6 mb-8"><h3 className="text-lg font-bold text-foreground mb-4 flex items-center gap-2"><BarChart3 className="w-5 h-5 text-primary" />Uptime History ({records.length} checks)</h3><div className="flex flex-wrap gap-1">{records.slice().reverse().map((r) => <motion.div key={r.id} initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} className={`w-2.5 h-10 rounded-sm transition-all hover:scale-y-125 ${r.status === "online" ? "bg-[hsl(var(--neon-green))]/60 hover:bg-[hsl(var(--neon-green))]" : "bg-destructive/60 hover:bg-destructive"}`} title={`${r.status} — ${new Date(r.checked_at).toLocaleString()}${r.response_time_ms ? ` (${r.response_time_ms}ms)` : ""}`} />)}</div></motion.div>}

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass rounded-2xl p-6"><h3 className="text-lg font-bold text-foreground mb-4 flex items-center gap-2"><Clock className="w-5 h-5 text-primary" />Recent Pings</h3><div className="space-y-2 max-h-[400px] overflow-y-auto">{records.slice(0, fullView ? 200 : 30).map((r) => <div key={r.id} className="flex items-center justify-between py-2 px-3 rounded-xl bg-card/30 hover:bg-card/50 transition-colors"><div className="flex items-center gap-3">{r.status === "online" ? <CheckCircle className="w-4 h-4 text-[hsl(var(--neon-green))]" /> : <XCircle className="w-4 h-4 text-destructive" />}<span className="text-sm font-medium text-foreground capitalize">{r.status}</span>{r.response_time_ms !== null && <span className="text-xs text-muted-foreground">{r.response_time_ms}ms</span>}{r.api_endpoint && <span className="text-xs text-muted-foreground/70">{r.api_endpoint}</span>}</div><span className="text-xs text-muted-foreground">{new Date(r.checked_at).toLocaleString()}</span></div>)}</div></motion.div>
      </div>
    </div>
  );
};

export default StatusPage;
