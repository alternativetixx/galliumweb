import { useState } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Download } from "lucide-react";

const AdminExport = () => {
  const [exporting, setExporting] = useState(false);

  const exportData = async () => {
    setExporting(true);
    const [commands, settings, faqs, changelog, team, flags] = await Promise.all([
      supabase.from("commands").select("*"),
      supabase.from("site_settings").select("*"),
      supabase.from("faq_entries").select("*"),
      supabase.from("changelog_entries").select("*"),
      supabase.from("team_members").select("*"),
      supabase.from("feature_flags").select("*"),
    ]);

    const data = {
      exportedAt: new Date().toISOString(),
      commands: commands.data,
      settings: settings.data,
      faqs: faqs.data,
      changelog: changelog.data,
      team: team.data,
      featureFlags: flags.data,
    };

    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `galliumbot-export-${new Date().toISOString().split("T")[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setExporting(false);
  };

  return (
    <AdminLayout>
      <h1 className="text-2xl font-bold text-foreground mb-6">Data Export</h1>
      <div className="glass rounded-xl p-6">
        <p className="text-sm text-muted-foreground mb-4">Export all commands, settings, FAQs, changelog, team members, and feature flags as JSON.</p>
        <Button onClick={exportData} disabled={exporting}><Download size={14} /> {exporting ? "Exporting..." : "Export All Data"}</Button>
      </div>
    </AdminLayout>
  );
};

export default AdminExport;
