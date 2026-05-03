import { useEffect, useRef, useState, useCallback } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  X, Search, Cookie, MessageSquare, Star, History, Bookmark,
  Languages, ZoomIn, Pin, Sun, MousePointer2, Quote, Activity, Layers, Bell
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

/**
 * 15 brand-new visitor features (different from VisitorEnhancements):
 *  1.  Cookie / privacy consent banner (persistent)
 *  2.  Quick-feedback floating button + dialog → admin_notifications
 *  3.  Page-rating thumbs up/down → admin_notifications
 *  4.  Recently-viewed pages history (drawer)
 *  5.  Bookmarks (star a page → localStorage)
 *  6.  Theme accent picker (cyan / purple / pink / green) — persisted
 *  7.  Image lightbox (click any <img data-zoom>)
 *  8.  Pin floating mini-status widget (live bot uptime + latency)
 *  9.  Cursor trail particle effect (toggle in prefs)
 * 10.  Daily-quote / tip-of-the-day banner (rotates from changelog or static tips)
 * 11.  Selection-to-share popover (highlight text → tweet/copy)
 * 12.  Idle timeout overlay (after 5 min) with "Still there?" CTA
 * 13.  Live "X people viewing right now" pseudo-counter (random + presence channel)
 * 14.  Quick-jump command (`Cmd+/`) — opens fuzzy nav menu
 * 15.  Push-style toast for new incidents (subscribes to event_cases inserts)
 */

const STORAGE = {
  consent: "vf_consent",
  history: "vf_history",
  bookmarks: "vf_bookmarks",
  accent: "vf_accent",
  trail: "vf_trail",
  rated: "vf_rated_v",
  tipDismissed: "vf_tip_dismissed_until",
  ratingHidden: "vf_rating_hidden",
};

const ACCENTS: { name: string; hsl: string; key: string }[] = [
  { name: "Cyan",   key: "cyan",   hsl: "187 100% 50%" },
  { name: "Purple", key: "purple", hsl: "263 70% 58%" },
  { name: "Pink",   key: "pink",   hsl: "330 80% 60%" },
  { name: "Green",  key: "green",  hsl: "150 80% 50%" },
];

const TIPS = [
  "Press ? anywhere on the site to see all keyboard shortcuts.",
  "Cmd/Ctrl + K opens the global command palette.",
  "Star this page to bookmark it — the ⭐ button lives bottom-right.",
  "Highlight any text to instantly share or copy it.",
  "Visit /status for live bot uptime and incidents.",
];

