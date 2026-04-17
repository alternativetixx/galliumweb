import { useEffect, useState } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import ConfirmDialog from "@/components/ConfirmDialog";
import { useGuardedAction } from "@/hooks/useConfirmSetting";
import { motion, AnimatePresence } from "framer-motion";
import { Trash2, Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";

const slugify = (s: string) => s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const AdminBlog = () => {
  const [posts, setPosts] = useState<any[]>([]);
  const [form, setForm] = useState({ title: "", excerpt: "", content: "", cover_url: "" });
  const [confirm, setConfirm] = useState<{ title: string; run: () => void } | null>(null);
  const guard = useGuardedAction();

  const load = () => supabase.from("blog_posts").select("*").order("created_at", { ascending: false }).then(({ data }) => data && setPosts(data));

  useEffect(() => {
    load();
    const ch = supabase.channel("admin-blog-rt")
      .on("postgres_changes", { event: "*", schema: "public", table: "blog_posts" }, () => load())
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, []);

  const ask = (title: string, run: () => void) => setConfirm({ title, run });

  const create = () => guard("save", async () => {
    if (!form.title) { toast.error("Title required"); return; }
    await supabase.from("blog_posts").insert({ ...form, slug: slugify(form.title), published: false });
    setForm({ title: "", excerpt: "", content: "", cover_url: "" });
    toast.success("Post created (draft)"); load();
  }, (run) => ask("Create this post as a draft?", run));

  const togglePublish = (p: any) => guard("save", async () => {
    await supabase.from("blog_posts").update({ published: !p.published, published_at: !p.published ? new Date().toISOString() : null }).eq("id", p.id);
    toast.success(!p.published ? "Published" : "Unpublished"); load();
  }, (run) => ask(p.published ? "Unpublish this post?" : "Publish this post?", run));

  const remove = (id: string) => guard("destructive", async () => {
    await supabase.from("blog_posts").delete().eq("id", id);
    toast.success("Deleted"); load();
  }, (run) => ask("Delete this post permanently?", run));

  return (
    <AdminLayout>
      <h1 className="text-2xl font-bold text-foreground mb-6">Blog / News</h1>

      <div className="glass rounded-xl p-4 mb-6 space-y-3">
        <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Title" className="bg-muted/50" />
        <Input value={form.excerpt} onChange={(e) => setForm({ ...form, excerpt: e.target.value })} placeholder="Excerpt" className="bg-muted/50" />
        <Input value={form.cover_url} onChange={(e) => setForm({ ...form, cover_url: e.target.value })} placeholder="Cover image URL (optional)" className="bg-muted/50" />
        <Textarea rows={6} value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} placeholder="Markdown / plain text content" className="bg-muted/50" />
        <Button onClick={create} size="sm">Create draft</Button>
      </div>

      <div className="space-y-2">
        <AnimatePresence>
          {posts.map((p) => (
            <motion.div
              key={p.id}
              initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: -20 }} layout
              className="glass rounded-lg p-3 flex items-center justify-between"
            >
              <div>
                <p className="text-sm font-medium text-foreground">{p.title} {p.published ? <span className="text-xs text-[hsl(var(--neon-green))] ml-2">● live</span> : <span className="text-xs text-muted-foreground ml-2">○ draft</span>}</p>
                <p className="text-xs text-muted-foreground">/{p.slug} · {new Date(p.created_at).toLocaleDateString()}</p>
              </div>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" onClick={() => togglePublish(p)}>{p.published ? <EyeOff size={14} /> : <Eye size={14} />}</Button>
                <Button size="sm" variant="ghost" onClick={() => remove(p.id)}><Trash2 size={14} /></Button>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
        {posts.length === 0 && <div className="glass rounded-xl p-6 text-center text-sm text-muted-foreground">No posts yet.</div>}
      </div>

      <ConfirmDialog open={!!confirm} onOpenChange={() => setConfirm(null)} title={confirm?.title || ""} description="Confirm action." onConfirm={() => { confirm?.run(); setConfirm(null); }} />
    </AdminLayout>
  );
};

export default AdminBlog;
