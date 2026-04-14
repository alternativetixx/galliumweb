import { useEffect, useState } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Plus, Trash2, Send } from "lucide-react";

interface Webhook { id: string; name: string; webhook_url: string; }

const AdminDiscordWebhook = () => {
  const [webhooks, setWebhooks] = useState<Webhook[]>([]);
  const [newName, setNewName] = useState("");
  const [newUrl, setNewUrl] = useState("");
  const [selectedWebhook, setSelectedWebhook] = useState("");
  const [messageMode, setMessageMode] = useState<"simple" | "raw">("simple");
  const [messageTitle, setMessageTitle] = useState("");
  const [messageContent, setMessageContent] = useState("");
  const [rawJson, setRawJson] = useState("");
  const [sending, setSending] = useState(false);
  const [status, setStatus] = useState("");

  const load = () => { supabase.from("discord_webhooks").select("*").order("name").then(({ data }) => { if (data) setWebhooks(data); }); };
  useEffect(() => { load(); }, []);

  const addWebhook = async () => {
    if (!newName || !newUrl) return;
    await supabase.from("discord_webhooks").insert({ name: newName, webhook_url: newUrl });
    setNewName(""); setNewUrl(""); load();
  };

  const removeWebhook = async (id: string) => {
    await supabase.from("discord_webhooks").delete().eq("id", id);
    load();
  };

  const sendMessage = async () => {
    const webhook = webhooks.find((w) => w.id === selectedWebhook);
    if (!webhook) { setStatus("Select a webhook first."); return; }
    setSending(true); setStatus("");

    try {
      let body: any;
      if (messageMode === "raw") {
        body = JSON.parse(rawJson);
      } else {
        body = messageTitle
          ? { embeds: [{ title: messageTitle, description: messageContent, color: 0x00d4ff }] }
          : { content: messageContent };
      }

      const res = await fetch(webhook.webhook_url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      setStatus(res.ok ? "Message sent!" : `Error: ${res.status}`);
    } catch (err: any) {
      setStatus(`Error: ${err.message}`);
    }
    setSending(false);
  };

  return (
    <AdminLayout>
      <h1 className="text-2xl font-bold text-foreground mb-6">Discord Webhook</h1>

      {/* Manage webhooks */}
      <div className="glass rounded-xl p-4 mb-6">
        <h3 className="text-sm font-semibold text-foreground mb-3">Saved Webhooks</h3>
        <div className="flex gap-2 mb-3">
          <Input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Name" className="bg-muted/50" />
          <Input value={newUrl} onChange={(e) => setNewUrl(e.target.value)} placeholder="Webhook URL" className="bg-muted/50" />
          <Button onClick={addWebhook} size="sm"><Plus size={14} /></Button>
        </div>
        <div className="space-y-1">
          {webhooks.map((w) => (
            <div key={w.id} className="flex items-center justify-between p-2 rounded-lg bg-muted/30">
              <span className="text-sm text-foreground">{w.name}</span>
              <Button variant="ghost" size="icon" onClick={() => removeWebhook(w.id)} className="h-7 w-7 text-destructive"><Trash2 size={12} /></Button>
            </div>
          ))}
        </div>
      </div>

      {/* Send message */}
      <div className="glass rounded-xl p-4 space-y-3">
        <h3 className="text-sm font-semibold text-foreground">Send Message</h3>
        <select
          value={selectedWebhook}
          onChange={(e) => setSelectedWebhook(e.target.value)}
          className="w-full rounded-lg bg-muted/50 border border-border px-3 py-2 text-sm text-foreground"
        >
          <option value="">Select webhook...</option>
          {webhooks.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
        </select>

        <div className="flex gap-2">
          <Button variant={messageMode === "simple" ? "default" : "outline"} size="sm" onClick={() => setMessageMode("simple")}>Simple / Embed</Button>
          <Button variant={messageMode === "raw" ? "default" : "outline"} size="sm" onClick={() => setMessageMode("raw")}>Raw JSON</Button>
        </div>

        {messageMode === "simple" ? (
          <>
            <Input value={messageTitle} onChange={(e) => setMessageTitle(e.target.value)} placeholder="Embed title (optional - leave empty for plain text)" className="bg-muted/50" />
            <Textarea value={messageContent} onChange={(e) => setMessageContent(e.target.value)} placeholder="Message content..." className="bg-muted/50" />
          </>
        ) : (
          <Textarea value={rawJson} onChange={(e) => setRawJson(e.target.value)} placeholder='{"content": "Hello!", "embeds": [...]}' rows={6} className="bg-muted/50 font-mono text-xs" />
        )}

        {status && <p className={`text-xs ${status.includes("sent") ? "text-neon-green" : "text-destructive"}`}>{status}</p>}
        <Button onClick={sendMessage} disabled={sending}><Send size={14} /> {sending ? "Sending..." : "Send"}</Button>
      </div>
    </AdminLayout>
  );
};

export default AdminDiscordWebhook;
