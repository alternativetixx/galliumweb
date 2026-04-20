import { useEffect, useState } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";

const AdminFooter = () => {
  const [content, setContent] = useState("");
  const [links, setLinks] = useState<{ support: string; status: string; privacy: string; terms: string }>({ support: "/support", status: "/status", privacy: "/privacy", terms: "/terms" });
  const [supportPage, setSupportPage] = useState({
    title: "Support",
    description: "Need help? We're here for you.",
    discord_url: "https://discord.gg/gallium",
    discord_label: "Discord Server",
    discord_description: "Join our server for live support and community help.",
    email: "support@gallium.dev",
    extra_info: "",
  });

  useEffect(() => {
    supabase.from("site_settings").select("key, value").in("key", ["footer_content", "footer_links", "support_page"]).then(({ data }) => {
      for (const row of data || []) {
        if (row.key === "footer_content" && row.value && typeof row.value === "object" && "text" in (row.value as any)) setContent((row.value as any).text || "");
        if (row.key === "footer_links" && row.value && typeof row.value === "object") setLinks((prev) => ({ ...prev, ...(row.value as any) }));
        if (row.key === "support_page" && row.value && typeof row.value === "object") setSupportPage((prev) => ({ ...prev, ...(row.value as any) }));
      }
    });
  }, []);

  const save = async () => {
    await supabase.from("site_settings").upsert([
      { key: "footer_content", value: { text: content } },
      { key: "footer_links", value: links },
      { key: "support_page", value: supportPage },
    ], { onConflict: "key" });
    toast({ title: "Footer and support content saved" });
  };

  return (
    <AdminLayout>
      <h1 className="text-2xl font-bold text-foreground mb-6">Footer & Support Editor</h1>
      <div className="grid gap-6 max-w-4xl">
        <div className="glass rounded-xl p-6 space-y-4">
          <div>
            <label className="text-sm text-muted-foreground">Footer description</label>
            <Textarea value={content} onChange={(e) => setContent(e.target.value)} rows={4} className="bg-muted/50 mt-1" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            {(["support", "status", "privacy", "terms"] as const).map((k) => (
              <div key={k}>
                <label className="text-sm text-muted-foreground capitalize">{k} link</label>
                <Input value={links[k]} onChange={(e) => setLinks((prev) => ({ ...prev, [k]: e.target.value }))} className="bg-muted/50 mt-1" />
              </div>
            ))}
          </div>
        </div>

        <div className="glass rounded-xl p-6 space-y-4">
          <h2 className="text-lg font-semibold text-foreground">Support page</h2>
          <div className="grid md:grid-cols-2 gap-3">
            <div><label className="text-sm text-muted-foreground">Title</label><Input value={supportPage.title} onChange={(e) => setSupportPage((prev) => ({ ...prev, title: e.target.value }))} className="bg-muted/50 mt-1" /></div>
            <div><label className="text-sm text-muted-foreground">Email</label><Input value={supportPage.email} onChange={(e) => setSupportPage((prev) => ({ ...prev, email: e.target.value }))} className="bg-muted/50 mt-1" /></div>
            <div className="md:col-span-2"><label className="text-sm text-muted-foreground">Description</label><Input value={supportPage.description} onChange={(e) => setSupportPage((prev) => ({ ...prev, description: e.target.value }))} className="bg-muted/50 mt-1" /></div>
            <div><label className="text-sm text-muted-foreground">Discord label</label><Input value={supportPage.discord_label} onChange={(e) => setSupportPage((prev) => ({ ...prev, discord_label: e.target.value }))} className="bg-muted/50 mt-1" /></div>
            <div><label className="text-sm text-muted-foreground">Discord URL</label><Input value={supportPage.discord_url} onChange={(e) => setSupportPage((prev) => ({ ...prev, discord_url: e.target.value }))} className="bg-muted/50 mt-1" /></div>
            <div className="md:col-span-2"><label className="text-sm text-muted-foreground">Discord description</label><Input value={supportPage.discord_description} onChange={(e) => setSupportPage((prev) => ({ ...prev, discord_description: e.target.value }))} className="bg-muted/50 mt-1" /></div>
            <div className="md:col-span-2"><label className="text-sm text-muted-foreground">Extra info</label><Textarea value={supportPage.extra_info} onChange={(e) => setSupportPage((prev) => ({ ...prev, extra_info: e.target.value }))} rows={4} className="bg-muted/50 mt-1" /></div>
          </div>
          <Button onClick={save}>Save</Button>
        </div>
      </div>
    </AdminLayout>
  );
};

export default AdminFooter;
