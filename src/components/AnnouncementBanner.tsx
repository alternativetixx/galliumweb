import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

const AnnouncementBanner = () => {
  const [text, setText] = useState("");
  const [variant, setVariant] = useState<string>("info");
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    supabase
      .from("site_settings")
      .select("value")
      .eq("key", "announcement_banner")
      .maybeSingle()
      .then(({ data }) => {
        if (data?.value && typeof data.value === "object" && "text" in data.value && (data.value as any).enabled) {
          setText((data.value as any).text);
        }
      });

    // Also check scheduled broadcasts that are currently active
    const now = new Date().toISOString();
    supabase.from("broadcast_schedule").select("*").eq("active", true)
      .lte("starts_at", now).gte("ends_at", now).order("starts_at", { ascending: false }).limit(1)
      .then(({ data }) => {
        if (data && data[0]) {
          setText(`${data[0].title}${data[0].message ? " — " + data[0].message : ""}`);
          setVariant(data[0].variant || "info");
        }
      });
  }, []);

  if (!text || dismissed) return null;

  const colors: Record<string, string> = {
    info: "bg-primary/10 border-primary/30 text-primary",
    success: "bg-green-500/10 border-green-500/30 text-green-400",
    warning: "bg-yellow-500/10 border-yellow-500/30 text-yellow-400",
    error: "bg-red-500/10 border-red-500/30 text-red-400",
  };
  const cls = colors[variant] || colors.info;

  return (
    <div className={`fixed top-16 left-0 right-0 z-40 border-b px-4 py-2 ${cls}`}>
      <div className="container mx-auto flex items-center justify-between">
        <p className="text-sm font-medium">{text}</p>
        <button onClick={() => setDismissed(true)} className="opacity-70 hover:opacity-100" aria-label="Dismiss">
          <X size={16} />
        </button>
      </div>
    </div>
  );
};

export default AnnouncementBanner;
