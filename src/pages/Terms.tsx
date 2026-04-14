import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";

const Terms = () => {
  const [activeTab, setActiveTab] = useState<"website" | "bot">("website");
  const [botTosUrl, setBotTosUrl] = useState("");

  useEffect(() => {
    supabase
      .from("site_settings")
      .select("value")
      .eq("key", "bot_tos_url")
      .maybeSingle()
      .then(({ data }) => {
        if (data?.value && typeof data.value === "object" && "url" in data.value) {
          setBotTosUrl((data.value as any).url);
        }
      });
  }, []);

  return (
    <div className="min-h-screen pt-24 pb-16">
      <div className="container mx-auto px-4 max-w-3xl">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center mb-8">
          <h1 className="text-4xl md:text-5xl font-bold mb-4">
            <span className="text-primary text-glow">Terms of Service</span>
          </h1>
        </motion.div>

        <div className="flex gap-2 justify-center mb-8">
          <button
            onClick={() => setActiveTab("website")}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              activeTab === "website" ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
            }`}
          >
            Website
          </button>
          <button
            onClick={() => setActiveTab("bot")}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              activeTab === "bot" ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
            }`}
          >
            Bot
          </button>
        </div>

        {activeTab === "website" ? (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass rounded-xl p-6 prose prose-invert prose-sm max-w-none">
            <h2 className="text-foreground">Website Terms of Service</h2>
            <p className="text-muted-foreground">Last updated: {new Date().toLocaleDateString()}</p>
            <p className="text-muted-foreground">By using this website, you agree to these terms. This website is provided "as is" without warranties.</p>
            <h3 className="text-foreground">Use of Service</h3>
            <p className="text-muted-foreground">You agree to use this website only for lawful purposes and in a way that does not infringe the rights of others.</p>
            <h3 className="text-foreground">Changes</h3>
            <p className="text-muted-foreground">We reserve the right to modify these terms at any time. Continued use of the website constitutes acceptance of changes.</p>
          </motion.div>
        ) : (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass rounded-xl p-6 text-center">
            {botTosUrl ? (
              <div>
                <p className="text-muted-foreground mb-4">The bot's terms of service are hosted externally.</p>
                <a
                  href={botTosUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-6 py-2 rounded-lg bg-primary text-primary-foreground font-semibold text-sm hover:bg-primary/90 transition-all"
                >
                  View Bot Terms
                </a>
              </div>
            ) : (
              <p className="text-muted-foreground">Bot terms of service will be available soon.</p>
            )}
          </motion.div>
        )}
      </div>
    </div>
  );
};

export default Terms;
