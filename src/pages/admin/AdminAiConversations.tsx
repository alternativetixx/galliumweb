import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { MessageSquare, Trash2, RefreshCw } from "lucide-react";

const AdminAiConversations = () => {
  const [convs, setConvs] = useState<any[]>([]);
  const [active, setActive] = useState<any | null>(null);
  const [msgs, setMsgs] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const load = () => {
    supabase.from("ai_chat_conversations").select("*").order("updated_at", { ascending: false }).limit(100)
      .then(({ data }) => data && setConvs(data));
  };
  useEffect(() => { load(); }, []);

  const openConv = async (c: any) => {
    setActive(c); setLoading(true);
    const { data } = await supabase.from("ai_chat_messages").select("*").eq("conversation_id", c.id).order("created_at");
    setMsgs(data || []); setLoading(false);
  };

  const del = async (id: string) => {
    if (!confirm("Delete this conversation and all its messages?")) return;
    await supabase.from("ai_chat_messages").delete().eq("conversation_id", id);
    await supabase.from("ai_chat_conversations").delete().eq("id", id);
    if (active?.id === id) { setActive(null); setMsgs([]); }
    load();
  };

  return (
    <div className="grid md:grid-cols-3 gap-4">
      <div className="md:col-span-1 glass rounded-xl p-3 max-h-[70vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-sm font-bold flex items-center gap-2"><MessageSquare size={14} /> Conversations ({convs.length})</h3>
          <button onClick={load} className="p-1 hover:bg-muted/40 rounded"><RefreshCw size={12} /></button>
        </div>
        <div className="space-y-1">
          {convs.map(c => (
            <div key={c.id} className={`flex items-center justify-between gap-2 p-2 rounded text-xs cursor-pointer ${active?.id === c.id ? "bg-primary/10 border border-primary/30" : "hover:bg-muted/40"}`} onClick={() => openConv(c)}>
              <div className="flex-1 min-w-0">
                <div className="font-medium truncate">{c.title}</div>
                <div className="text-[10px] text-muted-foreground">{new Date(c.updated_at).toLocaleString()}</div>
              </div>
              <button onClick={(e) => { e.stopPropagation(); del(c.id); }} className="text-destructive hover:bg-destructive/10 p-1 rounded"><Trash2 size={11} /></button>
            </div>
          ))}
          {convs.length === 0 && <p className="text-xs text-muted-foreground text-center py-4">No conversations yet.</p>}
        </div>
      </div>
      <div className="md:col-span-2 glass rounded-xl p-4 max-h-[70vh] overflow-y-auto">
        {!active && <p className="text-sm text-muted-foreground text-center py-12">Select a conversation.</p>}
        {active && (
          <>
            <div className="mb-3 pb-3 border-b border-border/30">
              <div className="font-bold text-sm">{active.title}</div>
              <div className="text-[10px] text-muted-foreground">Visitor: <code>{active.visitor_id}</code></div>
            </div>
            {loading && <p className="text-xs text-muted-foreground">Loading…</p>}
            <div className="space-y-3">
              {msgs.map(m => (
                <div key={m.id} className={m.role === "user" ? "flex justify-end" : ""}>
                  <div className={`max-w-[80%] p-3 rounded-lg text-sm whitespace-pre-wrap ${m.role === "user" ? "bg-primary/10 border border-primary/30" : "bg-muted/30 border border-border/30"}`}>
                    <div className="text-[10px] text-muted-foreground mb-1 uppercase">{m.role}</div>
                    {m.content}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
export default AdminAiConversations;