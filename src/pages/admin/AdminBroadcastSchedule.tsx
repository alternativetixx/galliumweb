import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Calendar, Trash2, Plus } from "lucide-react";
import { toast } from "sonner";

const AdminBroadcastSchedule = () => {
  const [list, setList] = useState<any[]>([]);
  const [form, setForm] = useState({ title: "", message: "", variant: "info", starts_at: "", ends_at: "" });

  const load = () => supabase.from("broadcast_schedule").select("*").order("starts_at", { ascending: false }).then(({ data }) => data && setList(data));
  useEffect(() => { load(); }, []);

  const add = async () => {
    if (!form.title || !form.starts_at || !form.ends_at) return toast.error("Title and dates required");
    const { error } = await supabase.from("broadcast_schedule").insert(form);
    if (error) return toast.error(error.message);
    toast.success("Scheduled"); setForm({ title: "", message: "", variant: "info", starts_at: "", ends_at: "" }); load();
  };

  const toggle = async (id: string, active: boolean) => { await supabase.from("broadcast_schedule").update({ active: !active }).eq("id", id); load(); };
  const del = async (id: string) => { await supabase.from("broadcast_schedule").delete().eq("id", id); load(); };

  return (
    <div className="space-y-4">
      <div className="glass rounded-xl p-4">
        <h3 className="text-sm font-bold mb-3 flex items-center gap-2"><Calendar size={14} /> Schedule a broadcast</h3>
        <div className="grid md:grid-cols-2 gap-2">
          <input placeholder="Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="bg-muted/30 rounded p-2 text-sm" />
          <select value={form.variant} onChange={(e) => setForm({ ...form, variant: e.target.value })} className="bg-muted/30 rounded p-2 text-sm">
            <option value="info">Info</option><option value="success">Success</option><option value="warning">Warning</option><option value="error">Error</option>
          </select>
          <input type="datetime-local" value={form.starts_at} onChange={(e) => setForm({ ...form, starts_at: e.target.value })} className="bg-muted/30 rounded p-2 text-sm" />
          <input type="datetime-local" value={form.ends_at} onChange={(e) => setForm({ ...form, ends_at: e.target.value })} className="bg-muted/30 rounded p-2 text-sm" />
          <textarea placeholder="Message" value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} rows={2} className="md:col-span-2 bg-muted/30 rounded p-2 text-sm" />
        </div>
        <button onClick={add} className="mt-3 px-3 py-1.5 bg-primary text-primary-foreground rounded text-xs font-semibold flex items-center gap-1"><Plus size={12} /> Schedule</button>
      </div>
      <div className="glass rounded-xl p-4">
        <h3 className="text-sm font-bold mb-2">Scheduled ({list.length})</h3>
        <div className="space-y-2">
          {list.map(b => (
            <div key={b.id} className="flex items-center justify-between p-2 rounded bg-muted/20 text-xs">
              <div className="flex-1">
                <div className="font-semibold">{b.title} <span className="text-[10px] text-muted-foreground">[{b.variant}]</span></div>
                <div className="text-[10px] text-muted-foreground">{new Date(b.starts_at).toLocaleString()} → {new Date(b.ends_at).toLocaleString()}</div>
              </div>
              <button onClick={() => toggle(b.id, b.active)} className={`px-2 py-0.5 rounded text-[10px] ${b.active ? "bg-green-500/20 text-green-400" : "bg-muted/30"}`}>{b.active ? "active" : "paused"}</button>
              <button onClick={() => del(b.id)} className="ml-2 text-destructive p-1 hover:bg-destructive/10 rounded"><Trash2 size={11} /></button>
            </div>
          ))}
          {list.length === 0 && <p className="text-xs text-muted-foreground">No scheduled broadcasts.</p>}
        </div>
      </div>
    </div>
  );
};
export default AdminBroadcastSchedule;