import { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Menu, X, ExternalLink } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import BotStatusBadge from "@/components/BotStatusBadge";
import SoundToggle from "@/components/SoundToggle";

const defaultLinks = [
  { to: "/", label: "Home" },
  { to: "/commands", label: "Commands" },
  { to: "/docs", label: "Docs" },
  { to: "/blog", label: "Blog" },
  { to: "/status", label: "Status" },
  { to: "/about", label: "About" },
  { to: "/support", label: "Support" },
];

const Navbar = () => {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [cta, setCta] = useState<{ text: string; link: string }>({
    text: "Add to Discord",
    link: "https://discord.gg/gallium",
  });
  const location = useLocation();

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    supabase.from("site_settings").select("value").eq("key", "site_logo").maybeSingle().then(({ data }) => {
      if (data?.value && typeof data.value === "object" && "url" in data.value) {
        setLogoUrl((data.value as any).url);
      }
    });
  }, []);

  // Keep CTA in sync with the hero_content settings (single source of truth)
  useEffect(() => {
    const load = () => {
      supabase.from("site_settings").select("value").eq("key", "hero_content").maybeSingle().then(({ data }) => {
        const v: any = data?.value;
        if (v && typeof v === "object") {
          setCta({
            text: (v.ctaText && String(v.ctaText).trim()) || "Add to Discord",
            link: (v.ctaLink && String(v.ctaLink).trim()) || "https://discord.gg/gallium",
          });
        }
      });
    };
    load();
    const ch = supabase
      .channel("nav-hero-cta")
      .on("postgres_changes", { event: "*", schema: "public", table: "site_settings", filter: "key=eq.hero_content" }, load)
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, []);

  return (
    <motion.nav
      initial={{ y: -100 }}
      animate={{ y: 0 }}
      transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${
        scrolled
          ? "glass-strong border-b border-border/30 shadow-lg shadow-background/50"
          : "bg-transparent border-b border-transparent"
      }`}
    >
      <div className="container mx-auto px-4 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2.5 group">
          <motion.div
            className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary/20 to-secondary/20 border border-primary/40 flex items-center justify-center overflow-hidden"
            whileHover={{ rotate: 360, scale: 1.1 }}
            transition={{ duration: 0.5 }}
          >
            {logoUrl ? (
              <img src={logoUrl} alt="Gallium Logo" className="w-full h-full object-cover rounded-xl" />
            ) : (
              <span className="text-primary font-black text-sm">G</span>
            )}
          </motion.div>
          <span className="font-black text-lg text-foreground tracking-tight">
            Gallium
          </span>
        </Link>

        <div className="hidden md:flex items-center gap-1">
          {defaultLinks.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className={`relative px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 hover:bg-muted/40 ${
                location.pathname === link.to
                  ? "text-primary text-glow"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {link.label}
              {location.pathname === link.to && (
                <motion.div
                  layoutId="nav-active"
                  className="absolute bottom-0 left-2 right-2 h-0.5 bg-gradient-to-r from-primary to-secondary rounded-full"
                  transition={{ type: "spring", stiffness: 300, damping: 30 }}
                />
              )}
            </Link>
          ))}
        </div>

        <div className="hidden md:flex items-center gap-3">
          <SoundToggle />
          <BotStatusBadge size="sm" />
          <motion.a
            href={cta.link}
            target="_blank"
            rel="noopener noreferrer"
            className="px-5 py-2 rounded-xl text-sm font-semibold bg-primary text-primary-foreground hover:bg-primary/90 transition-all flex items-center gap-1.5"
            whileHover={{ scale: 1.05, boxShadow: "0 0 20px hsl(187 100% 50% / 0.3)" }}
            whileTap={{ scale: 0.95 }}
          >
            {cta.text} <ExternalLink size={12} />
          </motion.a>
        </div>

        <button
          onClick={() => setOpen(!open)}
          className="md:hidden text-foreground"
          aria-label={open ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={open}
        >
          <AnimatePresence mode="wait">
            {open ? (
              <motion.div key="close" initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: 90, opacity: 0 }}>
                <X size={24} />
              </motion.div>
            ) : (
              <motion.div key="menu" initial={{ rotate: 90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: -90, opacity: 0 }}>
                <Menu size={24} />
              </motion.div>
            )}
          </AnimatePresence>
        </button>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="md:hidden glass-strong border-t border-border/30"
          >
            <div className="container mx-auto px-4 py-4 flex flex-col gap-2">
              {defaultLinks.map((link, i) => (
                <motion.div
                  key={link.to}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.05 }}
                >
                  <Link
                    to={link.to}
                    onClick={() => setOpen(false)}
                    className={`block px-4 py-3 rounded-xl text-sm font-medium ${
                      location.pathname === link.to
                        ? "text-primary bg-primary/10"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {link.label}
                  </Link>
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.nav>
  );
};

export default Navbar;
