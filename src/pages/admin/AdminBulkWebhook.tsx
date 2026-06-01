import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Send, Loader2 } from "lucide-react";
import { toast } from "sonner";

const AdminBulkWebhook = () => {
  const [hooks, setHooks] = useState<any[]>([]);
  const [content, setContent] = useState("🧪 Bulk test from Gallium admin.");
  const [busy, setBusy] = useState(false);
  const [results, setResults] = useState<{ name: string; ok: boolean; status?: number }[]>([]);

  useEffect(() => {
    supabase.from("discord_webhooks").select("*").then(({ data }) => data && setHooks(data));
  }, []);

  const fireAll = async () => {
    setBusy(true); setResults([]);
    const out: { name: string; ok: boolean; status?: number }[] = [];
    for (const h of hooks) {
      try {
        const r = await fetch(h.webhook_url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ content }),
        });
        out.push({ name: h.name, ok: r.ok, status: r.status });
      } catch {
        out.push({ name: h.name, ok: false });
      }
    }
    setResults(out); setBusy(false);
    toast.success(`Sent to ${out.filter(r => r.ok).length}/${out.length} webhooks`);
  };

  return (
    <div className="space-y-4">
      <div className="glass rounded-xl p-4">
        <h3 className="text-sm font-bold mb-2">Bulk Webhook Tester</h3>
        <p className="text-xs text-muted-foreground mb-3">Fires the same payload to all <b>{hooks.length}</b> Discord webhooks at once.</p>
        <textarea value={content} onChange={(e) => setContent(e.target.value)} rows={4} className="w-full bg-muted/30 rounded-lg p-2 text-sm outline-none focus:ring-1 focus:ring-primary mb-3" />
        <button onClick={fireAll} disabled={busy || hooks.length === 0} className="px-4 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-semibold flex items-center gap-2 disabled:opacity-50">
          {busy ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />} Fire to all
        </button>
      </div>
      {results.length > 0 && (
        <div className="glass rounded-xl p-4">
          <h3 className="text-sm font-bold mb-2">Results</h3>
          <div className="space-y-1 text-xs">
            {results.map((r, i) => (
              <div key={i} className="flex justify-between"><span>{r.name}</span><span className={r.ok ? "text-green-400" : "text-red-400"}>{r.ok ? "✓ ok" : `✗ ${r.status || "fail"}`}</span></div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
export default AdminBulkWebhook;