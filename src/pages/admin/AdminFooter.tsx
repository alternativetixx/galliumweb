import { useEffect, useState } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";

const AdminFooter = () => {
  const [content, setContent] = useState("");
  const [links, setLinks] = useState<{ support: string; status: string; privacy: string; terms: string }>({
    support: "/support", status: "/status", privacy: "/privacy", terms: "/terms",
  });

  useEffect(() => {
    supabase.from("site_settings").select("key, value").in("key", ["footer_content", "footer_links"]).then(({ data }) => {
      for (const row of data || []) {
        if (row.key === "footer_content" && row.value && typeof row.value === "object" && "text" in (row.value as any)) {
          setContent((row.value as any).text || "");
        }
        if (row.key === "footer_links" && row.value && typeof row.value === "object") {
          setLinks((prev) => ({ ...prev, ...(row.value as any) }));
        }
      }
    });
  }, []);

  const save = async () => {
    await supabase.from("site_settings").upsert([
      { key: "footer_content", value: { text: content } },
      { key: "footer_links", value: links },
    ], { onConflict: "key" });
    toast({ title: "Footer saved" });
  };

  return (
    <AdminLayout>
      <h1 className="text-2xl font-bold text-foreground mb-6">Footer Editor</h1>
      <div className="glass rounded-xl p-6 space-y-4 max-w-2xl">
        <div>
          <label className="text-sm text-muted-foreground">Footer description</label>
          <Textarea value={content} onChange={(e) => setContent(e.target.value)} placeholder="Custom footer text..." rows={4} className="bg-muted/50 mt-1" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          {(["support", "status", "privacy", "terms"] as const).map((k) => (
            <div key={k}>
              <label className="text-sm text-muted-foreground capitalize">{k} link</label>
              <Input value={links[k]} onChange={(e) => setLinks(prev => ({ ...prev, [k]: e.target.value }))} className="bg-muted/50 mt-1" />
            </div>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">For social links (Discord, GitHub, Twitter, YouTube), use the <strong>Social Links</strong> admin page.</p>
        <Button onClick={save}>Save</Button>
      </div>
    </AdminLayout>
  );
};

export default AdminFooter;
