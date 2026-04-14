import { useEffect, useState } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";

const AdminFooter = () => {
  const [content, setContent] = useState("");

  useEffect(() => {
    supabase.from("site_settings").select("value").eq("key", "footer_content").maybeSingle().then(({ data }) => {
      if (data?.value && typeof data.value === "object" && "text" in data.value) setContent((data.value as any).text);
    });
  }, []);

  const save = async () => {
    await supabase.from("site_settings").upsert({ key: "footer_content", value: { text: content } }, { onConflict: "key" });
  };

  return (
    <AdminLayout>
      <h1 className="text-2xl font-bold text-foreground mb-6">Footer Editor</h1>
      <div className="glass rounded-xl p-6 space-y-4 max-w-lg">
        <Textarea value={content} onChange={(e) => setContent(e.target.value)} placeholder="Custom footer text..." rows={4} className="bg-muted/50" />
        <Button onClick={save}>Save</Button>
      </div>
    </AdminLayout>
  );
};

export default AdminFooter;
