import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { FileText, ExternalLink } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import PageSeo from "@/components/PageSeo";

const Terms = () => {
  const [activeTab, setActiveTab] = useState<"website" | "bot">("website");
  const [botTosUrl, setBotTosUrl] = useState("");

  useEffect(() => {
    supabase.from("site_settings").select("value").eq("key", "bot_tos_url").maybeSingle().then(({ data }) => {
      if (data?.value && typeof data.value === "object" && "url" in data.value) {
        setBotTosUrl((data.value as any).url);
      }
    });
  }, []);

  return (
    <div className="min-h-screen pt-24 pb-16">
      <PageSeo
        pageKey="terms"
        title="Terms of Service — Rules for Using Gallium and the Gallium Discord Bot"
        description="Review the Gallium Terms of Service: acceptable use of the website and the Discord bot, account responsibilities, content policies, limitations of liability, service availability and the conditions under which access may be revoked."
        path="/terms"
      />
      <div className="container mx-auto px-4 max-w-3xl">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center mb-8">
          <motion.div
            className="inline-flex w-16 h-16 rounded-2xl bg-primary/10 border border-primary/30 items-center justify-center mb-4"
            animate={{ rotate: [0, 5, -5, 0] }}
            transition={{ duration: 6, repeat: Infinity }}
          >
            <FileText className="w-8 h-8 text-primary" />
          </motion.div>
          <h1 className="text-4xl md:text-5xl font-black mb-3 tracking-tight">
            <span className="gradient-text">Terms of Service</span>
          </h1>
          <p className="text-sm text-muted-foreground">Effective Date: August 2025</p>
        </motion.div>

        <div className="flex gap-2 justify-center mb-8">
          {(["website", "bot"] as const).map((tab) => (
            <motion.button
              key={tab}
              onClick={() => setActiveTab(tab)}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className={`px-5 py-2 rounded-xl text-sm font-semibold transition-all capitalize ${
                activeTab === tab ? "bg-primary text-primary-foreground" : "bg-muted/50 text-muted-foreground hover:text-foreground"
              }`}
            >
              {tab}
            </motion.button>
          ))}
        </div>

        {activeTab === "website" ? (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="glass rounded-2xl p-7 space-y-6 text-sm leading-relaxed">
            <p className="text-muted-foreground">
              By accessing galliumdc.vercel.app ("the Website"), you agree to these Terms of Service. If you do not agree, please stop using the site.
            </p>

            <div>
              <h2 className="text-foreground font-bold mb-2">1. Use of the Website</h2>
              <ul className="list-disc pl-5 space-y-1 text-muted-foreground">
                <li>Use the site only for lawful purposes.</li>
                <li>Do not disrupt website operations.</li>
                <li>Comply with all applicable local laws.</li>
              </ul>
            </div>

            <div>
              <h2 className="text-foreground font-bold mb-2">2. Content and Services</h2>
              <p className="text-muted-foreground">Content is for informational and entertainment purposes. We may change or remove features without notice.</p>
            </div>

            <div>
              <h2 className="text-foreground font-bold mb-2">3. Advertising & Links</h2>
              <p className="text-muted-foreground">We may show third-party ads. We are not responsible for external sites or their practices.</p>
            </div>

            <div>
              <h2 className="text-foreground font-bold mb-2">4. Intellectual Property</h2>
              <p className="text-muted-foreground">All site content is owned by GalliumDC unless otherwise stated. No copying or redistribution without permission.</p>
            </div>

            <div>
              <h2 className="text-foreground font-bold mb-2">5. Limitation of Liability</h2>
              <p className="text-muted-foreground">We are not responsible for damages, data loss, downtime, or external content issues.</p>
            </div>

            <div>
              <h2 className="text-foreground font-bold mb-2">6. Privacy</h2>
              <p className="text-muted-foreground">Your use of the site is subject to our Privacy Policy.</p>
            </div>

            <div>
              <h2 className="text-foreground font-bold mb-2">7. Changes to Terms</h2>
              <p className="text-muted-foreground">We may update these terms at any time. Continued use means you accept the updated terms.</p>
            </div>
          </motion.div>
        ) : (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass rounded-2xl p-7 text-center">
            {botTosUrl ? (
              <div>
                <p className="text-muted-foreground mb-4">The bot's terms of service are hosted externally.</p>
                <motion.a
                  href={botTosUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-primary text-primary-foreground font-semibold text-sm"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  View Bot Terms <ExternalLink size={14} />
                </motion.a>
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
