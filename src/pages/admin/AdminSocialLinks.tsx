import { useEffect, useState } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

const AdminSocialLinks = () => {
  const [discord, setDiscord] = useState("");
  const [github, setGithub] = useState("");
  const [twitter, setTwitter] = useState("");
  const [youtube, setYoutube] = useState("");

  useEffect(() => {
    supabase.from("site_settings").select("value").eq("key", "social_links").maybeSingle().then(({ data }) => {
      if (data?.value && typeof data.value === "object") {
        const v = data.value as any;
        setDiscord(v.discord || ""); setGithub(v.github || ""); setTwitter(v.twitter || ""); setYoutube(v.youtube || "");
      }
    });
  }, []);

  const save = async () => {
    await supabase.from("site_settings").upsert({ key: "social_links", value: { discord, github, twitter, youtube } }, { onConflict: "key" });
  };

  return (
    <AdminLayout>
      <h1 className="text-2xl font-bold text-foreground mb-6">Social Links</h1>
      <div className="glass rounded-xl p-6 space-y-4 max-w-lg">
        <div><label className="text-sm text-muted-foreground">Discord</label><Input value={discord} onChange={(e) => setDiscord(e.target.value)} className="bg-muted/50 mt-1" /></div>
        <div><label className="text-sm text-muted-foreground">GitHub</label><Input value={github} onChange={(e) => setGithub(e.target.value)} className="bg-muted/50 mt-1" /></div>
        <div><label className="text-sm text-muted-foreground">Twitter</label><Input value={twitter} onChange={(e) => setTwitter(e.target.value)} className="bg-muted/50 mt-1" /></div>
        <div><label className="text-sm text-muted-foreground">YouTube</label><Input value={youtube} onChange={(e) => setYoutube(e.target.value)} className="bg-muted/50 mt-1" /></div>
        <Button onClick={save}>Save</Button>
      </div>
    </AdminLayout>
  );
};

export default AdminSocialLinks;
