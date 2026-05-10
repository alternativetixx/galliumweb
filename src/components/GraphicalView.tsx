import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { BarChart3, X } from "lucide-react";
import {
  ResponsiveContainer, LineChart, Line, BarChart, Bar, PieChart, Pie, Cell,
  AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid, Legend,
} from "recharts";

type Series = { name: string; value: number };
type TimePoint = { date: string; value: number };

interface PageData {
  title: string;
  series?: Series[];
  timeline?: TimePoint[];
  pie?: Series[];
  kpis?: { label: string; value: number | string }[];
}

const COLORS = ["hsl(var(--primary))", "hsl(var(--neon-green, 142 70% 50%))", "hsl(280 90% 60%)", "hsl(50 95% 55%)", "hsl(0 80% 60%)", "hsl(200 90% 55%)"];

const lastNDays = (n: number): string[] => {
  const arr: string[] = [];
  for (let i = n - 1; i >= 0; i--) arr.push(new Date(Date.now() - i * 86400000).toISOString().slice(0, 10));
  return arr;
};

const bucketByDay = (rows: any[], dateField: string, days = 14): TimePoint[] => {
  const map: Record<string, number> = {};
  lastNDays(days).forEach(d => { map[d] = 0; });
  rows.forEach(r => {
    const d = (r[dateField] || "").slice(0, 10);
    if (d in map) map[d]++;
  });
  return Object.entries(map).map(([date, value]) => ({ date: date.slice(5), value }));
};

