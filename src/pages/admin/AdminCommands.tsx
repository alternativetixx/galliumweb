import { useEffect, useState } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Plus, Trash2, Edit2, Check, X, Search, Upload, Download } from "lucide-react";
import { toast } from "sonner";

interface Command {
  id: string;
  name: string;
  description: string;
  usage: string;
  category: string;
  sort_order: number;
  enabled: boolean;
}

const AdminCommands = () => {
  const [commands, setCommands] = useState<Command[]>([]);
  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm] = useState({ name: "", description: "", usage: "", category: "General" });
  const [adding, setAdding] = useState(false);
  const [search, setSearch] = useState("");
  const [filterCategory, setFilterCategory] = useState("All");
  const [jsonOpen, setJsonOpen] = useState(false);
  const [jsonText, setJsonText] = useState("");
  const [jsonBusy, setJsonBusy] = useState(false);
  const [mode, setMode] = useState<"merge" | "replace">("merge");

  const load = () => {
    supabase.from("commands").select("*").order("category").order("sort_order").then(({ data }) => {
      if (data) setCommands(data);
    });
  };

  useEffect(() => {
    load();

    const channel = supabase
      .channel("admin-commands-realtime")
      .on("postgres_changes", { event: "*", schema: "public", table: "commands" }, () => {
        load();
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, []);

  const save = async () => {
    if (editing) {
      await supabase.from("commands").update(form).eq("id", editing);
    } else {
      await supabase.from("commands").insert({ ...form, sort_order: commands.length });
    }
    setEditing(null);
    setAdding(false);
    setForm({ name: "", description: "", usage: "", category: "General" });
  };

  const remove = async (id: string) => {
    await supabase.from("commands").delete().eq("id", id);
  };

  const toggle = async (id: string, enabled: boolean) => {
    await supabase.from("commands").update({ enabled: !enabled }).eq("id", id);
  };

  const startEdit = (cmd: Command) => {
    setEditing(cmd.id);
    setForm({ name: cmd.name, description: cmd.description, usage: cmd.usage, category: cmd.category });
    setAdding(true);
  };

  const exportJson = () => {
    const slim = commands.map(c => ({
      name: c.name, description: c.description, usage: c.usage,
      category: c.category, enabled: c.enabled, sort_order: c.sort_order,
    }));
    const blob = new Blob([JSON.stringify(slim, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `commands-${new Date().toISOString().split("T")[0]}.json`;
    a.click(); URL.revokeObjectURL(url);
  };

  const importJson = async () => {
    setJsonBusy(true);
    try {
      let cleaned: any[] = [];
      const txt = jsonText.trim();

      // Try Python-dict / JS-object syntax: { "Cat": [(";cmd","desc"), ...] }
      const pyMatch = txt.match(/\{[\s\S]*\}/);
      const looksPyDict = /["']\s*:\s*\[\s*\(/.test(txt);
      if (looksPyDict && pyMatch) {
        const body = pyMatch[0];
        // Extract "Category": [ (..., ...), (..., ...) ]
        const catRe = /["']([^"']+)["']\s*:\s*\[([\s\S]*?)\](?=\s*[,}])/g;
        let m: RegExpExecArray | null;
        let order = 0;
        while ((m = catRe.exec(body)) !== null) {
          const category = m[1];
          const items = m[2];
          // Match each (...) entry — simple, allows escaped quotes
          const tupRe = /\(\s*(["'])((?:\\.|(?!\1).)*)\1\s*,\s*(["'])((?:\\.|(?!\3).)*)\3\s*\)/g;
          let t: RegExpExecArray | null;
          while ((t = tupRe.exec(items)) !== null) {
            const name = t[2].trim();
            const desc = t[4].trim();
            if (!name) continue;
            cleaned.push({
              name,
              description: desc,
              usage: name,
              category,
              enabled: true,
              sort_order: order++,
            });
          }
        }
      }

      if (!cleaned.length) {
        const parsed = JSON.parse(txt);
        const arr: any[] = Array.isArray(parsed) ? parsed : (parsed.commands || []);
        if (!Array.isArray(arr)) throw new Error("Expected JSON array, { commands: [...] }, or Python dict { 'Cat': [(';cmd','desc')] }");
        cleaned = arr.map((c, i) => ({
          name: String(c.name || c.cmd || c.command || "").trim(),
          description: String(c.description || c.desc || "").trim(),
          usage: String(c.usage || c.example || c.name || "").trim(),
          category: String(c.category || c.cat || "General").trim(),
          enabled: c.enabled !== false,
          sort_order: typeof c.sort_order === "number" ? c.sort_order : i,
        })).filter(c => c.name);
      }
      if (!cleaned.length) throw new Error("No valid commands found in JSON.");
      if (mode === "replace") {
        await supabase.from("commands").delete().neq("id", "00000000-0000-0000-0000-000000000000");
      } else {
        // upsert by name → delete existing names that match, then insert
        const names = cleaned.map(c => c.name);
        await supabase.from("commands").delete().in("name", names);
      }
      const { error } = await supabase.from("commands").insert(cleaned);
      if (error) throw error;
      toast.success(`Imported ${cleaned.length} commands (${mode})`);
      setJsonText(""); setJsonOpen(false);
    } catch (e: any) {
      toast.error(`Import failed: ${e.message || e}`);
    } finally {
      setJsonBusy(false);
    }
  };

  const categories = ["All", ...Array.from(new Set(commands.map(c => c.category)))];
  const filtered = commands.filter(c =>
    (filterCategory === "All" || c.category === filterCategory) &&
    (c.name.toLowerCase().includes(search.toLowerCase()) || c.description.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <AdminLayout>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Commands Manager</h1>
          <p className="text-sm text-muted-foreground">{commands.length} commands total, {commands.filter(c => c.enabled).length} enabled</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => setJsonOpen(true)}>
            <Upload size={14} /> Import JSON
          </Button>
          <Button variant="outline" size="sm" onClick={exportJson}>
            <Download size={14} /> Export JSON
          </Button>
          <Button onClick={() => { setAdding(true); setEditing(null); setForm({ name: "", description: "", usage: "", category: "General" }); }} size="sm">
            <Plus size={14} /> Add Command
          </Button>
        </div>
      </div>

      {jsonOpen && (
        <div className="glass rounded-xl p-4 mb-6 space-y-3 border border-primary/30">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold flex items-center gap-2"><Upload size={14} /> Bulk import commands (JSON)</h3>
            <Button variant="ghost" size="sm" onClick={() => setJsonOpen(false)}><X size={14} /></Button>
          </div>
          <p className="text-xs text-muted-foreground">
            Paste an array like <code className="bg-muted/50 px-1 rounded">[{`{`}"name":";ping","description":"…","usage":";ping","category":"Utility"{`}`}]</code>.
            Aliases accepted: <code>cmd</code>/<code>command</code>, <code>desc</code>, <code>example</code>, <code>cat</code>.
          </p>
          <p className="text-xs text-muted-foreground">
            Or paste a Python-style dict (e.g. <code className="bg-muted/50 px-1 rounded">{`{ "General": [(";ping", "Shows latency"), ...] }`}</code>) — the bot adapts: new commands are added, existing ones updated.
          </p>
          <Textarea
            placeholder='[{"name":";ping","description":"Pong!","usage":";ping","category":"Utility"}]'
            value={jsonText} onChange={e => setJsonText(e.target.value)}
            className="bg-muted/50 font-mono text-xs min-h-48"
          />
          <div className="flex items-center justify-between gap-3">
            <label className="flex items-center gap-2 text-xs text-muted-foreground">
              <span>Mode:</span>
              <select value={mode} onChange={e => setMode(e.target.value as any)} className="bg-muted/50 border border-border rounded px-2 py-1">
                <option value="merge">Merge (upsert by name)</option>
                <option value="replace">Replace ALL existing commands</option>
              </select>
            </label>
            <div className="flex gap-2">
              <Button variant="ghost" size="sm" onClick={() => setJsonText("")}>Clear</Button>
              <Button size="sm" onClick={importJson} disabled={jsonBusy || !jsonText.trim()}>
                {jsonBusy ? "Importing…" : `Import ${mode === "replace" ? "(replace)" : "(merge)"}`}
              </Button>
            </div>
          </div>
        </div>
      )}

      {adding && (
        <div className="glass rounded-xl p-4 mb-6 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <Input placeholder="Name (e.g. ;ping)" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="bg-muted/50" />
            <Input placeholder="Category" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="bg-muted/50" />
          </div>
          <Textarea placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="bg-muted/50" />
          <Input placeholder="Usage (e.g. ;ban @user [reason])" value={form.usage} onChange={(e) => setForm({ ...form, usage: e.target.value })} className="bg-muted/50" />
          <div className="flex gap-2">
            <Button onClick={save} size="sm"><Check size={14} /> {editing ? "Update" : "Add"}</Button>
            <Button variant="ghost" size="sm" onClick={() => { setAdding(false); setEditing(null); }}><X size={14} /> Cancel</Button>
          </div>
        </div>
      )}

      <div className="flex gap-3 mb-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input placeholder="Search commands..." value={search} onChange={e => setSearch(e.target.value)} className="pl-10 bg-muted/50" />
        </div>
        <select
          value={filterCategory}
          onChange={e => setFilterCategory(e.target.value)}
          className="bg-muted/50 border border-border rounded-lg px-3 text-sm text-foreground"
        >
          {categories.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      <div className="space-y-2">
        {filtered.map((cmd) => (
          <div key={cmd.id} className="glass rounded-lg p-4 flex items-center justify-between">
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <code className="text-primary font-mono text-sm font-semibold">{cmd.name}</code>
                <span className="text-xs px-2 py-0.5 rounded-full bg-secondary/20 text-secondary">{cmd.category}</span>
                {!cmd.enabled && <span className="text-xs px-2 py-0.5 rounded-full bg-destructive/20 text-destructive">Disabled</span>}
              </div>
              <p className="text-xs text-muted-foreground mt-1">{cmd.description}</p>
              {cmd.usage && <code className="text-xs text-muted-foreground/60 font-mono mt-1 block">{cmd.usage}</code>}
            </div>
            <div className="flex items-center gap-1">
              <Button variant="ghost" size="icon" onClick={() => toggle(cmd.id, cmd.enabled)} className="h-8 w-8">
                <span className={`w-2 h-2 rounded-full ${cmd.enabled ? "bg-neon-green" : "bg-destructive"}`} />
              </Button>
              <Button variant="ghost" size="icon" onClick={() => startEdit(cmd)} className="h-8 w-8"><Edit2 size={14} /></Button>
              <Button variant="ghost" size="icon" onClick={() => remove(cmd.id)} className="h-8 w-8 text-destructive"><Trash2 size={14} /></Button>
            </div>
          </div>
        ))}
        {filtered.length === 0 && <p className="text-muted-foreground text-sm text-center py-8">No commands found.</p>}
      </div>
    </AdminLayout>
  );
};

export default AdminCommands;
