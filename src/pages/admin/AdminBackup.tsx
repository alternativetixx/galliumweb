import { useState } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Upload, Download } from "lucide-react";

const AdminBackup = () => {
  const [importing, setImporting] = useState(false);
  const [jsonData, setJsonData] = useState("");
  const [message, setMessage] = useState("");

  const restore = async () => {
    if (!jsonData) return;
    setImporting(true);
    try {
      const data = JSON.parse(jsonData);

      if (data.commands?.length) {
        for (const cmd of data.commands) {
          const { id, created_at, updated_at, ...rest } = cmd;
          await supabase.from("commands").upsert(rest, { onConflict: "name" });
        }
      }
      if (data.settings?.length) {
        for (const s of data.settings) {
          const { id, created_at, updated_at, ...rest } = s;
          await supabase.from("site_settings").upsert(rest, { onConflict: "key" });
        }
      }

      setMessage("Restore complete!");
    } catch (err: any) {
      setMessage(`Error: ${err.message}`);
    }
    setImporting(false);
  };

  return (
    <AdminLayout>
      <h1 className="text-2xl font-bold text-foreground mb-6">Backup / Restore</h1>
      <div className="glass rounded-xl p-6 space-y-4">
        <p className="text-sm text-muted-foreground">Paste a previously exported JSON to restore settings and commands.</p>
        <Textarea value={jsonData} onChange={(e) => setJsonData(e.target.value)} placeholder="Paste exported JSON here..." rows={8} className="bg-muted/50 font-mono text-xs" />
        {message && <p className={`text-xs ${message.includes("complete") ? "text-neon-green" : "text-destructive"}`}>{message}</p>}
        <Button onClick={restore} disabled={importing}><Upload size={14} /> {importing ? "Restoring..." : "Restore"}</Button>
      </div>
    </AdminLayout>
  );
};

export default AdminBackup;
