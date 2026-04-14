import { useEffect, useState } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";

const statuses = ["online", "maintenance", "offline"] as const;

const AdminBotStatus = () => {
  const [current, setCurrent] = useState("online");

  useEffect(() => {
    supabase.from("site_settings").select("value").eq("key", "bot_status").maybeSingle().then(({ data }) => {
      if (data?.value && typeof data.value === "object" && "status" in data.value) setCurrent((data.value as any).status);
    });
  }, []);

  const update = async (status: string) => {
    await supabase.from("site_settings").upsert({ key: "bot_status", value: { status } }, { onConflict: "key" });
    setCurrent(status);
  };

  return (
    <AdminLayout>
      <h1 className="text-2xl font-bold text-foreground mb-6">Bot Status</h1>
      <div className="glass rounded-xl p-6">
        <p className="text-sm text-muted-foreground mb-4">Set the bot status displayed on the website.</p>
        <div className="flex gap-3">
          {statuses.map((s) => (
            <Button key={s} variant={current === s ? "default" : "outline"} onClick={() => update(s)} className="capitalize">
              <span className={`w-2 h-2 rounded-full mr-2 ${s === "online" ? "bg-neon-green" : s === "maintenance" ? "bg-yellow-400" : "bg-destructive"}`} />
              {s}
            </Button>
          ))}
        </div>
      </div>
    </AdminLayout>
  );
};

export default AdminBotStatus;
