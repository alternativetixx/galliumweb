import { useState } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Send, Loader2, CalendarRange } from "lucide-react";

const AdminWeeklyDigest = () => {
  const [running, setRunning] = useState(false);
  const [last, setLast] = useState<any>(null);

  const fire = async () => {
    setRunning(true);
    try {
      const { data, error } = await supabase.functions.invoke("weekly-digest", { body: { manual: true } });
      if (error) throw error;
      setLast(data);
      toast.success("Weekly digest sent");
    } catch (e: any) { toast.error(e.message || "Failed"); }
    finally { setRunning(false); }
  };

  return (
    <AdminLayout>
      <h1 className="text-2xl font-bold text-foreground mb-2 flex items-center gap-2"><CalendarRange size={22} className="text-primary" /> Weekly Digest</h1>
      <p className="text-sm text-muted-foreground mb-6">Sends a 7-day summary (incidents, downtime, errors) to the configured Discord webhook. Auto-runs every Monday at 09:00 UTC.</p>
      <div className="glass rounded-xl p-6 max-w-xl">
        <Button onClick={fire} disabled={running}>
          {running ? <Loader2 className="mr-2 animate-spin" size={14} /> : <Send className="mr-2" size={14} />}
          Send digest now
        </Button>
        {last && <pre className="mt-4 text-xs bg-muted/40 rounded p-3 overflow-auto text-muted-foreground">{JSON.stringify(last, null, 2)}</pre>}
      </div>
    </AdminLayout>
  );
};

export default AdminWeeklyDigest;