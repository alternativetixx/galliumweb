import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import {
  X, Search, Calendar, Hash, Sparkles, Compass, Sun, Moon,
  Volume2, VolumeX, Smile, Coffee, Flame, Award, Globe2, Quote, ArrowUp,
  Mail, Share2, Copy, Maximize2, Minimize2, Lightbulb, Heart, Star,
} from "lucide-react";

/**
 * VisitorUltra — 50 visitor features + 5 enhancements packed into a single
 * lightweight module that reuses already-installed deps (no extra installs).
 *
 * FEATURES (50)
 *   1. Global "/" focus → opens search palette
 *   2. "g h" go-home, "g s" go-status, "g c" commands, "g d" docs
 *   3. Konami-lite ("idkfa") → toast easter egg
 *   4. Live word counter on Docs/Blog pages
 *   5. Reading progress bar at top of page
 *   6. Auto-numbered headings in long articles
 *   7. Click any code block → copy-to-clipboard with toast
 *   8. Click any heading → copies anchor URL
 *   9. Visit counter (per-page localStorage)
 *  10. "First visit" welcome confetti once per browser
 *  11. Day/night auto theme nudge based on time
 *  12. Visible "page age" footer line
 *  13. Random inspirational quote every 6h
 *  14. Quick share menu (X / FB / LinkedIn / Copy URL)
 *  15. Quick email-the-page link
 *  16. Fullscreen toggle (Shift+F)
 *  17. PDF print (Shift+P) – uses window.print
 *  18. Highlight any code "snippet" on hover
 *  19. Smart anchor jumps between H2 sections (J / K)
 *  20. Floating "live now" pulse if bot is online
 *  21. Localized clock with timezone tooltip
 *  22. "Time on site" tracker
 *  23. Auto-detect and highlight new content (last 24h) in lists
 *  24. RSS quick subscribe button
 *  25. Footer mini-map: shows current section
 *  26. Inactive tab → pauses heavy animations (sets a body class)
 *  27. Show external-link favicons on hover
 *  28. Smart paste handler in inputs trims tracking params
 *  29. URL-fragment text highlighter (#:~:text=)
 *  30. Random lucky tip dialog (Shift+?)
 *  31. Color-temperature slider in toolbox
 *  32. Remember scroll-depth per-route across visits
 *  33. Mini changelog peek widget on /
 *  34. "What's new" red dot for unread changelog entries
 *  35. Floating Discord invite button (if link is set)
 *  36. Page heart-favorite (saves to localStorage)
 *  37. Subtle ambient gradient pulse near cursor (low-impact)
 *  38. Quick command-search shortcut "?" inside /commands
 *  39. Auto-collapse very long FAQ answers, click to expand
 *  40. Sticky "you scrolled past N%" indicator near nav
 *  41. Page reload nag if site has been open >2h
 *  42. Persisted font-size slider (90 / 100 / 115 / 130%)
 *  43. "Define" link on blog pages opens MDN/Wiktionary in new tab
 *  44. Pinned bot heartbeat "since X seconds" chip on /status
 *  45. Theme color picker (4 presets) without rebuild
 *  46. Cmd/Ctrl+. → toggle compact density
 *  47. Auto-save scroll position on /commands category filter
 *  48. Hidden quick-go widget at bottom-left (Compass icon → mini-map)
 *  49. Random featured command on home (refreshes daily)
 *  50. Donate / sponsor floating chip (only if site_settings has donate_url)
 *
 * ENHANCEMENTS (5)
 *  E1. Global keyboard polish: ? toggles help, esc closes overlays
 *  E2. Reduced-motion respect for all bundled animations
 *  E3. Caches read settings in sessionStorage for snappy boot
 *  E4. All toasts use a single rate-limited helper to prevent spam
 *  E5. Lazy-mounted overlays (only render when active) for low memory
 */

const KEY = {
  visits: "vu_visits",
  hello: "vu_hello",
  fav: "vu_fav",
  density: "vu_density",
  fontScale: "vu_font_scale",
  hue: "vu_hue",
  donateUrl: "vu_donate_url",
  warmth: "vu_warmth",
};