const loadFor = async (pathname: string): Promise<PageData> => {
  const lower = pathname.toLowerCase();

  if (lower.includes("/admin/analytics") || lower === "/admin/dashboard" || lower === "/" || lower === "/status" || !lower.startsWith("/admin")) {
    const { data } = await supabase.from("page_views").select("*").order("view_date", { ascending: false }).limit(500);
    const rows = data || [];
    const days: Record<string, number> = {};
    lastNDays(14).forEach(d => { days[d] = 0; });
    rows.forEach((r: any) => { if (r.view_date in days) days[r.view_date] += r.view_count; });
    const byPath: Record<string, number> = {};
    rows.forEach((r: any) => { byPath[r.page_path] = (byPath[r.page_path] || 0) + r.view_count; });
    const top = Object.entries(byPath).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([name, value]) => ({ name, value }));
    return {
      title: "Page views — last 14 days",
      timeline: Object.entries(days).map(([date, value]) => ({ date: date.slice(5), value })),
      pie: top,
      series: top,
      kpis: [
        { label: "Total views", value: rows.reduce((s, r: any) => s + r.view_count, 0) },
        { label: "Unique pages", value: new Set(rows.map((r: any) => r.page_path)).size },
        { label: "Today", value: rows.filter((r: any) => r.view_date === new Date().toISOString().slice(0, 10)).reduce((s, r: any) => s + r.view_count, 0) },
      ],
    };
  }

  if (lower.includes("/admin/security") || lower.includes("login")) {
    const { data } = await supabase.from("login_history").select("*").order("created_at", { ascending: false }).limit(500);
    const rows = data || [];
    const ok = rows.filter((r: any) => r.success).length;
    const fail = rows.length - ok;
    return {
      title: "Login attempts — last 14 days",
      timeline: bucketByDay(rows, "created_at"),
      pie: [{ name: "Success", value: ok }, { name: "Failed", value: fail }],
      kpis: [
        { label: "Total", value: rows.length },
        { label: "Successful", value: ok },
        { label: "Failed", value: fail },
      ],
    };
  }

  if (lower.includes("/admin/monitoring")) {
    const [{ data: up }, { data: inc }, { data: err }] = await Promise.all([
      supabase.from("uptime_records").select("*").order("checked_at", { ascending: false }).limit(500),
      supabase.from("downtime_incidents").select("*").order("started_at", { ascending: false }).limit(200),
      supabase.from("error_logs").select("*").order("created_at", { ascending: false }).limit(500),
    ]);
    const upRows = up || [];
    const online = upRows.filter((r: any) => r.status === "online").length;
    const offline = upRows.length - online;
    return {
      title: "Monitoring — last 14 days",
      timeline: bucketByDay(err || [], "created_at"),
      pie: [{ name: "Online checks", value: online }, { name: "Offline checks", value: offline }],
      kpis: [
        { label: "Uptime checks", value: upRows.length },
        { label: "Incidents", value: (inc || []).length },
        { label: "Errors", value: (err || []).length },
      ],
    };
  }

  if (lower.includes("/admin/cases") || lower.includes("incident")) {
    const [{ data: inc }, { data: err }] = await Promise.all([
      supabase.from("downtime_incidents").select("*").order("started_at", { ascending: false }).limit(300),
      supabase.from("error_logs").select("*").order("created_at", { ascending: false }).limit(300),
    ]);
    const i = inc || [];
    const e = err || [];
    return {
      title: "Incidents & errors — last 14 days",
      timeline: bucketByDay([...i.map((r: any) => ({ created_at: r.started_at })), ...e], "created_at"),
      pie: [
        { name: "Open incidents", value: i.filter((r: any) => !r.resolved).length },
        { name: "Resolved", value: i.filter((r: any) => r.resolved).length },
        { name: "Errors", value: e.length },
      ],
      kpis: [
        { label: "Incidents", value: i.length },
        { label: "Errors", value: e.length },
        { label: "Open", value: i.filter((r: any) => !r.resolved).length },
      ],
    };
  }

  if (lower.includes("/admin/comms") || lower.includes("webhook")) {
    const { data } = await supabase.from("webhook_send_log").select("*").order("created_at", { ascending: false }).limit(500);
    const rows = data || [];
    const totalOk = rows.reduce((s, r: any) => s + (r.succeeded || 0), 0);
    const totalFail = rows.reduce((s, r: any) => s + (r.failed || 0), 0);
    const byEvent: Record<string, number> = {};
    rows.forEach((r: any) => { byEvent[r.event_type] = (byEvent[r.event_type] || 0) + 1; });
    return {
      title: "Webhook deliveries — last 14 days",
      timeline: bucketByDay(rows, "created_at"),
      pie: [{ name: "Succeeded", value: totalOk }, { name: "Failed", value: totalFail }],
      series: Object.entries(byEvent).slice(0, 8).map(([name, value]) => ({ name, value })),
      kpis: [
        { label: "Total sends", value: rows.length },
        { label: "Succeeded", value: totalOk },
        { label: "Failed", value: totalFail },
      ],
    };
  }

  // Default: admin activity log
  const { data } = await supabase.from("admin_activity_log").select("*").order("created_at", { ascending: false }).limit(500);
  const rows = data || [];
  const byAction: Record<string, number> = {};
  rows.forEach((r: any) => { byAction[r.action] = (byAction[r.action] || 0) + 1; });
  return {
    title: "Admin activity — last 14 days",
    timeline: bucketByDay(rows, "created_at"),
    series: Object.entries(byAction).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([name, value]) => ({ name, value })),
    pie: Object.entries(byAction).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([name, value]) => ({ name, value })),
    kpis: [
      { label: "Actions", value: rows.length },
      { label: "Distinct types", value: Object.keys(byAction).length },
    ],
  };
};

