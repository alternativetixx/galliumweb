import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Plus, Trash2, RefreshCw, Database, Brain, Sparkles, Save, X } from "lucide-react";
import { toast } from "sonner";

type KB = {
  id: string;
  title: string;
  content: string;
  category: string;
  source: string;
  source_key: string | null;
  enabled: boolean;
  updated_at: string;
};

const AdminKnowledge = () => {
  const [items, setItems] = useState<KB[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<KB | null>(null);
  const [filter, setFilter] = useState("");
  const [syncing, setSyncing] = useState(false);
  const [cfg, setCfg] = useState<{ enabled: boolean; model: string; system_prompt: string; welcome: string }>({
    enabled: true,
    model: "google/gemini-3-flash-preview",
    system_prompt: "",
    welcome: "",
  });

  const load = async () => {
    setLoading(true);
    const { data } = await supabase.from("knowledge_base").select("*").order("updated_at", { ascending: false }).limit(500);
    setItems((data as KB[]) || []);
    setLoading(false);
  };

  const loadCfg = async () => {
    const { data } = await supabase.from("ai_settings").select("value").eq("key", "chat_config").maybeSingle();
    if (data?.value) setCfg({ ...cfg, ...(data.value as any) });
  };

  useEffect(() => { load(); loadCfg(); }, []);

  const save = async (item: Partial<KB>) => {
    if (!item.title?.trim()) { toast.error("Title required"); return; }
    if (item.id) {
      const { error } = await supabase.from("knowledge_base").update({
        title: item.title, content: item.content, category: item.category, enabled: item.enabled,
      }).eq("id", item.id);
      if (error) return toast.error(error.message);
    } else {
      const { error } = await supabase.from("knowledge_base").insert({
        title: item.title, content: item.content || "", category: item.category || "general",
        source: "manual", enabled: item.enabled ?? true,
      });
      if (error) return toast.error(error.message);
    }
    toast.success("Saved");
    setEditing(null);
    load();
  };

  const remove = async (id: string) => {
    if (!confirm("Delete this entry?")) return;
    await supabase.from("knowledge_base").delete().eq("id", id);
    toast.success("Deleted");
    load();
  };

  const toggle = async (item: KB) => {
    await supabase.from("knowledge_base").update({ enabled: !item.enabled }).eq("id", item.id);
    load();
  };

  const triggerSync = async () => {
    setSyncing(true);
    try {
      const { data, error } = await supabase.functions.invoke("knowledge-sync", { body: {} });
      if (error) throw error;
      const d = data as any;
      toast.success(`Synced: ${d.commands} cmds · ${d.faq} faqs · ${d.blog} posts · ${d.pages} pages`);
      load();
    } catch (e: any) {
      toast.error(e.message);
    } finally { setSyncing(false); }
  };

  const saveCfg = async () => {
    await supabase.from("ai_settings").upsert({ key: "chat_config", value: cfg as any }, { onConflict: "key" });
    toast.success("AI settings saved");
  };

  const filtered = items.filter(i =>
    !filter || i.title.toLowerCase().includes(filter.toLowerCase()) || i.content.toLowerCase().includes(filter.toLowerCase()) || i.category.toLowerCase().includes(filter.toLowerCase())
  );

  const counts = items.reduce((acc, i) => {
    acc[i.source] = (acc[i.source] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-lg font-bold flex items-center gap-2"><Brain size={18} className="text-primary" /> AI Knowledge Base</h2>
          <p className="text-xs text-muted-foreground">Auto-syncs every 5 minutes. Add manual entries to teach the AI custom facts.</p>
        </div>
        <div className="flex gap-2">
          <Button size="sm" variant="outline" onClick={triggerSync} disabled={syncing}>
            <RefreshCw size={14} className={syncing ? "animate-spin" : ""} /> Sync now
          </Button>
          <Button size="sm" onClick={() => setEditing({ id: "", title: "", content: "", category: "general", source: "manual", source_key: null, enabled: true, updated_at: "" })}>
            <Plus size={14} /> Add entry
          </Button>
        </div>
      </div>

      <div className="glass rounded-xl p-4 space-y-3">
        <h3 className="text-sm font-bold flex items-center gap-2"><Sparkles size={14} /> AI chat settings</h3>
        <div className="flex items-center justify-between">
          <Label>Chat enabled (visitors)</Label>
          <Switch checked={cfg.enabled} onCheckedChange={(v) => setCfg({ ...cfg, enabled: v })} />
        </div>
        <div>
          <Label className="text-xs">Model</Label>
          <select value={cfg.model} onChange={(e) => setCfg({ ...cfg, model: e.target.value })} className="w-full bg-muted/40 border border-border/40 rounded px-2 py-1.5 text-sm">
            <option value="google/gemini-3-flash-preview">Gemini 3 Flash (default · fast)</option>
            <option value="google/gemini-2.5-flash">Gemini 2.5 Flash</option>
            <option value="google/gemini-2.5-pro">Gemini 2.5 Pro</option>
            <option value="openai/gpt-5-mini">GPT-5 Mini</option>
            <option value="openai/gpt-5">GPT-5</option>
          </select>
        </div>
        <div>
          <Label className="text-xs">System prompt</Label>
          <Textarea value={cfg.system_prompt} onChange={(e) => setCfg({ ...cfg, system_prompt: e.target.value })} className="bg-muted/40 text-xs" />
        </div>
        <div>
          <Label className="text-xs">Welcome message</Label>
          <Input value={cfg.welcome} onChange={(e) => setCfg({ ...cfg, welcome: e.target.value })} className="bg-muted/40 text-sm" />
        </div>
        <Button size="sm" onClick={saveCfg}><Save size={14} /> Save settings</Button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-xs">
        <Stat label="Total" value={items.length} icon={Database} />
        <Stat label="Manual" value={counts.manual || 0} icon={Brain} />
        <Stat label="Synced" value={counts.sync || 0} icon={RefreshCw} />
        <Stat label="Enabled" value={items.filter(i => i.enabled).length} icon={Sparkles} />
      </div>

      <Input placeholder="Filter by title, content or category…" value={filter} onChange={(e) => setFilter(e.target.value)} className="bg-muted/40" />

      <div className="space-y-2">
        {loading && <p className="text-xs text-muted-foreground">Loading…</p>}
        {!loading && filtered.length === 0 && <p className="text-xs text-muted-foreground">No entries.</p>}
        {filtered.map((it) => (
          <div key={it.id} className="glass rounded-lg p-3 flex items-start gap-3">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-sm font-semibold truncate">{it.title}</span>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-primary/15 text-primary">{it.category}</span>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-muted/40 text-muted-foreground">{it.source}</span>
              </div>
              <p className="text-xs text-muted-foreground line-clamp-2 mt-1">{it.content}</p>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <Switch checked={it.enabled} onCheckedChange={() => toggle(it)} />
              <Button size="sm" variant="ghost" onClick={() => setEditing(it)}>Edit</Button>
              <Button size="sm" variant="ghost" onClick={() => remove(it.id)}><Trash2 size={14} className="text-destructive" /></Button>
            </div>
          </div>
        ))}
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 bg-background/80 flex items-center justify-center p-4" onClick={() => setEditing(null)}>
          <div className="glass rounded-2xl p-5 w-full max-w-lg space-y-3" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-center">
              <h3 className="font-bold">{editing.id ? "Edit entry" : "New entry"}</h3>
              <Button size="sm" variant="ghost" onClick={() => setEditing(null)}><X size={14} /></Button>
            </div>
            <div>
              <Label className="text-xs">Title</Label>
              <Input value={editing.title} onChange={(e) => setEditing({ ...editing, title: e.target.value })} className="bg-muted/40" />
            </div>
            <div>
              <Label className="text-xs">Category</Label>
              <Input value={editing.category} onChange={(e) => setEditing({ ...editing, category: e.target.value })} className="bg-muted/40" />
            </div>
            <div>
              <Label className="text-xs">Content (markdown ok)</Label>
              <Textarea value={editing.content} onChange={(e) => setEditing({ ...editing, content: e.target.value })} className="bg-muted/40 min-h-32 text-xs" />
            </div>
            <div className="flex items-center justify-between">
              <Label>Enabled</Label>
              <Switch checked={editing.enabled} onCheckedChange={(v) => setEditing({ ...editing, enabled: v })} />
            </div>
            <Button onClick={() => save(editing)} className="w-full"><Save size={14} /> Save</Button>
          </div>
        </div>
      )}
    </div>
  );
};

const Stat = ({ label, value, icon: Icon }: any) => (
  <div className="glass rounded-lg p-2.5 flex items-center gap-2">
    <Icon size={14} className="text-primary" />
    <div>
      <div className="text-[10px] text-muted-foreground uppercase">{label}</div>
      <div className="text-sm font-bold">{value}</div>
    </div>
  </div>
);

export default AdminKnowledge;