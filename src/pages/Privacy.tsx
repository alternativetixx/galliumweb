import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Shield, ExternalLink } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import PageSeo from "@/components/PageSeo";

const Privacy = () => {
  const [activeTab, setActiveTab] = useState<"website" | "bot">("website");
  const [botPrivacyUrl, setBotPrivacyUrl] = useState("");

  useEffect(() => {
    supabase.from("site_settings").select("value").eq("key", "bot_privacy_url").maybeSingle().then(({ data }) => {
      if (data?.value && typeof data.value === "object" && "url" in data.value) {
        setBotPrivacyUrl((data.value as any).url);
      }
    });
  }, []);

  return (
    <div className="min-h-screen pt-24 pb-16">
      <PageSeo
        pageKey="privacy"
        title="Privacy Policy — How Gallium Collects, Uses and Protects Your Data"
        description="Read the Gallium Privacy Policy to understand exactly what data we collect on the website and through the Discord bot, why we collect it, how it is stored, who can access it, your rights as a user, and how to request deletion of your data."
        path="/privacy"
      />
      <div className="container mx-auto px-4 max-w-3xl">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center mb-8">
          <motion.div
            className="inline-flex w-16 h-16 rounded-2xl bg-primary/10 border border-primary/30 items-center justify-center mb-4"
            animate={{ rotate: [0, 5, -5, 0] }}
            transition={{ duration: 6, repeat: Infinity }}
          >
            <Shield className="w-8 h-8 text-primary" />
          </motion.div>
          <h1 className="text-4xl md:text-5xl font-black mb-3 tracking-tight">
            <span className="gradient-text">Privacy Policy</span>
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
              GalliumDC ("we", "our", or "the Website") respects your privacy and is committed to protecting your personal information. This Privacy Policy explains how we collect, use, and safeguard your data when you visit galliumdc.vercel.app.
            </p>

            <div>
              <h3 className="text-foreground font-bold mb-2">1. Information We Collect</h3>
              <ul className="list-disc pl-5 space-y-1 text-muted-foreground">
                <li><strong className="text-foreground">Technical Data:</strong> IP address, browser type, device type, operating system.</li>
                <li><strong className="text-foreground">Usage Data:</strong> Pages visited, clicks, navigation patterns.</li>
                <li><strong className="text-foreground">Cookies & Tracking Data:</strong> For site functionality, analytics, and advertising.</li>
                <li><strong className="text-foreground">Contact Information:</strong> Only if voluntarily submitted via forms.</li>
              </ul>
            </div>

            <div>
              <h3 className="text-foreground font-bold mb-2">2. How We Use Your Information</h3>
              <ul className="list-disc pl-5 space-y-1 text-muted-foreground">
                <li>Provide and improve website functionality.</li>
                <li>Monitor performance and security.</li>
                <li>Show relevant ads and measure effectiveness.</li>
                <li>Analyze visitor behavior.</li>
              </ul>
            </div>

            <div>
              <h3 className="text-foreground font-bold mb-2">3. Legal Basis for Processing (GDPR)</h3>
              <p className="text-muted-foreground">If you are in the EEA: Consent (cookies, analytics, ads), Legitimate Interests (security), Contract Performance (services).</p>
            </div>

            <div>
              <h3 className="text-foreground font-bold mb-2">4. Cookies and Tracking</h3>
              <p className="text-muted-foreground">We use cookies for essential site functionality, analytics (Google Analytics), and advertising (Google AdSense). You can control settings via our cookie banner or browser.</p>
            </div>

            <div>
              <h3 className="text-foreground font-bold mb-2">5. Third-Party Services</h3>
              <p className="text-muted-foreground">Analytics, advertising, and security providers may collect data in line with their policies.</p>
            </div>

            <div>
              <h3 className="text-foreground font-bold mb-2">6. Your Rights</h3>
              <p className="text-muted-foreground">
                You can request access, correction, deletion, or withdraw consent for data processing. Contact us at{" "}
                <a href="mailto:gallium.bot@gmail.com" className="text-primary hover:underline">gallium.bot@gmail.com</a>.
              </p>
            </div>

            <div>
              <h3 className="text-foreground font-bold mb-2">7. Children's Privacy</h3>
              <p className="text-muted-foreground">The website is not for users under 13. We do not knowingly collect their data.</p>
            </div>

            <div>
              <h3 className="text-foreground font-bold mb-2">8. Changes to This Policy</h3>
              <p className="text-muted-foreground">Updates will be posted here with a new effective date.</p>
            </div>
          </motion.div>
        ) : (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass rounded-2xl p-7 text-center">
            {botPrivacyUrl ? (
              <div>
                <p className="text-muted-foreground mb-4">The bot's privacy policy is hosted externally.</p>
                <motion.a
                  href={botPrivacyUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-primary text-primary-foreground font-semibold text-sm"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  View Bot Privacy Policy <ExternalLink size={14} />
                </motion.a>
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
