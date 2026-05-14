import { motion } from "framer-motion";
import { Heart, Code, Shield, Sparkles } from "lucide-react";
import PageSeo from "@/components/PageSeo";

const values = [
  { icon: Heart, title: "Community First", desc: "Built with love for Discord communities around the world." },
  { icon: Code, title: "Open & Transparent", desc: "We believe in transparency and keeping our users informed." },
  { icon: Shield, title: "Privacy Focused", desc: "Your data is yours. We collect only what's needed." },
  { icon: Sparkles, title: "Always Improving", desc: "We ship updates regularly based on community feedback." },
];

const About = () => (
  <div className="min-h-screen pt-24 pb-16">
    <PageSeo
      pageKey="about"
      title="About Gallium — The Story Behind a Free, Community-First Discord Bot"
      description="Learn about Gallium: a passion project built to make Discord servers safer, smarter, and more fun. Discover our mission, our community-first values, our commitment to privacy and transparency, and how we ship updates based on real user feedback."
      path="/about"
    />
    <div className="container mx-auto px-4 max-w-3xl">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center mb-12">
        <h1 className="text-4xl md:text-5xl font-bold mb-4">
          About <span className="text-primary text-glow">Gallium</span>
        </h1>
        <p className="text-muted-foreground max-w-md mx-auto">
          A passion project built to make Discord servers better, one command at a time.
        </p>
      </motion.div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-12">
        {values.map((v, i) => (
          <motion.div
            key={v.title}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            whileHover={{ y: -3, borderColor: "hsl(var(--primary) / 0.4)" }}
            className="glass rounded-xl p-6"
          >
            <motion.div whileHover={{ rotate: 10 }}>
              <v.icon className="w-8 h-8 text-primary mb-3" />
            </motion.div>
            <h3 className="font-semibold text-foreground mb-1">{v.title}</h3>
            <p className="text-sm text-muted-foreground">{v.desc}</p>
          </motion.div>
        ))}
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="glass rounded-xl p-6 text-center"
      >
        <h2 className="text-xl font-bold text-foreground mb-2">Want to contribute?</h2>
        <p className="text-sm text-muted-foreground mb-4">
          Gallium is always evolving. Join our community to suggest features, report bugs, or just hang out.
        </p>
        <motion.a
          href="https://discord.gg/gallium"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-6 py-2 rounded-lg bg-primary text-primary-foreground font-semibold text-sm hover:bg-primary/90 transition-all"
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
        >
          Join Our Discord
        </motion.a>
      </motion.div>
    </div>
  </div>
);

export default About;
