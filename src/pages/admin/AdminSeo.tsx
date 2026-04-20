import { useEffect, useState } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";

const defaultPages = {
  home: { title: "Gallium - The All-in-One Discord Bot", description: "Gallium is a powerful Discord bot with moderation, utility, economy, and fun commands.", path: "/" },
  commands: { title: "Commands | Gallium", description: "Browse Gallium's Discord bot commands and features.", path: "/commands" },
  docs: { title: "Docs | Gallium", description: "Documentation and FAQs for Gallium.", path: "/docs" },
  about: { title: "About | Gallium", description: "Learn more about Gallium and the team behind it.", path: "/about" },
  support: { title: "Support | Gallium", description: "Get help with Gallium through support channels.", path: "/support" },
  status: { title: "Status | Gallium", description: "Live uptime, incidents, and service health for Gallium.", path: "/status" },
  blog: { title: "Blog | Gallium", description: "Latest Gallium updates and announcements.", path: "/blog" },
  privacy: { title: "Privacy Policy | Gallium", description: "Read the Gallium website privacy policy.", path: "/privacy" },
  terms: { title: "Terms of Service | Gallium", description: "Read the Gallium website terms of service.", path: "/terms" },
};

const AdminSeo = () => {
  const [title, setTitle] = useState(defaultPages.home.title);
  const [description, setDescription] = useState(defaultPages.home.description);
  const [siteUrl, setSiteUrl] = useState("https://galliumdc.vercel.app");
  const [pages, setPages] = useState<Record<string, any>>(defaultPages);

  useEffect(() => {
    supabase.from("site_settings").select("key, value").in("key", ["seo", "page_seo"]).then(({ data }) => {
      for (const row of data || []) {
        if (row.key === "seo" && row.value && typeof row.value === "object") {
          const v = row.value as any;
          if (v.title) setTitle(v.title);
          if (v.description) setDescription(v.description);
          if (v.siteUrl) setSiteUrl(v.siteUrl);
        }
        if (row.key === "page_seo" && row.value && typeof row.value === "object") setPages((prev) => ({ ...prev, ...(row.value as any) }));
      }
    });
  }, []);

  const save = async () => {
    await supabase.from("site_settings").upsert([
      { key: "seo", value: { title, description, siteUrl } },
      { key: "page_seo", value: pages },
    ], { onConflict: "key" });
    toast({ title: "SEO settings saved" });
  };

  return (
    <AdminLayout>
      <h1 className="text-2xl font-bold text-foreground mb-6">SEO Settings</h1>
      <div className="grid gap-6 max-w-4xl">
        <div className="glass rounded-xl p-6 space-y-4">
          <div><label className="text-sm text-muted-foreground">Default title</label><Input value={title} onChange={(e) => setTitle(e.target.value)} className="bg-muted/50 mt-1" /></div>
          <div><label className="text-sm text-muted-foreground">Default description</label><Textarea value={description} onChange={(e) => setDescription(e.target.value)} className="bg-muted/50 mt-1" /></div>
          <div><label className="text-sm text-muted-foreground">Site URL</label><Input value={siteUrl} onChange={(e) => setSiteUrl(e.target.value)} className="bg-muted/50 mt-1" /></div>
        </div>

        <div className="glass rounded-xl p-6 space-y-4">
          <h2 className="text-lg font-semibold text-foreground">Per-page metadata</h2>
          {Object.entries(pages).map(([key, value]) => (
            <div key={key} className="grid md:grid-cols-3 gap-3 border-b border-border/30 pb-4 last:border-0">
              <div className="text-sm font-semibold text-foreground capitalize">{key}</div>
              <Input value={value.title || ""} onChange={(e) => setPages((prev) => ({ ...prev, [key]: { ...prev[key], title: e.target.value } }))} placeholder="Title" className="bg-muted/50" />
              <Input value={value.path || ""} onChange={(e) => setPages((prev) => ({ ...prev, [key]: { ...prev[key], path: e.target.value } }))} placeholder="Path" className="bg-muted/50" />
              <div className="md:col-span-2 md:col-start-2"><Textarea value={value.description || ""} onChange={(e) => setPages((prev) => ({ ...prev, [key]: { ...prev[key], description: e.target.value } }))} placeholder="Description" className="bg-muted/50" /></div>
            </div>
          ))}
          <Button onClick={save}>Save</Button>
        </div>
      </div>
    </AdminLayout>
  );
};

export default AdminSeo;
