import { useEffect, useState, useCallback } from "react";
import { motion, AnimatePresence, useMotionValue, useTransform } from "framer-motion";
import { Bot, Shield, Zap, Music, Users, BarChart3, ArrowRight, Coins, Wrench, Server, Sparkles, Terminal, ChevronDown, ExternalLink } from "lucide-react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import BotStatusBadge from "@/components/BotStatusBadge";
import AnimatedCounter from "@/components/AnimatedCounter";
import PageSeo from "@/components/PageSeo";

const features = [
  { icon: Shield, title: "Moderation", desc: "Auto-mod, bans, kicks, warns, anti-nuke and more to keep your server safe.", color: "from-red-500/20 to-orange-500/20", borderColor: "hover:border-red-500/40" },
  { icon: Coins, title: "Economy", desc: "Full economy system with shops, gambling, loans, stalls and leaderboards.", color: "from-yellow-500/20 to-amber-500/20", borderColor: "hover:border-yellow-500/40" },
  { icon: Zap, title: "Utility", desc: "IP lookup, QR codes, translation, PDF tools and many utility commands.", color: "from-blue-500/20 to-cyan-500/20", borderColor: "hover:border-blue-500/40" },
  { icon: Bot, title: "Fun", desc: "Profiles, RPS, memes, truth or dare, interactions and entertainment.", color: "from-pink-500/20 to-rose-500/20", borderColor: "hover:border-pink-500/40" },
  { icon: Users, title: "Welcome", desc: "Custom welcome & leave messages, auto-roles and member tracking.", color: "from-green-500/20 to-emerald-500/20", borderColor: "hover:border-green-500/40" },
  { icon: Server, title: "Server Management", desc: "Backups, automod, anti-nuke, logging, quarantine and lockdown.", color: "from-purple-500/20 to-violet-500/20", borderColor: "hover:border-purple-500/40" },
  { icon: Wrench, title: "Support Blueprints", desc: "Ticket system with templates, panels, logs and transcripts.", color: "from-indigo-500/20 to-blue-500/20", borderColor: "hover:border-indigo-500/40" },
  { icon: BarChart3, title: "Analytics", desc: "Track server growth, activity and engagement over time.", color: "from-teal-500/20 to-cyan-500/20", borderColor: "hover:border-teal-500/40" },
];

