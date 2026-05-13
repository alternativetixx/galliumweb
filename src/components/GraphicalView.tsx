import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { BarChart3, RefreshCw, X } from "lucide-react";
import {
  ResponsiveContainer, LineChart, Line, BarChart, Bar, PieChart, Pie, Cell,
  AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid, Legend,
} from "recharts";

type Series = { name: string; value: number };
type TimePoint = { date: string; value: number };

interface PageData {
  title: string;
  series?: Series[];
  seriesLabel?: string;
  timeline?: TimePoint[];
  timelineLabel?: string;
  pie?: Series[];
  pieLabel?: string;
  kpis?: { label: string; value: number | string }[];
}

const COLORS = ["hsl(var(--primary))", "hsl(142 70% 50%)", "hsl(280 90% 60%)", "hsl(50 95% 55%)", "hsl(0 80% 60%)", "hsl(200 90% 55%)"];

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

const pageViewsBlock = async (filterPath?: string) => {
  let q = supabase.from("page_views").select("*").order("view_date", { ascending: false }).limit(800);
  if (filterPath) q = q.eq("page_path", filterPath);
  const { data } = await q;
  const rows = data || [];
  const days: Record<string, number> = {};
  lastNDays(14).forEach(d => { days[d] = 0; });
  rows.forEach((r: any) => { if (r.view_date in days) days[r.view_date] += r.view_count; });
  return {
    rows,
    timeline: Object.entries(days).map(([date, value]) => ({ date: date.slice(5), value })),
    total: rows.reduce((s, r: any) => s + r.view_count, 0),
    today: rows.filter((r: any) => r.view_date === new Date().toISOString().slice(0, 10)).reduce((s, r: any) => s + r.view_count, 0),
    last7: rows.filter((r: any) => r.view_date >= lastNDays(7)[0]).reduce((s, r: any) => s + r.view_count, 0),
  };
};

