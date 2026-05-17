import { useEffect, useRef, useState } from "react";
import { MessageSquare, X, Send, Sparkles, RotateCcw, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import ReactMarkdown from "react-markdown";

type Msg = { role: "user" | "assistant"; content: string };

const VISITOR_KEY = "gallium_visitor_id";
const CONV_KEY = "gallium_ai_conv_id";
const HISTORY_KEY = "gallium_ai_history";

const getVisitorId = () => {
  let v = localStorage.getItem(VISITOR_KEY);
  if (!v) { v = crypto.randomUUID(); localStorage.setItem(VISITOR_KEY, v); }
  return v;
};

const AiChatWidget = () => {
  const [open, setOpen] = useState(false);
  const [enabled, setEnabled] = useState(true);
  const [welcome, setWelcome] = useState("Hi! I'm the Gallium AI assistant. Ask me anything about commands, setup, or status.");
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [messages, setMessages] = useState<Msg[]>(() => {
    try { return JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]"); } catch { return []; }
  });
  const [convId, setConvId] = useState<string | null>(() => localStorage.getItem(CONV_KEY));
  const endRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    supabase.from("ai_settings").select("value").eq("key", "chat_config").maybeSingle().then(({ data }) => {
      const v = (data?.value as any) || {};
      if (typeof v.enabled === "boolean") setEnabled(v.enabled);
      if (v.welcome) setWelcome(v.welcome);
    });
  }, []);

  useEffect(() => { localStorage.setItem(HISTORY_KEY, JSON.stringify(messages.slice(-40))); }, [messages]);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, busy]);
  useEffect(() => { if (open) setTimeout(() => inputRef.current?.focus(), 100); }, [open]);

  const send = async () => {
    const text = input.trim();
    if (!text || busy) return;
    setMessages((m) => [...m, { role: "user", content: text }]);
    setInput("");
    setBusy(true);
    try {
      const { data, error } = await supabase.functions.invoke("ai-chat", {
        body: { conversation_id: convId, visitor_id: getVisitorId(), message: text },
      });
      if (error) throw error;
      const d = data as { conversation_id: string; reply: string; error?: string };
      if (d.error) throw new Error(d.error);
      if (d.conversation_id && d.conversation_id !== convId) {
        setConvId(d.conversation_id);
        localStorage.setItem(CONV_KEY, d.conversation_id);
      }
      setMessages((m) => [...m, { role: "assistant", content: d.reply }]);
    } catch (e: any) {
      setMessages((m) => [...m, { role: "assistant", content: `⚠️ ${e.message || "Something went wrong."}` }]);
    } finally {
      setBusy(false);
    }
  };

  const reset = () => {
    setMessages([]);
    setConvId(null);
    localStorage.removeItem(CONV_KEY);
    localStorage.removeItem(HISTORY_KEY);
  };

  if (!enabled) return null;

  return (
    <>
      {/* FAB — right-middle, no overlap with bottom-stacked visitor chips */}
      {!open && (
        <button
          onClick={() => setOpen(true)}
          aria-label="Open AI chat"
          className="fixed right-4 bottom-1/2 translate-y-1/2 z-[80] h-12 w-12 rounded-full bg-gradient-to-br from-primary to-secondary text-primary-foreground shadow-lg shadow-primary/40 hover:scale-110 transition flex items-center justify-center"
        >
          <MessageSquare size={20} />
          <span className="absolute -top-1 -right-1 h-3 w-3 rounded-full bg-secondary animate-ping" />
          <span className="absolute -top-1 -right-1 h-3 w-3 rounded-full bg-secondary" />
        </button>
      )}

      {open && (
        <div className="fixed right-4 bottom-4 z-[85] w-[92vw] max-w-md h-[70vh] max-h-[600px] glass border border-primary/30 rounded-2xl flex flex-col overflow-hidden shadow-2xl shadow-primary/20">
          <div className="flex items-center justify-between px-4 py-3 border-b border-border/40 bg-background/60">
            <div className="flex items-center gap-2">
              <div className="h-7 w-7 rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center">
                <Sparkles size={14} className="text-primary-foreground" />
              </div>
              <div>
                <div className="text-sm font-bold">Gallium AI</div>
                <div className="text-[10px] text-muted-foreground">Updated every 5 min</div>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button onClick={reset} aria-label="New chat" className="p-1.5 rounded hover:bg-muted/40 text-muted-foreground"><RotateCcw size={14} /></button>
              <button onClick={() => setOpen(false)} aria-label="Close chat" className="p-1.5 rounded hover:bg-muted/40 text-muted-foreground"><X size={16} /></button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-3 py-3 space-y-3 text-sm">
            {messages.length === 0 && (
              <div className="text-muted-foreground text-xs p-3 rounded-lg bg-muted/20 border border-border/30">
                {welcome}
              </div>
            )}
            {messages.map((m, i) => (
              <div key={i} className={m.role === "user" ? "flex justify-end" : "flex justify-start"}>
                <div className={
                  m.role === "user"
                    ? "max-w-[85%] bg-primary text-primary-foreground rounded-2xl rounded-br-sm px-3 py-2 text-sm"
                    : "max-w-[90%] text-foreground text-sm"
                }>
                  {m.role === "assistant"
                    ? <div className="prose prose-sm dark:prose-invert max-w-none prose-p:my-1 prose-pre:my-1"><ReactMarkdown>{m.content}</ReactMarkdown></div>
                    : m.content}
                </div>
              </div>
            ))}
            {busy && (
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Loader2 size={12} className="animate-spin" /> Thinking…
              </div>
            )}
            <div ref={endRef} />
          </div>

          <div className="border-t border-border/40 p-2 flex gap-2 items-end bg-background/60">
            <textarea
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
              placeholder="Ask about Gallium…"
              rows={1}
              className="flex-1 resize-none bg-muted/30 rounded-lg px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-primary max-h-32"
            />
            <button
              onClick={send}
              disabled={busy || !input.trim()}
              aria-label="Send"
              className="h-9 w-9 rounded-lg bg-primary text-primary-foreground flex items-center justify-center disabled:opacity-40 hover:opacity-90"
            >
              <Send size={15} />
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export default AiChatWidget;