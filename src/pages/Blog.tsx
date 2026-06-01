import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { Newspaper } from "lucide-react";
import PageSeo from "@/components/PageSeo";
import RssCard from "@/components/RssCard";
import ShareToDiscord from "@/components/ShareToDiscord";

const Blog = () => {
  const [posts, setPosts] = useState<any[]>([]);

  useEffect(() => {
    const load = () => supabase.from("blog_posts").select("*").eq("published", true).order("published_at", { ascending: false }).then(({ data }) => data && setPosts(data));
    load();
    const ch = supabase.channel("public-blog-rt")
      .on("postgres_changes", { event: "*", schema: "public", table: "blog_posts" }, () => load())
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, []);

  return (
    <div className="min-h-screen pt-24 pb-16 relative">
      <PageSeo
        pageKey="blog"
        title="Gallium Blog & Changelog — Updates, Releases and Announcements"
        description="Read the latest news from the Gallium team: new features, bug fixes, performance improvements, security updates, infrastructure changes and product announcements for the Gallium Discord bot. Stay current with every release."
        path="/blog"
      />
      <div className="container mx-auto px-4 max-w-4xl relative z-10">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center mb-12">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-primary/10 border border-primary/30 mb-6">
            <Newspaper className="w-8 h-8 text-primary" />
          </div>
          <h1 className="text-5xl md:text-6xl font-black mb-4"><span className="gradient-text">News</span></h1>
          <p className="text-muted-foreground">Latest updates, releases & announcements.</p>
        </motion.div>

        <div className="space-y-4">
          <RssCard />
          {posts.map((p, i) => (
            <motion.article
              key={p.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              whileHover={{ y: -4 }}
              className="glass rounded-2xl p-6 hover-glow"
            >
              {p.cover_url && <img src={p.cover_url} alt={p.title} className="w-full h-48 object-cover rounded-xl mb-4" />}
              <h2 className="text-2xl font-bold text-foreground mb-2">{p.title}</h2>
              <p className="text-xs text-muted-foreground mb-3">{p.published_at && new Date(p.published_at).toLocaleDateString()}</p>
              {p.excerpt && <p className="text-sm text-muted-foreground mb-3">{p.excerpt}</p>}
              <p className="text-sm text-foreground/80 whitespace-pre-wrap">{p.content}</p>
              <div className="mt-3 flex justify-end">
                <ShareToDiscord url={`${window.location.origin}/blog#${p.slug}`} text={p.title} />
              </div>
            </motion.article>
          ))}
          {posts.length === 0 && <p className="text-center text-muted-foreground py-12">No posts yet.</p>}
        </div>
      </div>
    </div>
  );
};

export default Blog;
