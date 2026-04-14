import { useEffect, useState } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

const AdminPrivacyLinks = () => {
  const [botPrivacy, setBotPrivacy] = useState("");
  const [botTos, setBotTos] = useState("");

  useEffect(() => {
    Promise.all([
      supabase.from("site_settings").select("value").eq("key", "bot_privacy_url").maybeSingle(),
      supabase.from("site_settings").select("value").eq("key", "bot_tos_url").maybeSingle(),
    ]).then(([p, t]) => {
      if (p.data?.value && typeof p.data.value === "object" && "url" in p.data.value) setBotPrivacy((p.data.value as any).url);
      if (t.data?.value && typeof t.data.value === "object" && "url" in t.data.value) setBotTos((t.data.value as any).url);
    });
  }, []);

  const save = async () => {
    await Promise.all([
      supabase.from("site_settings").upsert({ key: "bot_privacy_url", value: { url: botPrivacy } }, { onConflict: "key" }),
      supabase.from("site_settings").upsert({ key: "bot_tos_url", value: { url: botTos } }, { onConflict: "key" }),
    ]);
  };

  return (
    <AdminLayout>
      <h1 className="text-2xl font-bold text-foreground mb-6">Privacy & TOS Links</h1>
      <div className="glass rounded-xl p-6 space-y-4 max-w-lg">
        <div><label className="text-sm text-muted-foreground">Bot Privacy Policy URL</label><Input value={botPrivacy} onChange={(e) => setBotPrivacy(e.target.value)} className="bg-muted/50 mt-1" /></div>
        <div><label className="text-sm text-muted-foreground">Bot Terms of Service URL</label><Input value={botTos} onChange={(e) => setBotTos(e.target.value)} className="bg-muted/50 mt-1" /></div>
        <Button onClick={save}>Save</Button>
      </div>
    </AdminLayout>
  );
};

export default AdminPrivacyLinks;