const GraphicalView = () => {
  const [open, setOpen] = useState(false);
  const [data, setData] = useState<PageData | null>(null);
  const [loading, setLoading] = useState(false);
  const location = useLocation();

  // Hide on admin login page (not useful)
  if (location.pathname === "/admin") return null;

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    loadFor(location.pathname).then(d => { setData(d); setLoading(false); });
  }, [open, location.pathname]);

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        aria-label="Graphical view"
        className="fixed bottom-5 right-5 z-[60] inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary text-primary-foreground shadow-[0_0_20px_hsl(var(--primary)/0.4)] hover:scale-105 transition-transform text-sm font-semibold"
      >
        <BarChart3 size={16} /> Graphical view
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <BarChart3 className="text-primary" size={18} />
              {data?.title || "Graphical view"}
            </DialogTitle>
          </DialogHeader>

          {loading && <div className="py-12 text-center text-sm text-muted-foreground animate-pulse">Loading charts…</div>}

          {!loading && data && (
            <div className="space-y-4 animate-fade-in">
              {data.kpis && (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {data.kpis.map(k => (
                    <div key={k.label} className="glass rounded-xl p-3 border border-border/40">
                      <div className="text-2xl font-bold text-primary">{typeof k.value === "number" ? k.value.toLocaleString() : k.value}</div>
                      <div className="text-xs text-muted-foreground">{k.label}</div>
                    </div>
                  ))}
                </div>
              )}

              {data.timeline && data.timeline.length > 0 && (
                <div className="glass rounded-xl p-4 border border-border/40">
                  <div className="text-xs font-semibold mb-2 text-muted-foreground">Timeline</div>
                  <ResponsiveContainer width="100%" height={220}>
                    <AreaChart data={data.timeline}>
                      <defs>
                        <linearGradient id="gv-area" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity={0.6} />
                          <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.3} />
                      <XAxis dataKey="date" stroke="hsl(var(--muted-foreground))" fontSize={11} />
                      <YAxis stroke="hsl(var(--muted-foreground))" fontSize={11} allowDecimals={false} />
                      <Tooltip contentStyle={{ background: "hsl(var(--background))", border: "1px solid hsl(var(--border))", borderRadius: 8 }} />
                      <Area type="monotone" dataKey="value" stroke="hsl(var(--primary))" fill="url(#gv-area)" strokeWidth={2} isAnimationActive />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              )}

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {data.series && data.series.length > 0 && (
                  <div className="glass rounded-xl p-4 border border-border/40">
                    <div className="text-xs font-semibold mb-2 text-muted-foreground">Breakdown (bar)</div>
                    <ResponsiveContainer width="100%" height={240}>
                      <BarChart data={data.series}>
                        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.3} />
                        <XAxis dataKey="name" stroke="hsl(var(--muted-foreground))" fontSize={10} interval={0} angle={-20} textAnchor="end" height={60} />
                        <YAxis stroke="hsl(var(--muted-foreground))" fontSize={11} allowDecimals={false} />
                        <Tooltip contentStyle={{ background: "hsl(var(--background))", border: "1px solid hsl(var(--border))", borderRadius: 8 }} />
                        <Bar dataKey="value" fill="hsl(var(--primary))" radius={[6, 6, 0, 0]} isAnimationActive />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}

                {data.pie && data.pie.length > 0 && (
                  <div className="glass rounded-xl p-4 border border-border/40">
                    <div className="text-xs font-semibold mb-2 text-muted-foreground">Distribution (pie)</div>
                    <ResponsiveContainer width="100%" height={240}>
                      <PieChart>
                        <Pie data={data.pie} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={85} label isAnimationActive>
                          {data.pie.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                        </Pie>
                        <Tooltip contentStyle={{ background: "hsl(var(--background))", border: "1px solid hsl(var(--border))", borderRadius: 8 }} />
                        <Legend wrapperStyle={{ fontSize: 11 }} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>

              {data.timeline && data.timeline.length > 0 && (
                <div className="glass rounded-xl p-4 border border-border/40">
                  <div className="text-xs font-semibold mb-2 text-muted-foreground">Trend (line)</div>
                  <ResponsiveContainer width="100%" height={180}>
                    <LineChart data={data.timeline}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.3} />
                      <XAxis dataKey="date" stroke="hsl(var(--muted-foreground))" fontSize={11} />
                      <YAxis stroke="hsl(var(--muted-foreground))" fontSize={11} allowDecimals={false} />
                      <Tooltip contentStyle={{ background: "hsl(var(--background))", border: "1px solid hsl(var(--border))", borderRadius: 8 }} />
                      <Line type="monotone" dataKey="value" stroke="hsl(var(--primary))" strokeWidth={2} dot={{ r: 3 }} isAnimationActive />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          )}

          <div className="flex justify-end pt-2">
            <Button variant="outline" size="sm" onClick={() => setOpen(false)}><X size={14} /> Close</Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default GraphicalView;