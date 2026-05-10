import { useEffect, useState } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { Users, Eye, TrendingUp, Calendar } from "lucide-react";

const AdminVisitors = () => {
  const [stats, setStats] = useState({ total: 0, today: 0, week: 0, uniquePages: 0 });
  const [byDay, setByDay] = useState<{ date: string; count: number }[]>([]);

  useEffect(() => {
    supabase.from("page_views").select("*").then(({ data }) => {
      if (!data) return;
      const total = data.reduce((s, r: any) => s + (r.view_count || 0), 0);
      const today = new Date().toISOString().slice(0, 10);
      const weekAgo = new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10);
      const todayCount = data.filter((r: any) => r.view_date === today).reduce((s, r: any) => s + r.view_count, 0);
      const weekCount = data.filter((r: any) => r.view_date >= weekAgo).reduce((s, r: any) => s + r.view_count, 0);
      const unique = new Set(data.map((r: any) => r.page_path)).size;
      setStats({ total, today: todayCount, week: weekCount, uniquePages: unique });

      const dayMap: Record<string, number> = {};
      data.forEach((r: any) => { dayMap[r.view_date] = (dayMap[r.view_date] || 0) + r.view_count; });
      setByDay(Object.entries(dayMap).map(([date, count]) => ({ date, count })).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 14));
    });
  }, []);

  const cards = [
    { icon: Eye, label: "Total views", value: stats.total },
    { icon: Calendar, label: "Today", value: stats.today },
    { icon: TrendingUp, label: "Last 7 days", value: stats.week },
    { icon: Users, label: "Unique pages", value: stats.uniquePages },
  ];

  return (
    <AdminLayout>
      <h1 className="text-2xl font-bold text-foreground mb-6">Visitor Breakdown</h1>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        {cards.map(c => (
          <div key={c.label} className="glass rounded-xl p-4">
            <c.icon className="w-5 h-5 text-primary mb-2" />
            <div className="text-2xl font-bold text-foreground">{c.value.toLocaleString()}</div>
            <div className="text-xs text-muted-foreground">{c.label}</div>
          </div>
        ))}
      </div>
      <div className="glass rounded-xl p-4">
        <h2 className="text-sm font-semibold mb-3">Daily views (last 14 days)</h2>
        <div className="space-y-1">
          {byDay.map(d => (
            <div key={d.date} className="flex items-center gap-3">
              <span className="text-xs font-mono text-muted-foreground w-24">{d.date}</span>
              <div className="flex-1 h-4 bg-muted/30 rounded overflow-hidden">
                <div className="h-full bg-primary" style={{ width: `${Math.min(100, (d.count / Math.max(...byDay.map(x => x.count), 1)) * 100)}%` }} />
              </div>
              <span className="text-xs font-bold w-12 text-right">{d.count}</span>
            </div>
          ))}
          {byDay.length === 0 && <p className="text-xs text-muted-foreground">No views yet.</p>}
        </div>
      </div>
    </AdminLayout>
  );
};

export default AdminVisitors;
