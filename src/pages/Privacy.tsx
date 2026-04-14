import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";

const Privacy = () => {
  const [activeTab, setActiveTab] = useState<"website" | "bot">("website");
  const [botPrivacyUrl, setBotPrivacyUrl] = useState("");

  useEffect(() => {
    supabase
      .from("site_settings")
      .select("value")
      .eq("key", "bot_privacy_url")
      .maybeSingle()
      .then(({ data }) => {
        if (data?.value && typeof data.value === "object" && "url" in data.value) {
          setBotPrivacyUrl((data.value as any).url);
        }
      });
  }, []);

  return (
    <div className="min-h-screen pt-24 pb-16">
      <div className="container mx-auto px-4 max-w-3xl">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center mb-8">
          <h1 className="text-4xl md:text-5xl font-bold mb-4">
            <span className="text-primary text-glow">Privacy Policy</span>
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
            <h2 className="text-foreground">Website Privacy Policy</h2>
            <p className="text-muted-foreground">Last updated: {new Date().toLocaleDateString()}</p>
            <p className="text-muted-foreground">We collect minimal data necessary to operate this website. This includes anonymous page view counts and standard web server logs. We do not use cookies for tracking purposes.</p>
            <h3 className="text-foreground">Information We Collect</h3>
            <p className="text-muted-foreground">Anonymous page view statistics to improve our website. No personally identifiable information is collected from website visitors.</p>
            <h3 className="text-foreground">Contact</h3>
            <p className="text-muted-foreground">For privacy inquiries, please contact us through our Discord server or email support@galliumbot.com.</p>
          </motion.div>
        ) : (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass rounded-xl p-6 text-center">
            {botPrivacyUrl ? (
              <div>
                <p className="text-muted-foreground mb-4">The bot's privacy policy is hosted externally.</p>
                <a
                  href={botPrivacyUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-6 py-2 rounded-lg bg-primary text-primary-foreground font-semibold text-sm hover:bg-primary/90 transition-all"
                >
                  View Bot Privacy Policy
                </a>
              </div>
            ) : (
              <p className="text-muted-foreground">Bot privacy policy will be available soon.</p>
            )}
          </motion.div>
        )}
      </div>
    </div>
  );
};

export default Privacy;
