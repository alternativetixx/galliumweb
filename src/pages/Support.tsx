import { motion } from "framer-motion";
import { MessageCircle, Mail, ExternalLink, Info } from "lucide-react";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import PageSeo from "@/components/PageSeo";

const Support = () => {
  const [content, setContent] = useState({
    title: "Support",
    description: "Need help? We're here for you.",
    discord_url: "https://discord.gg/gallium",
    discord_label: "Discord Server",
    discord_description: "Join our server for live support and community help.",
    email: "support@gallium.dev",
    extra_info: "",
  });

  useEffect(() => {
    supabase.from("site_settings").select("value").eq("key", "support_page").maybeSingle().then(({ data }) => {
      if (data?.value && typeof data.value === "object") setContent((prev) => ({ ...prev, ...(data.value as any) }));
    });
  }, []);

  return (
    <div className="min-h-screen pt-24 pb-16">
      <PageSeo pageKey="support" title="Gallium Support — Help, Docs & Discord Community" description="Get help with Gallium: live Discord community support, documentation, FAQs, troubleshooting tips, and direct contact channels." path="/support" />
      <div className="container mx-auto px-4 max-w-2xl">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center mb-12">
          <h1 className="text-4xl md:text-5xl font-bold mb-4"><span className="text-primary text-glow">{content.title}</span></h1>
          <p className="text-muted-foreground">{content.description}</p>
        </motion.div>

        <div className="space-y-4">
          <motion.a
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            href={content.discord_url}
            target="_blank"
            rel="noopener noreferrer"
            className="glass rounded-xl p-6 flex items-center gap-4 hover:border-primary/30 transition-all block"
            whileHover={{ y: -3 }}
          >
            <div className="w-12 h-12 rounded-lg bg-primary/10 border border-primary/30 flex items-center justify-center">
              <MessageCircle className="w-6 h-6 text-primary" />
            </div>
            <div className="flex-1">
              <h2 className="font-semibold text-foreground">{content.discord_label}</h2>
              <p className="text-sm text-muted-foreground">{content.discord_description}</p>
            </div>
            <ExternalLink className="w-5 h-5 text-muted-foreground" />
          </motion.a>

          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="glass rounded-xl p-6 flex items-center gap-4" whileHover={{ y: -3 }}>
            <div className="w-12 h-12 rounded-lg bg-secondary/10 border border-secondary/30 flex items-center justify-center">
              <Mail className="w-6 h-6 text-secondary" />
            </div>
            <div>
              <h2 className="font-semibold text-foreground">Email</h2>
              <p className="text-sm text-muted-foreground">{content.email}</p>
            </div>
          </motion.div>

          {content.extra_info && (
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="glass rounded-xl p-6 flex items-start gap-4">
              <div className="w-12 h-12 rounded-lg bg-primary/10 border border-primary/30 flex items-center justify-center">
                <Info className="w-6 h-6 text-primary" />
              </div>
              <div>
                <h2 className="font-semibold text-foreground">Extra Information</h2>
                <p className="text-sm text-muted-foreground whitespace-pre-wrap">{content.extra_info}</p>
              </div>
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Support;
