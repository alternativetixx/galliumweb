import { useEffect, useState } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Plus, Trash2 } from "lucide-react";
import { Switch } from "@/components/ui/switch";

interface FeatureFlag { id: string; name: string; description: string; enabled: boolean; }

const AdminFeatureFlags = () => {
  const [flags, setFlags] = useState<FeatureFlag[]>([]);
  const [newName, setNewName] = useState("");
  const [newDesc, setNewDesc] = useState("");

  const load = () => { supabase.from("feature_flags").select("*").order("name").then(({ data }) => { if (data) setFlags(data); }); };
  useEffect(() => { load(); }, []);

  const add = async () => {
    if (!newName) return;
    await supabase.from("feature_flags").insert({ name: newName, description: newDesc });
    setNewName(""); setNewDesc(""); load();
  };

  const toggle = async (id: string, enabled: boolean) => {
    await supabase.from("feature_flags").update({ enabled: !enabled }).eq("id", id);
    load();
  };

  const remove = async (id: string) => {
    await supabase.from("feature_flags").delete().eq("id", id);
    load();
  };

  return (
    <AdminLayout>
      <h1 className="text-2xl font-bold text-foreground mb-6">Feature Flags</h1>
      <div className="glass rounded-xl p-4 mb-6">
        <div className="flex gap-2">
          <Input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Flag name" className="bg-muted/50" />
          <Input value={newDesc} onChange={(e) => setNewDesc(e.target.value)} placeholder="Description" className="bg-muted/50" />
          <Button onClick={add} size="sm"><Plus size={14} /> Add</Button>
        </div>
      </div>
      <div className="space-y-2">
        {flags.map((f) => (
          <div key={f.id} className="glass rounded-lg p-4 flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-foreground">{f.name}</p>
              <p className="text-xs text-muted-foreground">{f.description}</p>
            </div>
            <div className="flex items-center gap-3">
              <Switch checked={f.enabled} onCheckedChange={() => toggle(f.id, f.enabled)} />
              <Button variant="ghost" size="icon" onClick={() => remove(f.id)} className="h-8 w-8 text-destructive"><Trash2 size={14} /></Button>
            </div>
          </div>
        ))}
      </div>
    </AdminLayout>
  );
};

export default AdminFeatureFlags;
