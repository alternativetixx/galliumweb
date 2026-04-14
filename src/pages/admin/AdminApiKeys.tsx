import { useEffect, useState } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Plus, Trash2, Copy } from "lucide-react";
import { Switch } from "@/components/ui/switch";

interface ApiKey { id: string; name: string; key_value: string; is_active: boolean; }

const AdminApiKeys = () => {
  const [keys, setKeys] = useState<ApiKey[]>([]);
  const [newName, setNewName] = useState("");

  const load = () => { supabase.from("api_keys").select("*").order("created_at").then(({ data }) => { if (data) setKeys(data); }); };
  useEffect(() => { load(); }, []);

  const generate = async () => {
    if (!newName) return;
    const key = "gk_" + crypto.randomUUID().replace(/-/g, "");
    await supabase.from("api_keys").insert({ name: newName, key_value: key });
    setNewName(""); load();
  };

  const toggle = async (id: string, active: boolean) => {
    await supabase.from("api_keys").update({ is_active: !active }).eq("id", id);
    load();
  };

  const remove = async (id: string) => { await supabase.from("api_keys").delete().eq("id", id); load(); };

  const copy = (key: string) => navigator.clipboard.writeText(key);

  return (
    <AdminLayout>
      <h1 className="text-2xl font-bold text-foreground mb-6">API Keys</h1>
      <div className="glass rounded-xl p-4 mb-6">
        <div className="flex gap-2">
          <Input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Key name" className="bg-muted/50" />
          <Button onClick={generate} size="sm"><Plus size={14} /> Generate</Button>
        </div>
      </div>
      <div className="space-y-2">
        {keys.map((k) => (
          <div key={k.id} className="glass rounded-lg p-3 flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-foreground">{k.name}</p>
              <code className="text-xs text-muted-foreground font-mono">{k.key_value.slice(0, 12)}...{k.key_value.slice(-4)}</code>
            </div>
            <div className="flex items-center gap-2">
              <Switch checked={k.is_active} onCheckedChange={() => toggle(k.id, k.is_active)} />
              <Button variant="ghost" size="icon" onClick={() => copy(k.key_value)} className="h-8 w-8"><Copy size={14} /></Button>
              <Button variant="ghost" size="icon" onClick={() => remove(k.id)} className="h-8 w-8 text-destructive"><Trash2 size={14} /></Button>
            </div>
          </div>
        ))}
      </div>
    </AdminLayout>
  );
};

export default AdminApiKeys;
