import { useEffect, useState } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Activity, RefreshCw, Bot, Upload, Image } from "lucide-react";
import BotStatusBadge from "@/components/BotStatusBadge";
import ConfirmDialog from "@/components/ConfirmDialog";
import { toast } from "@/hooks/use-toast";

const AdminUptime = () => {
  const [records, setRecords] = useState<any[]>([]);
  const [apiUrl, setApiUrl] = useState("");
  const [manualStatus, setManualStatus] = useState("");
  const [manualResponseTime, setManualResponseTime] = useState("");
  const [botData, setBotData] = useState<any>(null);
  const [confirmAction, setConfirmAction] = useState<(() => void) | null>(null);
  const [confirmTitle, setConfirmTitle] = useState("");

  const load = () => {
    supabase.from("uptime_records").select("*").order("checked_at", { ascending: false }).limit(30).then(({ data }) => {
      if (data) setRecords(data);
    });
    supabase.from("site_settings").select("value").eq("key", "uptime_api_url").maybeSingle().then(({ data }) => {
      if (data?.value && typeof data.value === "object" && "url" in data.value) setApiUrl((data.value as any).url);
    });
    supabase.from("bot_instances").select("*").eq("bot_id", "main").maybeSingle().then(({ data }) => {
      if (data) setBotData(data);
    });
  };

  useEffect(() => {
    load();
    const channel = supabase
      .channel("admin-uptime-rt")
      .on("postgres_changes", { event: "*", schema: "public", table: "uptime_records" }, () => load())
      .on("postgres_changes", { event: "*", schema: "public", table: "bot_instances" }, () => load())
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);

  const confirm = (title: string, action: () => void) => {
    setConfirmTitle(title);
    setConfirmAction(() => action);
  };

  const saveApiUrl = () => confirm("Save API URL?", async () => {
    await supabase.from("site_settings").upsert({ key: "uptime_api_url", value: { url: apiUrl } }, { onConflict: "key" });
    toast({ title: "API URL saved" });
  });

  const checkNow = () => confirm("Check bot status now?", async () => {
    if (!apiUrl) return;
    try {
      const start = Date.now();
      const res = await fetch(apiUrl);
      const ms = Date.now() - start;
      await supabase.from("uptime_records").insert({ status: res.ok ? "online" : "offline", response_time_ms: ms, api_endpoint: apiUrl });
      toast({ title: res.ok ? "Bot is online" : "Bot is offline" });
      load();
    } catch {
      await supabase.from("uptime_records").insert({ status: "offline", response_time_ms: 0, api_endpoint: apiUrl });
      toast({ title: "Bot is offline", variant: "destructive" });
      load();
    }
  });

  const addManual = () => confirm("Add manual uptime record?", async () => {
    await supabase.from("uptime_records").insert({
      status: manualStatus || "online",
      response_time_ms: parseInt(manualResponseTime) || 0,
      api_endpoint: "manual",
    });
    setManualStatus(""); setManualResponseTime("");
    toast({ title: "Record added" });
    load();
  });

  const endpointUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/bot-online`;

  return (
    <AdminLayout>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Uptime Monitor</h1>
          <p className="text-sm text-muted-foreground">Monitor and manage bot uptime</p>
        </div>
        <BotStatusBadge size="lg" />
      </div>

      {/* Bot heartbeat endpoint info */}
      <div className="glass rounded-xl p-4 mb-6 space-y-3">
        <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
          <Bot size={14} className="text-primary" /> Bot Heartbeat Endpoint
        </h3>
        <p className="text-xs text-muted-foreground">Your bot should call this endpoint periodically to report it's online:</p>
        <code className="text-xs text-primary font-mono bg-muted/50 px-3 py-2 rounded-lg block break-all">
          POST {endpointUrl}
        </code>
        <p className="text-xs text-muted-foreground">
          Header: <code className="text-primary">Authorization: Bearer gk_edac36f8c64247d5baa331de5dc0f7ec</code>
        </p>
        <p className="text-xs text-muted-foreground">
          Optional body: <code className="text-primary font-mono">{"{ \"guild_count\": 100, \"member_count\": 5000, \"bot_name\": \"Gallium\" }"}</code>
        </p>
      </div>

      {/* Bot instance info */}
      {botData && (
        <div className="glass rounded-xl p-4 mb-6">
          <h3 className="text-sm font-semibold text-foreground mb-2">Bot Instance</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
            <div><span className="text-muted-foreground">Name:</span> <span className="text-foreground font-medium">{botData.bot_name}</span></div>
            <div><span className="text-muted-foreground">Servers:</span> <span className="text-foreground font-medium">{botData.guild_count}</span></div>
            <div><span className="text-muted-foreground">Members:</span> <span className="text-foreground font-medium">{botData.member_count}</span></div>
            <div><span className="text-muted-foreground">Last Ping:</span> <span className="text-foreground font-medium">{botData.last_ping ? new Date(botData.last_ping).toLocaleString() : "Never"}</span></div>
          </div>
        </div>
      )}

      <div className="glass rounded-xl p-4 mb-6 space-y-3">
        <h3 className="text-sm font-semibold text-foreground">External API Check</h3>
        <div className="flex gap-2">
          <Input value={apiUrl} onChange={(e) => setApiUrl(e.target.value)} placeholder="https://your-bot-api.com/status" className="bg-muted/50" />
          <Button onClick={saveApiUrl} size="sm">Save</Button>
          <Button onClick={checkNow} size="sm" variant="outline"><RefreshCw size={14} /> Check</Button>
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
              <span className={`w-2.5 h-2.5 rounded-full ${r.status === "online" ? "bg-[hsl(var(--neon-green))]" : "bg-destructive"}`} />
              <span className="text-sm font-medium text-foreground capitalize">{r.status}</span>
              <span className="text-xs text-muted-foreground">{r.response_time_ms}ms</span>
              {r.api_endpoint && <span className="text-xs text-muted-foreground/50">{r.api_endpoint}</span>}
            </div>
            <span className="text-xs text-muted-foreground">{new Date(r.checked_at).toLocaleString()}</span>
          </div>
        ))}
      </div>

      <ConfirmDialog
        open={!!confirmAction}
        onOpenChange={() => setConfirmAction(null)}
        title={confirmTitle}
        description="Are you sure you want to proceed?"
        onConfirm={() => { confirmAction?.(); setConfirmAction(null); }}
      />
    </AdminLayout>
  );
};

export default AdminUptime;
