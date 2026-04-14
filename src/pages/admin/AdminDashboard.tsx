import { useEffect, useState } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { BarChart3, Users, Terminal, Activity } from "lucide-react";

const AdminDashboard = () => {
  const [stats, setStats] = useState({ commands: 0, pageViews: 0, uptimeRecords: 0, faqs: 0 });

  useEffect(() => {
    Promise.all([
      supabase.from("commands").select("id", { count: "exact", head: true }),
      supabase.from("page_views").select("view_count"),
      supabase.from("uptime_records").select("id", { count: "exact", head: true }),
      supabase.from("faq_entries").select("id", { count: "exact", head: true }),
    ]).then(([cmds, views, uptime, faqs]) => {
      const totalViews = views.data?.reduce((s, r) => s + (r.view_count || 0), 0) || 0;
      setStats({
        commands: cmds.count || 0,
        pageViews: totalViews,
        uptimeRecords: uptime.count || 0,
        faqs: faqs.count || 0,
      });
    });
  }, []);

  const cards = [
    { icon: Terminal, label: "Commands", value: stats.commands, color: "text-primary" },
    { icon: BarChart3, label: "Page Views", value: stats.pageViews, color: "text-neon-green" },
    { icon: Activity, label: "Uptime Checks", value: stats.uptimeRecords, color: "text-secondary" },
    { icon: Users, label: "FAQ Entries", value: stats.faqs, color: "text-neon-pink" },
  ];

  return (
    <AdminLayout>
      <h1 className="text-2xl font-bold text-foreground mb-6">Dashboard</h1>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {cards.map((c) => (
          <div key={c.label} className="glass rounded-xl p-5">
            <c.icon className={`w-6 h-6 ${c.color} mb-2`} />
            <div className="text-2xl font-bold text-foreground">{c.value}</div>
            <div className="text-xs text-muted-foreground">{c.label}</div>
          </div>
        ))}
      </div>
      <div className="glass rounded-xl p-6">
        <h2 className="text-lg font-semibold text-foreground mb-2">Welcome back, Admin</h2>
        <p className="text-sm text-muted-foreground">Use the sidebar to manage your bot, content, and site settings.</p>
      </div>
    </AdminLayout>
  );
};

export default AdminDashboard;
