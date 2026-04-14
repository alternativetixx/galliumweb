import { useEffect, useState } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";

const AdminPageViews = () => {
  const [views, setViews] = useState<any[]>([]);

  useEffect(() => {
    supabase.from("page_views").select("*").order("view_date", { ascending: false }).limit(50).then(({ data }) => {
      if (data) setViews(data);
    });
  }, []);

  return (
    <AdminLayout>
      <h1 className="text-2xl font-bold text-foreground mb-6">Page Views</h1>
      <div className="space-y-2">
        {views.map((v) => (
          <div key={v.id} className="glass rounded-lg p-3 flex items-center justify-between">
            <span className="text-sm font-mono text-primary">{v.page_path}</span>
            <div className="flex items-center gap-4">
              <span className="text-sm font-bold text-foreground">{v.view_count} views</span>
              <span className="text-xs text-muted-foreground">{v.view_date}</span>
            </div>
          </div>
        ))}
        {views.length === 0 && <p className="text-sm text-muted-foreground text-center py-8">No page views recorded yet.</p>}
      </div>
    </AdminLayout>
  );
};

export default AdminPageViews;
