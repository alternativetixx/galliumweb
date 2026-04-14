import { useEffect, useState } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";

const AdminCustomCss = () => {
  const [css, setCss] = useState("");

  useEffect(() => {
    supabase.from("site_settings").select("value").eq("key", "custom_css").maybeSingle().then(({ data }) => {
      if (data?.value && typeof data.value === "object" && "css" in data.value) setCss((data.value as any).css);
    });
  }, []);

  const save = async () => {
    await supabase.from("site_settings").upsert({ key: "custom_css", value: { css } }, { onConflict: "key" });
  };

  return (
    <AdminLayout>
      <h1 className="text-2xl font-bold text-foreground mb-6">Custom CSS</h1>
      <div className="glass rounded-xl p-6 space-y-4">
        <p className="text-sm text-muted-foreground">Add custom CSS that will be injected into the public site. Use CSS variables to override theme colors.</p>
        <Textarea value={css} onChange={(e) => setCss(e.target.value)} placeholder=":root { --primary: 120 100% 50%; }" rows={10} className="bg-muted/50 font-mono text-xs" />
        <Button onClick={save}>Save CSS</Button>
      </div>
    </AdminLayout>
  );
};

export default AdminCustomCss;
