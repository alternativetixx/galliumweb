import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { BarChart3, RefreshCw, X, Pause, Play, Download, FileImage, FileText } from "lucide-react";
import {
  ResponsiveContainer, LineChart, Line, BarChart, Bar, PieChart, Pie, Cell,
  AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid, Legend,
} from "recharts";
import html2canvas from "html2canvas";
import jsPDF from "jspdf";
import { toast } from "sonner";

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
  kpis?: { label: string; value: number | string; hint?: string }[];
}

const COLORS = ["hsl(var(--primary))", "hsl(142 70% 50%)", "hsl(280 90% 60%)", "hsl(50 95% 55%)", "hsl(0 80% 60%)", "hsl(200 90% 55%)", "hsl(320 80% 60%)", "hsl(180 70% 50%)"];

const TIME_RANGES = [
  { label: "24h", days: 1 },
  { label: "7d", days: 7 },
  { label: "14d", days: 14 },
  { label: "30d", days: 30 },
  { label: "90d", days: 90 },
];

const lastNDays = (n: number): string[] => {
  const arr: string[] = [];
  for (let i = n - 1; i >= 0; i--) arr.push(new Date(Date.now() - i * 86400000).toISOString().slice(0, 10));
  return arr;
};

const sinceISO = (days: number) => new Date(Date.now() - days * 86400000).toISOString();

const bucketByDay = (rows: any[], dateField: string, days: number): TimePoint[] => {
  const map: Record<string, number> = {};
  lastNDays(days).forEach(d => { map[d] = 0; });
  rows.forEach(r => {
    const d = (r[dateField] || "").slice(0, 10);
    if (d in map) map[d]++;
  });
  return Object.entries(map).map(([date, value]) => ({ date: days <= 14 ? date.slice(5) : date.slice(5), value }));
};

const pageViewsBlock = async (days: number, filterPath?: string) => {
  const startDate = lastNDays(days)[0];
  let q = supabase.from("page_views").select("*").gte("view_date", startDate).order("view_date", { ascending: false }).limit(2000);
  if (filterPath) q = q.eq("page_path", filterPath);
  const { data } = await q;
  const rows = data || [];
  const map: Record<string, number> = {};
  lastNDays(days).forEach(d => { map[d] = 0; });
  rows.forEach((r: any) => { if (r.view_date in map) map[r.view_date] += r.view_count; });
  const today = new Date().toISOString().slice(0, 10);
  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  const todayCount = rows.filter((r: any) => r.view_date === today).reduce((s, r: any) => s + r.view_count, 0);
  const yesterdayCount = rows.filter((r: any) => r.view_date === yesterday).reduce((s, r: any) => s + r.view_count, 0);
  const total = rows.reduce((s, r: any) => s + r.view_count, 0);
  const peakDay = Object.entries(map).sort((a, b) => b[1] - a[1])[0];
  return {
    rows,
    timeline: Object.entries(map).map(([date, value]) => ({ date: date.slice(5), value })),
    total,
    today: todayCount,
    yesterday: yesterdayCount,
    avgPerDay: Math.round(total / Math.max(days, 1)),
    peakDay: peakDay ? { date: peakDay[0], count: peakDay[1] } : null,
  };
};