const loadFor = async (pathname: string): Promise<PageData> => {
  const lower = pathname.toLowerCase();

  // ---- Public pages: tailored ----
  if (lower === "/commands") {
    const [{ data: cmds }, pv] = await Promise.all([
      supabase.from("commands").select("*").limit(1000),
      pageViewsBlock("/commands"),
    ]);
    const list = cmds || [];
    const byCat: Record<string, number> = {};
    list.forEach((c: any) => { byCat[c.category || "General"] = (byCat[c.category || "General"] || 0) + 1; });
    const enabled = list.filter((c: any) => c.enabled).length;
    return {
      title: "Commands — insights",
      timeline: pv.timeline,
      timelineLabel: "Page views (14d)",
      series: Object.entries(byCat).sort((a, b) => b[1] - a[1]).map(([name, value]) => ({ name, value })),
      seriesLabel: "Commands per category",
      pie: Object.entries(byCat).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([name, value]) => ({ name, value })),
      pieLabel: "Top categories",
      kpis: [
        { label: "Total commands", value: list.length },
        { label: "Enabled", value: enabled },
        { label: "Categories", value: Object.keys(byCat).length },
        { label: "Page views (14d)", value: pv.total },
      ],
    };
  }

  if (lower === "/blog") {
    const [{ data: posts }, pv] = await Promise.all([
      supabase.from("blog_posts").select("*").limit(500),
      pageViewsBlock("/blog"),
    ]);
    const all = posts || [];
    const pub = all.filter((p: any) => p.published);
    return {
      title: "Blog — insights",
      timeline: pv.timeline,
      timelineLabel: "Blog page views (14d)",
      pie: [{ name: "Published", value: pub.length }, { name: "Drafts", value: all.length - pub.length }],
      pieLabel: "Posts state",
      series: pub.slice(0, 8).map((p: any) => ({ name: p.title.slice(0, 18), value: 1 })),
      kpis: [
        { label: "Total posts", value: all.length },
        { label: "Published", value: pub.length },
        { label: "Page views (14d)", value: pv.total },
        { label: "Today", value: pv.today },
      ],
    };
  }

  if (lower === "/status") {
    const [{ data: up }, { data: inc }, pv] = await Promise.all([
      supabase.from("uptime_records").select("*").order("checked_at", { ascending: false }).limit(500),
      supabase.from("downtime_incidents").select("*").order("started_at", { ascending: false }).limit(200),
      pageViewsBlock("/status"),
    ]);
    const upRows = up || [];
    const online = upRows.filter((r: any) => r.status === "online").length;
    const offline = upRows.length - online;
    const incRows = inc || [];
    return {
      title: "Status — insights",
      timeline: pv.timeline,
      timelineLabel: "Page views (14d)",
      pie: [{ name: "Online", value: online }, { name: "Offline", value: offline }],
      pieLabel: "Uptime checks",
      series: [
        { name: "Open", value: incRows.filter((r: any) => !r.resolved).length },
        { name: "Resolved", value: incRows.filter((r: any) => r.resolved).length },
      ],
      seriesLabel: "Incidents",
      kpis: [
        { label: "Uptime %", value: upRows.length ? ((online / upRows.length) * 100).toFixed(2) + "%" : "—" },
        { label: "Incidents", value: incRows.length },
        { label: "Open", value: incRows.filter((r: any) => !r.resolved).length },
        { label: "Page views (14d)", value: pv.total },
      ],
    };
  }

  if (lower === "/docs") {
    const [{ data: faq }, pv] = await Promise.all([
      supabase.from("faq_entries").select("*"),
      pageViewsBlock("/docs"),
    ]);
    return {
      title: "Docs — insights",
      timeline: pv.timeline,
      timelineLabel: "Page views (14d)",
      kpis: [
        { label: "FAQ entries", value: (faq || []).length },
        { label: "Page views (14d)", value: pv.total },
        { label: "Last 7 days", value: pv.last7 },
        { label: "Today", value: pv.today },
      ],
    };
  }

  if (lower === "/about") {
    const [{ data: team }, pv] = await Promise.all([
      supabase.from("team_members").select("*"),
      pageViewsBlock("/about"),
    ]);
    return {
      title: "About — insights",
      timeline: pv.timeline,
      timelineLabel: "Page views (14d)",
      kpis: [
        { label: "Team members", value: (team || []).length },
        { label: "Page views (14d)", value: pv.total },
        { label: "Last 7 days", value: pv.last7 },
        { label: "Today", value: pv.today },
      ],
    };
  }

  // Generic public page (home, support, privacy, terms, etc.)
  if (!lower.startsWith("/admin")) {
    const pv = await pageViewsBlock();
    const byPath: Record<string, number> = {};
    pv.rows.forEach((r: any) => { byPath[r.page_path] = (byPath[r.page_path] || 0) + r.view_count; });
    const top = Object.entries(byPath).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([name, value]) => ({ name, value }));
    const thisPage = byPath[pathname] || 0;
    return {
      title: `Site analytics — ${pathname}`,
      timeline: pv.timeline,
      timelineLabel: "All page views (14d)",
      series: top,
      seriesLabel: "Top pages",
      pie: top,
      pieLabel: "Traffic share",
      kpis: [
        { label: "Total views (14d)", value: pv.total },
        { label: "This page", value: thisPage },
        { label: "Last 7 days", value: pv.last7 },
        { label: "Today", value: pv.today },
      ],
    };
  }

  // ---- Admin pages ----
  if (lower.includes("/admin/analytics") || lower === "/admin/dashboard") {
    const pv = await pageViewsBlock();
    const byPath: Record<string, number> = {};
    pv.rows.forEach((r: any) => { byPath[r.page_path] = (byPath[r.page_path] || 0) + r.view_count; });
    const top = Object.entries(byPath).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([name, value]) => ({ name, value }));
    return {
      title: "Analytics — last 14 days",
      timeline: pv.timeline,
      timelineLabel: "Total views per day",
      pie: top.slice(0, 6),
      pieLabel: "Traffic distribution",
      series: top,
      seriesLabel: "Top pages",
      kpis: [
        { label: "Total views", value: pv.total },
        { label: "Unique pages", value: Object.keys(byPath).length },
        { label: "Today", value: pv.today },
        { label: "Last 7 days", value: pv.last7 },
      ],
    };
  }

  if (lower.includes("/admin/security") || lower.includes("login")) {
    const { data } = await supabase.from("login_history").select("*").order("created_at", { ascending: false }).limit(500);
    const rows = data || [];
    const ok = rows.filter((r: any) => r.success).length;
    const fail = rows.length - ok;
    const byEmail: Record<string, number> = {};
    rows.forEach((r: any) => { byEmail[r.email] = (byEmail[r.email] || 0) + 1; });
    return {
      title: "Login attempts — last 14 days",
      timeline: bucketByDay(rows, "created_at"),
      timelineLabel: "Attempts per day",
      pie: [{ name: "Success", value: ok }, { name: "Failed", value: fail }],
      pieLabel: "Outcome",
      series: Object.entries(byEmail).slice(0, 6).map(([name, value]) => ({ name: name.split("@")[0], value })),
      seriesLabel: "Top accounts",
      kpis: [
        { label: "Total", value: rows.length },
        { label: "Successful", value: ok },
        { label: "Failed", value: fail },
        { label: "Success rate", value: rows.length ? ((ok / rows.length) * 100).toFixed(1) + "%" : "—" },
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
      timelineLabel: "Errors per day",
      pie: [{ name: "Online", value: online }, { name: "Offline", value: offline }],
      pieLabel: "Uptime checks",
      kpis: [
        { label: "Uptime checks", value: upRows.length },
        { label: "Uptime %", value: upRows.length ? ((online / upRows.length) * 100).toFixed(2) + "%" : "—" },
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
      timelineLabel: "Combined per day",
      pie: [
        { name: "Open incidents", value: i.filter((r: any) => !r.resolved).length },
        { name: "Resolved", value: i.filter((r: any) => r.resolved).length },
        { name: "Errors", value: e.length },
      ],
      pieLabel: "State",
      kpis: [
        { label: "Incidents", value: i.length },
        { label: "Errors", value: e.length },
        { label: "Open", value: i.filter((r: any) => !r.resolved).length },
        { label: "Resolved", value: i.filter((r: any) => r.resolved).length },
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
      timelineLabel: "Sends per day",
      pie: [{ name: "Succeeded", value: totalOk }, { name: "Failed", value: totalFail }],
      pieLabel: "Outcome",
      series: Object.entries(byEvent).slice(0, 8).map(([name, value]) => ({ name, value })),
      seriesLabel: "By event type",
      kpis: [
        { label: "Total sends", value: rows.length },
        { label: "Succeeded", value: totalOk },
        { label: "Failed", value: totalFail },
        { label: "Success rate", value: (totalOk + totalFail) ? ((totalOk / (totalOk + totalFail)) * 100).toFixed(1) + "%" : "—" },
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
    timelineLabel: "Actions per day",
    series: Object.entries(byAction).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([name, value]) => ({ name, value })),
    seriesLabel: "By action",
    pie: Object.entries(byAction).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([name, value]) => ({ name, value })),
    pieLabel: "Top actions",
    kpis: [
      { label: "Actions", value: rows.length },
      { label: "Distinct types", value: Object.keys(byAction).length },
    ],
  };
};

const REFRESH_OPTIONS = [
  { label: "Off", value: 0 },
  { label: "10s", value: 10 },
  { label: "30s", value: 30 },
  { label: "1m", value: 60 },
  { label: "5m", value: 300 },
];

const GraphicalView = () => {
  const [open, setOpen] = useState(false);
  const [data, setData] = useState<PageData | null>(null);
  const [loading, setLoading] = useState(false);
  const [refreshSec, setRefreshSec] = useState(0);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const location = useLocation();
  const timerRef = useRef<number | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    const d = await loadFor(location.pathname);
    setData(d);
    setLastUpdated(new Date());
    setLoading(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!open) return;
    refresh();
  }, [open, refresh]);

  useEffect(() => {
    if (!open || refreshSec === 0) {
      if (timerRef.current) { window.clearInterval(timerRef.current); timerRef.current = null; }
      return;
    }
    timerRef.current = window.setInterval(refresh, refreshSec * 1000);
    return () => { if (timerRef.current) window.clearInterval(timerRef.current); };
  }, [open, refreshSec, refresh]);

  if (location.pathname === "/admin") return null;

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        aria-label="Graphical view"
        title="Graphical view of this page"
        className="fixed top-1/2 -translate-y-1/2 right-0 z-[55] flex items-center gap-1.5 pl-2.5 pr-3 py-2 rounded-l-lg bg-primary/90 text-primary-foreground shadow-[0_0_20px_hsl(var(--primary)/0.4)] hover:pl-3 hover:pr-4 transition-all text-xs font-semibold backdrop-blur"
      >
        <BarChart3 size={14} />
        <span className="hidden md:inline">Graphical view</span>
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 flex-wrap">
              <BarChart3 className="text-primary" size={18} />
              <span className="flex-1">{data?.title || "Graphical view"}</span>
            </DialogTitle>
          </DialogHeader>

          <div className="flex items-center gap-2 flex-wrap text-xs border-b border-border/40 pb-3">
            <Button size="sm" variant="outline" onClick={refresh} disabled={loading} className="h-7">
              <RefreshCw size={12} className={loading ? "animate-spin" : ""} /> Refresh
            </Button>
            <span className="text-muted-foreground">Auto:</span>
            {REFRESH_OPTIONS.map(o => (
              <button
                key={o.value}
                onClick={() => setRefreshSec(o.value)}
                className={`px-2 py-1 rounded border transition-colors ${refreshSec === o.value ? "bg-primary text-primary-foreground border-primary" : "border-border/40 hover:bg-muted/50"}`}
              >
                {o.label}
              </button>
            ))}
            {lastUpdated && <span className="ml-auto text-muted-foreground">Updated {lastUpdated.toLocaleTimeString()}</span>}
          </div>

          {loading && !data && <div className="py-12 text-center text-sm text-muted-foreground animate-pulse">Loading charts…</div>}

          {data && (
            <div className="space-y-4 animate-fade-in pt-2">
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
                  <div className="text-xs font-semibold mb-2 text-muted-foreground">{data.timelineLabel || "Timeline"}</div>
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
                    <div className="text-xs font-semibold mb-2 text-muted-foreground">{data.seriesLabel || "Breakdown"}</div>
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
                    <div className="text-xs font-semibold mb-2 text-muted-foreground">{data.pieLabel || "Distribution"}</div>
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
