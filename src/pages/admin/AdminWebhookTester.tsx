import { useState } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { Send } from "lucide-react";

const EVENTS = [
  { v: "bot_status_change", l: "Bot status change" },
  { v: "error_logged", l: "Error / Incident" },
  { v: "daily_report", l: "Daily report" },
  { v: "changelog_published", l: "Changelog published" },
  { v: "maintenance_scheduled", l: "Maintenance" },
];

const AdminWebhookTester = () => {
  const [event, setEvent] = useState("error_logged");
  const [title, setTitle] = useState("🧪 Test embed");
  const [description, setDescription] = useState("This is a manual webhook test fired from the admin panel.");
  const [sending, setSending] = useState(false);

  const fire = async () => {
    setSending(true);
    try {
      const code = `TST-${Date.now().toString(36).toUpperCase()}-${crypto.randomUUID().slice(0, 4).toUpperCase()}`;
      const c: any = await supabase.from("event_cases" as any).insert({
        case_code: code, source_type: "test", title, summary: description,
        webhook_title: title, webhook_description: description, status: "resolved",
      } as any).select("*").single();
      const { data, error } = await supabase.functions.invoke("resend-webhook", { body: { case_id: c.data?.id } });
      if (error) throw error;
      toast.success(`Sent ${data?.sent || 0}/${data?.total || 0} webhooks · case ${code}`);
    } catch (e: any) { toast.error(e.message || "Failed"); }
    finally { setSending(false); }
  };

  return (
    <AdminLayout>
      <h1 className="text-2xl font-bold text-foreground mb-2">Webhook Tester</h1>
      <p className="text-sm text-muted-foreground mb-6">Fire a test embed to a configured webhook channel to verify routing.</p>
      <div className="glass rounded-xl p-6 max-w-2xl space-y-4">
        <div>
          <label className="text-xs uppercase text-muted-foreground">Event channel</label>
          <select value={event} onChange={(e) => setEvent(e.target.value)} className="w-full mt-1 bg-muted/50 border border-border rounded-md px-3 py-2 text-sm">
            {EVENTS.map((e) => <option key={e.v} value={e.v}>{e.l}</option>)}
          </select>
        </div>
        <div>
          <label className="text-xs uppercase text-muted-foreground">Title</label>
          <Input value={title} onChange={(e) => setTitle(e.target.value)} className="bg-muted/50 mt-1" />
        </div>
        <div>
          <label className="text-xs uppercase text-muted-foreground">Description</label>
          <Textarea value={description} onChange={(e) => setDescription(e.target.value)} className="bg-muted/50 mt-1" />
        </div>
        <Button onClick={fire} disabled={sending}><Send size={14} className="mr-2" />Fire test</Button>
      </div>
    </AdminLayout>
  );
};

export default AdminWebhookTester;