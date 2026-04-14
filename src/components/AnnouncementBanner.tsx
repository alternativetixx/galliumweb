import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

const AnnouncementBanner = () => {
  const [text, setText] = useState("");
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
  }, []);

  if (!text || dismissed) return null;

  return (
    <div className="fixed top-16 left-0 right-0 z-40 bg-primary/10 border-b border-primary/30 px-4 py-2">
      <div className="container mx-auto flex items-center justify-between">
        <p className="text-sm text-primary font-medium">{text}</p>
        <button onClick={() => setDismissed(true)} className="text-primary/70 hover:text-primary">
          <X size={16} />
        </button>
      </div>
    </div>
  );
};

export default AnnouncementBanner;