const Index = () => {
  const [heroContent, setHeroContent] = useState({
    title: "Meet", highlight: "Gallium",
    subtitle: "The all-in-one Discord bot with moderation, economy, utility, and fun commands. Built to make your server better.",
    ctaText: "Add to Discord", ctaLink: "https://discord.gg/gallium",
  });
  const [commandCount, setCommandCount] = useState(0);
  const [botData, setBotData] = useState<any>(null);
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const heroGradientX = useTransform(mouseX, [0, window.innerWidth], [-20, 20]);
  const heroGradientY = useTransform(mouseY, [0, window.innerHeight], [-20, 20]);

  const handleMouseMove = useCallback((e: MouseEvent) => {
    mouseX.set(e.clientX);
    mouseY.set(e.clientY);
  }, [mouseX, mouseY]);

  useEffect(() => {
    window.addEventListener("mousemove", handleMouseMove);
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, [handleMouseMove]);

  useEffect(() => {
    const fetchAll = () => {
      supabase.from("site_settings").select("value").eq("key", "hero_content").maybeSingle().then(({ data }) => {
        if (data?.value && typeof data.value === "object") setHeroContent(prev => ({ ...prev, ...data.value as any }));
      });
      supabase.from("commands").select("id", { count: "exact", head: true }).eq("enabled", true).then(({ count }) => {
        if (count !== null) setCommandCount(count || 0);
      });
      supabase.from("bot_instances").select("*").eq("bot_id", "main").maybeSingle().then(({ data }) => {
        if (data) setBotData(data);
      });
    };
    fetchAll();
    // refresh every 1 second per user request
    const interval = setInterval(fetchAll, 1000);

    const channel = supabase
      .channel(`index-rt-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "site_settings" }, fetchAll)
      .on("postgres_changes", { event: "*", schema: "public", table: "bot_instances" }, fetchAll)
      .on("postgres_changes", { event: "*", schema: "public", table: "commands" }, fetchAll)
      .subscribe();

    return () => { clearInterval(interval); supabase.removeChannel(channel); };
  }, []);

  return (
    <div className="min-h-screen relative">
      <PageSeo
        pageKey="home"
        title="Gallium — The Free All-in-One Discord Bot for Moderation, Economy, Utility, Music & Fun"
        description="Gallium is a powerful free Discord bot built for modern communities. Get advanced moderation and AutoMod, a complete economy with shops and gambling, utility tools like translation and IP lookup, music playback, fun games, role and ticket management, and a public status page with live uptime — all in one bot."
        path="/"
      />
      {/* Animated background elements */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute inset-0 grid-bg opacity-20" />
        <motion.div
          className="absolute top-1/4 left-1/2 w-[800px] h-[800px] rounded-full"
          style={{ x: heroGradientX, y: heroGradientY, background: "radial-gradient(circle, hsl(187 100% 50% / 0.08) 0%, transparent 70%)" }}
        />
        <motion.div
          className="absolute top-10 right-10 w-64 h-64 rounded-full bg-secondary/5 blur-[100px]"
          animate={{ scale: [1, 1.5, 1], opacity: [0.2, 0.5, 0.2], rotate: [0, 180, 360] }}
          transition={{ duration: 12, repeat: Infinity, ease: "linear" }}
        />
        <motion.div
          className="absolute bottom-20 left-10 w-48 h-48 rounded-full bg-[hsl(var(--neon-pink))]/10 blur-[80px]"
          animate={{ scale: [1, 1.3, 1], opacity: [0.1, 0.4, 0.1], x: [0, 50, 0] }}
          transition={{ duration: 8, repeat: Infinity }}
        />
        <motion.div
          className="absolute top-1/2 right-1/4 w-32 h-32 rounded-full bg-[hsl(var(--neon-green))]/5 blur-[60px]"
          animate={{ y: [0, -60, 0], opacity: [0.2, 0.6, 0.2] }}
          transition={{ duration: 6, repeat: Infinity, delay: 2 }}
        />
        {/* Floating orbs */}
        {[...Array(5)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute w-1 h-1 rounded-full bg-primary/60"
            style={{ left: `${20 + i * 15}%`, top: `${30 + i * 10}%` }}
            animate={{
              y: [0, -100, 0],
              x: [0, Math.sin(i) * 30, 0],
              opacity: [0, 0.8, 0],
              scale: [0, 1.5, 0],
            }}
            transition={{ duration: 4 + i, repeat: Infinity, delay: i * 0.8 }}
          />
        ))}
      </div>

      {/* Hero */}
      <section className="relative pt-32 pb-24 overflow-hidden">
        <div className="container mx-auto px-4 relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 60 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
            className="text-center max-w-4xl mx-auto"
          >
            {/* Status badge */}
            <motion.div
              initial={{ opacity: 0, scale: 0.8, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="inline-flex items-center gap-3 px-5 py-2 rounded-full border border-primary/30 bg-primary/5 backdrop-blur-sm mb-8"
            >
              <BotStatusBadge size="sm" />
              <span className="text-primary text-sm font-medium">Gallium is live — invite now</span>
              <motion.div animate={{ x: [0, 5, 0] }} transition={{ duration: 1.5, repeat: Infinity }}>
                <ArrowRight size={14} className="text-primary" />
              </motion.div>
            </motion.div>

            <h1 className="text-6xl md:text-8xl font-black mb-8 leading-[0.9] tracking-tight">
              <motion.span
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                className="block text-foreground"
              >
                {heroContent.title}
              </motion.span>
              <motion.span
                initial={{ opacity: 0, y: 30, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ delay: 0.5, type: "spring", stiffness: 200 }}
                className="block gradient-text"
                style={{ lineHeight: "1.1" }}
              >
                {heroContent.highlight}
              </motion.span>
            </h1>

            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.7 }}
              className="text-lg md:text-xl text-muted-foreground mb-10 max-w-2xl mx-auto leading-relaxed"
            >
              {heroContent.subtitle}
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.9 }}
              className="flex flex-col sm:flex-row gap-4 justify-center"
            >
              <motion.a
                href={heroContent.ctaLink}
                target="_blank"
                rel="noopener noreferrer"
                className="group relative inline-flex items-center justify-center gap-2 px-8 py-4 rounded-xl bg-primary text-primary-foreground font-bold text-lg overflow-hidden"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.97 }}
              >
                <motion.div
                  className="absolute inset-0 bg-gradient-to-r from-primary via-[hsl(var(--neon-green))] to-primary"
                  animate={{ x: ["-100%", "100%"] }}
                  transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
                  style={{ opacity: 0.3 }}
                />
                <span className="relative z-10 flex items-center gap-2">
                  {heroContent.ctaText}
                  <motion.span animate={{ x: [0, 5, 0] }} transition={{ duration: 1, repeat: Infinity }}>
                    <ArrowRight size={20} />
                  </motion.span>
                </span>
              </motion.a>

              <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.97 }}>
                <Link
                  to="/commands"
                  className="inline-flex items-center justify-center gap-2 px-8 py-4 rounded-xl border border-border/50 bg-card/30 backdrop-blur-sm text-foreground font-bold text-lg hover:border-primary/40 hover:bg-card/50 transition-all"
                >
                  <Terminal size={20} />
                  View Commands
                </Link>
              </motion.div>
            </motion.div>
          </motion.div>

          {/* Stats cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-20 max-w-3xl mx-auto">
            {[
              { label: "Servers", numeric: botData?.guild_count || 0, fallback: "1,000+", icon: Server, suffix: "+" },
              { label: "Commands", numeric: commandCount, fallback: "150+", icon: Terminal, suffix: "+" },
              { label: "Uptime", value: "99.9%", icon: BarChart3 },
              { label: "Bot Status", value: "", icon: Sparkles, isStatus: true },
            ].map((stat: any, i) => (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, y: 40, rotateX: -15 }}
                animate={{ opacity: 1, y: 0, rotateX: 0 }}
                transition={{ delay: 1.1 + i * 0.15, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                whileHover={{ y: -8, scale: 1.05, transition: { duration: 0.2 } }}
                className="glass rounded-2xl p-5 text-center group relative overflow-hidden"
              >
                <motion.div
                  className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"
                />
                <motion.div
                  animate={{ rotate: [0, 10, -10, 0] }}
                  transition={{ duration: 5, repeat: Infinity, delay: i * 0.5 }}
                  className="relative z-10"
                >
                  <stat.icon className="w-6 h-6 text-primary mx-auto mb-2" />
                </motion.div>
                <div className="relative z-10">
                  {stat.isStatus ? (
                    <div className="flex justify-center"><BotStatusBadge size="md" /></div>
                  ) : stat.numeric !== undefined ? (
                    stat.numeric > 0 ? (
                      <AnimatedCounter value={stat.numeric} suffix={stat.suffix || ""} className="text-2xl font-black text-foreground" />
                    ) : (
                      <div className="text-2xl font-black text-foreground">{stat.fallback}</div>
                    )
                  ) : (
                    <div className="text-2xl font-black text-foreground">{stat.value}</div>
                  )}
                  <div className="text-xs text-muted-foreground mt-1 font-medium">{stat.label}</div>
                </div>
              </motion.div>
            ))}
          </div>

          {/* Scroll indicator */}
          <motion.div
            className="flex justify-center mt-16"
            animate={{ y: [0, 10, 0] }}
            transition={{ duration: 2, repeat: Infinity }}
          >
            <ChevronDown className="w-6 h-6 text-muted-foreground/40" />
          </motion.div>
        </div>
      </section>

      {/* Features */}
      <section className="py-24 relative">
        <div className="container mx-auto px-4 relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-100px" }}
            className="text-center mb-16"
          >
            <motion.span
              initial={{ opacity: 0, scale: 0.9 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              className="inline-block px-4 py-1.5 rounded-full border border-secondary/30 bg-secondary/5 text-secondary text-sm font-medium mb-4"
            >
              Features
            </motion.span>
            <h2 className="text-4xl md:text-5xl font-black mb-4 tracking-tight">
              Everything your server{" "}
              <span className="gradient-text">needs</span>
            </h2>
            <p className="text-muted-foreground max-w-lg mx-auto text-lg">
              Packed with powerful features to level up your Discord community.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {features.map((f, i) => (
              <motion.div
                key={f.title}
                initial={{ opacity: 0, y: 40, scale: 0.95 }}
                whileInView={{ opacity: 1, y: 0, scale: 1 }}
                viewport={{ once: true, margin: "-50px" }}
                transition={{ delay: i * 0.08, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                whileHover={{
                  y: -10,
                  scale: 1.02,
                  transition: { duration: 0.2 },
                }}
                className={`glass rounded-2xl p-6 group relative overflow-hidden ${f.borderColor} transition-all duration-300`}
              >
                <motion.div
                  className={`absolute inset-0 bg-gradient-to-br ${f.color} opacity-0 group-hover:opacity-100 transition-opacity duration-500`}
                />
                <motion.div
                  className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-primary/5 to-transparent rounded-full -translate-y-16 translate-x-16 group-hover:translate-y-0 group-hover:translate-x-0 transition-transform duration-700"
                />
                <div className="relative z-10">
                  <motion.div
                    className="w-12 h-12 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center mb-4 group-hover:animate-pulse-glow transition-all"
                    whileHover={{ rotate: [0, -10, 10, 0], scale: 1.1 }}
                    transition={{ duration: 0.4 }}
                  >
                    <f.icon className="w-6 h-6 text-primary" />
                  </motion.div>
                  <h3 className="font-bold text-foreground mb-2 text-lg">{f.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{f.desc}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Bot Status Section */}
      <section className="py-24 relative">
        <div className="container mx-auto px-4 relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-12"
          >
            <h2 className="text-4xl md:text-5xl font-black mb-4 tracking-tight">
              Bot <span className="gradient-text-alt">Status</span>
            </h2>
            <p className="text-muted-foreground text-lg">Real-time monitoring of Gallium</p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            className="max-w-2xl mx-auto glass rounded-2xl p-8 relative overflow-hidden"
          >
            <motion.div
              className="absolute inset-0 bg-gradient-to-r from-primary/5 via-transparent to-secondary/5"
              animate={{ backgroundPosition: ["0% 0%", "100% 100%", "0% 0%"] }}
              transition={{ duration: 10, repeat: Infinity }}
            />
            <div className="relative z-10 flex items-center justify-between">
              <div className="flex items-center gap-4">
                <motion.div
                  className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary/20 to-secondary/20 border border-primary/30 flex items-center justify-center"
                  animate={{ rotate: [0, 5, -5, 0] }}
                  transition={{ duration: 6, repeat: Infinity }}
                >
                  <Bot className="w-8 h-8 text-primary" />
                </motion.div>
                <div>
                  <h3 className="text-xl font-bold text-foreground">{botData?.bot_name || "Gallium"}</h3>
                  <BotStatusBadge size="md" />
                </div>
              </div>
              <div className="text-right space-y-1">
                {botData?.guild_count !== undefined && (
                  <div className="text-sm text-muted-foreground">
                    <span className="text-foreground font-bold">{botData.guild_count}</span> servers
                  </div>
                )}
                {botData?.member_count !== undefined && botData.member_count > 0 && (
                  <div className="text-sm text-muted-foreground">
                    <span className="text-foreground font-bold">{botData.member_count}</span> users
                  </div>
                )}
                <Link to="/status" className="text-xs text-primary hover:underline inline-flex items-center gap-1">
                  View full status <ExternalLink size={10} />
                </Link>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-24 relative">
        <div className="container mx-auto px-4 relative z-10">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            className="cyber-border rounded-3xl p-12 md:p-20 text-center relative overflow-hidden"
          >
            <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-secondary/3 to-[hsl(var(--neon-pink))]/5" />
            <motion.div
              className="absolute inset-0"
              animate={{
                background: [
                  "radial-gradient(600px circle at 0% 0%, hsl(187 100% 50% / 0.07), transparent)",
                  "radial-gradient(600px circle at 100% 100%, hsl(263 70% 58% / 0.07), transparent)",
                  "radial-gradient(600px circle at 0% 0%, hsl(187 100% 50% / 0.07), transparent)",
                ],
              }}
              transition={{ duration: 8, repeat: Infinity }}
            />
            <div className="relative z-10">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
              >
                <h2 className="text-4xl md:text-6xl font-black mb-6 tracking-tight">
                  Ready to get{" "}
                  <span className="gradient-text">started</span>?
                </h2>
                <p className="text-muted-foreground mb-10 max-w-lg mx-auto text-lg">
                  Add Gallium to your server in seconds and unlock all features for free.
                </p>
              </motion.div>
              <motion.a
                href={heroContent.ctaLink}
                target="_blank"
                rel="noopener noreferrer"
                className="relative inline-flex items-center gap-2 px-10 py-4 rounded-xl bg-primary text-primary-foreground font-bold text-lg overflow-hidden"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.97 }}
              >
                <motion.div
                  className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent"
                  animate={{ x: ["-200%", "200%"] }}
                  transition={{ duration: 2, repeat: Infinity, repeatDelay: 3 }}
                />
                <span className="relative z-10 flex items-center gap-2">
                  Invite Gallium <ArrowRight size={20} />
                </span>
              </motion.a>
            </div>
          </motion.div>
        </div>
      </section>
    </div>
  );
};

export default Index;
