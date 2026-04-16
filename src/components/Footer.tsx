import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Github, MessageCircle, Heart } from "lucide-react";

const Footer = () => (
  <footer className="border-t border-border/30 mt-20 relative">
    <div className="neon-line" />
    <div className="container mx-auto px-4 py-16">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-10">
        <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
          <div className="flex items-center gap-2.5 mb-4">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary/20 to-secondary/20 border border-primary/40 flex items-center justify-center">
              <span className="text-primary font-black text-sm">G</span>
            </div>
            <span className="font-black text-lg text-foreground tracking-tight">Gallium</span>
          </div>
          <p className="text-muted-foreground text-sm leading-relaxed">
            A powerful, all-in-one Discord bot built for your server. Moderation, economy, fun, and more.
          </p>
          <div className="flex gap-3 mt-4">
            <motion.a
              href="https://discord.gg/gallium"
              target="_blank"
              rel="noopener noreferrer"
              className="w-9 h-9 rounded-lg bg-card/50 border border-border/30 flex items-center justify-center text-muted-foreground hover:text-primary hover:border-primary/30 transition-all"
              whileHover={{ scale: 1.1, y: -2 }}
            >
              <MessageCircle size={16} />
            </motion.a>
            <motion.a
              href="https://github.com/alternativetixx"
              target="_blank"
              rel="noopener noreferrer"
              className="w-9 h-9 rounded-lg bg-card/50 border border-border/30 flex items-center justify-center text-muted-foreground hover:text-foreground hover:border-primary/30 transition-all"
              whileHover={{ scale: 1.1, y: -2 }}
            >
              <Github size={16} />
            </motion.a>
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: 0.1 }}>
          <h4 className="font-bold text-foreground mb-4 text-sm uppercase tracking-wider">Pages</h4>
          <div className="flex flex-col gap-2.5">
            {["/", "/commands", "/docs", "/about"].map((path) => (
              <Link key={path} to={path} className="text-muted-foreground hover:text-primary text-sm transition-colors hover:translate-x-1 inline-block">
                {path === "/" ? "Home" : path.slice(1).charAt(0).toUpperCase() + path.slice(2)}
              </Link>
            ))}
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: 0.2 }}>
          <h4 className="font-bold text-foreground mb-4 text-sm uppercase tracking-wider">Resources</h4>
          <div className="flex flex-col gap-2.5">
            <Link to="/support" className="text-muted-foreground hover:text-primary text-sm transition-colors">Support</Link>
            <Link to="/status" className="text-muted-foreground hover:text-primary text-sm transition-colors">Status</Link>
            <Link to="/privacy" className="text-muted-foreground hover:text-primary text-sm transition-colors">Privacy Policy</Link>
            <Link to="/terms" className="text-muted-foreground hover:text-primary text-sm transition-colors">Terms of Service</Link>
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: 0.3 }}>
          <h4 className="font-bold text-foreground mb-4 text-sm uppercase tracking-wider">Legal</h4>
          <p className="text-muted-foreground text-sm leading-relaxed">
            Gallium is not affiliated with or endorsed by Discord Inc.
          </p>
        </motion.div>
      </div>

      <div className="neon-line mt-10 mb-6" />
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
        <p className="text-muted-foreground text-xs">
          © {new Date().getFullYear()} Gallium. All rights reserved.
        </p>
        <p className="text-muted-foreground text-xs flex items-center gap-1">
          Made with <Heart size={10} className="text-[hsl(var(--neon-pink))]" /> by the Gallium team
        </p>
      </div>
    </div>
  </footer>
);

export default Footer;
