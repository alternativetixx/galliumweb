import { useEffect, useState } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Upload, Image, Save } from "lucide-react";
import ConfirmDialog from "@/components/ConfirmDialog";
import { toast } from "@/hooks/use-toast";

const AdminLogo = () => {
  const [logoUrl, setLogoUrl] = useState("");
  const [uploading, setUploading] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  useEffect(() => {
    supabase.from("site_settings").select("value").eq("key", "site_logo").maybeSingle().then(({ data }) => {
      if (data?.value && typeof data.value === "object" && "url" in data.value) {
        setLogoUrl((data.value as any).url);
      }
    });
  }, []);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    
    const fileExt = file.name.split(".").pop();
    const fileName = `logo.${fileExt}`;
    
    const { error: uploadError } = await supabase.storage.from("logos").upload(fileName, file, { upsert: true });
    
    if (uploadError) {
      toast({ title: "Upload failed", description: uploadError.message, variant: "destructive" });
      setUploading(false);
      return;
    }
    
    const { data: urlData } = supabase.storage.from("logos").getPublicUrl(fileName);
    setLogoUrl(urlData.publicUrl);
    setUploading(false);
    toast({ title: "Logo uploaded" });
  };

  const saveLogo = () => setConfirmOpen(true);

  const confirmSave = async () => {
    await supabase.from("site_settings").upsert({ key: "site_logo", value: { url: logoUrl } }, { onConflict: "key" });
    toast({ title: "Logo saved" });
    setConfirmOpen(false);
  };

  return (
    <AdminLayout>
      <h1 className="text-2xl font-bold text-foreground mb-6">Logo Manager</h1>
      <div className="glass rounded-xl p-6 space-y-4 max-w-md">
        <div>
          <label className="text-sm text-muted-foreground mb-2 block">Current Logo</label>
          {logoUrl ? (
            <div className="w-24 h-24 rounded-xl bg-card border border-border overflow-hidden">
              <img src={logoUrl} alt="Logo" className="w-full h-full object-cover" />
            </div>
          ) : (
            <div className="w-24 h-24 rounded-xl bg-card border border-border flex items-center justify-center">
              <Image className="w-8 h-8 text-muted-foreground" />
            </div>
          )}
        </div>

        <div>
          <label className="text-sm text-muted-foreground mb-1 block">Upload Image</label>
          <div className="flex gap-2">
            <label className="flex items-center gap-2 px-4 py-2 rounded-lg bg-muted/50 border border-border text-sm text-foreground hover:bg-muted transition-colors">
              <Upload size={14} />
              {uploading ? "Uploading..." : "Choose File"}
              <input type="file" accept="image/*" onChange={handleUpload} className="hidden" />
            </label>
          </div>
        </div>

        <div>
          <label className="text-sm text-muted-foreground mb-1 block">Or enter URL directly</label>
          <Input value={logoUrl} onChange={(e) => setLogoUrl(e.target.value)} placeholder="https://..." className="bg-muted/50" />
        </div>

        <Button onClick={saveLogo}><Save size={14} /> Save Logo</Button>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Save logo?"
        description="This will update the logo across the entire site."
        onConfirm={confirmSave}
      />
    </AdminLayout>
  );
};

export default AdminLogo;