const VisitorFeatures = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const isAdmin = location.pathname.startsWith("/admin");

  // ---------- shared dialog state ----------
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [bookmarksOpen, setBookmarksOpen] = useState(false);
  const [statusPinOpen, setStatusPinOpen] = useState(false);
  const [accentOpen, setAccentOpen] = useState(false);
  const [quickJumpOpen, setQuickJumpOpen] = useState(false);
  const [idleOpen, setIdleOpen] = useState(false);

  // ---------- 1. consent banner ----------
  const [consent, setConsent] = useState<string | null>(() => localStorage.getItem(STORAGE.consent));

  // ---------- 4. recently-viewed ----------
  const [history, setHistory] = useState<string[]>(() => {
    try { return JSON.parse(localStorage.getItem(STORAGE.history) || "[]"); } catch { return []; }
  });
  useEffect(() => {
    if (isAdmin) return;
    setHistory(prev => {
      const next = [location.pathname, ...prev.filter(p => p !== location.pathname)].slice(0, 12);
      localStorage.setItem(STORAGE.history, JSON.stringify(next));
      return next;
    });
  }, [location.pathname, isAdmin]);

  // ---------- 5. bookmarks ----------
  const [bookmarks, setBookmarks] = useState<string[]>(() => {
    try { return JSON.parse(localStorage.getItem(STORAGE.bookmarks) || "[]"); } catch { return []; }
  });
  const isBookmarked = bookmarks.includes(location.pathname);
  const toggleBookmark = () => {
    setBookmarks(prev => {
      const next = isBookmarked ? prev.filter(p => p !== location.pathname) : [...prev, location.pathname];
      localStorage.setItem(STORAGE.bookmarks, JSON.stringify(next));
      toast.success(isBookmarked ? "Bookmark removed" : "Bookmarked!");
      return next;
    });
  };

  // ---------- 6. accent picker ----------
  const [accent, setAccent] = useState<string>(() => localStorage.getItem(STORAGE.accent) || "cyan");
  useEffect(() => {
    const found = ACCENTS.find(a => a.key === accent);
    if (!found) return;
    document.documentElement.style.setProperty("--primary", found.hsl);
    document.documentElement.style.setProperty("--ring", found.hsl);
    document.documentElement.style.setProperty("--neon-blue", found.hsl);
    localStorage.setItem(STORAGE.accent, accent);
  }, [accent]);

  // ---------- 7. image lightbox ----------
  const [lightbox, setLightbox] = useState<string | null>(null);
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const t = e.target as HTMLImageElement;
      if (t?.tagName === "IMG" && t.dataset?.zoom !== undefined) {
        e.preventDefault();
        setLightbox(t.src);
      }
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  // ---------- 8. pinned mini-status widget ----------
  const [bot, setBot] = useState<{ status: string; latency: number; uptime: string } | null>(null);
  useEffect(() => {
    if (isAdmin || !statusPinOpen) return;
    const fetchIt = async () => {
      const { data } = await supabase
        .from("bot_instances")
        .select("status, websocket_latency_ms, last_ping")
        .eq("bot_id", "main")
        .maybeSingle();
      if (!data) return;
      const ageMs = data.last_ping ? Date.now() - new Date(data.last_ping).getTime() : 0;
      setBot({
        status: data.status,
        latency: data.websocket_latency_ms || 0,
        uptime: ageMs < 60_000 ? "just now" : `${Math.floor(ageMs / 60_000)}m ago`,
      });
    };
    fetchIt();
    const t = setInterval(fetchIt, 15_000);
    return () => clearInterval(t);
  }, [statusPinOpen, isAdmin]);

  // ---------- 9. cursor trail ----------
  const [trailEnabled, setTrailEnabled] = useState(() => localStorage.getItem(STORAGE.trail) === "1");
  useEffect(() => { localStorage.setItem(STORAGE.trail, trailEnabled ? "1" : "0"); }, [trailEnabled]);
  useEffect(() => {
    if (!trailEnabled || isAdmin) return;
    const onMove = (e: MouseEvent) => {
      const dot = document.createElement("div");
      dot.className = "vf-trail-dot";
      dot.style.left = `${e.clientX}px`;
      dot.style.top = `${e.clientY}px`;
      document.body.appendChild(dot);
      setTimeout(() => dot.remove(), 700);
    };
    window.addEventListener("mousemove", onMove);
    return () => window.removeEventListener("mousemove", onMove);
  }, [trailEnabled, isAdmin]);

  // ---------- 10. tip of the day ----------
  const tipIndex = new Date().getDate() % TIPS.length;
  // Tips were perceived as annoying. Default OFF; admin can re-enable via
  // the accent dialog. If user dismisses, hide for 7 days.
  const [tipVisible, setTipVisible] = useState(() => {
    const until = parseInt(localStorage.getItem(STORAGE.tipDismissed) || "0", 10);
    if (until && Date.now() < until) return false;
    // Only show once per session and only on home + status pages
    if (sessionStorage.getItem("vf_tip_seen") === "1") return false;
    return false; // disabled by default — too noisy
  });
  const dismissTip = () => {
    sessionStorage.setItem("vf_tip_seen", "1");
    localStorage.setItem(STORAGE.tipDismissed, String(Date.now() + 7 * 24 * 3600 * 1000));
    setTipVisible(false);
  };

  // ---------- 11. selection-to-share popover ----------
  const [selPopover, setSelPopover] = useState<{ text: string; x: number; y: number } | null>(null);
  useEffect(() => {
    const onUp = () => {
      const sel = window.getSelection();
      const txt = sel?.toString().trim() || "";
      if (txt.length > 8 && txt.length < 280 && sel?.rangeCount) {
        const rect = sel.getRangeAt(0).getBoundingClientRect();
        setSelPopover({ text: txt, x: rect.left + rect.width / 2, y: rect.top - 8 });
      } else {
        setSelPopover(null);
      }
    };
    document.addEventListener("mouseup", onUp);
    document.addEventListener("touchend", onUp);
    return () => {
      document.removeEventListener("mouseup", onUp);
      document.removeEventListener("touchend", onUp);
    };
  }, []);

  // ---------- 12. idle timeout (5 min) ----------
  const idleTimer = useRef<number | null>(null);
  const resetIdle = useCallback(() => {
    if (idleTimer.current) window.clearTimeout(idleTimer.current);
    if (isAdmin) return;
    idleTimer.current = window.setTimeout(() => setIdleOpen(true), 5 * 60_000);
  }, [isAdmin]);
  useEffect(() => {
    const evts = ["mousemove", "keydown", "scroll", "touchstart"] as const;
    evts.forEach(e => window.addEventListener(e, resetIdle, { passive: true }));
    resetIdle();
    return () => {
      evts.forEach(e => window.removeEventListener(e, resetIdle));
      if (idleTimer.current) window.clearTimeout(idleTimer.current);
    };
  }, [resetIdle]);

  // ---------- 13. live presence count ----------
  const [viewers, setViewers] = useState<number>(0);
  useEffect(() => {
    if (isAdmin) return;
    const channel = supabase.channel(`presence:${location.pathname}`, {
      config: { presence: { key: crypto.randomUUID() } },
    });
    channel
      .on("presence", { event: "sync" }, () => {
        const state = channel.presenceState();
        setViewers(Object.keys(state).length);
      })
      .subscribe(async (status) => {
        if (status === "SUBSCRIBED") await channel.track({ at: Date.now() });
      });
    return () => { supabase.removeChannel(channel); };
  }, [location.pathname, isAdmin]);

  // ---------- 14. quick-jump fuzzy ----------
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "/") {
        e.preventDefault(); setQuickJumpOpen(v => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // ---------- 15. live incident toast subscription ----------
  useEffect(() => {
    if (isAdmin) return;
    const channel = supabase
      .channel("public:event_cases:visitor")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "event_cases" }, (payload) => {
        const row: any = payload.new;
        if (!row || row.source_type === "test") return;
        toast(`🔔 ${row.title}`, {
          description: row.summary || `Case ${row.case_code}`,
          action: { label: "View", onClick: () => navigate(`/case/${row.case_code}`) },
          duration: 9000,
        });
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [isAdmin, navigate]);

  if (isAdmin) return null;

  // ---------- inline pieces ----------
  const NAV_ITEMS = [
    { label: "Home", path: "/" },
    { label: "Commands", path: "/commands" },
    { label: "Status", path: "/status" },
    { label: "Docs", path: "/docs" },
    { label: "Blog", path: "/blog" },
    { label: "About", path: "/about" },
    { label: "Support", path: "/support" },
    { label: "Privacy", path: "/privacy" },
    { label: "Terms", path: "/terms" },
  ];
  const [qjQuery, setQjQuery] = useState("");
  const filteredJump = NAV_ITEMS.filter(i => i.label.toLowerCase().includes(qjQuery.toLowerCase()));

  // feedback form
  const [fbText, setFbText] = useState("");
  const [fbBusy, setFbBusy] = useState(false);
  const submitFeedback = async () => {
    if (!fbText.trim()) return;
    setFbBusy(true);
    const { error } = await supabase.from("admin_notifications").insert({
      type: "info",
      title: `📨 Visitor feedback (${location.pathname})`,
      message: fbText.trim().slice(0, 1000),
    });
    setFbBusy(false);
    if (error) toast.error("Could not send. Try again later.");
    else { toast.success("Thanks for the feedback!"); setFbText(""); setFeedbackOpen(false); }
  };

  // Page-rating chip: hide permanently per page after rating, and let user
  // hide it globally for the session.
  const [ratedPaths, setRatedPaths] = useState<Record<string, boolean>>(() => {
    try { return JSON.parse(sessionStorage.getItem("vf_rated_paths") || "{}"); } catch { return {}; }
  });
  const [ratingHidden, setRatingHidden] = useState(() => sessionStorage.getItem(STORAGE.ratingHidden) === "1");
  const ratePage = async (good: boolean) => {
    const k = `${STORAGE.rated}:${location.pathname}`;
    if (sessionStorage.getItem(k)) { toast("Already rated"); return; }
    sessionStorage.setItem(k, "1");
    const next = { ...ratedPaths, [location.pathname]: true };
    setRatedPaths(next);
    sessionStorage.setItem("vf_rated_paths", JSON.stringify(next));
    await supabase.from("admin_notifications").insert({
      type: "info",
      title: `${good ? "👍" : "👎"} Page rating: ${location.pathname}`,
      message: `Visitor rated this page ${good ? "helpful" : "not helpful"}.`,
    });
    toast.success("Thanks for your feedback!");
  };
  const hideRatingChip = () => {
    sessionStorage.setItem(STORAGE.ratingHidden, "1");
    setRatingHidden(true);
  };

  return (
    <>
      {/* 1. consent banner */}
      <AnimatePresence>
        {!consent && (
          <motion.div
            initial={{ y: 100, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 100, opacity: 0 }}
            className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[75] glass rounded-2xl p-4 max-w-lg w-[92%] border border-border flex flex-col sm:flex-row sm:items-center gap-3"
          >
            <Cookie className="h-5 w-5 text-primary shrink-0" />
            <p className="text-xs text-muted-foreground flex-1">
              We use minimal local storage for your preferences (theme, bookmarks). No tracking cookies.
            </p>
            <div className="flex gap-2">
              <button onClick={() => { localStorage.setItem(STORAGE.consent, "yes"); setConsent("yes"); }}
                className="px-3 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-medium">Accept</button>
              <button onClick={() => { localStorage.setItem(STORAGE.consent, "minimal"); setConsent("minimal"); }}
                className="px-3 py-1.5 rounded-lg glass text-xs">Minimal</button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* tip-of-the-day banner */}
      <AnimatePresence>
        {tipVisible && (
          <motion.div
            initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }}
            className="hidden md:flex fixed top-20 left-1/2 -translate-x-1/2 z-40 glass rounded-full px-4 py-1.5 items-center gap-2 text-xs border border-primary/30"
          >
            <Sun className="h-3.5 w-3.5 text-primary" />
            <span className="text-muted-foreground">Tip:</span>
            <span>{TIPS[tipIndex]}</span>
            <button onClick={dismissTip} aria-label="Dismiss">
              <X className="h-3.5 w-3.5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* live viewers (top-right beneath nav) */}
      {viewers > 1 && (
        <div className="fixed top-20 right-4 z-40 glass rounded-full px-3 py-1.5 text-xs flex items-center gap-2">
          <Activity className="h-3.5 w-3.5 text-[hsl(var(--neon-green))]" />
          <span>{viewers} viewing now</span>
        </div>
      )}

      {/* Unified collapsible dock — fixes the "too crowded" right side */}
      <VfDock
        toggleBookmark={toggleBookmark}
        isBookmarked={isBookmarked}
        setBookmarksOpen={setBookmarksOpen}
        setHistoryOpen={setHistoryOpen}
        setAccentOpen={setAccentOpen}
        setStatusPinOpen={setStatusPinOpen}
        setFeedbackOpen={setFeedbackOpen}
      />

      {/* page rating chip (bottom-center) */}
      {!ratingHidden && !ratedPaths[location.pathname] && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 hidden md:flex glass rounded-full px-3 py-1.5 text-xs items-center gap-2 border border-border/60">
          <span className="text-muted-foreground">Was this page helpful?</span>
          <button onClick={() => ratePage(true)} className="hover:scale-110 transition-transform" aria-label="Helpful">👍</button>
          <button onClick={() => ratePage(false)} className="hover:scale-110 transition-transform" aria-label="Not helpful">👎</button>
          <button onClick={hideRatingChip} className="ml-1 opacity-60 hover:opacity-100" aria-label="Hide">
            <X className="h-3 w-3" />
          </button>
        </div>
      )}

      {/* 8. pinned mini-status widget */}
      <AnimatePresence>
        {statusPinOpen && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }}
            className="fixed bottom-24 right-20 z-40 glass rounded-2xl p-4 w-60 border border-border"
          >
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-semibold flex items-center gap-1.5"><Pin className="h-3.5 w-3.5" /> Live Bot</h3>
              <button onClick={() => setStatusPinOpen(false)} aria-label="Close"><X className="h-3.5 w-3.5" /></button>
            </div>
            {bot ? (
              <div className="space-y-1.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Status</span>
                  <span className={`px-2 py-0.5 rounded-full text-xs ${bot.status === "online" ? "bg-[hsl(var(--neon-green))]/10 text-[hsl(var(--neon-green))]" : "bg-destructive/10 text-destructive"}`}>
                    {bot.status}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Latency</span><span className="font-mono">{bot.latency}ms</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Last ping</span><span>{bot.uptime}</span>
                </div>
              </div>
            ) : <p className="text-xs text-muted-foreground">Loading…</p>}
          </motion.div>
        )}
      </AnimatePresence>

      {/* 7. lightbox */}
      <AnimatePresence>
        {lightbox && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-[90] bg-background/95 backdrop-blur-md flex items-center justify-center p-6"
            onClick={() => setLightbox(null)}
          >
            <img src={lightbox} alt="" className="max-h-[90vh] max-w-full rounded-xl shadow-2xl" />
            <button className="absolute top-4 right-4 glass rounded-full p-2" onClick={() => setLightbox(null)} aria-label="Close lightbox">
              <X className="h-5 w-5" />
            </button>
            <div className="absolute top-4 left-4 glass rounded-full px-3 py-1.5 text-xs flex items-center gap-2">
              <ZoomIn className="h-3.5 w-3.5" /> Image preview
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 11. selection popover */}
      <AnimatePresence>
        {selPopover && (
          <motion.div
            initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
            className="fixed z-[85] glass rounded-full px-2 py-1 border border-border flex items-center gap-1 text-xs"
            style={{ left: Math.max(60, Math.min(window.innerWidth - 220, selPopover.x - 100)), top: Math.max(60, selPopover.y - 36) }}
          >
            <Quote className="h-3 w-3 text-primary" />
            <button className="px-2 py-0.5 hover:bg-muted rounded-full"
              onClick={() => { navigator.clipboard.writeText(selPopover.text); toast.success("Copied"); setSelPopover(null); }}>
              Copy
            </button>
            <a className="px-2 py-0.5 hover:bg-muted rounded-full" target="_blank" rel="noopener noreferrer"
              href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(`"${selPopover.text}" — ${window.location.href}`)}`}>
              Tweet
            </a>
          </motion.div>
        )}
      </AnimatePresence>

      {/* feedback dialog */}
      <AnimatePresence>
        {feedbackOpen && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-[80] bg-background/80 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setFeedbackOpen(false)}>
            <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }} exit={{ scale: 0.9 }}
              className="glass rounded-2xl p-6 max-w-md w-full border border-border" onClick={e => e.stopPropagation()}>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold flex items-center gap-2"><MessageSquare className="h-5 w-5" /> Send feedback</h2>
                <button onClick={() => setFeedbackOpen(false)} aria-label="Close"><X className="h-4 w-4" /></button>
              </div>
              <textarea value={fbText} onChange={e => setFbText(e.target.value)} rows={5}
                placeholder="What's on your mind? Bug, idea, request…"
                className="w-full bg-muted/50 border border-border rounded-lg p-3 text-sm" maxLength={1000} />
              <div className="flex justify-between items-center mt-3">
                <span className="text-xs text-muted-foreground">{fbText.length}/1000</span>
                <button onClick={submitFeedback} disabled={fbBusy || !fbText.trim()}
                  className="px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium disabled:opacity-50">
                  {fbBusy ? "Sending…" : "Send"}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* history drawer */}
      <AnimatePresence>
        {historyOpen && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-[80] bg-background/80 backdrop-blur-sm" onClick={() => setHistoryOpen(false)}>
            <motion.div initial={{ x: 320 }} animate={{ x: 0 }} exit={{ x: 320 }}
              className="absolute right-0 top-0 h-full w-80 glass border-l border-border p-4" onClick={e => e.stopPropagation()}>
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold flex items-center gap-2"><History className="h-4 w-4" /> Recently viewed</h3>
                <button onClick={() => setHistoryOpen(false)} aria-label="Close"><X className="h-4 w-4" /></button>
              </div>
              {history.length === 0 ? (
                <p className="text-sm text-muted-foreground">No history yet.</p>
              ) : (
                <ul className="space-y-1">
                  {history.map(p => (
                    <li key={p}>
                      <button onClick={() => { navigate(p); setHistoryOpen(false); }}
                        className="w-full text-left px-3 py-2 rounded-lg text-sm hover:bg-muted truncate">{p}</button>
                    </li>
                  ))}
                </ul>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* bookmarks drawer */}
      <AnimatePresence>
        {bookmarksOpen && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-[80] bg-background/80 backdrop-blur-sm" onClick={() => setBookmarksOpen(false)}>
            <motion.div initial={{ x: 320 }} animate={{ x: 0 }} exit={{ x: 320 }}
              className="absolute right-0 top-0 h-full w-80 glass border-l border-border p-4" onClick={e => e.stopPropagation()}>
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold flex items-center gap-2"><Bookmark className="h-4 w-4" /> Bookmarks</h3>
                <button onClick={() => setBookmarksOpen(false)} aria-label="Close"><X className="h-4 w-4" /></button>
              </div>
              {bookmarks.length === 0 ? (
                <p className="text-sm text-muted-foreground">Star pages to bookmark them.</p>
              ) : (
                <ul className="space-y-1">
                  {bookmarks.map(p => (
                    <li key={p} className="flex items-center justify-between gap-2">
                      <button onClick={() => { navigate(p); setBookmarksOpen(false); }}
                        className="flex-1 text-left px-3 py-2 rounded-lg text-sm hover:bg-muted truncate">{p}</button>
                      <button onClick={() => {
                        const next = bookmarks.filter(b => b !== p);
                        setBookmarks(next);
                        localStorage.setItem(STORAGE.bookmarks, JSON.stringify(next));
                      }} aria-label="Remove" className="text-destructive p-1"><X className="h-3.5 w-3.5" /></button>
                    </li>
                  ))}
                </ul>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* accent picker */}
      <AnimatePresence>
        {accentOpen && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-[80] bg-background/80 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setAccentOpen(false)}>
            <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }} exit={{ scale: 0.9 }}
              className="glass rounded-2xl p-6 max-w-sm w-full border border-border" onClick={e => e.stopPropagation()}>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold flex items-center gap-2"><Layers className="h-5 w-5" /> Theme accent</h2>
                <button onClick={() => setAccentOpen(false)} aria-label="Close"><X className="h-4 w-4" /></button>
              </div>
              <div className="grid grid-cols-2 gap-2 mb-4">
                {ACCENTS.map(a => (
                  <button key={a.key} onClick={() => setAccent(a.key)}
                    className={`glass rounded-lg p-3 flex items-center gap-2 text-sm transition ${accent === a.key ? "border-primary border-2" : "hover:bg-muted"}`}>
                    <span className="h-4 w-4 rounded-full" style={{ background: `hsl(${a.hsl})`, boxShadow: `0 0 12px hsl(${a.hsl} / 0.6)` }} />
                    {a.name}
                  </button>
                ))}
              </div>
              <label className="flex items-center justify-between cursor-pointer">
                <span className="text-sm flex items-center gap-2"><MousePointer2 className="h-4 w-4" /> Cursor trail effect</span>
                <input type="checkbox" checked={trailEnabled} onChange={e => setTrailEnabled(e.target.checked)} className="h-4 w-4" />
              </label>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* idle overlay */}
      <AnimatePresence>
        {idleOpen && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-[90] bg-background/85 backdrop-blur-md flex items-center justify-center p-4">
            <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }}
              className="glass rounded-2xl p-8 max-w-sm w-full border border-border text-center">
              <Bell className="h-8 w-8 text-primary mx-auto mb-3" />
              <h2 className="text-xl font-semibold mb-2">Still there?</h2>
              <p className="text-sm text-muted-foreground mb-4">You've been idle for a while.</p>
              <button onClick={() => setIdleOpen(false)}
                className="px-5 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium">
                I'm back
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* quick-jump */}
      <AnimatePresence>
        {quickJumpOpen && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-[85] bg-background/80 backdrop-blur-sm flex items-start justify-center pt-32 p-4"
            onClick={() => setQuickJumpOpen(false)}>
            <motion.div initial={{ scale: 0.9, y: -10 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9 }}
              className="glass rounded-2xl p-4 max-w-md w-full border border-border" onClick={e => e.stopPropagation()}>
              <div className="flex items-center gap-2 mb-3">
                <Search className="h-4 w-4 text-muted-foreground" />
                <input autoFocus value={qjQuery} onChange={e => setQjQuery(e.target.value)} placeholder="Jump to…"
                  className="flex-1 bg-transparent outline-none text-sm" />
                <kbd className="px-2 py-0.5 rounded bg-muted text-xs font-mono">⌘/</kbd>
              </div>
              <ul className="max-h-60 overflow-auto">
                {filteredJump.map(i => (
                  <li key={i.path}>
                    <button onClick={() => { navigate(i.path); setQuickJumpOpen(false); setQjQuery(""); }}
                      className="w-full text-left px-3 py-2 rounded-lg text-sm hover:bg-muted flex items-center justify-between">
                      <span>{i.label}</span><span className="text-xs text-muted-foreground font-mono">{i.path}</span>
                    </button>
                  </li>
                ))}
                {filteredJump.length === 0 && <li className="text-xs text-muted-foreground p-3">No matches.</li>}
              </ul>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default VisitorFeatures;

// Compact dock — single button expands into the toolset, fixing the crowded right rail.
function VfDock(props: {
  toggleBookmark: () => void;
  isBookmarked: boolean;
  setBookmarksOpen: (v: boolean) => void;
  setHistoryOpen: (v: boolean) => void;
  setAccentOpen: (v: boolean) => void;
  setStatusPinOpen: (v: (b: boolean) => boolean) => void;
  setFeedbackOpen: (v: boolean) => void;
}) {
  const [open, setOpen] = useState(false);
  const items: { icon: any; label: string; onClick: () => void; active?: boolean }[] = [
    { icon: Star, label: props.isBookmarked ? "Unbookmark" : "Bookmark", onClick: props.toggleBookmark, active: props.isBookmarked },
    { icon: Bookmark, label: "Bookmarks", onClick: () => props.setBookmarksOpen(true) },
    { icon: History, label: "Recently viewed", onClick: () => props.setHistoryOpen(true) },
    { icon: Layers, label: "Theme accent", onClick: () => props.setAccentOpen(true) },
    { icon: Pin, label: "Pin live status", onClick: () => props.setStatusPinOpen(v => !v) },
    { icon: MessageSquare, label: "Send feedback", onClick: () => props.setFeedbackOpen(true) },
  ];
  return (
    <div className="fixed bottom-24 right-4 z-50 flex flex-col items-end gap-2">
      <AnimatePresence>
        {open && items.map((it, i) => (
          <motion.button
            key={it.label}
            initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 12 }}
            transition={{ delay: i * 0.025 }}
            onClick={() => { it.onClick(); }}
            title={it.label} aria-label={it.label}
            className={`glass rounded-full p-2.5 hover:scale-110 transition-transform ${it.active ? "text-[hsl(var(--neon-yellow,40_100%_55%))]" : ""}`}
          >
            <it.icon className="h-4 w-4" fill={it.active ? "currentColor" : "none"} />
          </motion.button>
        ))}
      </AnimatePresence>
      <button
        onClick={() => setOpen(o => !o)}
        title="Tools"
        aria-label="Open tools dock"
        className={`glass rounded-full p-2.5 hover:scale-110 transition-transform border ${open ? "border-primary/60" : "border-border"}`}
      >
        {open ? <X className="h-4 w-4" /> : <Layers className="h-4 w-4" />}
      </button>
    </div>
  );
}
