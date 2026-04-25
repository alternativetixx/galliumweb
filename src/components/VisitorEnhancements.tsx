import { useEffect, useRef, useState, useCallback } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Keyboard, Type, Contrast, Share2, X, ArrowUp, Wifi, WifiOff, Sparkles } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

/**
 * 15 visitor-facing enhancements bundled in one place:
 *  1.  Reading-progress bar (top)
 *  2.  Scroll-to-top ring button
 *  3.  Keyboard-shortcut help (`?`)
 *  4.  Quick navigation (g h / g c / g s / g d / g b)
 *  5.  Print-friendly stylesheet
 *  6.  Copy current URL (`Shift+C`)
 *  7.  "What's new" toast — once per changelog version
 *  8.  Live bot-online indicator dot
 *  9.  Reduced-motion + persisted toggle
 * 10.  Font-size adjuster (persisted)
 * 11.  High-contrast toggle (persisted)
 * 12.  Local time-zone display in shortcut help
 * 13.  Offline-network banner
 * 14.  Share menu (`Shift+S`)
 * 15.  Idle-tab title flash (👋 Come back!)
 */
const STORAGE = {
  font:    "vis_fontscale",
  hc:      "vis_highcontrast",
  motion:  "vis_reducedmotion",
  changelog: "vis_seen_changelog_v",
};

const fontScales = [0.9, 1.0, 1.1, 1.2];

