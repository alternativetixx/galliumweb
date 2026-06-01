import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Shield, Trash2, Plus, AlertTriangle } from "lucide-react";
import { toast } from "sonner";

const AdminIpAllowlist = () => {
  const [list, setList] = useState<any[]>([]);
  const [enforced, setEnforced] = useState(false);
  const [ip, setIp] = useState("");
  const [label, setLabel] = useState("");

  const load = () => {
    supabase.from("admin_ip_allowlist").select("*").order("created_at", { ascending: false }).then(({ data }) => data && setList(data));
    supabase.from("site_settings").select("value").eq("key", "ip_allowlist_enforced").maybeSingle().then(({ data }) => setEnforced(!!(data?.value as any)?.enabled));
  };
  useEffect(() => { load(); }, []);

  const add = async () => {
    if (!ip) return;
    const { error } = await supabase.from("admin_ip_allowlist").insert({ ip, label });
    if (error) return toast.error(error.message);
    setIp(""); setLabel(""); load();
  };
  const del = async (id: string) => { await supabase.from("admin_ip_allowlist").delete().eq("id", id); load(); };
  const toggleEnf = async () => {
    await supabase.from("site_settings").upsert({ key: "ip_allowlist_enforced", value: { enabled: !enforced } }, { onConflict: "key" });
    setEnforced(!enforced); toast.success(!enforced ? "Enforcement ON" : "Enforcement OFF");
  };

  return (
    <div className="space-y-4">
      <div className="glass rounded-xl p-4">
        <h3 className="text-sm font-bold mb-2 flex items-center gap-2"><Shield size={14} /> Admin IP Allowlist</h3>
        <p className="text-xs text-muted-foreground mb-3">Restrict /admin login to known IPs. Your current IP will be auto-detected on first login.</p>
        <div className="flex items-center justify-between p-3 rounded bg-muted/20 mb-3">
          <div>
            <div className="text-xs font-semibold">Enforce allowlist</div>
            <div className="text-[10px] text-muted-foreground">When ON, logins from non-listed IPs will be blocked at the client.</div>
          </div>
          <button onClick={toggleEnf} className={`px-3 py-1 rounded text-xs font-semibold ${enforced ? "bg-green-500/20 text-green-400" : "bg-muted/30"}`}>{enforced ? "Enforced" : "Off"}</button>
        </div>
        {enforced && list.length === 0 && <div className="flex items-center gap-2 text-xs text-yellow-400 mb-2"><AlertTriangle size={12} /> Allowlist is empty — you may lock yourself out!</div>}
        <div className="flex gap-2 mb-2">
          <input placeholder="IP (e.g. 1.2.3.4)" value={ip} onChange={(e) => setIp(e.target.value)} className="flex-1 bg-muted/30 rounded p-2 text-sm" />
          <input placeholder="Label (optional)" value={label} onChange={(e) => setLabel(e.target.value)} className="flex-1 bg-muted/30 rounded p-2 text-sm" />
          <button onClick={add} className="px-3 bg-primary text-primary-foreground rounded text-xs"><Plus size={12} /></button>
        </div>
        <div className="space-y-1">
          {list.map(i => (
            <div key={i.id} className="flex items-center justify-between p-2 rounded bg-muted/20 text-xs">
              <div><code className="font-mono">{i.ip}</code> <span className="text-muted-foreground">{i.label}</span></div>
              <button onClick={() => del(i.id)} className="text-destructive p-1 hover:bg-destructive/10 rounded"><Trash2 size={11} /></button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
export default AdminIpAllowlist;