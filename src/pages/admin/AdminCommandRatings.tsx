import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { ThumbsUp, ThumbsDown } from "lucide-react";

const AdminCommandRatings = () => {
  const [rows, setRows] = useState<{ name: string; up: number; down: number }[]>([]);

  useEffect(() => {
    (async () => {
      const { data: r } = await supabase.from("command_ratings").select("command_id, rating");
      const { data: c } = await supabase.from("commands").select("id, name");
      const map = new Map<string, { up: number; down: number }>();
      (r || []).forEach((x: any) => {
        const cur = map.get(x.command_id) || { up: 0, down: 0 };
        if (x.rating === 1) cur.up++; else cur.down++;
        map.set(x.command_id, cur);
      });
      const out = (c || []).map((cmd: any) => ({ name: cmd.name, ...(map.get(cmd.id) || { up: 0, down: 0 }) }))
        .filter(x => x.up + x.down > 0).sort((a, b) => (b.up + b.down) - (a.up + a.down));
      setRows(out);
    })();
  }, []);

  return (
    <div className="glass rounded-xl p-4">
      <h3 className="text-sm font-bold mb-3">Command Ratings</h3>
      {rows.length === 0 && <p className="text-xs text-muted-foreground">No ratings yet.</p>}
      <div className="space-y-2">
        {rows.map(r => {
          const total = r.up + r.down;
          const pct = Math.round((r.up / total) * 100);
          return (
            <div key={r.name} className="flex items-center gap-3 text-xs">
              <code className="text-primary font-mono w-32 truncate">{r.name}</code>
              <div className="flex-1 h-2 bg-red-500/20 rounded overflow-hidden"><div className="h-full bg-green-500" style={{ width: `${pct}%` }} /></div>
              <span className="text-green-400 flex items-center gap-1"><ThumbsUp size={11} /> {r.up}</span>
              <span className="text-red-400 flex items-center gap-1"><ThumbsDown size={11} /> {r.down}</span>
              <span className="text-muted-foreground w-10 text-right">{pct}%</span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
export default AdminCommandRatings;