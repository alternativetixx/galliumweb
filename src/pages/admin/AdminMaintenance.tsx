import { useEffect, useState } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { Switch } from "@/components/ui/switch";
import { Wrench } from "lucide-react";

const AdminMaintenance = () => {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    supabase.from("site_settings").select("value").eq("key", "maintenance_mode").maybeSingle().then(({ data }) => {
      if (data?.value && typeof data.value === "object" && "enabled" in data.value) setEnabled((data.value as any).enabled);
    });
  }, []);

  const toggle = async (val: boolean) => {
    setEnabled(val);
    await supabase.from("site_settings").upsert({ key: "maintenance_mode", value: { enabled: val } }, { onConflict: "key" });
  };

  return (
    <AdminLayout>
      <h1 className="text-2xl font-bold text-foreground mb-6">Maintenance Mode</h1>
      <div className="glass rounded-xl p-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Wrench className="w-6 h-6 text-primary" />
            <div>
              <p className="text-sm font-medium text-foreground">Maintenance Mode</p>
              <p className="text-xs text-muted-foreground">When enabled, visitors see a maintenance page instead of the site.</p>
            </div>
          </div>
          <Switch checked={enabled} onCheckedChange={toggle} />
        </div>
      </div>
    </AdminLayout>
  );
};

export default AdminMaintenance;
