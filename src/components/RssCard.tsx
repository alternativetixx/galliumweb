import { Rss } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

const RssCard = () => {
  const projectRef = (import.meta.env.VITE_SUPABASE_PROJECT_ID as string) || "";
  const url = `https://${projectRef}.supabase.co/functions/v1/rss-feed?kind=incidents`;
  return (
    <div className="glass rounded-2xl p-5 flex items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <Rss size={18} className="text-primary" />
        <div>
          <p className="text-sm font-semibold text-foreground">Subscribe via RSS</p>
          <p className="text-xs text-muted-foreground">Get incidents in your feed reader.</p>
        </div>
      </div>
      <div className="flex gap-2">
        <Button size="sm" variant="outline" onClick={() => { navigator.clipboard.writeText(url); toast.success("RSS link copied"); }}>Copy</Button>
        <Button size="sm" variant="outline" asChild><a href={url} target="_blank" rel="noopener noreferrer">Open</a></Button>
      </div>
    </div>
  );
};

export default RssCard;