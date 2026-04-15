import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Bot, Shield, Zap, Music, Users, BarChart3, ArrowRight, Coins, Wrench, Server } from "lucide-react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";

const defaultFeatures = [
  { icon: Shield, title: "Moderation", desc: "Auto-mod, bans, kicks, warns, anti-nuke and more to keep your server safe." },
  { icon: Coins, title: "Economy", desc: "Full economy system with shops, gambling, loans, stalls and leaderboards." },
  { icon: Zap, title: "Utility", desc: "IP lookup, QR codes, translation, PDF tools and many utility commands." },
  { icon: Bot, title: "Fun", desc: "Profiles, RPS, memes, truth or dare, interactions and entertainment." },
  { icon: Users, title: "Welcome", desc: "Custom welcome & leave messages, auto-roles and member tracking." },
  { icon: Server, title: "Server Management", desc: "Backups, automod, anti-nuke, logging, quarantine and lockdown." },
  { icon: Wrench, title: "Support Blueprints", desc: "Ticket system with templates, panels, logs and transcripts." },
  { icon: BarChart3, title: "Analytics", desc: "Track server growth, activity and engagement over time." },
];

const fadeUp = {
  hidden: { opacity: 0, y: 30 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.1, duration: 0.5, ease: "easeOut" as const },
  }),
};

const glowPulse = {
  animate: {
    boxShadow: [
      "0 0 20px hsl(var(--primary) / 0.1)",
      "0 0 40px hsl(var(--primary) / 0.2)",
      "0 0 20px hsl(var(--primary) / 0.1)",
    ],
    transition: { duration: 3, repeat: Infinity, ease: "easeInOut" as const },
  },
};

