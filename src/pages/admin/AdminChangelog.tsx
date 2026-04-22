import { useEffect, useState } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Plus, Trash2 } from "lucide-react";
import { sendCaseWebhook } from "@/lib/caseWebhook";
import { toast } from "sonner";

const makeCaseCode = () => `CHG-${new Date().toISOString().replace(/\D/g, "").slice(0, 14)}-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;

interface Entry { id: string; version: string; title: string; description: string; release_date: string; }

const AdminChangelog = () => {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [form, setForm] = useState({ version: "", title: "", description: "", release_date: new Date().toISOString().split("T")[0] });
  const [adding, setAdding] = useState(false);

  const load = () => { supabase.from("changelog_entries").select("*").order("release_date", { ascending: false }).then(({ data }) => { if (data) setEntries(data); }); };
  useEffect(() => { load(); }, []);

  const save = async () => {
    const caseRow: any = await supabase.from("event_cases" as any).insert({
      case_code: makeCaseCode(),
      source_type: "changelog",
      title: `v${form.version} — ${form.title}`,
      summary: form.description || form.title,
      webhook_title: `🚀 Released v${form.version}: ${form.title}`,
      webhook_description: form.description || form.title,
      status: "resolved",
    } as any).select("*").single();
    await supabase.from("changelog_entries").insert({ ...form, case_id: caseRow.data?.id } as any);
    if (caseRow.data?.id) {
      const r = await sendCaseWebhook(caseRow.data.id);
      toast.success(`Released & posted to ${r.sent}/${r.total} webhooks`);
    }
    setAdding(false); setForm({ version: "", title: "", description: "", release_date: new Date().toISOString().split("T")[0] }); load();
  };

  const remove = async (id: string) => { await supabase.from("changelog_entries").delete().eq("id", id); load(); };

  return (
    <AdminLayout>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-foreground">Changelog</h1>
        <Button onClick={() => setAdding(true)} size="sm"><Plus size={14} /> Add Entry</Button>
      </div>
      {adding && (
        <div className="glass rounded-xl p-4 mb-6 space-y-3">
          <div className="grid grid-cols-3 gap-3">
            <Input placeholder="Version (e.g. 1.2.0)" value={form.version} onChange={(e) => setForm({ ...form, version: e.target.value })} className="bg-muted/50" />
            <Input placeholder="Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="bg-muted/50" />
            <Input type="date" value={form.release_date} onChange={(e) => setForm({ ...form, release_date: e.target.value })} className="bg-muted/50" />
          </div>
          <Textarea placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="bg-muted/50" />
          <div className="flex gap-2">
            <Button onClick={save} size="sm">Add</Button>
            <Button variant="ghost" size="sm" onClick={() => setAdding(false)}>Cancel</Button>
          </div>
        </div>
      )}
      <div className="space-y-2">
        {entries.map((e) => (
          <div key={e.id} className="glass rounded-lg p-4 flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-primary font-mono text-sm font-semibold">v{e.version}</span>
                <span className="text-sm font-medium text-foreground">{e.title}</span>
              </div>
              <p className="text-xs text-muted-foreground mt-1">{e.description}</p>
              <p className="text-xs text-muted-foreground/60 mt-1">{e.release_date}</p>
            </div>
            <Button variant="ghost" size="icon" onClick={() => remove(e.id)} className="h-8 w-8 text-destructive"><Trash2 size={14} /></Button>
          </div>
        ))}
      </div>
    </AdminLayout>
  );
};

export default AdminChangelog;
