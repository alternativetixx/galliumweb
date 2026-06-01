import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Search, Terminal, Star, Copy, Check, ThumbsUp, ThumbsDown } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import PageSeo from "@/components/PageSeo";

const getVisitorId = () => {
  let id = localStorage.getItem("visitor_id");
  if (!id) { id = crypto.randomUUID(); localStorage.setItem("visitor_id", id); }
  return id;
};

interface Command {
  id: string;
  name: string;
  description: string;
  usage: string;
  category: string;
}

const categoryColors: Record<string, string> = {
  General: "from-blue-500/20 to-cyan-500/20 border-blue-500/30 text-blue-400",
  Moderation: "from-red-500/20 to-orange-500/20 border-red-500/30 text-red-400",
  Utility: "from-green-500/20 to-emerald-500/20 border-green-500/30 text-green-400",
  Economy: "from-yellow-500/20 to-amber-500/20 border-yellow-500/30 text-yellow-400",
  Fun: "from-pink-500/20 to-rose-500/20 border-pink-500/30 text-pink-400",
  "Support Blueprints": "from-indigo-500/20 to-violet-500/20 border-indigo-500/30 text-indigo-400",
  "Server Management": "from-purple-500/20 to-violet-500/20 border-purple-500/30 text-purple-400",
};

