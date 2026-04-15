import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Search } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";

interface Command {
  id: string;
  name: string;
  description: string;
  usage: string;
  category: string;
}

const Commands = () => {
  const [commands, setCommands] = useState<Command[]>([]);
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");
  const [loading, setLoading] = useState(true);

  const loadCommands = () => {
    supabase
      .from("commands")
      .select("*")
      .eq("enabled", true)
      .order("sort_order")
      .then(({ data }) => {
        if (data) setCommands(data);
        setLoading(false);
      });
  };

  useEffect(() => {
    loadCommands();

    // Real-time sync
    const channel = supabase
      .channel("commands-realtime")
      .on("postgres_changes", { event: "*", schema: "public", table: "commands" }, () => {
        loadCommands();
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, []);

  const categories = ["All", ...Array.from(new Set(commands.map((c) => c.category)))];
  const filtered = commands.filter(
    (c) =>
      (activeCategory === "All" || c.category === activeCategory) &&
      (c.name.toLowerCase().includes(search.toLowerCase()) ||
        c.description.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div className="min-h-screen pt-24 pb-16">
      <div className="container mx-auto px-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-10"
        >
          <h1 className="text-4xl md:text-5xl font-bold mb-4">
            <span className="text-primary text-glow">Commands</span>
          </h1>
          <p className="text-muted-foreground max-w-md mx-auto">
            Browse all {commands.length > 0 ? commands.length : ""} available Gallium commands.
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="max-w-xl mx-auto mb-8"
        >
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search commands..."
              className="pl-10 bg-card border-border"
            />
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="flex flex-wrap gap-2 justify-center mb-8"
        >
          {categories.map((cat) => (
            <motion.button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className={`px-4 py-1.5 rounded-full text-sm font-medium transition-all ${
                activeCategory === cat
                  ? "bg-primary text-primary-foreground box-glow"
                  : "bg-muted text-muted-foreground hover:bg-muted/80"
              }`}
            >
              {cat}
              {cat !== "All" && (
                <span className="ml-1.5 text-xs opacity-70">
                  ({commands.filter(c => c.category === cat).length})
                </span>
              )}
            </motion.button>
          ))}
        </motion.div>

        <AnimatePresence mode="wait">
          <motion.div
            key={activeCategory + search}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
          >
            {filtered.map((cmd, i) => (
              <motion.div
                key={cmd.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(i * 0.02, 0.5) }}
                whileHover={{ y: -3, borderColor: "hsl(var(--primary) / 0.4)" }}
                className="glass rounded-xl p-5 hover:border-primary/30 transition-all"
              >
                <div className="flex items-start justify-between mb-2">
                  <code className="text-primary font-mono font-semibold">{cmd.name}</code>
                  <span className="text-xs px-2 py-0.5 rounded-full bg-secondary/20 text-secondary font-medium">
                    {cmd.category}
                  </span>
                </div>
                <p className="text-sm text-muted-foreground mb-3">{cmd.description}</p>
                <code className="text-xs text-muted-foreground/70 font-mono bg-muted/50 px-2 py-1 rounded block">
                  {cmd.usage}
                </code>
              </motion.div>
            ))}
          </motion.div>
        </AnimatePresence>

        {filtered.length === 0 && !loading && (
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center text-muted-foreground mt-10"
          >
            No commands found.
          </motion.p>
        )}
      </div>
    </div>
  );
};

export default Commands;