const loadFor = async (pathname: string, days: number): Promise<PageData> => {
  const lower = pathname.toLowerCase();
  const since = sinceISO(days);

  if (lower === "/commands") {
    const [{ data: cmds }, pv] = await Promise.all([
      supabase.from("commands").select("*").limit(1000),
      pageViewsBlock(days, "/commands"),
    ]);
    const list = cmds || [];
    const byCat: Record<string, number> = {};
    list.forEach((c: any) => { byCat[c.category || "General"] = (byCat[c.category || "General"] || 0) + 1; });
    const enabled = list.filter((c: any) => c.enabled).length;
    const sortedCats = Object.entries(byCat).sort((a, b) => b[1] - a[1]);
    return {
      title: "Commands — insights",
      timeline: pv.timeline,
      timelineLabel: `Page views (${days}d)`,
      series: sortedCats.map(([name, value]) => ({ name, value })),
      seriesLabel: "Commands per category",
      pie: sortedCats.slice(0, 6).map(([name, value]) => ({ name, value })),
      pieLabel: "Top categories",
      kpis: [
        { label: "Total commands", value: list.length },
        { label: "Enabled", value: enabled, hint: `${list.length ? Math.round((enabled / list.length) * 100) : 0}% active` },
        { label: "Top category", value: sortedCats[0]?.[0] || "—", hint: `${sortedCats[0]?.[1] || 0} commands` },
        { label: "Categories", value: Object.keys(byCat).length },
        { label: `Views (${days}d)`, value: pv.total },
        { label: "Today", value: pv.today, hint: `vs ${pv.yesterday} yesterday` },
        { label: "Avg/day", value: pv.avgPerDay },
        { label: "Peak day", value: pv.peakDay ? pv.peakDay.count : 0, hint: pv.peakDay?.date.slice(5) },
      ],
    };
  }

  if (lower === "/blog") {
    const [{ data: posts }, pv] = await Promise.all([
      supabase.from("blog_posts").select("*").limit(500),
      pageViewsBlock(days, "/blog"),
    ]);
    const all = posts || [];
    const pub = all.filter((p: any) => p.published);
    const recent = pub.filter((p: any) => p.published_at && p.published_at >= since).length;
    return {
      title: "Blog — insights",
      timeline: pv.timeline,
      timelineLabel: `Blog views (${days}d)`,
      pie: [{ name: "Published", value: pub.length }, { name: "Drafts", value: all.length - pub.length }],
      pieLabel: "Posts state",
      series: pub.slice(0, 8).map((p: any) => ({ name: p.title.slice(0, 18), value: 1 })),
      seriesLabel: "Recent posts",
      kpis: [
        { label: "Total posts", value: all.length },
        { label: "Published", value: pub.length },
        { label: `New (${days}d)`, value: recent },
        { label: "Drafts", value: all.length - pub.length },
        { label: `Views (${days}d)`, value: pv.total },
        { label: "Today", value: pv.today },
        { label: "Avg/day", value: pv.avgPerDay },
        { label: "Peak day", value: pv.peakDay?.count || 0, hint: pv.peakDay?.date.slice(5) },
      ],
    };
  }

  if (lower === "/status") {
    const [{ data: up }, { data: inc }, pv] = await Promise.all([
      supabase.from("uptime_records").select("*").gte("checked_at", since).order("checked_at", { ascending: false }).limit(2000),
      supabase.from("downtime_incidents").select("*").gte("started_at", since).order("started_at", { ascending: false }).limit(500),
      pageViewsBlock(days, "/status"),
    ]);
    const upRows = up || [];
    const online = upRows.filter((r: any) => r.status === "online").length;
    const offline = upRows.length - online;
    const incRows = inc || [];
    const open = incRows.filter((r: any) => !r.resolved).length;
    const totalDowntime = incRows.reduce((s: number, r: any) => s + (r.duration_seconds || 0), 0);
    const avgResp = upRows.filter((r: any) => r.response_time_ms).reduce((s: number, r: any, _, a) => s + r.response_time_ms / a.length, 0);
    return {
      title: "Status — insights",
      timeline: pv.timeline,
      timelineLabel: `Page views (${days}d)`,
      pie: [{ name: "Online", value: online }, { name: "Offline", value: offline }],
      pieLabel: "Uptime checks",
      series: [
        { name: "Open", value: open },
        { name: "Resolved", value: incRows.filter((r: any) => r.resolved).length },
      ],
      seriesLabel: "Incidents",
      kpis: [
        { label: "Uptime %", value: upRows.length ? ((online / upRows.length) * 100).toFixed(2) + "%" : "—" },
        { label: "Incidents", value: incRows.length },
        { label: "Open now", value: open },
        { label: "Total downtime", value: totalDowntime > 60 ? Math.round(totalDowntime / 60) + "m" : totalDowntime + "s" },
        { label: "Avg response", value: avgResp ? Math.round(avgResp) + "ms" : "—" },
        { label: `Views (${days}d)`, value: pv.total },
        { label: "Today", value: pv.today },
        { label: "Peak day", value: pv.peakDay?.count || 0, hint: pv.peakDay?.date.slice(5) },
      ],
    };
  }

  if (lower === "/docs") {
    const [{ data: faq }, pv] = await Promise.all([
      supabase.from("faq_entries").select("*"),
      pageViewsBlock(days, "/docs"),
    ]);
    return {
      title: "Docs — insights",
      timeline: pv.timeline,
      timelineLabel: `Page views (${days}d)`,
      kpis: [
        { label: "FAQ entries", value: (faq || []).length },
        { label: `Views (${days}d)`, value: pv.total },
        { label: "Today", value: pv.today, hint: `vs ${pv.yesterday} yesterday` },
        { label: "Avg/day", value: pv.avgPerDay },
        { label: "Peak day", value: pv.peakDay?.count || 0, hint: pv.peakDay?.date.slice(5) },
      ],
    };
  }

  if (lower === "/about") {
    const [{ data: team }, pv] = await Promise.all([
      supabase.from("team_members").select("*"),
      pageViewsBlock(days, "/about"),
    ]);
    return {
      title: "About — insights",
      timeline: pv.timeline,
      timelineLabel: `Page views (${days}d)`,
      kpis: [
        { label: "Team members", value: (team || []).length },
        { label: `Views (${days}d)`, value: pv.total },
        { label: "Today", value: pv.today },
        { label: "Avg/day", value: pv.avgPerDay },
        { label: "Peak day", value: pv.peakDay?.count || 0, hint: pv.peakDay?.date.slice(5) },
      ],
    };
  }

  if (!lower.startsWith("/admin")) {
    const pv = await pageViewsBlock(days);
    const byPath: Record<string, number> = {};
    pv.rows.forEach((r: any) => { byPath[r.page_path] = (byPath[r.page_path] || 0) + r.view_count; });
    const top = Object.entries(byPath).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([name, value]) => ({ name, value }));
    const thisPage = byPath[pathname] || 0;
    return {
      title: `Site analytics — ${pathname}`,
      timeline: pv.timeline,
      timelineLabel: `All views (${days}d)`,
      series: top,
      seriesLabel: "Top pages",
      pie: top.slice(0, 6),
      pieLabel: "Traffic share",
      kpis: [
        { label: `Total (${days}d)`, value: pv.total },
        { label: "This page", value: thisPage, hint: pv.total ? Math.round((thisPage / pv.total) * 100) + "% share" : "" },
        { label: "Today", value: pv.today, hint: `vs ${pv.yesterday} yesterday` },
        { label: "Avg/day", value: pv.avgPerDay },
        { label: "Unique pages", value: Object.keys(byPath).length },
        { label: "Peak day", value: pv.peakDay?.count || 0, hint: pv.peakDay?.date.slice(5) },
      ],
    };
  }

  // ---- Admin ----
  if (lower.includes("/admin/analytics") || lower === "/admin/dashboard") {
    const pv = await pageViewsBlock(days);
    const byPath: Record<string, number> = {};
    pv.rows.forEach((r: any) => { byPath[r.page_path] = (byPath[r.page_path] || 0) + r.view_count; });
    const top = Object.entries(byPath).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([name, value]) => ({ name, value }));
    return {
      title: `Analytics — last ${days} days`,
      timeline: pv.timeline,
      timelineLabel: "Total views per day",
      pie: top.slice(0, 6),
      pieLabel: "Traffic distribution",
      series: top,
      seriesLabel: "Top pages",
      kpis: [
        { label: "Total views", value: pv.total },
        { label: "Unique pages", value: Object.keys(byPath).length },
        { label: "Today", value: pv.today, hint: `vs ${pv.yesterday} yesterday` },
        { label: "Avg/day", value: pv.avgPerDay },
        { label: "Top page", value: (top[0]?.name || "—").slice(0, 14), hint: `${top[0]?.value || 0} views` },
        { label: "Peak day", value: pv.peakDay?.count || 0, hint: pv.peakDay?.date.slice(5) },
      ],
    };
  }

  if (lower.includes("/admin/security") || lower.includes("login")) {
    const { data } = await supabase.from("login_history").select("*").gte("created_at", since).order("created_at", { ascending: false }).limit(2000);
    const rows = data || [];
    const ok = rows.filter((r: any) => r.success).length;
    const fail = rows.length - ok;
    const byEmail: Record<string, number> = {};
    const byIP: Record<string, number> = {};
    rows.forEach((r: any) => {
      byEmail[r.email] = (byEmail[r.email] || 0) + 1;
      if (r.ip_address) byIP[r.ip_address] = (byIP[r.ip_address] || 0) + 1;
    });
    return {
      title: `Login attempts — last ${days} days`,
      timeline: bucketByDay(rows, "created_at", days),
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
        { label: "Unique IPs", value: Object.keys(byIP).length },
        { label: "Unique accounts", value: Object.keys(byEmail).length },
      ],
    };
  }

  if (lower.includes("/admin/monitoring")) {
    const [{ data: up }, { data: inc }, { data: err }] = await Promise.all([
      supabase.from("uptime_records").select("*").gte("checked_at", since).order("checked_at", { ascending: false }).limit(2000),
      supabase.from("downtime_incidents").select("*").gte("started_at", since).order("started_at", { ascending: false }).limit(500),
      supabase.from("error_logs").select("*").gte("created_at", since).order("created_at", { ascending: false }).limit(2000),
    ]);
    const upRows = up || [];
    const online = upRows.filter((r: any) => r.status === "online").length;
    const offline = upRows.length - online;
    const errRows = err || [];
    const incRows = inc || [];
    const bySeverity: Record<string, number> = {};
    errRows.forEach((r: any) => { bySeverity[r.severity || "error"] = (bySeverity[r.severity || "error"] || 0) + 1; });
    return {
      title: `Monitoring — last ${days} days`,
      timeline: bucketByDay(errRows, "created_at", days),
      timelineLabel: "Errors per day",
      pie: [{ name: "Online", value: online }, { name: "Offline", value: offline }],
      pieLabel: "Uptime checks",
      series: Object.entries(bySeverity).map(([name, value]) => ({ name, value })),
      seriesLabel: "Errors by severity",
      kpis: [
        { label: "Uptime %", value: upRows.length ? ((online / upRows.length) * 100).toFixed(2) + "%" : "—" },
        { label: "Checks", value: upRows.length },
        { label: "Incidents", value: incRows.length },
        { label: "Open", value: incRows.filter((r: any) => !r.resolved).length },
        { label: "Errors", value: errRows.length },
        { label: "Unresolved", value: errRows.filter((r: any) => !r.resolved).length },
      ],
    };
  }

  if (lower.includes("/admin/cases") || lower.includes("incident")) {
    const [{ data: inc }, { data: err }] = await Promise.all([
      supabase.from("downtime_incidents").select("*").gte("started_at", since).order("started_at", { ascending: false }).limit(500),
      supabase.from("error_logs").select("*").gte("created_at", since).order("created_at", { ascending: false }).limit(500),
    ]);
    const i = inc || [];
    const e = err || [];
    const totalDowntime = i.reduce((s: number, r: any) => s + (r.duration_seconds || 0), 0);
    return {
      title: `Incidents & errors — last ${days} days`,
      timeline: bucketByDay([...i.map((r: any) => ({ created_at: r.started_at })), ...e], "created_at", days),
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
        { label: "Total downtime", value: totalDowntime > 60 ? Math.round(totalDowntime / 60) + "m" : totalDowntime + "s" },
        { label: "Avg duration", value: i.length ? Math.round(totalDowntime / i.length / 60) + "m" : "—" },
      ],
    };
  }

  if (lower.includes("/admin/comms") || lower.includes("webhook")) {
    const { data } = await supabase.from("webhook_send_log").select("*").gte("created_at", since).order("created_at", { ascending: false }).limit(2000);
    const rows = data || [];
    const totalOk = rows.reduce((s, r: any) => s + (r.succeeded || 0), 0);
    const totalFail = rows.reduce((s, r: any) => s + (r.failed || 0), 0);
    const byEvent: Record<string, number> = {};
    rows.forEach((r: any) => { byEvent[r.event_type] = (byEvent[r.event_type] || 0) + 1; });
    return {
      title: `Webhook deliveries — last ${days} days`,
      timeline: bucketByDay(rows, "created_at", days),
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
        { label: "Event types", value: Object.keys(byEvent).length },
        { label: "Avg/day", value: Math.round(rows.length / Math.max(days, 1)) },
      ],
    };
  }

  const { data } = await supabase.from("admin_activity_log").select("*").gte("created_at", since).order("created_at", { ascending: false }).limit(2000);
  const rows = data || [];
  const byAction: Record<string, number> = {};
  rows.forEach((r: any) => { byAction[r.action] = (byAction[r.action] || 0) + 1; });
  return {
    title: `Admin activity — last ${days} days`,
    timeline: bucketByDay(rows, "created_at", days),
    timelineLabel: "Actions per day",
    series: Object.entries(byAction).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([name, value]) => ({ name, value })),
    seriesLabel: "By action",
    pie: Object.entries(byAction).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([name, value]) => ({ name, value })),
    pieLabel: "Top actions",
    kpis: [
      { label: "Actions", value: rows.length },
      { label: "Distinct types", value: Object.keys(byAction).length },
      { label: "Avg/day", value: Math.round(rows.length / Math.max(days, 1)) },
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
  const [paused, setPaused] = useState(false);
  const [days, setDays] = useState(14);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [countdown, setCountdown] = useState(0);
  const [exporting, setExporting] = useState(false);
  const location = useLocation();
  const timerRef = useRef<number | null>(null);
  const tickRef = useRef<number | null>(null);
  const bundleRef = useRef<HTMLDivElement | null>(null);
  const chartRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const refresh = useCallback(async () => {
    setLoading(true);
    const d = await loadFor(location.pathname, days);
    setData(d);
    setLastUpdated(new Date());
    setCountdown(refreshSec);
    setLoading(false);
  }, [location.pathname, days, refreshSec]);

  useEffect(() => { if (open) refresh(); }, [open, refresh]);

  useEffect(() => {
    if (timerRef.current) { window.clearInterval(timerRef.current); timerRef.current = null; }
    if (tickRef.current) { window.clearInterval(tickRef.current); tickRef.current = null; }
    if (!open || refreshSec === 0 || paused) return;
    timerRef.current = window.setInterval(refresh, refreshSec * 1000);
    setCountdown(refreshSec);
    tickRef.current = window.setInterval(() => setCountdown(c => (c <= 1 ? refreshSec : c - 1)), 1000);
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      if (tickRef.current) window.clearInterval(tickRef.current);
    };
  }, [open, refreshSec, paused, refresh]);

  if (location.pathname === "/admin") return null;

  const isAdmin = location.pathname.startsWith("/admin");

  const safeName = (s: string) => s.replace(/[^a-z0-9-_]+/gi, "_").slice(0, 60) || "chart";
  const slugTitle = safeName(data?.title || location.pathname);

  const captureNode = async (node: HTMLElement) => {
    const bg = getComputedStyle(document.body).backgroundColor || "#0b0b14";
    return html2canvas(node, { backgroundColor: bg, scale: 2, useCORS: true, logging: false });
  };

  const exportChartPNG = async (key: string, label: string) => {
    const node = chartRefs.current[key];
    if (!node) return;
    try {
      setExporting(true);
      const canvas = await captureNode(node);
      const link = document.createElement("a");
      link.download = `${slugTitle}_${safeName(label)}.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();
      toast.success("Chart exported as PNG");
    } catch (e) {
      toast.error("Export failed");
    } finally {
      setExporting(false);
    }
  };

  const exportChartPDF = async (key: string, label: string) => {
    const node = chartRefs.current[key];
    if (!node) return;
    try {
      setExporting(true);
      const canvas = await captureNode(node);
      const img = canvas.toDataURL("image/png");
      const pdf = new jsPDF({ orientation: "landscape", unit: "px", format: [canvas.width, canvas.height + 60] });
      pdf.setFontSize(14);
      pdf.text(`${data?.title || "Chart"} — ${label}`, 20, 30);
      pdf.addImage(img, "PNG", 0, 50, canvas.width, canvas.height);
      pdf.save(`${slugTitle}_${safeName(label)}.pdf`);
      toast.success("Chart exported as PDF");
    } catch {
      toast.error("Export failed");
    } finally {
      setExporting(false);
    }
  };

  const exportBundlePDF = async () => {
    if (!bundleRef.current) return;
    try {
      setExporting(true);
      const entries = Object.entries(chartRefs.current).filter(([, n]) => !!n) as [string, HTMLDivElement][];
      const pdf = new jsPDF({ orientation: "landscape", unit: "px", format: "a4" });
      const pageW = pdf.internal.pageSize.getWidth();
      const pageH = pdf.internal.pageSize.getHeight();
      pdf.setFontSize(18);
      pdf.text(data?.title || "Charts", 24, 32);
      pdf.setFontSize(10);
      pdf.text(`Generated ${new Date().toLocaleString()} • Range ${days}d`, 24, 50);
      let y = 70;
      for (let i = 0; i < entries.length; i++) {
        const [key, node] = entries[i];
        const canvas = await captureNode(node);
        const ratio = canvas.height / canvas.width;
        const w = pageW - 48;
        const h = w * ratio;
        if (y + h > pageH - 24) { pdf.addPage(); y = 32; }
        pdf.setFontSize(11);
        pdf.text(key, 24, y - 6);
        pdf.addImage(canvas.toDataURL("image/png"), "PNG", 24, y, w, h);
        y += h + 30;
      }
      pdf.save(`${slugTitle}_charts.pdf`);
      toast.success("Chart bundle exported");
    } catch {
      toast.error("Bundle export failed");
    } finally {
      setExporting(false);
    }
  };

  const exportBundlePNG = async () => {
    if (!bundleRef.current) return;
    try {
      setExporting(true);
      const canvas = await captureNode(bundleRef.current);
      const link = document.createElement("a");
      link.download = `${slugTitle}_charts.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();
      toast.success("All charts exported as PNG");
    } catch {
      toast.error("Export failed");
    } finally {
      setExporting(false);
    }
  };

  const ChartCard = ({ id, label, children }: { id: string; label: string; children: React.ReactNode }) => (
    <div ref={el => { chartRefs.current[id] = el; }} className="glass rounded-xl p-4 border border-border/40 relative group">
      <div className="flex items-center justify-between mb-2">
        <div className="text-xs font-semibold text-muted-foreground">{label}</div>
        <div className="flex items-center gap-1 opacity-60 group-hover:opacity-100 transition-opacity" data-html2canvas-ignore="true">
          <button
            onClick={() => exportChartPNG(id, label)}
            disabled={exporting}
            className="inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded border border-border/40 hover:bg-muted/50"
            title="Export as PNG"
          ><FileImage size={10} /> PNG</button>
          <button
            onClick={() => exportChartPDF(id, label)}
            disabled={exporting}
            className="inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded border border-border/40 hover:bg-muted/50"
            title="Export as PDF"
          ><FileText size={10} /> PDF</button>
        </div>
      </div>
      {children}
    </div>
  );

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        aria-label="Graphical view of this page"
        title="View this page as charts"
        className={`fixed z-[55] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-primary/15 hover:bg-primary/25 text-primary border border-primary/40 backdrop-blur shadow-[0_0_20px_hsl(var(--primary)/0.25)] hover:shadow-[0_0_28px_hsl(var(--primary)/0.45)] transition-all text-xs font-semibold ${
          isAdmin ? "top-4 right-6" : "top-20 right-4 md:right-6"
        }`}
      >
        <BarChart3 size={14} />
        <span>Charts</span>
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 flex-wrap">
              <BarChart3 className="text-primary" size={18} />
              <span className="flex-1">{data?.title || "Graphical view"}</span>
            </DialogTitle>
          </DialogHeader>

          {/* Controls */}
          <div className="flex flex-col gap-2 border-b border-border/40 pb-3 text-xs">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-muted-foreground font-semibold">Range:</span>
              {TIME_RANGES.map(r => (
                <button
                  key={r.label}
                  onClick={() => setDays(r.days)}
                  className={`px-2.5 py-1 rounded border transition-colors ${days === r.days ? "bg-primary text-primary-foreground border-primary" : "border-border/40 hover:bg-muted/50"}`}
                >
                  {r.label}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <Button size="sm" variant="outline" onClick={refresh} disabled={loading} className="h-7">
                <RefreshCw size={12} className={loading ? "animate-spin" : ""} /> Refresh
              </Button>
              <span className="text-muted-foreground font-semibold">Auto:</span>
              {REFRESH_OPTIONS.map(o => (
                <button
                  key={o.value}
                  onClick={() => { setRefreshSec(o.value); setPaused(false); }}
                  className={`px-2 py-1 rounded border transition-colors ${refreshSec === o.value ? "bg-primary text-primary-foreground border-primary" : "border-border/40 hover:bg-muted/50"}`}
                >
                  {o.label}
                </button>
              ))}
              {refreshSec > 0 && (
                <button
                  onClick={() => setPaused(p => !p)}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded border border-border/40 hover:bg-muted/50"
                  title={paused ? "Resume" : "Pause"}
                >
                  {paused ? <Play size={11} /> : <Pause size={11} />} {paused ? "Resume" : "Pause"}
                </button>
              )}
              {refreshSec > 0 && !paused && (
                <span className="text-muted-foreground">next in {countdown}s</span>
              )}
              {lastUpdated && <span className="ml-auto text-muted-foreground">Updated {lastUpdated.toLocaleTimeString()}</span>}
            </div>
            <div className="flex items-center gap-2 flex-wrap" data-html2canvas-ignore="true">
              <span className="text-muted-foreground font-semibold">Export all:</span>
              <button
                onClick={exportBundlePNG}
                disabled={exporting || !data}
                className="inline-flex items-center gap-1 px-2 py-1 rounded border border-border/40 hover:bg-muted/50 disabled:opacity-50"
              ><FileImage size={11} /> PNG</button>
              <button
                onClick={exportBundlePDF}
                disabled={exporting || !data}
                className="inline-flex items-center gap-1 px-2 py-1 rounded border border-border/40 hover:bg-muted/50 disabled:opacity-50"
              ><Download size={11} /> PDF bundle</button>
              {exporting && <span className="text-muted-foreground animate-pulse">Exporting…</span>}
            </div>
          </div>

          {loading && !data && <div className="py-12 text-center text-sm text-muted-foreground animate-pulse">Loading charts…</div>}

          {data && (
            <div ref={bundleRef} className="space-y-4 animate-fade-in pt-2">
              {data.kpis && (
                <div ref={el => { chartRefs.current["KPIs"] = el; }} className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {data.kpis.map(k => (
                    <div key={k.label} className="glass rounded-xl p-3 border border-border/40">
                      <div className="text-xl font-bold text-primary truncate">{typeof k.value === "number" ? k.value.toLocaleString() : k.value}</div>
                      <div className="text-[10px] uppercase tracking-wide text-muted-foreground">{k.label}</div>
                      {k.hint && <div className="text-[10px] text-muted-foreground/70 mt-0.5">{k.hint}</div>}
                    </div>
                  ))}
                </div>
              )}

              {data.timeline && data.timeline.length > 0 && (
                <ChartCard id="timeline-area" label={data.timelineLabel || "Timeline"}>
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
                </ChartCard>
              )}

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {data.series && data.series.length > 0 && (
                  <ChartCard id="series-bar" label={data.seriesLabel || "Breakdown"}>
                    <ResponsiveContainer width="100%" height={240}>
                      <BarChart data={data.series}>
                        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.3} />
                        <XAxis dataKey="name" stroke="hsl(var(--muted-foreground))" fontSize={10} interval={0} angle={-20} textAnchor="end" height={60} />
                        <YAxis stroke="hsl(var(--muted-foreground))" fontSize={11} allowDecimals={false} />
                        <Tooltip contentStyle={{ background: "hsl(var(--background))", border: "1px solid hsl(var(--border))", borderRadius: 8 }} />
                        <Bar dataKey="value" fill="hsl(var(--primary))" radius={[6, 6, 0, 0]} isAnimationActive />
                      </BarChart>
                    </ResponsiveContainer>
                  </ChartCard>
                )}

                {data.pie && data.pie.length > 0 && (
                  <ChartCard id="pie-distribution" label={data.pieLabel || "Distribution"}>
                    <ResponsiveContainer width="100%" height={240}>
                      <PieChart>
                        <Pie data={data.pie} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={85} label isAnimationActive>
                          {data.pie.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                        </Pie>
                        <Tooltip contentStyle={{ background: "hsl(var(--background))", border: "1px solid hsl(var(--border))", borderRadius: 8 }} />
                        <Legend wrapperStyle={{ fontSize: 11 }} />
                      </PieChart>
                    </ResponsiveContainer>
                  </ChartCard>
                )}
              </div>

              {data.timeline && data.timeline.length > 0 && (
                <ChartCard id="trend-line" label="Trend (line)">
                  <ResponsiveContainer width="100%" height={180}>
                    <LineChart data={data.timeline}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.3} />
                      <XAxis dataKey="date" stroke="hsl(var(--muted-foreground))" fontSize={11} />
                      <YAxis stroke="hsl(var(--muted-foreground))" fontSize={11} allowDecimals={false} />
                      <Tooltip contentStyle={{ background: "hsl(var(--background))", border: "1px solid hsl(var(--border))", borderRadius: 8 }} />
                      <Line type="monotone" dataKey="value" stroke="hsl(var(--primary))" strokeWidth={2} dot={{ r: 3 }} isAnimationActive />
                    </LineChart>
                  </ResponsiveContainer>
                </ChartCard>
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
