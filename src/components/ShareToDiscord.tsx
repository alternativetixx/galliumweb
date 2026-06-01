import { Share2 } from "lucide-react";

interface Props { url: string; text?: string; className?: string; }

const ShareToDiscord = ({ url, text = "", className = "" }: Props) => {
  const share = () => {
    const full = `${text} ${url}`.trim();
    navigator.clipboard.writeText(full);
    window.open(`https://discord.com/channels/@me`, "_blank", "noopener,noreferrer");
  };
  return (
    <button onClick={share} className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#5865F2]/15 text-[#7289DA] border border-[#5865F2]/30 hover:bg-[#5865F2]/25 transition ${className}`} title="Copy link + open Discord to paste">
      <Share2 size={11} /> Share to Discord
    </button>
  );
};
export default ShareToDiscord;