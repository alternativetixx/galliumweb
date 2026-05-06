import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import {
  BookmarkPlus, Clock, Eraser, Gauge, Highlighter, History,
  ListTree, Palette, Snowflake, Sun, Volume2, Wind,
} from "lucide-react";

/**
 * VisitorMax — yet another batch of visitor-side polish features.
 * No new deps. All client-side. Pairs with VisitorUltra & VisitorPro.
 *
 *  1. Visit history drawer — last 10 routes you've been on
 *  2. Bookmarks drawer — save snippets of selected text per page
 *  3. Highlight selection (Y) — wraps selection in <mark>
 *  4. Clear highlights (Shift+Y)
 *  5. Auto Table of Contents — slide-in from right edge on long pages
 *  6. Live word/char count of current selection (status chip)
 *  7. Page weather chip — connection speed & RTT (navigator.connection)
 *  8. Snowflake season toggle — gentle falling particles (Shift+S)
 *  9. Speech-out: read selection aloud (R)
 * 10. Quick CSS theme presets ring (cool / warm / mono / neon)
 * 11. Keyboard "wind" — auto-scroll continuously while holding W/Shift+W
 */

const KEY = {
  hist: "vmax_hist",
  bm: "vmax_bookmarks",
  snow: "vmax_snow",
};

type Bookmark = { path: string; text: string; at: number };

