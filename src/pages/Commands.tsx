import { useState, useEffect } from "react";
import { motion } from "framer-motion";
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

const fallbackCommands: Command[] = [
  { id: "1", name: "ban", description: "Ban a user from the server", usage: "/ban @user [reason]", category: "Moderation" },
  { id: "2", name: "kick", description: "Kick a user from the server", usage: "/kick @user [reason]", category: "Moderation" },
  { id: "3", name: "warn", description: "Warn a user", usage: "/warn @user [reason]", category: "Moderation" },
  { id: "4", name: "play", description: "Play a song", usage: "/play <url or search>", category: "Music" },
  { id: "5", name: "skip", description: "Skip the current song", usage: "/skip", category: "Music" },
  { id: "6", name: "queue", description: "View the music queue", usage: "/queue", category: "Music" },
  { id: "7", name: "ping", description: "Check bot latency", usage: "/ping", category: "Utility" },
  { id: "8", name: "serverinfo", description: "Get server information", usage: "/serverinfo", category: "Utility" },
  { id: "9", name: "avatar", description: "View a user's avatar", usage: "/avatar @user", category: "Utility" },
  { id: "10", name: "meme", description: "Get a random meme", usage: "/meme", category: "Fun" },
  { id: "11", name: "8ball", description: "Ask the magic 8-ball", usage: "/8ball <question>", category: "Fun" },
  { id: "12", name: "poll", description: "Create a poll", usage: "/poll <question>", category: "Utility" },
];

const Commands = () => {
  const [commands, setCommands] = useState<Command[]>(fallbackCommands);
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");

  useEffect(() => {
    supabase
      .from("commands")
      .select("*")
      .eq("enabled", true)
      .order("sort_order")
      .then(({ data }) => {
        if (data && data.length > 0) setCommands(data);
      });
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
            Browse all available GalliumBOT commands.
          </p>
        </motion.div>

        <div className="max-w-xl mx-auto mb-8">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search commands..."
              className="pl-10 bg-card border-border"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2 justify-center mb-8">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`px-4 py-1.5 rounded-full text-sm font-medium transition-all ${
                activeCategory === cat
                  ? "bg-primary text-primary-foreground box-glow"
                  : "bg-muted text-muted-foreground hover:bg-muted/80"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((cmd, i) => (
            <motion.div
              key={cmd.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.03 }}
              className="glass rounded-xl p-5 hover:border-primary/30 transition-all"
            >
              <div className="flex items-start justify-between mb-2">
                <code className="text-primary font-mono font-semibold">/{cmd.name}</code>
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
        </div>

        {filtered.length === 0 && (
          <p className="text-center text-muted-foreground mt-10">No commands found.</p>
        )}
      </div>
    </div>
  );
};

export default Commands;
