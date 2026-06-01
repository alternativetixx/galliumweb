import { useEffect, useMemo, useRef, useState } from "react";
import {
  MessageSquare, X, Send, Sparkles, RotateCcw, Loader2, Copy, Check,
  ThumbsUp, ThumbsDown, Mic, Volume2, VolumeX, Square, Download, Trash2,
  History, Pin, Share2, Keyboard, ArrowDown, RefreshCw, BookOpen, Settings2,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import ReactMarkdown from "react-markdown";
import { toast } from "sonner";

type Msg = {
  id?: string;
  role: "user" | "assistant";
  content: string;
  citations?: { knowledge_title: string }[];
  feedback?: 1 | -1 | null;
};

const VISITOR_KEY = "gallium_visitor_id";
const CONV_KEY = "gallium_ai_conv_id";
const HISTORY_KEY = "gallium_ai_history";
const PINS_KEY = "gallium_ai_pins";
const MODEL_KEY = "gallium_ai_model";
const AUTOSCROLL_KEY = "gallium_ai_autoscroll";

const getVisitorId = () => {
  let v = localStorage.getItem(VISITOR_KEY);
  if (!v) { v = crypto.randomUUID(); localStorage.setItem(VISITOR_KEY, v); }
  return v;
};

const SUGGESTED = [
  "What does Gallium do?",
  "Show me moderation commands",
  "How do I set up Gallium?",
  "What's the current status?",
  "Latest changelog?",
];

const QUICK_CHIPS = [
  { label: "Commands", q: "List the most useful commands" },
  { label: "Setup", q: "How do I invite and set up Gallium?" },
  { label: "Status", q: "Is Gallium online right now?" },
  { label: "Docs", q: "Where can I find the docs?" },
  { label: "Support", q: "How do I contact support?" },
];

const MODELS = [
  { id: "google/gemini-3-flash-preview", label: "Gemini 3 Flash (fast)" },
  { id: "google/gemini-2.5-flash", label: "Gemini 2.5 Flash" },
  { id: "google/gemini-2.5-pro", label: "Gemini 2.5 Pro" },
  { id: "openai/gpt-5-mini", label: "GPT-5 mini" },
  { id: "openai/gpt-5", label: "GPT-5" },
];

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
  const [showHistory, setShowHistory] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [convList, setConvList] = useState<any[]>([]);
  const [pins, setPins] = useState<string[]>(() => { try { return JSON.parse(localStorage.getItem(PINS_KEY) || "[]"); } catch { return []; } });
  const [model, setModel] = useState<string>(() => localStorage.getItem(MODEL_KEY) || MODELS[0].id);
  const [autoScroll, setAutoScroll] = useState<boolean>(() => localStorage.getItem(AUTOSCROLL_KEY) !== "0");
  const [speaking, setSpeaking] = useState(false);
  const [listening, setListening] = useState(false);
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

  const endRef = useRef<HTMLDivElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const recogRef = useRef<any>(null);

  // load chat config (enabled / welcome / default model)
  useEffect(() => {
    supabase.from("ai_settings").select("value").eq("key", "chat_config").maybeSingle().then(({ data }) => {
      const v = (data?.value as any) || {};
      if (typeof v.enabled === "boolean") setEnabled(v.enabled);
      if (v.welcome) setWelcome(v.welcome);
      if (v.model && !localStorage.getItem(MODEL_KEY)) setModel(v.model);
    });
  }, []);

  useEffect(() => { localStorage.setItem(HISTORY_KEY, JSON.stringify(messages.slice(-50))); }, [messages]);
  useEffect(() => { localStorage.setItem(MODEL_KEY, model); }, [model]);
  useEffect(() => { localStorage.setItem(AUTOSCROLL_KEY, autoScroll ? "1" : "0"); }, [autoScroll]);
  useEffect(() => { localStorage.setItem(PINS_KEY, JSON.stringify(pins)); }, [pins]);
  useEffect(() => { if (autoScroll) endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, busy, autoScroll]);
  useEffect(() => { if (open) setTimeout(() => inputRef.current?.focus(), 100); }, [open]);

  // Global keyboard shortcuts: Ctrl/Cmd+/ open, Esc close, Ctrl/Cmd+K new chat
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "/") { e.preventDefault(); setOpen(o => !o); }
      if (e.key === "Escape" && open) setOpen(false);
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k" && open) { e.preventDefault(); resetChat(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const loadConvList = async () => {
    const { data } = await supabase.from("ai_chat_conversations")
      .select("id, title, updated_at").eq("visitor_id", getVisitorId())
      .order("updated_at", { ascending: false }).limit(50);
    setConvList(data || []);
  };

  const openConv = async (id: string) => {
    setConvId(id); localStorage.setItem(CONV_KEY, id);
    const { data } = await supabase.from("ai_chat_messages").select("id, role, content").eq("conversation_id", id).order("created_at");
    setMessages((data || []) as Msg[]);
    setShowHistory(false);
  };

  const resetChat = () => {
    setMessages([]); setConvId(null);
    localStorage.removeItem(CONV_KEY); localStorage.removeItem(HISTORY_KEY);
    abortRef.current?.abort();
  };

  const stop = () => { abortRef.current?.abort(); setBusy(false); };

  const sendCore = async (text: string, replaceLast = false) => {
    if (!text.trim() || busy) return;
    const userMsg: Msg = { role: "user", content: text };
    setMessages((m) => replaceLast ? [...m.slice(0, -2), userMsg] : [...m, userMsg]);
    setInput("");
    setBusy(true);

    // Streaming via fetch directly to edge function
    const url = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/ai-chat`;
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    let assistant = "";
    let nextConvId = convId;
    let assistantMessageId: string | undefined;
    let citations: { knowledge_title: string }[] = [];

    setMessages((m) => [...m, { role: "assistant", content: "" }]);

    try {
      const resp = await fetch(url, {
        method: "POST",
        signal: ctrl.signal,
        headers: {
          "Content-Type": "application/json",
          apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({ conversation_id: convId, visitor_id: getVisitorId(), message: text, stream: true, model }),
      });
      if (!resp.ok || !resp.body) {
        const err = await resp.text();
        throw new Error(err || `HTTP ${resp.status}`);
      }

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buf = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream: true });
        let nl: number;
        while ((nl = buf.indexOf("\n")) !== -1) {
          let line = buf.slice(0, nl);
          buf = buf.slice(nl + 1);
          if (line.endsWith("\r")) line = line.slice(0, -1);
          if (!line.startsWith("data: ")) continue;
          try {
            const j = JSON.parse(line.slice(6));
            if (j.type === "meta") {
              nextConvId = j.conversation_id;
              if (nextConvId !== convId) { setConvId(nextConvId); localStorage.setItem(CONV_KEY, nextConvId!); }
            } else if (j.type === "delta") {
              assistant += j.content;
              setMessages((m) => {
                const cp = [...m];
                cp[cp.length - 1] = { ...cp[cp.length - 1], content: assistant };
                return cp;
              });
            } else if (j.type === "done") {
              assistantMessageId = j.assistant_message_id;
              citations = j.citations || [];
              setMessages((m) => {
                const cp = [...m];
                cp[cp.length - 1] = { ...cp[cp.length - 1], id: assistantMessageId, citations };
                return cp;
              });
            }
          } catch {/* partial */}
        }
      }
    } catch (e: any) {
      if (e.name === "AbortError") {
        setMessages((m) => { const cp = [...m]; cp[cp.length - 1] = { ...cp[cp.length - 1], content: assistant + "\n\n_(stopped)_" }; return cp; });
      } else {
        setMessages((m) => { const cp = [...m]; cp[cp.length - 1] = { role: "assistant", content: `⚠️ ${e.message || "Something went wrong."}` }; return cp; });
      }
    } finally {
      setBusy(false);
      abortRef.current = null;
    }
  };

  const send = () => sendCore(input);
  const regenerate = () => {
    const lastUser = [...messages].reverse().find(m => m.role === "user");
    if (lastUser) sendCore(lastUser.content, true);
  };

  const copyMsg = (text: string, i: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIdx(i); setTimeout(() => setCopiedIdx(null), 1200);
  };

  const speak = (text: string) => {
    if (!("speechSynthesis" in window)) return toast.error("Not supported");
    if (speaking) { window.speechSynthesis.cancel(); setSpeaking(false); return; }
    const u = new SpeechSynthesisUtterance(text);
    u.onend = () => setSpeaking(false);
    setSpeaking(true); window.speechSynthesis.speak(u);
  };

  const startListening = () => {
    const SR: any = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) return toast.error("Voice input not supported in this browser");
    if (listening) { recogRef.current?.stop(); setListening(false); return; }
    const r = new SR();
    r.lang = navigator.language || "en-US";
    r.interimResults = true;
    r.onresult = (e: any) => {
      let t = ""; for (let i = 0; i < e.results.length; i++) t += e.results[i][0].transcript;
      setInput(t);
    };
    r.onend = () => setListening(false);
    recogRef.current = r; r.start(); setListening(true);
  };

  const feedback = async (m: Msg, rating: 1 | -1) => {
    if (!m.id) return;
    await supabase.from("ai_chat_feedback").upsert(
      { message_id: m.id, visitor_id: getVisitorId(), rating },
      { onConflict: "message_id,visitor_id" }
    );
    setMessages(prev => prev.map(x => x.id === m.id ? { ...x, feedback: rating } : x));
    toast.success(rating === 1 ? "Thanks!" : "Noted — we'll improve");
  };

  const exportChat = (format: "md" | "json") => {
    const blob = format === "json"
      ? new Blob([JSON.stringify(messages, null, 2)], { type: "application/json" })
      : new Blob([messages.map(m => `**${m.role}:**\n${m.content}`).join("\n\n---\n\n")], { type: "text/markdown" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = `gallium-chat-${Date.now()}.${format}`; a.click();
  };

  const shareConv = async () => {
    if (!convId) return toast.error("Send a message first");
    const code = Math.random().toString(36).slice(2, 10);
    const { error } = await supabase.from("ai_chat_shares").insert({ share_code: code, conversation_id: convId });
    if (error) return toast.error(error.message);
    const url = `${window.location.origin}/?chat=${code}`;
    navigator.clipboard.writeText(url);
    toast.success("Share link copied!");
  };

  const togglePin = (id: string) => setPins(p => p.includes(id) ? p.filter(x => x !== id) : [...p, id]);

  const renameConv = async () => {
    if (!convId) return;
    const t = prompt("Rename conversation:");
    if (!t) return;
    await supabase.from("ai_chat_conversations").update({ title: t }).eq("id", convId);
    loadConvList(); toast.success("Renamed");
  };

  const charCount = input.length;
  const sortedConvs = useMemo(() => {
    const pinSet = new Set(pins);
    return [...convList].sort((a, b) => (pinSet.has(b.id) ? 1 : 0) - (pinSet.has(a.id) ? 1 : 0));
  }, [convList, pins]);

  if (!enabled) return null;

  return (
    <>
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
        <div className="fixed right-4 bottom-4 z-[85] w-[94vw] max-w-md h-[78vh] max-h-[680px] glass border border-primary/30 rounded-2xl flex flex-col overflow-hidden shadow-2xl shadow-primary/20">
          {/* Header */}
          <div className="flex items-center justify-between px-3 py-2 border-b border-border/40 bg-background/60">
            <div className="flex items-center gap-2 min-w-0">
              <div className="h-7 w-7 rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center shrink-0">
                <Sparkles size={14} className="text-primary-foreground" />
              </div>
              <div className="min-w-0">
                <button onClick={renameConv} className="text-sm font-bold truncate block max-w-[140px] text-left hover:text-primary" title="Click to rename">Gallium AI</button>
                <div className="text-[10px] text-muted-foreground">Synced every 5 min</div>
              </div>
            </div>
            <div className="flex items-center gap-0.5">
              <button onClick={() => { setShowHistory(v => !v); loadConvList(); }} title="History" aria-label="Conversation history" className="p-1.5 rounded hover:bg-muted/40 text-muted-foreground"><History size={13} /></button>
              <button onClick={() => setShowSettings(v => !v)} title="Settings" aria-label="Settings" className="p-1.5 rounded hover:bg-muted/40 text-muted-foreground"><Settings2 size={13} /></button>
              <button onClick={shareConv} title="Share" aria-label="Share conversation" className="p-1.5 rounded hover:bg-muted/40 text-muted-foreground"><Share2 size={13} /></button>
              <button onClick={() => exportChat("md")} title="Export" aria-label="Export chat" className="p-1.5 rounded hover:bg-muted/40 text-muted-foreground"><Download size={13} /></button>
              <button onClick={resetChat} title="New chat (Ctrl+K)" aria-label="New chat" className="p-1.5 rounded hover:bg-muted/40 text-muted-foreground"><RotateCcw size={13} /></button>
              <button onClick={() => setShowShortcuts(true)} title="Shortcuts" aria-label="Shortcuts" className="p-1.5 rounded hover:bg-muted/40 text-muted-foreground"><Keyboard size={13} /></button>
              <button onClick={() => setOpen(false)} aria-label="Close" className="p-1.5 rounded hover:bg-muted/40 text-muted-foreground"><X size={15} /></button>
            </div>
          </div>

          {/* Settings drawer */}
          {showSettings && (
            <div className="border-b border-border/40 bg-background/80 p-3 text-xs space-y-2">
              <div>
                <label className="text-muted-foreground block mb-1">Model</label>
                <select value={model} onChange={(e) => setModel(e.target.value)} className="w-full bg-muted/40 rounded p-1.5 text-xs">
                  {MODELS.map(m => <option key={m.id} value={m.id}>{m.label}</option>)}
                </select>
              </div>
              <label className="flex items-center gap-2"><input type="checkbox" checked={autoScroll} onChange={(e) => setAutoScroll(e.target.checked)} /> Auto-scroll to latest</label>
              <button onClick={() => exportChat("json")} className="text-primary text-xs">Export as JSON</button>
              <button onClick={() => { if (confirm("Clear this conversation?")) resetChat(); }} className="block text-destructive text-xs flex items-center gap-1"><Trash2 size={11} /> Clear conversation</button>
            </div>
          )}

          {/* History drawer */}
          {showHistory && (
            <div className="border-b border-border/40 bg-background/80 p-2 max-h-[40%] overflow-y-auto">
              <div className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1 px-1">Recent</div>
              {sortedConvs.length === 0 && <p className="text-xs text-muted-foreground p-2">No past conversations.</p>}
              {sortedConvs.map(c => (
                <div key={c.id} className={`flex items-center gap-1 p-1.5 rounded text-xs hover:bg-muted/40 ${convId === c.id ? "bg-primary/10" : ""}`}>
                  <button onClick={() => openConv(c.id)} className="flex-1 text-left truncate">{c.title}</button>
                  <button onClick={() => togglePin(c.id)} title="Pin" className={pins.includes(c.id) ? "text-primary" : "text-muted-foreground"}><Pin size={11} className={pins.includes(c.id) ? "fill-current" : ""} /></button>
                </div>
              ))}
            </div>
          )}

          {/* Shortcuts modal */}
          {showShortcuts && (
            <div onClick={() => setShowShortcuts(false)} className="absolute inset-0 z-10 bg-background/80 backdrop-blur flex items-center justify-center p-4">
              <div className="glass rounded-lg p-4 text-xs space-y-1.5 w-full max-w-xs" onClick={(e) => e.stopPropagation()}>
                <div className="font-bold mb-2 flex items-center gap-2"><Keyboard size={13} /> Shortcuts</div>
                <div className="flex justify-between"><span>Toggle chat</span><kbd className="bg-muted/40 px-1.5 rounded">Ctrl + /</kbd></div>
                <div className="flex justify-between"><span>New chat</span><kbd className="bg-muted/40 px-1.5 rounded">Ctrl + K</kbd></div>
                <div className="flex justify-between"><span>Send</span><kbd className="bg-muted/40 px-1.5 rounded">Enter</kbd></div>
                <div className="flex justify-between"><span>New line</span><kbd className="bg-muted/40 px-1.5 rounded">Shift + Enter</kbd></div>
                <div className="flex justify-between"><span>Close</span><kbd className="bg-muted/40 px-1.5 rounded">Esc</kbd></div>
              </div>
            </div>
          )}

          {/* Messages */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto px-3 py-3 space-y-3 text-sm">
            {messages.length === 0 && (
              <>
                <div className="text-muted-foreground text-xs p-3 rounded-lg bg-muted/20 border border-border/30">{welcome}</div>
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_CHIPS.map(c => (
                    <button key={c.label} onClick={() => sendCore(c.q)} className="px-2.5 py-1 rounded-full text-[10px] font-semibold bg-primary/10 text-primary border border-primary/30 hover:bg-primary/20">{c.label}</button>
                  ))}
                </div>
                <div className="text-[10px] uppercase tracking-wider text-muted-foreground mt-3 mb-1">Try asking</div>
                {SUGGESTED.map(s => (
                  <button key={s} onClick={() => sendCore(s)} className="block w-full text-left text-xs p-2 rounded hover:bg-muted/40 text-muted-foreground hover:text-foreground">→ {s}</button>
                ))}
              </>
            )}

            {messages.map((m, i) => (
              <div key={i} className={m.role === "user" ? "flex justify-end" : "flex justify-start"}>
                <div className={m.role === "user"
                  ? "max-w-[85%] bg-primary text-primary-foreground rounded-2xl rounded-br-sm px-3 py-2 text-sm"
                  : "max-w-[92%] text-foreground text-sm space-y-1.5"
                }>
                  {m.role === "assistant" ? (
                    <>
                      <div className="prose prose-sm dark:prose-invert max-w-none prose-p:my-1 prose-pre:my-1 prose-pre:bg-muted/40 prose-code:text-primary">
                        <ReactMarkdown>{m.content || "…"}</ReactMarkdown>
                      </div>
                      {m.citations && m.citations.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-1">
                          {m.citations.slice(0, 5).map((c, ci) => (
                            <span key={ci} className="inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded bg-secondary/15 text-secondary border border-secondary/30">
                              <BookOpen size={9} /> {c.knowledge_title}
                            </span>
                          ))}
                        </div>
                      )}
                      {m.content && !busy && (
                        <div className="flex items-center gap-0.5 opacity-60 hover:opacity-100 transition">
                          <button onClick={() => copyMsg(m.content, i)} title="Copy" className="p-1 hover:bg-muted/40 rounded">{copiedIdx === i ? <Check size={11} /> : <Copy size={11} />}</button>
                          <button onClick={() => speak(m.content)} title={speaking ? "Stop" : "Read aloud"} className="p-1 hover:bg-muted/40 rounded">{speaking ? <VolumeX size={11} /> : <Volume2 size={11} />}</button>
                          <button onClick={regenerate} title="Regenerate" className="p-1 hover:bg-muted/40 rounded"><RefreshCw size={11} /></button>
                          <button onClick={() => feedback(m, 1)} title="Helpful" className={`p-1 hover:bg-muted/40 rounded ${m.feedback === 1 ? "text-green-400" : ""}`}><ThumbsUp size={11} /></button>
                          <button onClick={() => feedback(m, -1)} title="Not helpful" className={`p-1 hover:bg-muted/40 rounded ${m.feedback === -1 ? "text-red-400" : ""}`}><ThumbsDown size={11} /></button>
                        </div>
                      )}
                    </>
                  ) : m.content}
                </div>
              </div>
            ))}

            {busy && (
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Loader2 size={12} className="animate-spin" /> Thinking…
                <button onClick={stop} className="ml-2 inline-flex items-center gap-1 text-destructive hover:underline"><Square size={10} /> Stop</button>
              </div>
            )}
            <div ref={endRef} />
          </div>

          {!autoScroll && messages.length > 3 && (
            <button onClick={() => endRef.current?.scrollIntoView({ behavior: "smooth" })} className="absolute bottom-20 right-4 p-1.5 rounded-full bg-primary text-primary-foreground shadow-lg"><ArrowDown size={14} /></button>
          )}

          {/* Input */}
          <div className="border-t border-border/40 p-2 bg-background/60">
            <div className="flex gap-2 items-end">
              <button onClick={startListening} title="Voice input" aria-label="Voice input" className={`h-9 w-9 rounded-lg flex items-center justify-center ${listening ? "bg-red-500/20 text-red-400 animate-pulse" : "bg-muted/30 text-muted-foreground hover:text-foreground"}`}>
                <Mic size={14} />
              </button>
              <textarea
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
                placeholder="Ask about Gallium…"
                rows={1}
                maxLength={2000}
                className="flex-1 resize-none bg-muted/30 rounded-lg px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-primary max-h-32"
              />
              <button onClick={send} disabled={busy || !input.trim()} aria-label="Send" className="h-9 w-9 rounded-lg bg-primary text-primary-foreground flex items-center justify-center disabled:opacity-40 hover:opacity-90">
                <Send size={15} />
              </button>
            </div>
            <div className="flex justify-between text-[9px] text-muted-foreground mt-1 px-1">
              <span>{model.split("/")[1]}</span>
              <span className={charCount > 1800 ? "text-yellow-400" : ""}>{charCount}/2000</span>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default AiChatWidget;