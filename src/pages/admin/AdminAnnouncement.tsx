import { useEffect, useState } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";

const AdminAnnouncement = () => {
  const [text, setText] = useState("");
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    supabase.from("site_settings").select("value").eq("key", "announcement_banner").maybeSingle().then(({ data }) => {
      if (data?.value && typeof data.value === "object") {
        const v = data.value as any;
        setText(v.text || "");
        setEnabled(v.enabled || false);
      }
    });
  }, []);

  const save = async () => {
    await supabase.from("site_settings").upsert({ key: "announcement_banner", value: { text, enabled } }, { onConflict: "key" });
  };

  return (
    <AdminLayout>
      <h1 className="text-2xl font-bold text-foreground mb-6">Announcement Banner</h1>
      <div className="glass rounded-xl p-6 space-y-4 max-w-lg">
        <div className="flex items-center justify-between">
          <label className="text-sm text-foreground font-medium">Enabled</label>
          <Switch checked={enabled} onCheckedChange={setEnabled} />
        </div>
        <Input value={text} onChange={(e) => setText(e.target.value)} placeholder="Announcement text..." className="bg-muted/50" />
        <Button onClick={save}>Save</Button>
      </div>
    </AdminLayout>
  );
};

export default AdminAnnouncement;
