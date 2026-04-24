import { useEffect, useState } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { Save, ShieldAlert, Palette, AtSign, Gauge, Loader2 } from "lucide-react";

const EVENTS = [
  { key: "bot_status_change", label: "Status",            defaultColor: 0x10b981 },
  { key: "error_logged",      label: "Errors / Incidents", defaultColor: 0xef4444 },
  { key: "daily_report",      label: "Reports",            defaultColor: 0x9b87f5 },
  { key: "new_command",       label: "Changelog",          defaultColor: 0x00d4ff },
];

const toHex = (n: number) => "#" + (n & 0xffffff).toString(16).padStart(6, "0");
const fromHex = (h: string) => parseInt(h.replace(/^#/, ""), 16);

const AdminWebhookAdvanced = () => {
  const [kill, setKill] = useState(false);
  const [colors, setColors] = useState<Record<string, number>>({});
  const [mentions, setMentions] = useState<Record<string, string>>({});
  const [limits, setLimits] = useState<Record<string, number>>({});
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const [k, c, m, r] = await Promise.all([
        supabase.from("site_settings").select("value").eq("key", "webhook_kill_switch").maybeSingle(),
        supabase.from("site_settings").select("value").eq("key", "webhook_colors").maybeSingle(),
        supabase.from("site_settings").select("value").eq("key", "webhook_mentions").maybeSingle(),
        supabase.from("site_settings").select("value").eq("key", "webhook_rate_limits").maybeSingle(),
      ]);
      setKill((k.data?.value as any)?.enabled === true);
      setColors((c.data?.value as any) || {});
      setMentions((m.data?.value as any) || {});
      setLimits((r.data?.value as any) || {});
      setLoading(false);
    })();
  }, []);

  const save = async () => {
    setBusy(true);
    await Promise.all([
      supabase.from("site_settings").upsert({ key: "webhook_kill_switch", value: { enabled: kill } as any }, { onConflict: "key" }),
      supabase.from("site_settings").upsert({ key: "webhook_colors", value: colors as any }, { onConflict: "key" }),
      supabase.from("site_settings").upsert({ key: "webhook_mentions", value: mentions as any }, { onConflict: "key" }),
      supabase.from("site_settings").upsert({ key: "webhook_rate_limits", value: limits as any }, { onConflict: "key" }),
    ]);
    setBusy(false);
    toast.success("Advanced webhook settings saved");
  };

  if (loading) return <AdminLayout><div className="glass rounded-xl p-6 text-sm text-muted-foreground">Loading…</div></AdminLayout>;

  return (
    <AdminLayout>
      <h1 className="text-2xl font-bold text-foreground mb-2 flex items-center gap-2">
        <ShieldAlert size={22} className="text-primary" /> Webhook Advanced
      </h1>
      <p className="text-sm text-muted-foreground mb-6">Emergency kill switch, custom embed colors, role mentions for critical events, and per-channel rate limits.</p>

      <div className="space-y-4 max-w-3xl">
        {/* Kill switch */}
        <div className={`glass rounded-xl p-5 border ${kill ? "border-destructive/60" : "border-transparent"}`}>
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="text-sm font-semibold text-foreground flex items-center gap-2">
                <ShieldAlert size={16} className={kill ? "text-destructive" : "text-muted-foreground"} /> Global kill switch
              </div>
              <p className="text-xs text-muted-foreground mt-1">When enabled, ALL webhook deliveries (status, errors, reports, changelog) are suppressed. Useful during incidents or testing.</p>
            </div>
            <Switch checked={kill} onCheckedChange={setKill} />
          </div>
          {kill && <div className="mt-3 text-xs text-destructive bg-destructive/10 border border-destructive/30 rounded p-2">⚠ All webhooks are currently silenced.</div>}
        </div>

        {/* Colors */}
        <div className="glass rounded-xl p-5">
          <div className="text-sm font-semibold text-foreground flex items-center gap-2 mb-3"><Palette size={16} className="text-primary" /> Embed colors</div>
          <div className="grid gap-3 sm:grid-cols-2">
            {EVENTS.map((ev) => {
              const val = colors[ev.key] ?? ev.defaultColor;
              return (
                <div key={ev.key} className="flex items-center gap-3">
                  <span className="inline-block w-8 h-8 rounded border border-border" style={{ background: toHex(val) }} />
                  <div className="flex-1">
                    <Label className="text-xs">{ev.label}</Label>
                    <Input type="color" value={toHex(val)} onChange={(e) => setColors({ ...colors, [ev.key]: fromHex(e.target.value) })} className="bg-muted/50 h-8 mt-1 w-full p-1" />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Mentions */}
        <div className="glass rounded-xl p-5">
          <div className="text-sm font-semibold text-foreground flex items-center gap-2 mb-3"><AtSign size={16} className="text-primary" /> Role / user mentions</div>
          <p className="text-xs text-muted-foreground mb-3">Optional Discord mention prepended above the embed (e.g. <code>&lt;@&amp;ROLE_ID&gt;</code> or <code>@here</code>). Leave blank to disable.</p>
          <div className="space-y-2">
            {EVENTS.map((ev) => (
              <div key={ev.key} className="grid grid-cols-3 gap-2 items-center">
                <Label className="text-xs col-span-1">{ev.label}</Label>
                <Input value={mentions[ev.key] || ""} onChange={(e) => setMentions({ ...mentions, [ev.key]: e.target.value })} placeholder="<@&123456789012345678>" className="bg-muted/50 col-span-2 text-xs" />
              </div>
            ))}
          </div>
        </div>

        {/* Rate limits */}
        <div className="glass rounded-xl p-5">
          <div className="text-sm font-semibold text-foreground flex items-center gap-2 mb-3"><Gauge size={16} className="text-primary" /> Rate limits (per minute)</div>
          <p className="text-xs text-muted-foreground mb-3">Maximum sends allowed per minute per channel. Set to 0 to disable limiting.</p>
          <div className="grid gap-3 sm:grid-cols-2">
            {EVENTS.map((ev) => (
              <div key={ev.key}>
                <Label className="text-xs">{ev.label}</Label>
                <Input type="number" min={0} max={100} value={limits[ev.key] ?? 0} onChange={(e) => setLimits({ ...limits, [ev.key]: +e.target.value })} className="bg-muted/50 mt-1" />
              </div>
            ))}
          </div>
        </div>

        <Button onClick={save} disabled={busy} size="sm">
          {busy ? <Loader2 size={14} className="mr-1 animate-spin" /> : <Save size={14} className="mr-1" />} Save advanced settings
        </Button>
      </div>
    </AdminLayout>
  );
};

export default AdminWebhookAdvanced;