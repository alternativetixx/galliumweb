import { useEffect, useState } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Plus, Trash2 } from "lucide-react";

interface Member { id: string; name: string; role: string; avatar_url: string | null; bio: string | null; sort_order: number; }

const AdminTeam = () => {
  const [members, setMembers] = useState<Member[]>([]);
  const [form, setForm] = useState({ name: "", role: "", avatar_url: "", bio: "" });
  const [adding, setAdding] = useState(false);

  const load = () => { supabase.from("team_members").select("*").order("sort_order").then(({ data }) => { if (data) setMembers(data); }); };
  useEffect(() => { load(); }, []);

  const save = async () => {
    await supabase.from("team_members").insert({ ...form, sort_order: members.length });
    setAdding(false); setForm({ name: "", role: "", avatar_url: "", bio: "" }); load();
  };

  const remove = async (id: string) => { await supabase.from("team_members").delete().eq("id", id); load(); };

  return (
    <AdminLayout>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-foreground">Team Members</h1>
        <Button onClick={() => setAdding(true)} size="sm"><Plus size={14} /> Add Member</Button>
      </div>
      {adding && (
        <div className="glass rounded-xl p-4 mb-6 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <Input placeholder="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="bg-muted/50" />
            <Input placeholder="Role" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} className="bg-muted/50" />
          </div>
          <Input placeholder="Avatar URL" value={form.avatar_url} onChange={(e) => setForm({ ...form, avatar_url: e.target.value })} className="bg-muted/50" />
          <Textarea placeholder="Bio" value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} className="bg-muted/50" />
          <div className="flex gap-2">
            <Button onClick={save} size="sm">Add</Button>
            <Button variant="ghost" size="sm" onClick={() => setAdding(false)}>Cancel</Button>
          </div>
        </div>
      )}
      <div className="space-y-2">
        {members.map((m) => (
          <div key={m.id} className="glass rounded-lg p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              {m.avatar_url && <img src={m.avatar_url} alt={m.name} className="w-10 h-10 rounded-full" />}
              <div>
                <p className="text-sm font-medium text-foreground">{m.name}</p>
                <p className="text-xs text-muted-foreground">{m.role}</p>
              </div>
            </div>
            <Button variant="ghost" size="icon" onClick={() => remove(m.id)} className="h-8 w-8 text-destructive"><Trash2 size={14} /></Button>
          </div>
        ))}
      </div>
    </AdminLayout>
  );
};

export default AdminTeam;