const Commands = () => {
  const [commands, setCommands] = useState<Command[]>([]);
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");
  const [loading, setLoading] = useState(true);
  const [hoveredCmd, setHoveredCmd] = useState<string | null>(null);
  const [favs, setFavs] = useState<Set<string>>(new Set());
  const [showOnlyFavs, setShowOnlyFavs] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);
  const [ratings, setRatings] = useState<Record<string, 1 | -1>>({});
  const visitorId = getVisitorId();

  const loadFavs = () => {
    supabase.from("command_favorites").select("command_id").eq("visitor_id", visitorId).then(({ data }) => {
      if (data) setFavs(new Set(data.map((f: any) => f.command_id)));
    });
  };

  const loadRatings = () => {
    supabase.from("command_ratings").select("command_id, rating").eq("visitor_id", visitorId).then(({ data }) => {
      if (data) {
        const map: Record<string, 1 | -1> = {};
        data.forEach((r: any) => { map[r.command_id] = r.rating; });
        setRatings(map);
      }
    });
  };

  const loadCommands = () => {
    supabase.from("commands").select("*").eq("enabled", true).order("sort_order").then(({ data }) => {
      if (data) setCommands(data);
      setLoading(false);
    });
  };

  useEffect(() => {
    loadCommands();
    loadFavs();
    loadRatings();
    const channel = supabase
      .channel(`commands-rt-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "commands" }, () => loadCommands())
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);

  const toggleFav = async (id: string) => {
    if (favs.has(id)) {
      await supabase.from("command_favorites").delete().eq("visitor_id", visitorId).eq("command_id", id);
      const n = new Set(favs); n.delete(id); setFavs(n);
    } else {
      await supabase.from("command_favorites").insert({ visitor_id: visitorId, command_id: id });
      setFavs(new Set([...favs, id]));
    }
  };

  const rate = async (id: string, rating: 1 | -1) => {
    if (ratings[id] === rating) {
      await supabase.from("command_ratings").delete().eq("visitor_id", visitorId).eq("command_id", id);
      const cp = { ...ratings }; delete cp[id]; setRatings(cp);
    } else {
      await supabase.from("command_ratings").upsert({ visitor_id: visitorId, command_id: id, rating }, { onConflict: "command_id,visitor_id" });
      setRatings({ ...ratings, [id]: rating });
    }
  };

  const copyCmd = (text: string, id: string) => {
    navigator.clipboard.writeText(text); setCopied(id);
    toast.success("Copied!"); setTimeout(() => setCopied(null), 1200);
  };

  const categories = ["All", ...Array.from(new Set(commands.map((c) => c.category)))];
  const filtered = commands.filter(
    (c) =>
      (activeCategory === "All" || c.category === activeCategory) &&
      (!showOnlyFavs || favs.has(c.id)) &&
      (c.name.toLowerCase().includes(search.toLowerCase()) ||
        c.description.toLowerCase().includes(search.toLowerCase()))
  );

  const getCatColor = (cat: string) => categoryColors[cat] || "from-primary/20 to-secondary/20 border-primary/30 text-primary";

  return (
    <div className="min-h-screen pt-24 pb-16 relative">
      <PageSeo
        pageKey="commands"
        title="All Gallium Commands — Moderation, Utility, Economy, Fun, Music & More"
        description="Browse the complete list of Gallium Discord bot commands across moderation, automod, utility, economy, leveling, music, role management and fun categories. Search, filter, copy usage, and discover new tools to power up your server."
        path="/commands"
      />
      <div className="container mx-auto px-4 relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="text-center mb-12"
        >
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", stiffness: 300, delay: 0.1 }}
            className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-primary/10 border border-primary/30 mb-6"
          >
            <Terminal className="w-8 h-8 text-primary" />
          </motion.div>
          <h1 className="text-5xl md:text-6xl font-black mb-4 tracking-tight">
            <span className="gradient-text">Commands</span>
          </h1>
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="text-muted-foreground max-w-lg mx-auto text-lg"
          >
            Browse all {commands.length > 0 ? <span className="text-primary font-bold">{commands.length}</span> : ""} available Gallium commands.
          </motion.p>
        </motion.div>

        {/* Search */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="max-w-2xl mx-auto mb-8"
        >
          <div className="relative group">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground group-focus-within:text-primary transition-colors" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search commands... (e.g. ;ban, ;ping)"
              className="pl-12 py-6 text-lg bg-card/50 border-border/50 focus:border-primary/50 rounded-2xl"
            />
            <motion.div
              className="absolute inset-0 rounded-2xl border border-primary/0 group-focus-within:border-primary/30 pointer-events-none transition-all"
              animate={{ boxShadow: search ? "0 0 20px hsl(187 100% 50% / 0.1)" : "none" }}
            />
          </div>
        </motion.div>

        {/* Category tabs */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
          className="flex flex-wrap gap-2 justify-center mb-10"
        >
          {categories.map((cat, i) => {
            const count = cat === "All" ? commands.length : commands.filter(c => c.category === cat).length;
            return (
              <motion.button
                key={cat}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.3 + i * 0.04 }}
                onClick={() => setActiveCategory(cat)}
                whileHover={{ scale: 1.08, y: -2 }}
                whileTap={{ scale: 0.95 }}
                className={`px-5 py-2 rounded-xl text-sm font-semibold transition-all relative overflow-hidden ${
                  activeCategory === cat
                    ? "bg-primary text-primary-foreground shadow-lg shadow-primary/25"
                    : "bg-card/50 text-muted-foreground hover:text-foreground border border-border/30 hover:border-primary/30"
                }`}
              >
                {activeCategory === cat && (
                  <motion.div
                    layoutId="active-cat"
                    className="absolute inset-0 bg-primary rounded-xl"
                    transition={{ type: "spring", stiffness: 300, damping: 30 }}
                  />
                )}
                <span className="relative z-10 flex items-center gap-2">
                  {cat}
                  <span className="text-xs opacity-70">({count})</span>
                </span>
              </motion.button>
            );
          })}
          <motion.button
            initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }}
            onClick={() => setShowOnlyFavs((v) => !v)}
            whileHover={{ scale: 1.08, y: -2 }} whileTap={{ scale: 0.95 }}
            className={`px-5 py-2 rounded-xl text-sm font-semibold transition-all flex items-center gap-2 ${
              showOnlyFavs ? "bg-[hsl(var(--neon-orange))] text-background shadow-lg" : "bg-card/50 text-muted-foreground border border-border/30 hover:border-[hsl(var(--neon-orange))]/30"
            }`}
          >
            <Star size={14} className={showOnlyFavs ? "fill-current" : ""} /> Favorites ({favs.size})
          </motion.button>
        </motion.div>

        {/* Commands grid */}
        <AnimatePresence mode="wait">
          <motion.div
            key={activeCategory + search}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
          >
            {filtered.map((cmd, i) => {
              const colors = getCatColor(cmd.category);
              return (
                <motion.div
                  key={cmd.id}
                  initial={{ opacity: 0, y: 20, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ delay: Math.min(i * 0.02, 0.4), duration: 0.3 }}
                  whileHover={{ y: -5, scale: 1.02, transition: { duration: 0.15 } }}
                  onHoverStart={() => setHoveredCmd(cmd.id)}
                  onHoverEnd={() => setHoveredCmd(null)}
                  className="glass rounded-2xl p-5 group relative overflow-hidden hover:border-primary/30 transition-all"
                >
                  <motion.div
                    className={`absolute inset-0 bg-gradient-to-br ${colors.split(" ").slice(0, 2).join(" ")} opacity-0 group-hover:opacity-100 transition-opacity duration-300`}
                  />
                  <div className="relative z-10">
                    <div className="flex items-start justify-between mb-3 gap-2">
                      <code className="text-primary font-mono font-bold text-base flex-1 min-w-0 truncate">{cmd.name}</code>
                      <div className="flex items-center gap-1 shrink-0">
                       <button onClick={() => copyCmd(cmd.name, cmd.id)} aria-label={`Copy command ${cmd.name}`} className="p-1.5 rounded-lg hover:bg-primary/10 text-muted-foreground hover:text-primary transition-colors" title="Copy">
                          {copied === cmd.id ? <Check size={12} /> : <Copy size={12} />}
                        </button>
                       <button onClick={() => toggleFav(cmd.id)} aria-label={`Toggle favorite for ${cmd.name}`} className="p-1.5 rounded-lg hover:bg-[hsl(var(--neon-orange))]/10 transition-colors" title="Favorite">
                          <Star size={12} className={favs.has(cmd.id) ? "fill-[hsl(var(--neon-orange))] text-[hsl(var(--neon-orange))]" : "text-muted-foreground"} />
                        </button>
                        <span className={`text-[10px] px-2 py-0.5 rounded-full bg-gradient-to-r ${colors} font-semibold uppercase tracking-wider`}>{cmd.category}</span>
                      </div>
                    </div>
                    <p className="text-sm text-muted-foreground mb-3 leading-relaxed">{cmd.description}</p>
                    {cmd.usage && (
                      <motion.code
                        className="text-xs text-muted-foreground/70 font-mono bg-muted/50 px-3 py-1.5 rounded-lg block border border-border/30"
                        animate={hoveredCmd === cmd.id ? { borderColor: "hsl(187 100% 50% / 0.3)" } : {}}
                      >
                        {cmd.usage}
                      </motion.code>
                    )}
                    <div className="mt-3 flex items-center gap-1.5 text-[10px] text-muted-foreground">
                      <span>Helpful?</span>
                      <button onClick={() => rate(cmd.id, 1)} aria-label={`Rate ${cmd.name} helpful`} className={`p-1 rounded hover:bg-green-500/10 ${ratings[cmd.id] === 1 ? "text-green-400" : ""}`}><ThumbsUp size={11} /></button>
                      <button onClick={() => rate(cmd.id, -1)} aria-label={`Rate ${cmd.name} not helpful`} className={`p-1 rounded hover:bg-red-500/10 ${ratings[cmd.id] === -1 ? "text-red-400" : ""}`}><ThumbsDown size={11} /></button>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </motion.div>
        </AnimatePresence>

        {filtered.length === 0 && !loading && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center py-20"
          >
            <Search className="w-12 h-12 text-muted-foreground/30 mx-auto mb-4" />
            <p className="text-muted-foreground text-lg">No commands found.</p>
            <p className="text-muted-foreground/60 text-sm mt-1">Try a different search or category.</p>
          </motion.div>
        )}
      </div>
    </div>
  );
};

export default Commands;