const Index = () => {
  const [heroContent, setHeroContent] = useState({
    title: "Meet",
    highlight: "Gallium",
    subtitle: "The all-in-one Discord bot with moderation, economy, utility, and fun commands. Built to make your server better.",
    ctaText: "Add to Discord",
    ctaLink: "https://discord.gg/gallium",
  });
  const [stats, setStats] = useState([
    { label: "Servers", value: "1,000+", icon: Users },
    { label: "Commands", value: "150+", icon: Zap },
    { label: "Uptime", value: "99.9%", icon: BarChart3 },
  ]);
  const [commandCount, setCommandCount] = useState(0);

  useEffect(() => {
    // Load hero content
    supabase.from("site_settings").select("value").eq("key", "hero_content").maybeSingle().then(({ data }) => {
      if (data?.value && typeof data.value === "object") {
        const v = data.value as any;
        setHeroContent(prev => ({ ...prev, ...v }));
      }
    });

    // Load command count
    supabase.from("commands").select("id", { count: "exact", head: true }).eq("enabled", true).then(({ count }) => {
      if (count) setCommandCount(count);
    });

    // Subscribe to hero content changes
    const channel = supabase
      .channel("index-realtime")
      .on("postgres_changes", { event: "*", schema: "public", table: "site_settings" }, (payload) => {
        const row = payload.new as any;
        if (row?.key === "hero_content" && row.value) {
          setHeroContent(prev => ({ ...prev, ...row.value }));
        }
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, []);

  return (
    <div className="min-h-screen">
      {/* Hero */}
      <section className="relative pt-32 pb-20 overflow-hidden">
        <div className="absolute inset-0 grid-bg opacity-30" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full bg-primary/5 blur-[120px]" />
        <motion.div
          className="absolute top-20 right-20 w-32 h-32 rounded-full bg-secondary/5 blur-[80px]"
          animate={{ scale: [1, 1.2, 1], opacity: [0.3, 0.6, 0.3] }}
          transition={{ duration: 4, repeat: Infinity }}
        />
        <motion.div
          className="absolute bottom-20 left-20 w-24 h-24 rounded-full bg-primary/10 blur-[60px]"
          animate={{ scale: [1, 1.3, 1], opacity: [0.2, 0.5, 0.2] }}
          transition={{ duration: 5, repeat: Infinity, delay: 1 }}
        />

        <div className="container mx-auto px-4 relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7 }}
            className="text-center max-w-3xl mx-auto"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-primary/30 bg-primary/5 text-primary text-sm font-medium mb-6"
            >
              <motion.span
                className="w-2 h-2 rounded-full bg-primary"
                animate={{ opacity: [1, 0.3, 1], scale: [1, 0.8, 1] }}
                transition={{ duration: 1.5, repeat: Infinity }}
              />
              Now live — invite Gallium to your server
            </motion.div>

            <h1 className="text-5xl md:text-7xl font-black mb-6 leading-tight">
              {heroContent.title}{" "}
              <motion.span
                className="text-primary text-glow inline-block"
                animate={{ textShadow: ["0 0 20px hsl(var(--primary) / 0.5)", "0 0 40px hsl(var(--primary) / 0.8)", "0 0 20px hsl(var(--primary) / 0.5)"] }}
                transition={{ duration: 3, repeat: Infinity }}
              >
                {heroContent.highlight}
              </motion.span>
            </h1>

            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.4 }}
              className="text-lg text-muted-foreground mb-8 max-w-xl mx-auto"
            >
              {heroContent.subtitle}
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6 }}
              className="flex flex-col sm:flex-row gap-4 justify-center"
            >
              <motion.a
                href={heroContent.ctaLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-primary text-primary-foreground font-semibold hover:bg-primary/90 transition-all box-glow"
                whileHover={{ scale: 1.05, boxShadow: "0 0 30px hsl(var(--primary) / 0.4)" }}
                whileTap={{ scale: 0.98 }}
              >
                {heroContent.ctaText} <ArrowRight size={18} />
              </motion.a>
              <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.98 }}>
                <Link
                  to="/commands"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg border border-border bg-card/50 text-foreground font-semibold hover:bg-muted/50 transition-all"
                >
                  View Commands
                </Link>
              </motion.div>
            </motion.div>
          </motion.div>

          {/* Stats */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-16 max-w-2xl mx-auto">
            {stats.map((stat, i) => (
              <motion.div
                key={stat.label}
                custom={i}
                initial="hidden"
                animate="visible"
                variants={fadeUp}
                whileHover={{ scale: 1.05, borderColor: "hsl(var(--primary) / 0.5)" }}
                className="glass rounded-xl p-5 text-center box-glow"
              >
                <motion.div animate={{ rotate: [0, 5, -5, 0] }} transition={{ duration: 4, repeat: Infinity, delay: i * 0.5 }}>
                  <stat.icon className="w-6 h-6 text-primary mx-auto mb-2" />
                </motion.div>
                <div className="text-2xl font-bold text-foreground">
                  {stat.label === "Commands" && commandCount > 0 ? `${commandCount}+` : stat.value}
                </div>
                <div className="text-sm text-muted-foreground">{stat.label}</div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-20">
        <div className="container mx-auto px-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-12"
          >
            <h2 className="text-3xl md:text-4xl font-bold mb-4">
              Everything your server <span className="text-primary text-glow">needs</span>
            </h2>
            <p className="text-muted-foreground max-w-md mx-auto">
              Packed with features to level up your Discord community.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {defaultFeatures.map((f, i) => (
              <motion.div
                key={f.title}
                custom={i}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true }}
                variants={fadeUp}
                whileHover={{ y: -5, borderColor: "hsl(var(--primary) / 0.4)" }}
                className="glass rounded-xl p-6 hover:border-primary/30 transition-all duration-300 group"
              >
                <motion.div
                  className="w-10 h-10 rounded-lg bg-primary/10 border border-primary/30 flex items-center justify-center mb-4 group-hover:box-glow transition-all"
                  whileHover={{ rotate: 10 }}
                >
                  <f.icon className="w-5 h-5 text-primary" />
                </motion.div>
                <h3 className="font-semibold text-foreground mb-2">{f.title}</h3>
                <p className="text-sm text-muted-foreground">{f.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20">
        <div className="container mx-auto px-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            className="glass rounded-2xl p-10 md:p-16 text-center relative overflow-hidden"
            {...glowPulse}
          >
            <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-secondary/5" />
            <div className="relative z-10">
              <h2 className="text-3xl md:text-4xl font-bold mb-4">
                Ready to get <span className="text-primary text-glow">started</span>?
              </h2>
              <p className="text-muted-foreground mb-8 max-w-md mx-auto">
                Add Gallium to your server in seconds and unlock all features for free.
              </p>
              <motion.a
                href={heroContent.ctaLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-8 py-3 rounded-lg bg-primary text-primary-foreground font-semibold hover:bg-primary/90 transition-all box-glow"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.98 }}
              >
                Invite Gallium <ArrowRight size={18} />
              </motion.a>
            </div>
          </motion.div>
        </div>
      </section>
    </div>
  );
};

export default Index;
