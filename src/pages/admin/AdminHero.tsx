import { useEffect, useState } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";

const AdminHero = () => {
  const [title, setTitle] = useState("Meet");
  const [highlight, setHighlight] = useState("GalliumBOT");
  const [subtitle, setSubtitle] = useState("");
  const [ctaText, setCtaText] = useState("Add to Discord");
  const [ctaLink, setCtaLink] = useState("https://discord.gg/gallium");

  useEffect(() => {
    supabase.from("site_settings").select("value").eq("key", "hero_content").maybeSingle().then(({ data }) => {
      if (data?.value && typeof data.value === "object") {
        const v = data.value as any;
        if (v.title) setTitle(v.title);
        if (v.highlight) setHighlight(v.highlight);
        if (v.subtitle) setSubtitle(v.subtitle);
        if (v.ctaText) setCtaText(v.ctaText);
        if (v.ctaLink) setCtaLink(v.ctaLink);
      }
    });
  }, []);

  const save = async () => {
    await supabase.from("site_settings").upsert({ key: "hero_content", value: { title, highlight, subtitle, ctaText, ctaLink } }, { onConflict: "key" });
  };

  return (
    <AdminLayout>
      <h1 className="text-2xl font-bold text-foreground mb-6">Hero Editor</h1>
      <div className="glass rounded-xl p-6 space-y-4 max-w-lg">
        <div><label className="text-sm text-muted-foreground">Title</label><Input value={title} onChange={(e) => setTitle(e.target.value)} className="bg-muted/50 mt-1" /></div>
        <div><label className="text-sm text-muted-foreground">Highlighted Text</label><Input value={highlight} onChange={(e) => setHighlight(e.target.value)} className="bg-muted/50 mt-1" /></div>
        <div><label className="text-sm text-muted-foreground">Subtitle</label><Textarea value={subtitle} onChange={(e) => setSubtitle(e.target.value)} className="bg-muted/50 mt-1" /></div>
        <div><label className="text-sm text-muted-foreground">CTA Button Text</label><Input value={ctaText} onChange={(e) => setCtaText(e.target.value)} className="bg-muted/50 mt-1" /></div>
        <div><label className="text-sm text-muted-foreground">CTA Link</label><Input value={ctaLink} onChange={(e) => setCtaLink(e.target.value)} className="bg-muted/50 mt-1" /></div>
        <Button onClick={save}>Save</Button>
      </div>
    </AdminLayout>
  );
};

export default AdminHero;
