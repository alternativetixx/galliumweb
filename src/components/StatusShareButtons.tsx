import { Share2, Twitter as TwitterIcon, Copy, Check } from "lucide-react";
const Twitter = TwitterIcon as any;
import { useState } from "react";
import { toast } from "sonner";

const StatusShareButtons = ({ status }: { status: string }) => {
  const [copied, setCopied] = useState(false);
  const url = typeof window !== "undefined" ? window.location.href : "";
  const text = `Gallium bot status: ${status.toUpperCase()} — `;

  const copy = async () => {
    await navigator.clipboard.writeText(url);
    setCopied(true);
    toast.success("Link copied");
    setTimeout(() => setCopied(false), 1500);
  };

  const tweet = () => {
    window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`, "_blank");
  };

  const share = async () => {
    if (navigator.share) {
      try { await navigator.share({ title: "Gallium Status", text, url }); } catch { /* */ }
    } else {
      copy();
    }
  };

  return (
    <div className="flex items-center gap-2">
      <button onClick={share} className="p-2 rounded-lg glass hover:bg-primary/10 text-muted-foreground hover:text-primary transition-colors" title="Share">
        <Share2 size={14} />
      </button>
      <button onClick={tweet} className="p-2 rounded-lg glass hover:bg-primary/10 text-muted-foreground hover:text-primary transition-colors" title="Tweet">
        <Twitter size={14} />
      </button>
      <button onClick={copy} className="p-2 rounded-lg glass hover:bg-primary/10 text-muted-foreground hover:text-primary transition-colors" title="Copy link">
        {copied ? <Check size={14} className="text-neon-green" /> : <Copy size={14} />}
      </button>
    </div>
  );
};

export default StatusShareButtons;
