import { useEffect, useState } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

const AdminStats = () => {
  const [servers, setServers] = useState("");
  const [users, setUsers] = useState("");
  const [commands, setCommands] = useState("");

  useEffect(() => {
    supabase.from("site_settings").select("value").eq("key", "bot_stats").maybeSingle().then(({ data }) => {
      if (data?.value && typeof data.value === "object") {
        const v = data.value as any;
        setServers(v.servers || "");
        setUsers(v.users || "");
        setCommands(v.commands || "");
      }
    });
  }, []);

  const save = async () => {
    await supabase.from("site_settings").upsert({ key: "bot_stats", value: { servers, users, commands } }, { onConflict: "key" });
  };

  return (
    <AdminLayout>
      <h1 className="text-2xl font-bold text-foreground mb-6">Server Stats Editor</h1>
      <div className="glass rounded-xl p-6 space-y-4 max-w-md">
        <div>
          <label className="text-sm text-muted-foreground">Servers</label>
          <Input value={servers} onChange={(e) => setServers(e.target.value)} placeholder="1,000+" className="bg-muted/50 mt-1" />
        </div>
        <div>
          <label className="text-sm text-muted-foreground">Users</label>
          <Input value={users} onChange={(e) => setUsers(e.target.value)} placeholder="50,000+" className="bg-muted/50 mt-1" />
        </div>
        <div>
          <label className="text-sm text-muted-foreground">Commands Executed</label>
          <Input value={commands} onChange={(e) => setCommands(e.target.value)} placeholder="1M+" className="bg-muted/50 mt-1" />
        </div>
        <Button onClick={save}>Save Stats</Button>
      </div>
    </AdminLayout>
  );
};

export default AdminStats;
