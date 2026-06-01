import { useEffect, useState } from "react";
import { Bookmark, BookmarkCheck } from "lucide-react";
import { useLocation } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const getVisitorId = () => {
  let v = localStorage.getItem("gallium_visitor_id");
  if (!v) { v = crypto.randomUUID(); localStorage.setItem("gallium_visitor_id", v); }
  return v;
};

const BookmarkButton = () => {
  const loc = useLocation();
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (loc.pathname.startsWith("/admin")) return;
    supabase.from("page_bookmarks").select("id").eq("visitor_id", getVisitorId()).eq("path", loc.pathname).maybeSingle()
      .then(({ data }) => setSaved(!!data));
  }, [loc.pathname]);

  if (loc.pathname.startsWith("/admin")) return null;

  const toggle = async () => {
    const v = getVisitorId();
    if (saved) {
      await supabase.from("page_bookmarks").delete().eq("visitor_id", v).eq("path", loc.pathname);
      setSaved(false); toast("Bookmark removed");
    } else {
      await supabase.from("page_bookmarks").insert({ visitor_id: v, path: loc.pathname, title: document.title });
      setSaved(true); toast.success("Bookmarked");
    }
  };

  return (
    <button
      onClick={toggle}
      aria-label={saved ? "Remove bookmark" : "Bookmark this page"}
      className="fixed left-4 bottom-20 z-[75] h-10 w-10 rounded-full glass border border-primary/30 flex items-center justify-center hover:scale-110 transition"
      title={saved ? "Bookmarked" : "Bookmark this page"}
    >
      {saved ? <BookmarkCheck size={16} className="text-primary" /> : <Bookmark size={16} className="text-muted-foreground" />}
    </button>
  );
};
export default BookmarkButton;