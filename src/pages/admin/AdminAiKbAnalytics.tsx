import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Brain, TrendingUp, ThumbsUp, ThumbsDown } from "lucide-react";

const AdminAiKbAnalytics = () => {
  const [usage, setUsage] = useState<{ title: string; count: number }[]>([]);
  const [fb, setFb] = useState({ up: 0, down: 0 });

  useEffect(() => {
    supabase.from("ai_chat_citations").select("knowledge_title").then(({ data }) => {
      const counts = new Map<string, number>();
      (data || []).forEach((r: any) => counts.set(r.knowledge_title, (counts.get(r.knowledge_title) || 0) + 1));
      setUsage([...counts.entries()].map(([title, count]) => ({ title, count })).sort((a, b) => b.count - a.count).slice(0, 30));
    });
    supabase.from("ai_chat_feedback").select("rating").then(({ data }) => {
      const up = (data || []).filter((r: any) => r.rating === 1).length;
      const down = (data || []).filter((r: any) => r.rating === -1).length;
      setFb({ up, down });
    });
  }, []);

  const max = Math.max(1, ...usage.map(u => u.count));

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-3 gap-3">
        <div className="glass rounded-xl p-4">
          <div className="text-xs text-muted-foreground flex items-center gap-1"><ThumbsUp size={11} /> Helpful</div>
          <div className="text-2xl font-bold text-green-400">{fb.up}</div>
        </div>
        <div className="glass rounded-xl p-4">
          <div className="text-xs text-muted-foreground flex items-center gap-1"><ThumbsDown size={11} /> Not helpful</div>
          <div className="text-2xl font-bold text-red-400">{fb.down}</div>
        </div>
        <div className="glass rounded-xl p-4">
          <div className="text-xs text-muted-foreground flex items-center gap-1"><TrendingUp size={11} /> Satisfaction</div>
          <div className="text-2xl font-bold text-primary">{fb.up + fb.down === 0 ? "—" : `${Math.round((fb.up / (fb.up + fb.down)) * 100)}%`}</div>
        </div>
      </div>
      <div className="glass rounded-xl p-4">
        <h3 className="text-sm font-bold mb-3 flex items-center gap-2"><Brain size={14} /> Most-cited knowledge entries</h3>
        {usage.length === 0 && <p className="text-xs text-muted-foreground">No citations recorded yet.</p>}
        <div className="space-y-2">
          {usage.map(u => (
            <div key={u.title} className="text-xs">
              <div className="flex justify-between mb-1"><span className="truncate">{u.title}</span><span className="text-muted-foreground">{u.count}</span></div>
              <div className="h-1.5 bg-muted/30 rounded-full overflow-hidden"><div className="h-full bg-gradient-to-r from-primary to-secondary" style={{ width: `${(u.count / max) * 100}%` }} /></div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
export default AdminAiKbAnalytics;