const VisitorMax = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [hist, setHist] = useState<string[]>([]);
  const [openHist, setOpenHist] = useState(false);
  const [bms, setBms] = useState<Bookmark[]>([]);
  const [openBm, setOpenBm] = useState(false);
  const [openToc, setOpenToc] = useState(false);
  const [headings, setHeadings] = useState<HTMLElement[]>([]);
  const [selStats, setSelStats] = useState<{ w: number; c: number } | null>(null);
  const [conn, setConn] = useState<{ type: string; rtt: number } | null>(null);
  const [snow, setSnow] = useState(false);
  const reduced = useMemo(() => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches, []);

  // load
  useEffect(() => {
    try { setHist(JSON.parse(localStorage.getItem(KEY.hist) || "[]")); } catch {}
    try { setBms(JSON.parse(localStorage.getItem(KEY.bm) || "[]")); } catch {}
    setSnow(localStorage.getItem(KEY.snow) === "1");
  }, []);

  // track history
  useEffect(() => {
    setHist(prev => {
      const next = [location.pathname, ...prev.filter(p => p !== location.pathname)].slice(0, 10);
      localStorage.setItem(KEY.hist, JSON.stringify(next));
      return next;
    });
  }, [location.pathname]);

  // collect headings for TOC
  useEffect(() => {
    const t = setTimeout(() => {
      const hs = Array.from(document.querySelectorAll("main h1, main h2, main h3")) as HTMLElement[];
      hs.forEach((h, i) => { if (!h.id) h.id = `vmx-h-${i}`; });
      setHeadings(hs);
    }, 350);
    return () => clearTimeout(t);
  }, [location.pathname]);

  // network info
  useEffect(() => {
    const c = (navigator as any).connection;
    if (c) setConn({ type: c.effectiveType || "?", rtt: c.rtt || 0 });
  }, []);

  // selection stats
  useEffect(() => {
    const onSel = () => {
      const s = window.getSelection?.()?.toString() || "";
      if (!s.trim()) { setSelStats(null); return; }
      const w = s.trim().split(/\s+/).length;
      setSelStats({ w, c: s.length });
    };
    document.addEventListener("selectionchange", onSel);
    return () => document.removeEventListener("selectionchange", onSel);
  }, []);

  // snow particles
  useEffect(() => {
    localStorage.setItem(KEY.snow, snow ? "1" : "0");
    if (!snow || reduced) return;
    const canvas = document.createElement("canvas");
    canvas.style.cssText = "position:fixed;inset:0;pointer-events:none;z-index:35";
    canvas.width = window.innerWidth; canvas.height = window.innerHeight;
    document.body.appendChild(canvas);
    const ctx = canvas.getContext("2d")!;
    const flakes = Array.from({ length: 40 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: 1 + Math.random() * 2.5,
      v: 0.4 + Math.random() * 1.2,
      d: Math.random() * 2 - 1,
    }));
    let raf = 0;
    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "rgba(180,220,255,0.7)";
      flakes.forEach(f => {
        ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2); ctx.fill();
        f.y += f.v; f.x += f.d * 0.3;
        if (f.y > canvas.height) { f.y = -5; f.x = Math.random() * canvas.width; }
      });
      raf = requestAnimationFrame(draw);
    };
    draw();
    const onResize = () => { canvas.width = window.innerWidth; canvas.height = window.innerHeight; };
    window.addEventListener("resize", onResize);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", onResize); canvas.remove(); };
  }, [snow, reduced]);

  // keyboard wind / scroll-hold
  useEffect(() => {
    let dir = 0; let raf = 0;
    const tick = () => { if (dir) { window.scrollBy({ top: dir * 6 }); raf = requestAnimationFrame(tick); } };
    const onDown = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
      if (e.key === "w" && !e.ctrlKey && !e.metaKey) { dir = e.shiftKey ? -1 : 1; if (!raf) raf = requestAnimationFrame(tick); }
    };
    const onUp = (e: KeyboardEvent) => { if (e.key === "w" || e.key === "W") { dir = 0; cancelAnimationFrame(raf); raf = 0; } };
    window.addEventListener("keydown", onDown);
    window.addEventListener("keyup", onUp);
    return () => { window.removeEventListener("keydown", onDown); window.removeEventListener("keyup", onUp); cancelAnimationFrame(raf); };
  }, []);

  // shortcuts: Y highlight, Shift+Y clear, R speak, Shift+S snow
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
      if (e.key === "y" && !e.shiftKey) {
        const s = window.getSelection?.();
        if (!s || s.isCollapsed) return;
        try {
          const range = s.getRangeAt(0);
          const mark = document.createElement("mark");
          mark.style.cssText = "background:hsla(var(--primary)/.4);color:inherit;padding:0 2px;border-radius:2px";
          range.surroundContents(mark);
          s.removeAllRanges();
          toast("✏️ Highlighted");
        } catch { toast("Cannot highlight across elements"); }
      }
      if (e.shiftKey && e.key === "Y") {
        document.querySelectorAll("mark").forEach(m => {
          const p = m.parentNode; if (!p) return;
          while (m.firstChild) p.insertBefore(m.firstChild, m);
          p.removeChild(m);
        });
        toast("🧹 Highlights cleared");
      }
      if (e.key === "r" && !e.metaKey && !e.ctrlKey && !e.shiftKey) {
        const s = window.getSelection?.()?.toString() || "";
        if (!s.trim()) return;
        if (!("speechSynthesis" in window)) { toast("Speech not supported"); return; }
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(s);
        u.rate = 1; u.pitch = 1;
        window.speechSynthesis.speak(u);
        toast("🔊 Reading aloud");
      }
      if (e.shiftKey && e.key === "S") setSnow(s => !s);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const addBookmark = () => {
    const text = window.getSelection?.()?.toString().trim();
    if (!text) { toast("Select some text first to bookmark"); return; }
    const next = [{ path: location.pathname, text: text.slice(0, 200), at: Date.now() }, ...bms].slice(0, 50);
    setBms(next); localStorage.setItem(KEY.bm, JSON.stringify(next));
    toast("🔖 Bookmarked selection");
  };

  const removeBookmark = (i: number) => {
    const next = bms.filter((_, idx) => idx !== i);
    setBms(next); localStorage.setItem(KEY.bm, JSON.stringify(next));
  };

  const setPreset = (preset: "cool" | "warm" | "mono" | "neon") => {
    const root = document.documentElement.style;
    const map: Record<string, [string, string]> = {
      cool:  ["199 100% 50%", "210 100% 65%"],
      warm:  ["20 100% 60%",  "340 90% 60%"],
      mono:  ["0 0% 80%",     "0 0% 60%"],
      neon:  ["280 100% 65%", "150 100% 55%"],
    };
    const [p, s] = map[preset];
    root.setProperty("--primary", p);
    root.setProperty("--secondary", s);
    toast(`🎨 ${preset} palette applied`);
  };

  return (
    <>
      {/* Selection stats chip */}
      {selStats && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-30 inline-flex items-center gap-3 px-3 py-1.5 rounded-full bg-card/90 backdrop-blur border border-primary/40 text-[11px]">
          <span><b className="text-primary">{selStats.w}</b> words</span>
          <span className="opacity-50">·</span>
          <span><b className="text-primary">{selStats.c}</b> chars</span>
          <button onClick={addBookmark} className="ml-2 text-muted-foreground hover:text-primary inline-flex items-center gap-1" title="Bookmark selection (also click)">
            <BookmarkPlus className="w-3 h-3" /> save
          </button>
        </div>
      )}

      {/* Network chip */}
      {conn && (
        <div className="fixed top-32 left-4 z-20 hidden xl:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-card/70 border border-border text-[11px] text-muted-foreground" title="Network info">
          <Gauge className="w-3 h-3" /> {conn.type.toUpperCase()} {conn.rtt > 0 ? `· ${conn.rtt}ms` : ""}
        </div>
      )}

      {/* Right edge: TOC pull tab */}
      {headings.length > 1 && (
        <button
          onClick={() => setOpenToc(o => !o)}
          className="fixed right-0 top-1/3 z-30 px-1.5 py-3 rounded-l-md bg-card/80 border border-r-0 border-border text-[10px] text-muted-foreground hover:text-primary writing-mode-vertical hidden md:block"
          style={{ writingMode: "vertical-rl" } as any}
          title="Table of Contents"
        >
          <ListTree className="w-3 h-3 inline mb-1" /> TOC
        </button>
      )}

      {/* TOC drawer */}
      {openToc && (
        <div className="fixed right-0 top-0 bottom-0 w-72 z-40 bg-card border-l border-border shadow-2xl p-4 overflow-y-auto">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold text-sm flex items-center gap-2"><ListTree className="w-4 h-4 text-primary" /> Contents</h3>
            <button onClick={() => setOpenToc(false)} className="text-xs text-muted-foreground hover:text-foreground">Close</button>
          </div>
          <ul className="text-xs space-y-1">
            {headings.map((h, i) => (
              <li key={i} style={{ paddingLeft: (parseInt(h.tagName[1]) - 1) * 8 }}>
                <button
                  onClick={() => { h.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" }); setOpenToc(false); }}
                  className="text-left w-full hover:text-primary text-muted-foreground truncate"
                >
                  {h.innerText.slice(0, 60)}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Bottom-left utility cluster: history, bookmarks, palettes, snow */}
      <div className="fixed bottom-32 left-4 z-30 flex flex-col gap-2">
        <button
          onClick={() => { setOpenHist(o => !o); setOpenBm(false); }}
          className="w-9 h-9 grid place-items-center rounded-full border border-border bg-card/70 text-muted-foreground hover:text-primary backdrop-blur"
          title="Recent routes"
          aria-label="History"
        >
          <History className="w-4 h-4" />
        </button>
        <button
          onClick={() => { setOpenBm(o => !o); setOpenHist(false); }}
          className="w-9 h-9 grid place-items-center rounded-full border border-border bg-card/70 text-muted-foreground hover:text-primary backdrop-blur"
          title="Bookmarks"
          aria-label="Bookmarks"
        >
          <BookmarkPlus className="w-4 h-4" />
        </button>
        <div className="relative group">
          <button
            className="w-9 h-9 grid place-items-center rounded-full border border-border bg-card/70 text-muted-foreground hover:text-primary backdrop-blur"
            title="Palette presets"
            aria-label="Palette"
          >
            <Palette className="w-4 h-4" />
          </button>
          <div className="absolute left-11 top-0 hidden group-hover:flex flex-row gap-1 bg-card border border-border rounded-md p-1 shadow-lg">
            {(["cool", "warm", "mono", "neon"] as const).map(p => (
              <button key={p} onClick={() => setPreset(p)} className="text-[10px] px-2 py-1 rounded hover:bg-muted text-muted-foreground hover:text-foreground capitalize">{p}</button>
            ))}
          </div>
        </div>
        <button
          onClick={() => setSnow(s => !s)}
          className={`w-9 h-9 grid place-items-center rounded-full border backdrop-blur transition ${snow ? "bg-primary/20 border-primary text-primary" : "bg-card/70 border-border text-muted-foreground hover:text-primary"}`}
          title="Snowfall (Shift+S)"
          aria-label="Snowfall"
        >
          <Snowflake className="w-4 h-4" />
        </button>
      </div>

      {/* History popover */}
      {openHist && (
        <div className="fixed bottom-32 left-16 z-40 w-60 max-h-72 overflow-y-auto bg-card border border-border rounded-lg shadow-2xl p-2">
          <div className="text-[11px] uppercase text-muted-foreground px-2 pb-1 flex items-center gap-1"><Clock className="w-3 h-3" /> Recent</div>
          {hist.length === 0 && <div className="text-xs text-muted-foreground px-2 py-3">No history yet.</div>}
          {hist.map((p) => (
            <button
              key={p}
              onClick={() => { navigate(p); setOpenHist(false); }}
              className="w-full text-left text-xs px-2 py-1.5 rounded hover:bg-muted text-muted-foreground hover:text-foreground truncate"
            >
              {p}
            </button>
          ))}
        </div>
      )}

      {/* Bookmarks popover */}
      {openBm && (
        <div className="fixed bottom-32 left-16 z-40 w-72 max-h-80 overflow-y-auto bg-card border border-border rounded-lg shadow-2xl p-2">
          <div className="text-[11px] uppercase text-muted-foreground px-2 pb-1 flex items-center justify-between">
            <span className="flex items-center gap-1"><Highlighter className="w-3 h-3" /> Bookmarks</span>
            <button onClick={addBookmark} className="hover:text-primary normal-case">+ add selection</button>
          </div>
          {bms.length === 0 && <div className="text-xs text-muted-foreground px-2 py-3">Select text on any page, then press <kbd className="kbd">Y</kbd> or click +add.</div>}
          {bms.map((b, i) => (
            <div key={i} className="text-xs px-2 py-1.5 rounded hover:bg-muted group">
              <div className="flex items-center justify-between gap-2">
                <button onClick={() => navigate(b.path)} className="text-primary text-[10px] hover:underline">{b.path}</button>
                <button onClick={() => removeBookmark(i)} className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-red-400 text-[10px]"><Eraser className="w-3 h-3" /></button>
              </div>
              <div className="text-muted-foreground line-clamp-2">{b.text}</div>
            </div>
          ))}
        </div>
      )}
    </>
  );
};

export default VisitorMax;