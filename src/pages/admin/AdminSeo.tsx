import { useEffect, useState } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";

const AdminSeo = () => {
  const [title, setTitle] = useState("GalliumBOT - Discord Bot");
  const [description, setDescription] = useState("");

  useEffect(() => {
    supabase.from("site_settings").select("value").eq("key", "seo").maybeSingle().then(({ data }) => {
      if (data?.value && typeof data.value === "object") {
        const v = data.value as any;
        if (v.title) setTitle(v.title);
        if (v.description) setDescription(v.description);
      }
    });
  }, []);

  const save = async () => {
    await supabase.from("site_settings").upsert({ key: "seo", value: { title, description } }, { onConflict: "key" });
    document.title = title;
  };

  return (
    <AdminLayout>
      <h1 className="text-2xl font-bold text-foreground mb-6">SEO Settings</h1>
      <div className="glass rounded-xl p-6 space-y-4 max-w-lg">
        <div><label className="text-sm text-muted-foreground">Page Title</label><Input value={title} onChange={(e) => setTitle(e.target.value)} className="bg-muted/50 mt-1" /></div>
        <div><label className="text-sm text-muted-foreground">Meta Description</label><Textarea value={description} onChange={(e) => setDescription(e.target.value)} className="bg-muted/50 mt-1" /></div>
        <Button onClick={save}>Save</Button>
      </div>
    </AdminLayout>
  );
};

export default AdminSeo;
