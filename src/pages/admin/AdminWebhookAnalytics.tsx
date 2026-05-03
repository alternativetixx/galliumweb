import { useEffect, useMemo, useState } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { BarChart3, CheckCircle, XCircle, Activity, Webhook } from "lucide-react";
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid,
  PieChart, Pie, Cell, Legend, AreaChart, Area,
} from "recharts";

const AdminWebhookAnalytics = () => {
  const [logs, setLogs] = useState<any[]>([]);
  const [days, setDays] = useState(7);

  const load = () => {
    const since = new Date(Date.now() - days * 86400000).toISOString();
    supabase.from("webhook_send_log")
      .select("*")
      .gte("created_at", since)
      .order("created_at", { ascending: false })
      .limit(1000)
      .then(({ data }) => { if (data) setLogs(data); });
  };

  useEffect(() => {
    load();
    const ch = supabase.channel("wh-analytics-rt")
      .on("postgres_changes", { event: "*", schema: "public", table: "webhook_send_log" }, load)
      .subscribe();
    return () => { supabase.removeChannel(ch); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [days]);

  const totals = useMemo(() => {
    const dest = logs.reduce((a, l) => a + (l.destinations || 0), 0);
    const ok = logs.reduce((a, l) => a + (l.succeeded || 0), 0);
    const fail = logs.reduce((a, l) => a + (l.failed || 0), 0);
    const successRate = dest ? Math.round((ok / dest) * 100) : 100;
    return { sent: logs.length, dest, ok, fail, successRate };
  }, [logs]);

  const byEvent = useMemo(() => {
    const m = new Map<string, { event: string; ok: number; fail: number }>();
    logs.forEach(l => {
      const k = l.event_type || "unknown";
      const r = m.get(k) || { event: k, ok: 0, fail: 0 };
      r.ok += l.succeeded || 0; r.fail += l.failed || 0;
      m.set(k, r);
    });
    return Array.from(m.values()).sort((a, b) => (b.ok + b.fail) - (a.ok + a.fail));
  }, [logs]);

  const byDay = useMemo(() => {
    const m = new Map<string, { day: string; ok: number; fail: number }>();
    logs.forEach(l => {
      const d = new Date(l.created_at).toISOString().slice(5, 10);
      const r = m.get(d) || { day: d, ok: 0, fail: 0 };
      r.ok += l.succeeded || 0; r.fail += l.failed || 0;
      m.set(d, r);
    });
    return Array.from(m.values()).sort((a, b) => a.day.localeCompare(b.day));
  }, [logs]);

  const pie = [
    { name: "Succeeded", value: totals.ok, color: "hsl(150 80% 50%)" },
    { name: "Failed", value: totals.fail, color: "hsl(0 80% 60%)" },
  ];

  return (
    <AdminLayout>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Webhook Analytics</h1>
          <p className="text-sm text-muted-foreground">Delivery health across all configured webhooks.</p>
        </div>
        <select
          value={days} onChange={e => setDays(Number(e.target.value))}
          className="bg-muted/50 border border-border rounded-lg px-3 py-1.5 text-sm"
        >
          <option value={1}>Last 24h</option>
          <option value={7}>Last 7 days</option>
          <option value={30}>Last 30 days</option>
          <option value={90}>Last 90 days</option>
        </select>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-6">
        <Stat icon={Webhook} label="Sends" value={totals.sent} />
        <Stat icon={Activity} label="Destinations" value={totals.dest} />
        <Stat icon={CheckCircle} label="Succeeded" value={totals.ok} accent="text-[hsl(var(--neon-green))]" />
        <Stat icon={XCircle} label="Failed" value={totals.fail} accent="text-destructive" />
        <Stat icon={BarChart3} label="Success rate" value={`${totals.successRate}%`} accent="text-primary" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        <div className="glass rounded-2xl p-6">
          <h3 className="text-sm font-bold mb-3">Activity over time</h3>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={byDay}>
              <defs>
                <linearGradient id="ok" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="hsl(150 80% 50%)" stopOpacity={0.6}/><stop offset="100%" stopColor="hsl(150 80% 50%)" stopOpacity={0}/></linearGradient>
                <linearGradient id="ko" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="hsl(0 80% 60%)" stopOpacity={0.6}/><stop offset="100%" stopColor="hsl(0 80% 60%)" stopOpacity={0}/></linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="day" stroke="hsl(var(--muted-foreground))" fontSize={11} />
              <YAxis stroke="hsl(var(--muted-foreground))" fontSize={11} />
              <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }} />
              <Area type="monotone" dataKey="ok" stroke="hsl(150 80% 50%)" fill="url(#ok)" />
              <Area type="monotone" dataKey="fail" stroke="hsl(0 80% 60%)" fill="url(#ko)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="glass rounded-2xl p-6">
          <h3 className="text-sm font-bold mb-3">Success vs failure</h3>
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie data={pie} dataKey="value" innerRadius={50} outerRadius={80} paddingAngle={3}>
                {pie.map((p, i) => <Cell key={i} fill={p.color} />)}
              </Pie>
              <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }} />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="glass rounded-2xl p-6 mb-6">
        <h3 className="text-sm font-bold mb-3">By event type</h3>
        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={byEvent}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
            <XAxis dataKey="event" stroke="hsl(var(--muted-foreground))" fontSize={11} angle={-15} textAnchor="end" height={60} />
            <YAxis stroke="hsl(var(--muted-foreground))" fontSize={11} />
            <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }} />
            <Legend />
            <Bar dataKey="ok" name="Succeeded" stackId="a" fill="hsl(150 80% 50%)" />
            <Bar dataKey="fail" name="Failed" stackId="a" fill="hsl(0 80% 60%)" />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="glass rounded-2xl p-6">
        <h3 className="text-sm font-bold mb-3">Recent errors</h3>
        <div className="space-y-1.5 max-h-72 overflow-auto">
          {logs.filter(l => l.failed > 0).slice(0, 30).map(l => (
            <div key={l.id} className="flex items-center justify-between text-xs p-2 rounded bg-card/30">
              <div className="truncate"><span className="font-mono text-primary">{l.event_type}</span> · <span className="text-muted-foreground">{l.embed_title || "—"}</span></div>
              <div className="flex items-center gap-3 text-muted-foreground">
                <span>{l.succeeded}/{l.destinations} ok</span>
                <span>{new Date(l.created_at).toLocaleString()}</span>
              </div>
            </div>
          ))}
          {logs.filter(l => l.failed > 0).length === 0 && <p className="text-xs text-muted-foreground">No failures in window.</p>}
        </div>
      </div>
    </AdminLayout>
  );
};

const Stat = ({ icon: Icon, label, value, accent = "text-foreground" }: any) => (
  <div className="glass rounded-2xl p-4">
    <div className="flex items-center gap-2 text-xs text-muted-foreground"><Icon size={14} /> {label}</div>
    <div className={`text-2xl font-black mt-1 ${accent}`}>{value}</div>
  </div>
);

export default AdminWebhookAnalytics;