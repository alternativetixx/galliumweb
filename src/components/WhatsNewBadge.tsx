import { useEffect, useState } from "react";
import { Sparkles } from "lucide-react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";

const KEY = "gallium_last_visit";

const WhatsNewBadge = () => {
  const [count, setCount] = useState(0);

  useEffect(() => {
    const last = localStorage.getItem(KEY);
    const lastDate = last ? new Date(last) : new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    (async () => {
      const [{ count: blogCount }, { count: cl }] = await Promise.all([
        supabase.from("blog_posts").select("id", { count: "exact", head: true }).eq("published", true).gt("published_at", lastDate.toISOString()),
        supabase.from("changelog_entries").select("id", { count: "exact", head: true }).gt("created_at", lastDate.toISOString()),
      ]);
      setCount((blogCount || 0) + (cl || 0));
    })();
    localStorage.setItem(KEY, new Date().toISOString());
  }, []);

  if (count === 0) return null;
  return (
    <Link to="/blog" className="fixed top-20 right-4 z-[60] flex items-center gap-1.5 px-3 py-1.5 rounded-full glass border border-secondary/40 text-xs text-secondary hover:scale-105 transition shadow-lg shadow-secondary/20" title="What's new">
      <Sparkles size={12} /> {count} new since your last visit
    </Link>
  );
};
export default WhatsNewBadge;