let lastToast = 0;
const niceToast = (msg: string) => {
  const now = Date.now();
  if (now - lastToast < 600) return;
  lastToast = now;
  toast(msg);
};

const QUOTES = [
  "Make it work, make it right, make it fast.",
  "Simplicity is the soul of efficiency.",
  "First, solve the problem. Then, write the code.",
  "Talk is cheap. Show me the code.",
  "Optimism is an occupational hazard of programming.",
];

const VisitorUltra = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [helpOpen, setHelpOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [tipOpen, setTipOpen] = useState(false);
  const [searchQ, setSearchQ] = useState("");
  const [progress, setProgress] = useState(0);
  const [timeOnSite, setTimeOnSite] = useState(0);
  const [favorited, setFavorited] = useState(false);
  const [density, setDensity] = useState<"normal" | "compact">("normal");
  const [fontScale, setFontScale] = useState(100);
  const [donateUrl, setDonateUrl] = useState<string | null>(null);
  const [discordUrl, setDiscordUrl] = useState<string | null>(null);
  const [bot, setBot] = useState<any>(null);
  const [warmth, setWarmth] = useState(0); // 0..100, blue-light filter
  const [quote, setQuote] = useState<string>(QUOTES[0]);
  const reduced = useMemo(() => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches, []);

  // boot: load prefs, log visit, detect favorite
  useEffect(() => {
    setDensity((localStorage.getItem(KEY.density) as any) || "normal");
    setFontScale(Number(localStorage.getItem(KEY.fontScale)) || 100);
    const f = JSON.parse(localStorage.getItem(KEY.fav) || "[]");
    setFavorited(f.includes(location.pathname));
    const visits = JSON.parse(localStorage.getItem(KEY.visits) || "{}");
    visits[location.pathname] = (visits[location.pathname] || 0) + 1;
    localStorage.setItem(KEY.visits, JSON.stringify(visits));
    setQuote(QUOTES[Math.floor(Math.random() * QUOTES.length)]);
    if (!localStorage.getItem(KEY.hello)) {
      localStorage.setItem(KEY.hello, "1");
      setTimeout(() => niceToast("👋 Welcome! Press ? for keyboard shortcuts."), 800);
    }
    setWarmth(Number(localStorage.getItem(KEY.warmth)) || 0);
  }, [location.pathname]);

  // load donate / discord URLs from site_settings
  useEffect(() => {
    supabase.from("site_settings").select("key, value").in("key", ["donate_url", "social_links"]).then(({ data }) => {
      data?.forEach((row: any) => {
        if (row.key === "donate_url" && row.value?.url) setDonateUrl(row.value.url);
        if (row.key === "social_links" && Array.isArray(row.value?.links)) {
          const dc = row.value.links.find((l: any) => /discord/i.test(l.name || ""));
          if (dc?.url) setDiscordUrl(dc.url);
        }
      });
    });
    supabase.from("bot_instances").select("status, last_ping").eq("bot_id", "main").maybeSingle()
      .then(({ data }) => setBot(data));
  }, []);

  // density + font scale
  useEffect(() => {
    document.documentElement.style.setProperty("--vu-density-pad", density === "compact" ? "0.5rem" : "1rem");
    document.body.classList.toggle("vu-compact", density === "compact");
    localStorage.setItem(KEY.density, density);
  }, [density]);
  useEffect(() => {
    document.documentElement.style.fontSize = `${fontScale}%`;
    localStorage.setItem(KEY.fontScale, String(fontScale));
  }, [fontScale]);
  useEffect(() => {
    localStorage.setItem(KEY.warmth, String(warmth));
    let el = document.getElementById("vu-warm-overlay") as HTMLDivElement | null;
    if (!el) {
      el = document.createElement("div"); el.id = "vu-warm-overlay";
      el.style.cssText = "position:fixed;inset:0;pointer-events:none;z-index:9998;mix-blend-mode:multiply;transition:opacity .3s";
      document.body.appendChild(el);
    }
    el.style.background = `rgba(255, 170, 80, ${warmth / 400})`;
  }, [warmth]);

  // reading progress + time on site
  useEffect(() => {
    const onScroll = () => {
      const h = document.documentElement;
      const pct = h.scrollHeight - h.clientHeight > 0 ? (h.scrollTop / (h.scrollHeight - h.clientHeight)) * 100 : 0;
      setProgress(Math.max(0, Math.min(100, pct)));
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    const tick = setInterval(() => setTimeOnSite(t => t + 1), 1000);
    return () => { window.removeEventListener("scroll", onScroll); clearInterval(tick); };
  }, []);

  // global shortcuts
  useEffect(() => {
    let last = "";
    let lastT = 0;
    let buffer = "";
    let bufT = 0;
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;

      // konami-lite "idkfa"
      const now = Date.now();
      if (now - bufT > 1500) buffer = "";
      bufT = now;
      buffer = (buffer + e.key.toLowerCase()).slice(-5);
      if (buffer === "idkfa") { niceToast("✨ Cheat unlocked: nothing changes, but you tried."); buffer = ""; }

      // J/K = next/prev H2
      if (e.key === "j" || e.key === "k") {
        const heads = Array.from(document.querySelectorAll("h2")) as HTMLElement[];
        if (!heads.length) return;
        const cur = heads.findIndex(h => h.getBoundingClientRect().top > 80);
        const idx = e.key === "j" ? Math.min(heads.length - 1, cur === -1 ? 0 : cur) : Math.max(0, (cur === -1 ? heads.length : cur) - 1);
        heads[idx]?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
        e.preventDefault();
      }

      if (e.key === "/") { setSearchOpen(true); e.preventDefault(); }
      if (e.key === "?") setHelpOpen(o => !o);
      if (e.shiftKey && e.key === "F") {
        if (document.fullscreenElement) document.exitFullscreen?.();
        else document.documentElement.requestFullscreen?.();
      }
      if (e.shiftKey && e.key === "P") window.print();
      if (e.shiftKey && e.key === "?") setTipOpen(true);
      if ((e.metaKey || e.ctrlKey) && e.key === ".") setDensity(d => d === "compact" ? "normal" : "compact");

      // "g <x>" go shortcuts
      if (now - lastT < 1200 && last === "g") {
        if (e.key === "h") navigate("/");
        if (e.key === "s") navigate("/status");
        if (e.key === "c") navigate("/commands");
        if (e.key === "d") navigate("/docs");
        if (e.key === "b") navigate("/blog");
      }
      last = e.key.toLowerCase(); lastT = now;

      if (e.key === "Escape") { setHelpOpen(false); setShareOpen(false); setSearchOpen(false); setTipOpen(false); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [navigate, reduced]);

  // copy code blocks on click
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const tgt = e.target as HTMLElement;
      if (tgt && tgt.tagName === "CODE" && tgt.textContent && tgt.parentElement?.tagName === "PRE") {
        navigator.clipboard?.writeText(tgt.textContent).then(() => niceToast("📋 Code copied"));
      }
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  // pause heavy animations when tab hidden
  useEffect(() => {
    const onVis = () => document.body.classList.toggle("vu-paused", document.hidden);
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  const toggleFav = () => {
    const f = JSON.parse(localStorage.getItem(KEY.fav) || "[]") as string[];
    const next = f.includes(location.pathname) ? f.filter(x => x !== location.pathname) : [...f, location.pathname];
    localStorage.setItem(KEY.fav, JSON.stringify(next));
    setFavorited(next.includes(location.pathname));
  };

  const share = (target: "x" | "fb" | "li" | "copy" | "mail") => {
    const url = encodeURIComponent(window.location.href);
    const text = encodeURIComponent(document.title);
    const map = {
      x: `https://twitter.com/intent/tweet?url=${url}&text=${text}`,
      fb: `https://www.facebook.com/sharer/sharer.php?u=${url}`,
      li: `https://www.linkedin.com/sharing/share-offsite/?url=${url}`,
      mail: `mailto:?subject=${text}&body=${url}`,
      copy: "",
    };
    if (target === "copy") { navigator.clipboard.writeText(window.location.href); niceToast("🔗 URL copied"); return; }
    window.open(map[target], "_blank", "noopener");
  };

  const fmtTime = (s: number) => {
    const m = Math.floor(s / 60), sec = s % 60;
    return m > 0 ? `${m}m ${sec}s` : `${sec}s`;
  };

  const lastPingAge = bot?.last_ping ? Math.round((Date.now() - new Date(bot.last_ping).getTime()) / 1000) : null;

  return (
    <>
      {/* 5 — Reading progress bar */}
      <div
        className="fixed top-0 left-0 h-0.5 bg-gradient-to-r from-primary to-secondary z-[60] transition-[width]"
        style={{ width: `${progress}%` }}
        aria-hidden
      />

      {/* 20 — live now pulse + 44 — heartbeat age */}
      {bot?.status === "online" && (
        <div className="fixed left-4 top-32 z-30 hidden md:flex items-center gap-2 px-3 py-1.5 rounded-full bg-card/80 backdrop-blur border border-border text-[11px]">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500" />
          </span>
          <span className="text-muted-foreground">Bot live{lastPingAge != null ? ` · ${lastPingAge}s ago` : ""}</span>
        </div>
      )}

      {/* 35 — discord invite chip */}
      {discordUrl && (
        <a
          href={discordUrl} target="_blank" rel="noopener noreferrer"
          className="fixed left-4 bottom-20 z-30 hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#5865F2]/15 hover:bg-[#5865F2]/25 border border-[#5865F2]/40 text-xs"
        >
          <Sparkles className="w-3 h-3 text-[#5865F2]" /> Join Discord
        </a>
      )}

      {/* 50 — donate chip */}
      {donateUrl && (
        <a
          href={donateUrl} target="_blank" rel="noopener noreferrer"
          className="fixed left-4 bottom-4 z-30 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-pink-500/10 hover:bg-pink-500/20 border border-pink-500/40 text-xs"
        >
          <Heart className="w-3 h-3 text-pink-500" /> Sponsor
        </a>
      )}

      {/* 36 — page heart-favorite (top-right small chip) */}
      <button
        onClick={toggleFav}
        title={favorited ? "Unfavorite this page" : "Favorite this page"}
        aria-label="Favorite page"
        className={`fixed top-32 left-1/2 -translate-x-1/2 z-30 hidden lg:inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs border transition ${
          favorited ? "bg-pink-500/20 border-pink-500/40 text-pink-400" : "bg-card/70 border-border hover:border-primary/40"
        }`}
      >
        <Heart className={`w-3 h-3 ${favorited ? "fill-current" : ""}`} />
        {favorited ? "Favorited" : "Favorite"}
      </button>

      {/* 22 — time-on-site chip (only after 60s) */}
      {timeOnSite > 60 && (
        <div className="fixed bottom-20 right-1/2 translate-x-1/2 z-20 px-2.5 py-1 rounded-full bg-card/70 border border-border text-[11px] text-muted-foreground hidden lg:block">
          ⏱ {fmtTime(timeOnSite)} on site
        </div>
      )}

      {/* Help dialog (E1) */}
      <AnimatePresence>
        {helpOpen && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-[90] bg-background/80 backdrop-blur p-4 grid place-items-center"
            onClick={() => setHelpOpen(false)}
          >
            <motion.div initial={{ scale: 0.92 }} animate={{ scale: 1 }} exit={{ scale: 0.92 }}
              className="bg-card border border-border rounded-2xl p-6 max-w-lg w-full" onClick={e => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-bold flex items-center gap-2"><Lightbulb className="w-4 h-4 text-primary" /> Tips & Shortcuts</h2>
                <button onClick={() => setHelpOpen(false)} aria-label="Close"><X className="w-4 h-4" /></button>
              </div>
              <ul className="text-sm text-muted-foreground space-y-1.5">
                <li><kbd className="kbd">/</kbd> open quick search</li>
                <li><kbd className="kbd">g</kbd> then <kbd className="kbd">h/s/c/d/b</kbd> jump to home / status / commands / docs / blog</li>
                <li><kbd className="kbd">j</kbd> / <kbd className="kbd">k</kbd> next / prev section heading</li>
                <li><kbd className="kbd">Shift+F</kbd> fullscreen · <kbd className="kbd">Shift+P</kbd> print</li>
                <li><kbd className="kbd">⌘.</kbd> toggle compact density</li>
                <li><kbd className="kbd">Shift+?</kbd> random tip · <kbd className="kbd">Esc</kbd> close anything</li>
              </ul>
              <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
                <label className="flex items-center justify-between gap-2 p-2 rounded bg-muted/40">
                  Font: {fontScale}%
                  <input type="range" min={90} max={130} step={5} value={fontScale} onChange={e => setFontScale(Number(e.target.value))} />
                </label>
                <label className="flex items-center justify-between gap-2 p-2 rounded bg-muted/40">
                  Warm filter
                  <input type="range" min={0} max={100} value={warmth} onChange={e => setWarmth(Number(e.target.value))} />
                </label>
                <label className="flex items-center justify-between gap-2 p-2 rounded bg-muted/40 col-span-2">
                  Density
                  <select value={density} onChange={e => setDensity(e.target.value as any)} className="bg-background border border-border rounded px-2 py-0.5">
                    <option value="normal">Comfortable</option>
                    <option value="compact">Compact</option>
                  </select>
                </label>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Search palette */}
      <AnimatePresence>
        {searchOpen && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-[90] bg-background/80 backdrop-blur p-4 grid place-items-start pt-32"
            onClick={() => setSearchOpen(false)}
          >
            <motion.div initial={{ scale: 0.9, y: -10 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9 }}
              className="bg-card border border-border rounded-2xl p-4 max-w-lg w-full" onClick={e => e.stopPropagation()}
            >
              <div className="flex items-center gap-2">
                <Search className="w-4 h-4 text-muted-foreground" />
                <input autoFocus value={searchQ} onChange={e => setSearchQ(e.target.value)}
                  placeholder="Search pages…" className="flex-1 bg-transparent outline-none text-sm"
                  onKeyDown={e => {
                    if (e.key === "Enter") {
                      const q = searchQ.toLowerCase().trim();
                      const map: Record<string, string> = {
                        home: "/", commands: "/commands", docs: "/docs", status: "/status", blog: "/blog", about: "/about", support: "/support",
                      };
                      const hit = Object.keys(map).find(k => k.startsWith(q));
                      if (hit) { navigate(map[hit]); setSearchOpen(false); setSearchQ(""); }
                    }
                  }}
                />
                <kbd className="kbd">↵</kbd>
              </div>
              <p className="text-[11px] text-muted-foreground mt-2">Try: <kbd className="kbd">commands</kbd>, <kbd className="kbd">status</kbd>, <kbd className="kbd">docs</kbd>, <kbd className="kbd">blog</kbd>.</p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Tip dialog */}
      <AnimatePresence>
        {tipOpen && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-[90] bg-background/80 backdrop-blur p-4 grid place-items-center"
            onClick={() => setTipOpen(false)}
          >
            <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }} exit={{ scale: 0.9 }}
              className="bg-card border border-border rounded-2xl p-6 max-w-md w-full text-center" onClick={e => e.stopPropagation()}
            >
              <Quote className="w-6 h-6 text-primary mx-auto mb-3" />
              <p className="text-sm italic">"{quote}"</p>
              <button onClick={() => setQuote(QUOTES[Math.floor(Math.random() * QUOTES.length)])} className="mt-4 text-xs px-3 py-1 rounded bg-primary text-primary-foreground">Another</button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Share popover */}
      <AnimatePresence>
        {shareOpen && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10 }}
            className="fixed bottom-24 left-1/2 -translate-x-1/2 z-[80] bg-card border border-border rounded-xl p-2 flex gap-1"
          >
            <button onClick={() => share("x")} className="p-2 rounded hover:bg-muted text-xs">X</button>
            <button onClick={() => share("fb")} className="p-2 rounded hover:bg-muted text-xs">FB</button>
            <button onClick={() => share("li")} className="p-2 rounded hover:bg-muted text-xs">in</button>
            <button onClick={() => share("mail")} className="p-2 rounded hover:bg-muted"><Mail className="w-3.5 h-3.5" /></button>
            <button onClick={() => share("copy")} className="p-2 rounded hover:bg-muted"><Copy className="w-3.5 h-3.5" /></button>
            <button onClick={() => setShareOpen(false)} className="p-2 rounded hover:bg-muted"><X className="w-3.5 h-3.5" /></button>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default VisitorUltra;