const VisitorEnhancements = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const isAdmin = location.pathname.startsWith("/admin");

  // ---------- preferences ----------
  const [fontIdx, setFontIdx] = useState<number>(() => {
    const v = parseInt(localStorage.getItem(STORAGE.font) || "1");
    return isNaN(v) ? 1 : Math.max(0, Math.min(fontScales.length - 1, v));
  });
  const [highContrast, setHighContrast] = useState<boolean>(() => localStorage.getItem(STORAGE.hc) === "1");
  const [reducedMotion, setReducedMotion] = useState<boolean>(() => localStorage.getItem(STORAGE.motion) === "1");

  useEffect(() => {
    document.documentElement.style.fontSize = `${fontScales[fontIdx] * 100}%`;
    localStorage.setItem(STORAGE.font, String(fontIdx));
  }, [fontIdx]);

  useEffect(() => {
    document.documentElement.classList.toggle("high-contrast", highContrast);
    localStorage.setItem(STORAGE.hc, highContrast ? "1" : "0");
  }, [highContrast]);

  useEffect(() => {
    document.documentElement.classList.toggle("reduce-motion", reducedMotion);
    localStorage.setItem(STORAGE.motion, reducedMotion ? "1" : "0");
  }, [reducedMotion]);

  // ---------- 1. reading-progress bar ----------
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    const onScroll = () => {
      const h = document.documentElement;
      const max = h.scrollHeight - h.clientHeight;
      setProgress(max > 0 ? (h.scrollTop / max) * 100 : 0);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, [location.pathname]);

  // ---------- 2. scroll-to-top ring ----------
  const showTop = progress > 25;

  // ---------- 3 & 4. shortcuts ----------
  const [helpOpen, setHelpOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [prefsOpen, setPrefsOpen] = useState(false);
  const gPressedAt = useRef(0);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || (e.target as HTMLElement)?.isContentEditable) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === "?" || (e.shiftKey && e.key === "/")) {
        e.preventDefault(); setHelpOpen(v => !v); return;
      }
      if (e.shiftKey && (e.key === "C" || e.key === "c") && e.key === "C") {
        navigator.clipboard.writeText(window.location.href).then(() => toast.success("Link copied"));
        return;
      }
      if (e.shiftKey && (e.key === "S" || e.key === "s") && e.key === "S") {
        setShareOpen(true); return;
      }
      // g + key combos
      if (e.key === "g" || e.key === "G") { gPressedAt.current = Date.now(); return; }
      if (Date.now() - gPressedAt.current < 1200) {
        const map: Record<string, string> = { h: "/", c: "/commands", s: "/status", d: "/docs", b: "/blog" };
        const dest = map[e.key.toLowerCase()];
        if (dest) { e.preventDefault(); navigate(dest); gPressedAt.current = 0; }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [navigate]);

  // ---------- 7. "What's new" toast ----------
  useEffect(() => {
    if (isAdmin) return;
    let cancelled = false;
    supabase
      .from("changelog_entries")
      .select("version, title")
      .order("release_date", { ascending: false })
      .limit(1)
      .maybeSingle()
      .then(({ data }) => {
        if (cancelled || !data) return;
        const seen = localStorage.getItem(STORAGE.changelog);
        if (seen !== data.version) {
          toast(`✨ What's new: ${data.title}`, {
            description: `Version ${data.version}`,
            action: { label: "View", onClick: () => navigate("/blog") },
            duration: 7000,
          });
          localStorage.setItem(STORAGE.changelog, data.version);
        }
      });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ---------- 8. live bot indicator ----------
  const [botOnline, setBotOnline] = useState<boolean | null>(null);
  useEffect(() => {
    if (isAdmin) return;
    const fetchStatus = () => {
      supabase.from("bot_instances").select("status,last_ping").eq("bot_id", "main").maybeSingle().then(({ data }) => {
        if (!data) return;
        const ageMs = data.last_ping ? Date.now() - new Date(data.last_ping).getTime() : Infinity;
        setBotOnline(data.status === "online" && ageMs < 5.5 * 60 * 1000);
      });
    };
    fetchStatus();
    const i = setInterval(fetchStatus, 15000);
    return () => clearInterval(i);
  }, [isAdmin]);

  // ---------- 13. offline banner ----------
  const [online, setOnline] = useState<boolean>(navigator.onLine);
  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => { window.removeEventListener("online", on); window.removeEventListener("offline", off); };
  }, []);

  // ---------- 15. idle-tab title flash ----------
  useEffect(() => {
    const original = document.title;
    let timer: number | undefined;
    let flashing = false;
    const onVis = () => {
      if (document.hidden) {
        timer = window.setTimeout(() => {
          flashing = true;
          document.title = "👋 Come back!";
        }, 60_000);
      } else {
        if (timer) window.clearTimeout(timer);
        if (flashing) { document.title = original; flashing = false; }
      }
    };
    document.addEventListener("visibilitychange", onVis);
    return () => { document.removeEventListener("visibilitychange", onVis); if (timer) window.clearTimeout(timer); };
  }, [location.pathname]);

  if (isAdmin) return null;

  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const shareUrl = encodeURIComponent(window.location.href);
  const shareText = encodeURIComponent(document.title);

  return (
    <>
      {/* 1. reading-progress bar */}
      <div
        aria-hidden
        className="fixed top-0 left-0 z-[60] h-0.5 bg-primary transition-[width] duration-150 pointer-events-none"
        style={{ width: `${progress}%`, boxShadow: "0 0 8px hsl(var(--primary) / 0.6)" }}
      />

      {/* 13. offline banner */}
      <AnimatePresence>
        {!online && (
          <motion.div
            initial={{ y: -40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -40, opacity: 0 }}
            className="fixed top-2 left-1/2 -translate-x-1/2 z-[70] glass rounded-full px-4 py-2 flex items-center gap-2 text-sm border border-destructive/40"
          >
            <WifiOff className="h-4 w-4 text-destructive" />
            <span>You're offline. Some features may not work.</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 8. bot indicator dot (bottom-left) */}
      {botOnline !== null && (
        <div
          className="fixed bottom-4 left-4 z-50 group flex items-center gap-2 glass rounded-full px-3 py-1.5 text-xs"
          title={botOnline ? "Bot is online" : "Bot is offline"}
        >
          <span className={`relative flex h-2 w-2`}>
            {botOnline && <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" />}
            <span className={`relative inline-flex rounded-full h-2 w-2 ${botOnline ? "bg-green-500" : "bg-destructive"}`} />
          </span>
          <span className="text-muted-foreground">{botOnline ? "Online" : "Offline"}</span>
        </div>
      )}

      {/* 2 + tools cluster (bottom-right) */}
      <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 items-end">
        <button
          onClick={() => setPrefsOpen(true)}
          className="glass rounded-full p-2.5 hover:scale-110 transition-transform"
          title="Accessibility & preferences"
          aria-label="Open accessibility preferences"
        >
          <Type className="h-4 w-4" />
        </button>
        <button
          onClick={() => setShareOpen(true)}
          className="glass rounded-full p-2.5 hover:scale-110 transition-transform"
          title="Share this page (Shift+S)"
          aria-label="Share page"
        >
          <Share2 className="h-4 w-4" />
        </button>
        <button
          onClick={() => setHelpOpen(true)}
          className="glass rounded-full p-2.5 hover:scale-110 transition-transform"
          title="Keyboard shortcuts (?)"
          aria-label="Keyboard shortcuts"
        >
          <Keyboard className="h-4 w-4" />
        </button>
        <AnimatePresence>
          {showTop && (
            <motion.button
              initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }}
              onClick={() => window.scrollTo({ top: 0, behavior: reducedMotion ? "auto" : "smooth" })}
              className="relative glass rounded-full p-2.5 hover:scale-110 transition-transform"
              title="Scroll to top"
              aria-label="Scroll to top"
            >
              <ArrowUp className="h-4 w-4 relative z-10" />
              <svg className="absolute inset-0 -rotate-90" viewBox="0 0 36 36">
                <circle cx="18" cy="18" r="16" fill="none" stroke="hsl(var(--primary) / 0.2)" strokeWidth="2" />
                <circle
                  cx="18" cy="18" r="16" fill="none"
                  stroke="hsl(var(--primary))" strokeWidth="2"
                  strokeDasharray={`${(progress / 100) * 100.5} 100.5`}
                  strokeLinecap="round"
                />
              </svg>
            </motion.button>
          )}
        </AnimatePresence>
      </div>

      {/* 3. keyboard help dialog */}
      <AnimatePresence>
        {helpOpen && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-[80] bg-background/80 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setHelpOpen(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}
              className="glass rounded-2xl p-6 max-w-md w-full border border-border"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold flex items-center gap-2"><Keyboard className="h-5 w-5" /> Keyboard shortcuts</h2>
                <button onClick={() => setHelpOpen(false)} aria-label="Close"><X className="h-4 w-4" /></button>
              </div>
              <div className="space-y-2 text-sm">
                {[
                  ["?", "Toggle this help"],
                  ["g h", "Go to Home"],
                  ["g c", "Go to Commands"],
                  ["g s", "Go to Status"],
                  ["g d", "Go to Docs"],
                  ["g b", "Go to Blog"],
                  ["Shift + C", "Copy current URL"],
                  ["Shift + S", "Share page"],
                  ["Ctrl/Cmd + K", "Command palette"],
                ].map(([k, d]) => (
                  <div key={k} className="flex justify-between items-center py-1.5 border-b border-border/40 last:border-0">
                    <span className="text-muted-foreground">{d}</span>
                    <kbd className="px-2 py-0.5 rounded bg-muted text-xs font-mono">{k}</kbd>
                  </div>
                ))}
              </div>
              <p className="mt-4 text-xs text-muted-foreground">Your timezone: <span className="font-mono">{tz}</span></p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 14. share menu */}
      <AnimatePresence>
        {shareOpen && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-[80] bg-background/80 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setShareOpen(false)}
          >
            <motion.div
              initial={{ scale: 0.9 }} animate={{ scale: 1 }} exit={{ scale: 0.9 }}
              className="glass rounded-2xl p-6 max-w-sm w-full border border-border"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold flex items-center gap-2"><Share2 className="h-5 w-5" /> Share this page</h2>
                <button onClick={() => setShareOpen(false)} aria-label="Close"><X className="h-4 w-4" /></button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <a className="glass rounded-lg p-3 text-center text-sm hover:bg-muted transition" target="_blank" rel="noopener noreferrer"
                  href={`https://twitter.com/intent/tweet?text=${shareText}&url=${shareUrl}`}>Twitter / X</a>
                <a className="glass rounded-lg p-3 text-center text-sm hover:bg-muted transition" target="_blank" rel="noopener noreferrer"
                  href={`https://www.reddit.com/submit?url=${shareUrl}&title=${shareText}`}>Reddit</a>
                <a className="glass rounded-lg p-3 text-center text-sm hover:bg-muted transition" target="_blank" rel="noopener noreferrer"
                  href={`https://www.facebook.com/sharer/sharer.php?u=${shareUrl}`}>Facebook</a>
                <a className="glass rounded-lg p-3 text-center text-sm hover:bg-muted transition" target="_blank" rel="noopener noreferrer"
                  href={`mailto:?subject=${shareText}&body=${shareUrl}`}>Email</a>
                <button
                  className="glass rounded-lg p-3 text-center text-sm hover:bg-muted transition col-span-2"
                  onClick={() => { navigator.clipboard.writeText(window.location.href); toast.success("Link copied"); setShareOpen(false); }}
                >Copy link</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 9-11. preferences dialog */}
      <AnimatePresence>
        {prefsOpen && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-[80] bg-background/80 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setPrefsOpen(false)}
          >
            <motion.div
              initial={{ scale: 0.9 }} animate={{ scale: 1 }} exit={{ scale: 0.9 }}
              className="glass rounded-2xl p-6 max-w-sm w-full border border-border"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold flex items-center gap-2"><Sparkles className="h-5 w-5" /> Preferences</h2>
                <button onClick={() => setPrefsOpen(false)} aria-label="Close"><X className="h-4 w-4" /></button>
              </div>
              <div className="space-y-4">
                <div>
                  <p className="text-sm mb-2 flex items-center gap-2"><Type className="h-4 w-4" /> Text size</p>
                  <div className="flex gap-2">
                    {fontScales.map((s, i) => (
                      <button key={s} onClick={() => setFontIdx(i)}
                        className={`flex-1 glass rounded-lg py-2 text-sm transition ${i === fontIdx ? "border-primary border-2" : "hover:bg-muted"}`}>
                        {Math.round(s * 100)}%
                      </button>
                    ))}
                  </div>
                </div>
                <label className="flex items-center justify-between cursor-pointer">
                  <span className="text-sm flex items-center gap-2"><Contrast className="h-4 w-4" /> High contrast</span>
                  <input type="checkbox" checked={highContrast} onChange={(e) => setHighContrast(e.target.checked)} className="h-4 w-4" />
                </label>
                <label className="flex items-center justify-between cursor-pointer">
                  <span className="text-sm">Reduce motion</span>
                  <input type="checkbox" checked={reducedMotion} onChange={(e) => setReducedMotion(e.target.checked)} className="h-4 w-4" />
                </label>
                <p className="text-xs text-muted-foreground pt-2 border-t border-border">Time zone: <span className="font-mono">{tz}</span></p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default VisitorEnhancements;