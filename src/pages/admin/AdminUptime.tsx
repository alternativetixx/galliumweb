import { useEffect, useState } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Activity, RefreshCw } from "lucide-react";

const AdminUptime = () => {
  const [records, setRecords] = useState<any[]>([]);
  const [apiUrl, setApiUrl] = useState("");
  const [manualStatus, setManualStatus] = useState("");
  const [manualResponseTime, setManualResponseTime] = useState("");

  const load = () => {
    supabase.from("uptime_records").select("*").order("checked_at", { ascending: false }).limit(20).then(({ data }) => {
      if (data) setRecords(data);
    });
    supabase.from("site_settings").select("value").eq("key", "uptime_api_url").maybeSingle().then(({ data }) => {
      if (data?.value && typeof data.value === "object" && "url" in data.value) setApiUrl((data.value as any).url);
    });
  };

  useEffect(() => { load(); }, []);

  const saveApiUrl = async () => {
    await supabase.from("site_settings").upsert({ key: "uptime_api_url", value: { url: apiUrl } }, { onConflict: "key" });
  };

  const checkNow = async () => {
    if (!apiUrl) return;
    try {
      const start = Date.now();
      const res = await fetch(apiUrl);
      const ms = Date.now() - start;
      await supabase.from("uptime_records").insert({
        status: res.ok ? "online" : "offline",
        response_time_ms: ms,
        api_endpoint: apiUrl,
      });
      load();
    } catch {
      await supabase.from("uptime_records").insert({ status: "offline", response_time_ms: 0, api_endpoint: apiUrl });
      load();
    }
  };

  const addManual = async () => {
    await supabase.from("uptime_records").insert({
      status: manualStatus || "online",
      response_time_ms: parseInt(manualResponseTime) || 0,
      api_endpoint: "manual",
    });
    setManualStatus("");
    setManualResponseTime("");
    load();
  };

  return (
    <AdminLayout>
      <h1 className="text-2xl font-bold text-foreground mb-6">Uptime Monitor</h1>

      <div className="glass rounded-xl p-4 mb-6 space-y-3">
        <h3 className="text-sm font-semibold text-foreground">Bot API Endpoint</h3>
        <div className="flex gap-2">
          <Input value={apiUrl} onChange={(e) => setApiUrl(e.target.value)} placeholder="https://your-bot-api.com/status" className="bg-muted/50" />
          <Button onClick={saveApiUrl} size="sm">Save</Button>
          <Button onClick={checkNow} size="sm" variant="outline"><RefreshCw size={14} /> Check Now</Button>
        </div>
      </div>

      <div className="glass rounded-xl p-4 mb-6 space-y-3">
        <h3 className="text-sm font-semibold text-foreground">Manual Override</h3>
        <div className="flex gap-2">
          <Input value={manualStatus} onChange={(e) => setManualStatus(e.target.value)} placeholder="Status (online/offline)" className="bg-muted/50" />
          <Input value={manualResponseTime} onChange={(e) => setManualResponseTime(e.target.value)} placeholder="Response time (ms)" className="bg-muted/50" />
          <Button onClick={addManual} size="sm">Add</Button>
        </div>
      </div>

      <div className="space-y-2">
        {records.map((r) => (
          <div key={r.id} className="glass rounded-lg p-3 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className={`w-2.5 h-2.5 rounded-full ${r.status === "online" ? "bg-neon-green" : "bg-destructive"}`} />
              <span className="text-sm font-medium text-foreground capitalize">{r.status}</span>
              <span className="text-xs text-muted-foreground">{r.response_time_ms}ms</span>
            </div>
            <span className="text-xs text-muted-foreground">{new Date(r.checked_at).toLocaleString()}</span>
          </div>
        ))}
      </div>
    </AdminLayout>
  );
};

export default AdminUptime;
