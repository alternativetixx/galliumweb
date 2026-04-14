import { useEffect, useState } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Plus, Trash2, Edit2, Check, X } from "lucide-react";

interface Faq { id: string; question: string; answer: string; sort_order: number; }

const AdminFaq = () => {
  const [faqs, setFaqs] = useState<Faq[]>([]);
  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm] = useState({ question: "", answer: "" });
  const [adding, setAdding] = useState(false);

  const load = () => { supabase.from("faq_entries").select("*").order("sort_order").then(({ data }) => { if (data) setFaqs(data); }); };
  useEffect(() => { load(); }, []);

  const save = async () => {
    if (editing) { await supabase.from("faq_entries").update(form).eq("id", editing); }
    else { await supabase.from("faq_entries").insert({ ...form, sort_order: faqs.length }); }
    setEditing(null); setAdding(false); setForm({ question: "", answer: "" }); load();
  };

  const remove = async (id: string) => { await supabase.from("faq_entries").delete().eq("id", id); load(); };

  return (
    <AdminLayout>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-foreground">FAQ Manager</h1>
        <Button onClick={() => { setAdding(true); setEditing(null); setForm({ question: "", answer: "" }); }} size="sm"><Plus size={14} /> Add FAQ</Button>
      </div>
      {adding && (
        <div className="glass rounded-xl p-4 mb-6 space-y-3">
          <Input placeholder="Question" value={form.question} onChange={(e) => setForm({ ...form, question: e.target.value })} className="bg-muted/50" />
          <Textarea placeholder="Answer" value={form.answer} onChange={(e) => setForm({ ...form, answer: e.target.value })} className="bg-muted/50" />
          <div className="flex gap-2">
            <Button onClick={save} size="sm"><Check size={14} /> {editing ? "Update" : "Add"}</Button>
            <Button variant="ghost" size="sm" onClick={() => { setAdding(false); setEditing(null); }}><X size={14} /> Cancel</Button>
          </div>
        </div>
      )}
      <div className="space-y-2">
        {faqs.map((f) => (
          <div key={f.id} className="glass rounded-lg p-4 flex items-center justify-between">
            <div className="flex-1"><p className="text-sm font-medium text-foreground">{f.question}</p><p className="text-xs text-muted-foreground mt-1">{f.answer}</p></div>
            <div className="flex gap-1">
              <Button variant="ghost" size="icon" onClick={() => { setEditing(f.id); setForm({ question: f.question, answer: f.answer }); setAdding(true); }} className="h-8 w-8"><Edit2 size={14} /></Button>
              <Button variant="ghost" size="icon" onClick={() => remove(f.id)} className="h-8 w-8 text-destructive"><Trash2 size={14} /></Button>
            </div>
          </div>
        ))}
      </div>
    </AdminLayout>
  );
};

export default AdminFaq;
