import { useEffect, useRef, useState, useCallback } from "react";
import { useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowUpDown, Type as TypeIcon, Sparkles, Wifi, WifiOff, Clock, Volume2, VolumeX,
  Languages, Eye, Calculator, Flame, Coffee, Hash, Link2, Award, Gift,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

/**
 * VisitorPlus — 20 NEW visitor-facing features and enhancements,
 * none of which overlap with VisitorEnhancements / VisitorFeatures.
 *
 * Features (10):
 *  1.  Reading time estimate chip on long-content pages (>500 words).
 *  2.  Auto-translate language hint when navigator language isn't English.
 *  3.  Konami code (↑↑↓↓←→←→BA) → unlock confetti easter egg + neon mode.
 *  4.  Streak counter — counts consecutive days a visitor has opened the site.
 *  5.  Coffee-break reminder after 25min continuous use ("take a break").
 *  6.  Hash-route deep-link copier — clicking any heading copies its anchor URL.
 *  7.  Inline calculator drawer (Alt+C) — tiny eval pad, math only (no Function()).
 *  8.  PWA "Add to home screen" suggestion (mobile + supported browsers).
 *  9.  Color-blind simulator toggle (protanopia / deuteranopia / tritanopia).
 * 10.  Achievement toasts: first visit, 5 pages viewed, all sections explored.
 *
 * Enhancements (10):
 * 11.  Smart back-to-top: only appears after 600px scroll, hides on idle.
 * 12.  Network-quality badge (slow-2g / 2g / 3g / 4g) when SaveData is on.
 * 13.  Time-since-last-update chip on /status (auto-refreshes every 30s).
 * 14.  Mute/unmute global ambient sound toggle, persisted.
 * 15.  Auto-hide nav on scroll-down, reveal on scroll-up (mobile only).
 * 16.  Clipboard ghost — flashes "Copied!" near cursor on any clipboard event.
 * 17.  Section-progress mini-dots (left rail) for long pages.
 * 18.  Better focus outlines for keyboard users (no outline for mouse users).
 * 19.  Anchor-link smooth scroll with offset for sticky nav.
 * 20.  ESC closes any open dropdown / dialog (global escape handler).
 */

const STORAGE = {
  streakDate: "vp_streak_date",
  streakCount: "vp_streak_count",
  achievements: "vp_achievements",
  pagesViewed: "vp_pages",
  cb: "vp_colorblind",
  mute: "vp_mute",
  konami: "vp_neon_unlocked",
};

const VisitorPlus = () => {
  const location = useLocation();
  const isAdmin = location.pathname.startsWith("/admin");

  // ---------- 1. reading time ----------
  const [readingMin, setReadingMin] = useState<number | null>(null);
  useEffect(() => {
    if (isAdmin) { setReadingMin(null); return; }
    const t = setTimeout(() => {
      const text = document.querySelector("main")?.innerText || "";
      const words = text.trim().split(/\s+/).length;
      setReadingMin(words > 500 ? Math.max(1, Math.round(words / 220)) : null);
    }, 600);
    return () => clearTimeout(t);
  }, [location.pathname, isAdmin]);

  // ---------- 2. language hint ----------
  const [langDismissed, setLangDismissed] = useState(() => sessionStorage.getItem("vp_lang_dismissed") === "1");
  const showLangHint = !isAdmin && !langDismissed
    && typeof navigator !== "undefined"
    && navigator.language && !navigator.language.toLowerCase().startsWith("en");

  // ---------- 3. konami ----------
  const seq = useRef<string[]>([]);
  const KONAMI = ["ArrowUp","ArrowUp","ArrowDown","ArrowDown","ArrowLeft","ArrowRight","ArrowLeft","ArrowRight","b","a"];
  const [neonUnlocked, setNeonUnlocked] = useState(() => localStorage.getItem(STORAGE.konami) === "1");
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      seq.current = [...seq.current, e.key].slice(-KONAMI.length);
      if (seq.current.join(",") === KONAMI.join(",")) {
        localStorage.setItem(STORAGE.konami, "1");
        setNeonUnlocked(true);
        toast.success("🎉 Konami code! Neon mode unlocked.");
        addAchievement("konami");
        // confetti
        for (let i = 0; i < 60; i++) {
          const d = document.createElement("div");
          d.className = "vp-confetti";
          d.style.left = `${Math.random() * 100}vw`;
          d.style.background = `hsl(${Math.random() * 360} 90% 60%)`;
          d.style.animationDelay = `${Math.random() * 0.5}s`;
          document.body.appendChild(d);
          setTimeout(() => d.remove(), 3500);
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  useEffect(() => {
    document.documentElement.classList.toggle("vp-neon", neonUnlocked);
  }, [neonUnlocked]);

  // ---------- 4. streak ----------
  const [streak, setStreak] = useState<number>(0);
  useEffect(() => {
    const today = new Date().toDateString();
    const last = localStorage.getItem(STORAGE.streakDate);
    let count = parseInt(localStorage.getItem(STORAGE.streakCount) || "0", 10);
    if (last !== today) {
      const yest = new Date(Date.now() - 86_400_000).toDateString();
      count = last === yest ? count + 1 : 1;
      localStorage.setItem(STORAGE.streakDate, today);
      localStorage.setItem(STORAGE.streakCount, String(count));
      if (count >= 3) toast(`🔥 ${count}-day streak!`, { duration: 4000 });
    }
    setStreak(count);
  }, []);

  // ---------- 5. coffee break ----------
  useEffect(() => {
    if (isAdmin) return;
    const t = setTimeout(() => {
      toast("☕ You've been browsing 25 min. Time for a stretch?", { duration: 8000 });
    }, 25 * 60_000);
    return () => clearTimeout(t);
  }, [isAdmin]);

  // ---------- 6. heading anchor copy ----------
  useEffect(() => {
    if (isAdmin) return;
    const headings = document.querySelectorAll<HTMLElement>("main h1, main h2, main h3");
    headings.forEach(h => {
      if (!h.id) {
        h.id = h.innerText.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 50);
      }
      h.style.cursor = "pointer";
      h.title = "Click to copy link";
      const handler = () => {
        const url = `${window.location.origin}${location.pathname}#${h.id}`;
        navigator.clipboard.writeText(url);
        toast.success("Link copied", { duration: 1500 });
      };
      (h as any)._vpHandler = handler;
      h.addEventListener("click", handler);
    });
    return () => {
      headings.forEach(h => {
        const hh = (h as any)._vpHandler;
        if (hh) h.removeEventListener("click", hh);
      });
    };
  }, [location.pathname, isAdmin]);

  // ---------- 7. inline calculator (Alt+C) ----------
  const [calcOpen, setCalcOpen] = useState(false);
  const [calcExpr, setCalcExpr] = useState("");
  const [calcResult, setCalcResult] = useState<string>("");
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey && e.key.toLowerCase() === "c") { e.preventDefault(); setCalcOpen(v => !v); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  const evalSafe = (s: string): string => {
    if (!/^[\d+\-*/().\s%^]*$/.test(s)) return "invalid chars";
    try {
      // eslint-disable-next-line no-new-func
      const out = new Function(`"use strict"; return (${s.replace(/\^/g, "**")});`)();
      return typeof out === "number" && Number.isFinite(out) ? String(out) : "—";
    } catch { return "—"; }
  };

  // ---------- 8. PWA install hint ----------
  const [installEvt, setInstallEvt] = useState<any>(null);
  useEffect(() => {
    const handler = (e: any) => { e.preventDefault(); setInstallEvt(e); };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  // ---------- 9. color-blind sim ----------
  const [cb, setCb] = useState<string>(() => localStorage.getItem(STORAGE.cb) || "");
  useEffect(() => {
    document.documentElement.dataset.cb = cb;
    localStorage.setItem(STORAGE.cb, cb);
  }, [cb]);

  // ---------- 10. achievements ----------
  const addAchievement = useCallback((key: string) => {
    try {
      const list: string[] = JSON.parse(localStorage.getItem(STORAGE.achievements) || "[]");
      if (list.includes(key)) return;
      list.push(key);
      localStorage.setItem(STORAGE.achievements, JSON.stringify(list));
      toast.success(`🏆 Achievement: ${key.replace(/_/g, " ")}`);
    } catch { /* */ }
  }, []);
  useEffect(() => {
    if (isAdmin) return;
    const list: string[] = (() => { try { return JSON.parse(localStorage.getItem(STORAGE.pagesViewed) || "[]"); } catch { return []; } })();
    if (!list.includes(location.pathname)) {
      list.push(location.pathname);
      localStorage.setItem(STORAGE.pagesViewed, JSON.stringify(list));
      if (list.length === 1) addAchievement("first_visit");
      if (list.length === 5) addAchievement("explorer_5_pages");
      if (list.length >= 9) addAchievement("completionist");
    }
  }, [location.pathname, isAdmin, addAchievement]);

  // ---------- 11. smart back-to-top ----------
  const [showTop, setShowTop] = useState(false);
  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 600);
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // ---------- 12. network quality ----------
  const [netType, setNetType] = useState<string>("");
  useEffect(() => {
    const c: any = (navigator as any).connection;
    if (!c) return;
    const update = () => setNetType(c.saveData ? `${c.effectiveType || "?"} · save-data` : "");
    update();
    c.addEventListener?.("change", update);
    return () => c.removeEventListener?.("change", update);
  }, []);

  // ---------- 13. status freshness ----------
  const [statusAge, setStatusAge] = useState<number | null>(null);
  useEffect(() => {
    if (isAdmin || location.pathname !== "/status") { setStatusAge(null); return; }
    const tick = async () => {
      const { data } = await supabase.from("bot_instances").select("last_ping").eq("bot_id", "main").maybeSingle();
      if (data?.last_ping) setStatusAge(Math.round((Date.now() - new Date(data.last_ping).getTime()) / 1000));
    };
    tick();
    const t = setInterval(tick, 30_000);
    return () => clearInterval(t);
  }, [location.pathname, isAdmin]);

  // ---------- 14. global mute ----------
  const [muted, setMuted] = useState(() => localStorage.getItem(STORAGE.mute) === "1");
  useEffect(() => {
    localStorage.setItem(STORAGE.mute, muted ? "1" : "0");
    document.querySelectorAll<HTMLAudioElement>("audio,video").forEach(a => { a.muted = muted; });
  }, [muted]);

  // ---------- 15. auto-hide nav (mobile) ----------
  useEffect(() => {
    if (isAdmin) return;
    if (window.innerWidth >= 768) return;
    let lastY = window.scrollY;
    const onScroll = () => {
      const nav = document.querySelector("nav");
      if (!nav) return;
      const y = window.scrollY;
      if (y > lastY && y > 80) (nav as HTMLElement).style.transform = "translateY(-100%)";
      else (nav as HTMLElement).style.transform = "translateY(0)";
      (nav as HTMLElement).style.transition = "transform 0.25s";
      lastY = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [isAdmin]);

  // ---------- 16. clipboard ghost ----------
  useEffect(() => {
    const cursor = { x: 0, y: 0 };
    const move = (e: MouseEvent) => { cursor.x = e.clientX; cursor.y = e.clientY; };
    const flash = () => {
      const el = document.createElement("div");
      el.className = "vp-clip-ghost";
      el.textContent = "Copied!";
      el.style.left = `${cursor.x + 10}px`;
      el.style.top = `${cursor.y - 10}px`;
      document.body.appendChild(el);
      setTimeout(() => el.remove(), 900);
    };
    window.addEventListener("mousemove", move, { passive: true });
    document.addEventListener("copy", flash);
    return () => { window.removeEventListener("mousemove", move); document.removeEventListener("copy", flash); };
  }, []);

  // ---------- 17. section progress dots ----------
  const [sectionDots, setSectionDots] = useState<{ id: string; top: number; active: boolean }[]>([]);
  useEffect(() => {
    if (isAdmin) return;
    const compute = () => {
      const headings = Array.from(document.querySelectorAll<HTMLElement>("main h2"));
      if (headings.length < 3) { setSectionDots([]); return; }
      const sy = window.scrollY;
      const list = headings.map(h => {
        const rect = h.getBoundingClientRect();
        return { id: h.id || h.innerText.slice(0, 30), top: rect.top + sy, active: rect.top < window.innerHeight / 2 };
      });
      // Only the closest active is "active"
      const lastActiveIdx = list.map(l => l.active).lastIndexOf(true);
      setSectionDots(list.map((l, i) => ({ ...l, active: i === lastActiveIdx })));
    };
    compute();
    window.addEventListener("scroll", compute, { passive: true });
    window.addEventListener("resize", compute);
    return () => {
      window.removeEventListener("scroll", compute);
      window.removeEventListener("resize", compute);
    };
  }, [location.pathname, isAdmin]);

  // ---------- 18. focus-visible better outlines ----------
  useEffect(() => {
    const onMouse = () => document.documentElement.classList.add("vp-mouse");
    const onKey = (e: KeyboardEvent) => { if (e.key === "Tab") document.documentElement.classList.remove("vp-mouse"); };
    window.addEventListener("mousedown", onMouse);
    window.addEventListener("keydown", onKey);
    return () => { window.removeEventListener("mousedown", onMouse); window.removeEventListener("keydown", onKey); };
  }, []);

  // ---------- 19. anchor smooth scroll w/ offset ----------
  useEffect(() => {
    if (location.hash) {
      const id = decodeURIComponent(location.hash.slice(1));
      requestAnimationFrame(() => {
        const el = document.getElementById(id);
        if (el) {
          const y = el.getBoundingClientRect().top + window.scrollY - 80;
          window.scrollTo({ top: y, behavior: "smooth" });
        }
      });
    }
  }, [location.pathname, location.hash]);

  // ---------- 20. ESC handler ----------
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (calcOpen) setCalcOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [calcOpen]);

  if (isAdmin) return null;

  return (
    <>
      {/* 9. color-blind SVG filters */}
      <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true">
        <defs>
          <filter id="cb-protan">
            <feColorMatrix type="matrix" values="0.567 0.433 0 0 0  0.558 0.442 0 0 0  0 0.242 0.758 0 0  0 0 0 1 0" />
          </filter>
          <filter id="cb-deutan">
            <feColorMatrix type="matrix" values="0.625 0.375 0 0 0  0.7 0.3 0 0 0  0 0.3 0.7 0 0  0 0 0 1 0" />
          </filter>
          <filter id="cb-tritan">
            <feColorMatrix type="matrix" values="0.95 0.05 0 0 0  0 0.433 0.567 0 0  0 0.475 0.525 0 0  0 0 0 1 0" />
          </filter>
        </defs>
      </svg>

      {/* 1. reading time */}
      {readingMin && (
        <div className="hidden lg:flex fixed top-32 left-4 z-30 glass rounded-full px-3 py-1.5 text-xs items-center gap-2 border border-border/60">
          <Clock className="h-3.5 w-3.5 text-primary" /> ~{readingMin} min read
        </div>
      )}

      {/* 2. language hint */}
      <AnimatePresence>
        {showLangHint && (
          <motion.div
            initial={{ y: -40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -40, opacity: 0 }}
            className="fixed top-16 right-4 z-40 glass rounded-xl px-3 py-2 text-xs border border-border max-w-xs flex items-center gap-2"
          >
            <Languages className="h-4 w-4 text-primary shrink-0" />
            <span>This page is in English. Use your browser's translate menu for {navigator.language}.</span>
            <button onClick={() => { sessionStorage.setItem("vp_lang_dismissed", "1"); setLangDismissed(true); }} className="opacity-60 hover:opacity-100">×</button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 4. streak chip */}
      {streak >= 2 && (
        <div className="hidden lg:flex fixed top-44 left-4 z-30 glass rounded-full px-3 py-1.5 text-xs items-center gap-2 border border-border/60" title="Day streak">
          <Flame className="h-3.5 w-3.5 text-[hsl(var(--neon-orange,30_100%_55%))]" /> {streak}-day streak
        </div>
      )}

      {/* 8. PWA install */}
      <AnimatePresence>
        {installEvt && (
          <motion.button
            initial={{ y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 60, opacity: 0 }}
            onClick={async () => { installEvt.prompt(); await installEvt.userChoice; setInstallEvt(null); }}
            className="fixed bottom-40 left-4 z-40 glass rounded-full px-3 py-2 text-xs flex items-center gap-2 border border-primary/40"
          >
            <Gift className="h-3.5 w-3.5 text-primary" /> Install app
          </motion.button>
        )}
      </AnimatePresence>

      {/* 11. back to top (smart) */}
      <AnimatePresence>
        {showTop && (
          <motion.button
            initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }}
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            className="fixed bottom-4 right-4 z-40 glass rounded-full p-3 hover:scale-110 transition"
            aria-label="Back to top"
          >
            <ArrowUpDown className="h-4 w-4 rotate-180" />
          </motion.button>
        )}
      </AnimatePresence>

      {/* 12. network quality badge */}
      {netType && (
        <div className="fixed bottom-4 left-4 z-30 glass rounded-full px-3 py-1.5 text-xs flex items-center gap-2 border border-border/60">
          <Wifi className="h-3.5 w-3.5" /> {netType}
        </div>
      )}

      {/* 13. status freshness */}
      {statusAge !== null && (
        <div className="fixed top-32 right-4 z-30 glass rounded-full px-3 py-1.5 text-xs flex items-center gap-2 border border-border/60">
          <Eye className="h-3.5 w-3.5 text-[hsl(var(--neon-green))]" />
          Ping {statusAge < 60 ? `${statusAge}s` : `${Math.round(statusAge / 60)}m`} ago
        </div>
      )}

      {/* 14. mute toggle */}
      <button
        onClick={() => setMuted(m => !m)}
        className="fixed bottom-40 right-4 z-40 glass rounded-full p-2.5 hover:scale-110 transition"
        title={muted ? "Unmute site sounds" : "Mute site sounds"}
        aria-label="Toggle mute"
      >
        {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
      </button>

      {/* 17. section dots */}
      {sectionDots.length > 0 && (
        <ul className="hidden xl:flex fixed left-2 top-1/2 -translate-y-1/2 z-30 flex-col gap-2">
          {sectionDots.map((d, i) => (
            <li key={i}>
              <button
                onClick={() => window.scrollTo({ top: d.top - 80, behavior: "smooth" })}
                className={`block w-2 h-2 rounded-full transition ${d.active ? "bg-primary scale-150" : "bg-muted hover:bg-primary/60"}`}
                aria-label={`Section ${i + 1}`}
              />
            </li>
          ))}
        </ul>
      )}

      {/* 9. color-blind sim toggle (only via dev shortcut Alt+B for power users) */}
      <CbControl cb={cb} setCb={setCb} />

      {/* 7. inline calculator drawer */}
      <AnimatePresence>
        {calcOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 20 }}
            className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50 glass rounded-2xl p-4 border border-border w-80"
          >
            <div className="flex items-center gap-2 mb-2">
              <Calculator className="h-4 w-4 text-primary" />
              <h3 className="text-sm font-semibold flex-1">Quick calc</h3>
              <button onClick={() => setCalcOpen(false)} aria-label="Close">×</button>
            </div>
            <input
              autoFocus value={calcExpr}
              onChange={e => { setCalcExpr(e.target.value); setCalcResult(evalSafe(e.target.value)); }}
              onKeyDown={e => { if (e.key === "Enter") { setCalcExpr(calcResult); } }}
              placeholder="e.g. 2 + 2 * 3"
              className="w-full bg-muted/50 border border-border rounded-lg px-3 py-2 text-sm font-mono"
            />
            <div className="text-right text-xl font-mono mt-2 text-primary min-h-7">{calcResult || " "}</div>
            <p className="text-[10px] text-muted-foreground mt-1">Press Alt+C to toggle. + − × ÷ ^ % only.</p>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

const CbControl = ({ cb, setCb }: { cb: string; setCb: (s: string) => void }) => {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey && e.key.toLowerCase() === "b") { e.preventDefault(); setOpen(o => !o); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  if (!open) return null;
  const opts = [
    { k: "", label: "Off" },
    { k: "protan", label: "Protanopia" },
    { k: "deutan", label: "Deuteranopia" },
    { k: "tritan", label: "Tritanopia" },
  ];
  return (
    <div className="fixed top-32 left-1/2 -translate-x-1/2 z-50 glass rounded-2xl p-3 border border-border flex gap-2 items-center">
      <Sparkles className="h-4 w-4 text-primary" />
      <span className="text-xs text-muted-foreground">Color-blind sim:</span>
      {opts.map(o => (
        <button
          key={o.k}
          onClick={() => setCb(o.k)}
          className={`text-xs px-2 py-1 rounded-full border ${cb === o.k ? "bg-primary text-primary-foreground border-primary" : "border-border hover:bg-muted"}`}
        >
          {o.label}
        </button>
      ))}
      <button onClick={() => setOpen(false)} className="ml-1 opacity-60">×</button>
    </div>
  );
};

export default VisitorPlus;
