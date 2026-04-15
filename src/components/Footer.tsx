import { Link } from "react-router-dom";
import { motion } from "framer-motion";

const Footer = () => (
  <footer className="border-t border-border/30 mt-20">
    <div className="neon-line" />
    <div className="container mx-auto px-4 py-12">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
        <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
          <div className="flex items-center gap-2 mb-4">
            <div className="w-8 h-8 rounded-lg bg-primary/20 border border-primary/50 flex items-center justify-center">
              <span className="text-primary font-bold text-sm">G</span>
            </div>
            <span className="font-bold text-lg text-foreground">Gallium</span>
          </div>
          <p className="text-muted-foreground text-sm">
            A powerful Discord bot built for your server.
          </p>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: 0.1 }}>
          <h4 className="font-semibold text-foreground mb-3 text-sm uppercase tracking-wider">Pages</h4>
          <div className="flex flex-col gap-2">
            <Link to="/" className="text-muted-foreground hover:text-primary text-sm transition-colors">Home</Link>
            <Link to="/commands" className="text-muted-foreground hover:text-primary text-sm transition-colors">Commands</Link>
            <Link to="/docs" className="text-muted-foreground hover:text-primary text-sm transition-colors">Docs</Link>
            <Link to="/about" className="text-muted-foreground hover:text-primary text-sm transition-colors">About</Link>
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: 0.2 }}>
          <h4 className="font-semibold text-foreground mb-3 text-sm uppercase tracking-wider">Resources</h4>
          <div className="flex flex-col gap-2">
            <Link to="/support" className="text-muted-foreground hover:text-primary text-sm transition-colors">Support</Link>
            <Link to="/privacy" className="text-muted-foreground hover:text-primary text-sm transition-colors">Privacy Policy</Link>
            <Link to="/terms" className="text-muted-foreground hover:text-primary text-sm transition-colors">Terms of Service</Link>
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: 0.3 }}>
          <h4 className="font-semibold text-foreground mb-3 text-sm uppercase tracking-wider">Connect</h4>
          <div className="flex flex-col gap-2">
            <a href="https://discord.gg/gallium" target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-primary text-sm transition-colors">Discord</a>
            <a href="https://github.com/alternativetixx" target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-primary text-sm transition-colors">GitHub</a>
          </div>
        </motion.div>
      </div>

      <div className="neon-line mt-8 mb-6" />
      <p className="text-center text-muted-foreground text-xs">
        © {new Date().getFullYear()} Gallium. All rights reserved.
      </p>
    </div>
  </footer>
);

export default Footer;
