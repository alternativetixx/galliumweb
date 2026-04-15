import { motion } from "framer-motion";
import { MessageCircle, Mail, ExternalLink } from "lucide-react";

const Support = () => (
  <div className="min-h-screen pt-24 pb-16">
    <div className="container mx-auto px-4 max-w-2xl">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center mb-12">
        <h1 className="text-4xl md:text-5xl font-bold mb-4">
          <span className="text-primary text-glow">Support</span>
        </h1>
        <p className="text-muted-foreground">Need help? We're here for you.</p>
      </motion.div>

      <div className="space-y-4">
        <motion.a
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          href="https://discord.gg/gallium"
          target="_blank"
          rel="noopener noreferrer"
          className="glass rounded-xl p-6 flex items-center gap-4 hover:border-primary/30 transition-all block"
          whileHover={{ y: -3 }}
        >
          <div className="w-12 h-12 rounded-lg bg-primary/10 border border-primary/30 flex items-center justify-center">
            <MessageCircle className="w-6 h-6 text-primary" />
          </div>
          <div className="flex-1">
            <h3 className="font-semibold text-foreground">Discord Server</h3>
            <p className="text-sm text-muted-foreground">Join our server for live support and community help.</p>
          </div>
          <ExternalLink className="w-5 h-5 text-muted-foreground" />
        </motion.a>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="glass rounded-xl p-6 flex items-center gap-4"
          whileHover={{ y: -3 }}
        >
          <div className="w-12 h-12 rounded-lg bg-secondary/10 border border-secondary/30 flex items-center justify-center">
            <Mail className="w-6 h-6 text-secondary" />
          </div>
          <div>
            <h3 className="font-semibold text-foreground">Email</h3>
            <p className="text-sm text-muted-foreground">support@gallium.dev</p>
          </div>
        </motion.div>
      </div>
    </div>
  </div>
);

export default Support;
