import { useState } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Copy } from "lucide-react";

const AdminStatusBadge = () => {
  const projectRef = (import.meta.env.VITE_SUPABASE_PROJECT_ID as string) || "";
  const url = `https://${projectRef}.supabase.co/functions/v1/status-badge`;
  const md = `[![Gallium status](${url})](https://galliumweb.lovable.app/status)`;
  const html = `<a href="https://galliumweb.lovable.app/status"><img src="${url}" alt="Gallium status" /></a>`;
  const [show, setShow] = useState(true);

  const copy = (s: string) => { navigator.clipboard.writeText(s); toast.success("Copied"); };

  return (
    <AdminLayout>
      <h1 className="text-2xl font-bold text-foreground mb-2">Status Badge</h1>
      <p className="text-sm text-muted-foreground mb-6">Embed the live bot status on README files or other websites.</p>

      <div className="glass rounded-xl p-6 max-w-2xl space-y-5">
        <div>
          <p className="text-xs uppercase text-muted-foreground mb-2">Live preview</p>
          {show ? <img src={url} alt="status badge" onError={() => setShow(false)} /> : <div className="text-sm text-destructive">Badge unavailable. Make sure the edge function is deployed.</div>}
        </div>
        {[["Markdown", md], ["HTML", html], ["Direct URL", url]].map(([label, val]) => (
          <div key={label}>
            <p className="text-xs uppercase text-muted-foreground mb-1">{label}</p>
            <div className="flex gap-2">
              <code className="flex-1 bg-muted/40 rounded px-3 py-2 text-xs text-foreground font-mono break-all">{val}</code>
              <Button size="sm" variant="outline" onClick={() => copy(val)}><Copy size={14} /></Button>
            </div>
          </div>
        ))}
      </div>
    </AdminLayout>
  );
};

export default AdminStatusBadge;