import { motion } from "framer-motion";
import { Bot, Shield, Zap, Music, Users, BarChart3, ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";

const stats = [
  { label: "Servers", value: "1,000+", icon: Users },
  { label: "Commands", value: "50+", icon: Zap },
  { label: "Uptime", value: "99.9%", icon: BarChart3 },
];

const features = [
  { icon: Shield, title: "Moderation", desc: "Auto-mod, bans, kicks, warns and more to keep your server safe." },
  { icon: Music, title: "Music", desc: "Play music from YouTube, Spotify and more in crystal clear quality." },
  { icon: Zap, title: "Utility", desc: "Server info, user info, reminders, polls and many utility tools." },
  { icon: Bot, title: "Fun", desc: "Memes, games, trivia and entertainment commands for your community." },
  { icon: Users, title: "Welcome", desc: "Custom welcome messages, auto-roles and member tracking." },
  { icon: BarChart3, title: "Analytics", desc: "Track server growth, activity and engagement over time." },
];

const fadeUp = {
  hidden: { opacity: 0, y: 30 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.1, duration: 0.5 },
  }),
};

const Index = () => (
  <div className="min-h-screen">
    {/* Hero */}
    <section className="relative pt-32 pb-20 overflow-hidden">
      <div className="absolute inset-0 grid-bg opacity-30" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full bg-primary/5 blur-[120px]" />

      <div className="container mx-auto px-4 relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7 }}
          className="text-center max-w-3xl mx-auto"
        >
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-primary/30 bg-primary/5 text-primary text-sm font-medium mb-6">
            <span className="w-2 h-2 rounded-full bg-primary animate-pulse-glow" />
            Now live — invite Gallium to your server
          </div>

          <h1 className="text-5xl md:text-7xl font-black mb-6 leading-tight">
            Meet{" "}
            <span className="text-primary text-glow">Gallium</span>
            <span className="text-secondary text-glow-purple">BOT</span>
          </h1>

          <p className="text-lg text-muted-foreground mb-8 max-w-xl mx-auto">
            The all-in-one Discord bot with moderation, music, utility, and fun commands. Built to make your server better.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <a
              href="https://discord.gg/gallium"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-primary text-primary-foreground font-semibold hover:bg-primary/90 transition-all box-glow"
            >
              Add to Discord <ArrowRight size={18} />
            </a>
            <Link
              to="/commands"
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg border border-border bg-card/50 text-foreground font-semibold hover:bg-muted/50 transition-all"
            >
              View Commands
            </Link>
          </div>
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
              className="glass rounded-xl p-5 text-center box-glow"
            >
              <stat.icon className="w-6 h-6 text-primary mx-auto mb-2" />
              <div className="text-2xl font-bold text-foreground">{stat.value}</div>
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

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {features.map((f, i) => (
            <motion.div
              key={f.title}
              custom={i}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              variants={fadeUp}
              className="glass rounded-xl p-6 hover:border-primary/30 transition-all duration-300 group"
            >
              <div className="w-10 h-10 rounded-lg bg-primary/10 border border-primary/30 flex items-center justify-center mb-4 group-hover:box-glow transition-all">
                <f.icon className="w-5 h-5 text-primary" />
              </div>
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
        >
          <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-secondary/5" />
          <div className="relative z-10">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">
              Ready to get <span className="text-primary text-glow">started</span>?
            </h2>
            <p className="text-muted-foreground mb-8 max-w-md mx-auto">
              Add GalliumBOT to your server in seconds and unlock all features for free.
            </p>
            <a
              href="https://discord.gg/gallium"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-8 py-3 rounded-lg bg-primary text-primary-foreground font-semibold hover:bg-primary/90 transition-all box-glow"
            >
              Invite GalliumBOT <ArrowRight size={18} />
            </a>
          </div>
        </motion.div>
      </div>
    </section>
  </div>
);

export default Index;
