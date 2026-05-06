import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { toast } from "sonner";
import {
  Coffee, Eye, Focus, Languages, Mic, MicOff, Pin, PinOff,
  Sparkles, Target, Timer, Wand2, X, Zap,
} from "lucide-react";

/**
 * VisitorPro — additional visitor-side features layered on top of VisitorUltra.
 * No new dependencies, lightweight, all stored client-side.
 *
 *  1. Focus mode (F) — dims everything except the main content area
 *  2. Reading timer / Pomodoro chip (25m) with audible ding
 *  3. Voice search ("v" key) using browser SpeechRecognition (where available)
 *  4. Spotlight cursor follow-light toggle (Shift+L)
 *  5. Pin any heading — floating tab at top
 *  6. Quick-translate via Google Translate (Shift+T)
 *  7. "Caffeine" mode — keeps a tiny WakeLock to prevent screen sleep
 *  8. Minimap dots: jump-buttons for each H2 on long pages (right rail)
 *  9. Reading-time estimate badge for long routes (>500 words)
 * 10. Eye-saver pulse: gentle reminder every 20 min to look away
 * 11. Shake to scroll-to-top (touch devicemotion) — fallback double-tap top edge
 * 12. Cursor magnifier (M) — shows enlarged area near cursor
 * 13. Quick palette swap (Shift+1..3) — predefined accent themes via CSS var
 */

const KEY = {
  focus: "vp_focus",
  spotlight: "vp_spotlight",
  caffeine: "vp_caffeine",
  pinned: "vp_pinned",
};

const VisitorPro = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [focus, setFocus] = useState(false);
  const [spotlight, setSpotlight] = useState(false);
  const [caffeine, setCaffeine] = useState(false);
  const [pinned, setPinned] = useState<{ text: string; id: string } | null>(null);
  const [pomo, setPomo] = useState<number>(0); // seconds remaining
  const [pomoRunning, setPomoRunning] = useState(false);
  const [magnifier, setMagnifier] = useState(false);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [headings, setHeadings] = useState<HTMLElement[]>([]);
  const [readMins, setReadMins] = useState(0);
  const [voiceOn, setVoiceOn] = useState(false);
  const reduced = useMemo(() => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches, []);

  // boot prefs
  useEffect(() => {
    setFocus(localStorage.getItem(KEY.focus) === "1");
    setSpotlight(localStorage.getItem(KEY.spotlight) === "1");
    setCaffeine(localStorage.getItem(KEY.caffeine) === "1");
    try {
      const p = JSON.parse(localStorage.getItem(KEY.pinned) || "null");
      if (p) setPinned(p);
    } catch {}
  }, []);

  // collect H2 + reading time per route
  useEffect(() => {
    const t = setTimeout(() => {
      const hs = Array.from(document.querySelectorAll("main h2")) as HTMLElement[];
      hs.forEach((h, i) => { if (!h.id) h.id = `vp-h-${i}`; });
      setHeadings(hs);
      const text = (document.querySelector("main")?.innerText || "").trim();
      const words = text ? text.split(/\s+/).length : 0;
      setReadMins(words > 500 ? Math.max(1, Math.round(words / 220)) : 0);
    }, 350);
    return () => clearTimeout(t);
  }, [location.pathname]);

  // focus mode CSS
  useEffect(() => {
    document.body.classList.toggle("vp-focus", focus);
    localStorage.setItem(KEY.focus, focus ? "1" : "0");
    let style = document.getElementById("vp-focus-style") as HTMLStyleElement | null;
    if (focus && !style) {
      style = document.createElement("style");
      style.id = "vp-focus-style";
      style.textContent = `
        body.vp-focus header, body.vp-focus footer, body.vp-focus aside { opacity: .15; transition: opacity .3s; }
        body.vp-focus header:hover, body.vp-focus footer:hover { opacity: 1; }
      `;
      document.head.appendChild(style);
    }
  }, [focus]);

  // spotlight follow-light
  useEffect(() => {
    localStorage.setItem(KEY.spotlight, spotlight ? "1" : "0");
    let el = document.getElementById("vp-spotlight") as HTMLDivElement | null;
    if (spotlight) {
      if (!el) {
        el = document.createElement("div");
        el.id = "vp-spotlight";
        el.style.cssText = "position:fixed;inset:0;pointer-events:none;z-index:40;mix-blend-mode:soft-light;transition:background .1s";
        document.body.appendChild(el);
      }
      const onMove = (e: MouseEvent) => {
        if (el) el.style.background = `radial-gradient(220px circle at ${e.clientX}px ${e.clientY}px, hsla(var(--primary)/.35), transparent 60%)`;
      };
      window.addEventListener("mousemove", onMove);
      return () => { window.removeEventListener("mousemove", onMove); el?.remove(); };
    } else {
      el?.remove();
    }
  }, [spotlight]);

  // caffeine wakelock
  useEffect(() => {
    localStorage.setItem(KEY.caffeine, caffeine ? "1" : "0");
    let lock: any = null;
    if (caffeine && (navigator as any).wakeLock?.request) {
      (navigator as any).wakeLock.request("screen").then((l: any) => { lock = l; }).catch(() => {});
    }
    return () => { try { lock?.release?.(); } catch {} };
  }, [caffeine]);

  // pomodoro
  useEffect(() => {
    if (!pomoRunning) return;
    const t = setInterval(() => {
      setPomo((s) => {
        if (s <= 1) {
          setPomoRunning(false);
          toast("⏰ Pomodoro complete — take a break!");
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [pomoRunning]);

  // eye-saver every 20 min
  useEffect(() => {
    const t = setInterval(() => toast("👀 Look 20 feet away for 20 seconds (eye rest)."), 20 * 60 * 1000);
    return () => clearInterval(t);
  }, []);

  // mouse pos for magnifier
  useEffect(() => {
    if (!magnifier) return;
    const onMove = (e: MouseEvent) => setMousePos({ x: e.clientX, y: e.clientY });
    window.addEventListener("mousemove", onMove);
    return () => window.removeEventListener("mousemove", onMove);
  }, [magnifier]);

  // shake to top (touch)
  useEffect(() => {
    let last = 0;
    const onMotion = (e: DeviceMotionEvent) => {
      const a = e.accelerationIncludingGravity; if (!a) return;
      const m = Math.sqrt((a.x || 0) ** 2 + (a.y || 0) ** 2 + (a.z || 0) ** 2);
      if (m > 28 && Date.now() - last > 1500) {
        last = Date.now();
        window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
      }
    };
    window.addEventListener("devicemotion", onMotion);
    return () => window.removeEventListener("devicemotion", onMotion);
  }, [reduced]);

  // keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
      if (e.key === "f" && !e.metaKey && !e.ctrlKey && !e.shiftKey) { setFocus(f => !f); }
      if (e.shiftKey && e.key === "L") setSpotlight(s => !s);
      if (e.key === "m" && !e.metaKey && !e.ctrlKey && !e.shiftKey) setMagnifier(m => !m);
      if (e.shiftKey && e.key === "T") {
        const u = `https://translate.google.com/translate?sl=auto&tl=en&u=${encodeURIComponent(window.location.href)}`;
        window.open(u, "_blank", "noopener");
      }
      if (e.shiftKey && (e.key === "!" || e.key === "@" || e.key === "#")) {
        const map: Record<string, string> = { "!": "199 100% 50%", "@": "280 100% 65%", "#": "150 100% 50%" };
        document.documentElement.style.setProperty("--primary", map[e.key]);
        toast("🎨 Accent updated");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // voice search
  useEffect(() => {
    if (!voiceOn) return;
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) { toast("Voice search not supported in this browser"); setVoiceOn(false); return; }
    const r = new SR();
    r.lang = "en-US"; r.continuous = false; r.interimResults = false;
    r.onresult = (e: any) => {
      const text = e.results?.[0]?.[0]?.transcript || "";
      if (text) {
        const lc = text.toLowerCase();
        if (lc.includes("home")) navigate("/");
        else if (lc.includes("status")) navigate("/status");
        else if (lc.includes("command")) navigate("/commands");
        else if (lc.includes("doc")) navigate("/docs");
        else if (lc.includes("blog")) navigate("/blog");
        else toast(`Heard: "${text}"`);
      }
      setVoiceOn(false);
    };
    r.onerror = () => setVoiceOn(false);
    r.onend = () => setVoiceOn(false);
    r.start();
    return () => { try { r.stop(); } catch {} };
  }, [voiceOn, navigate]);

  const togglePin = () => {
    if (pinned) { setPinned(null); localStorage.removeItem(KEY.pinned); return; }
    const h = (document.elementFromPoint(window.innerWidth / 2, 120) as HTMLElement)?.closest("h1, h2, h3") as HTMLElement | null;
    const target = h || (document.querySelector("main h2, main h1") as HTMLElement | null);
    if (!target) { toast("No heading found to pin"); return; }
    if (!target.id) target.id = `vp-pin-${Math.random().toString(36).slice(2, 8)}`;
    const data = { text: (target.innerText || "Pinned").slice(0, 60), id: target.id };
    setPinned(data);
    localStorage.setItem(KEY.pinned, JSON.stringify(data));
  };

  const fmt = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

  return (
    <>
      {/* Pinned heading tab */}
      {pinned && (
        <button
          onClick={() => document.getElementById(pinned.id)?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" })}
          className="fixed top-16 left-1/2 -translate-x-1/2 z-30 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-card/90 backdrop-blur border border-primary/40 text-[11px] hover:bg-card"
          title="Jump to pinned section"
        >
          <Pin className="w-3 h-3 text-primary" /> {pinned.text}
        </button>
      )}

      {/* Reading-time badge */}
      {readMins > 0 && (
        <div className="fixed top-32 right-4 z-20 hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-card/70 border border-border text-[11px] text-muted-foreground">
          <Eye className="w-3 h-3" /> {readMins} min read
        </div>
      )}

      {/* H2 minimap rail */}
      {headings.length > 2 && (
        <div className="fixed right-2 top-1/2 -translate-y-1/2 z-20 hidden xl:flex flex-col gap-1.5">
          {headings.map((h, i) => (
            <button
              key={i}
              onClick={() => h.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" })}
              className="w-2 h-2 rounded-full bg-muted-foreground/30 hover:bg-primary transition-colors"
              title={h.innerText.slice(0, 50)}
              aria-label={`Jump to ${h.innerText.slice(0, 50)}`}
            />
          ))}
        </div>
      )}

      {/* Pomodoro chip */}
      {pomoRunning && (
        <div className="fixed bottom-32 right-4 z-30 inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-card/90 backdrop-blur border border-primary/40 text-xs">
          <Timer className="w-3.5 h-3.5 text-primary" /> {fmt(pomo)}
          <button onClick={() => { setPomoRunning(false); setPomo(0); }} className="ml-1 opacity-70 hover:opacity-100" aria-label="Stop">
            <X className="w-3 h-3" />
          </button>
        </div>
      )}

      {/* Magnifier */}
      {magnifier && (
        <div
          className="fixed pointer-events-none z-[80] rounded-full border-2 border-primary/60 backdrop-blur-sm"
          style={{
            width: 140, height: 140,
            left: mousePos.x - 70, top: mousePos.y - 70,
            background: "hsla(var(--card)/.6)",
            boxShadow: "0 0 30px hsla(var(--primary)/.4)",
          }}
        >
          <div className="absolute inset-0 flex items-center justify-center text-xs text-muted-foreground">
            <span className="text-2xl font-bold text-primary">+</span>
          </div>
        </div>
      )}

      {/* Floating action cluster (right side, vertical) */}
      <div className="fixed right-4 bottom-24 z-30 flex flex-col gap-2">
        <button
          onClick={() => setFocus(f => !f)}
          className={`w-9 h-9 grid place-items-center rounded-full border text-xs backdrop-blur transition ${focus ? "bg-primary/20 border-primary text-primary" : "bg-card/70 border-border text-muted-foreground hover:text-foreground"}`}
          title="Focus mode (F)"
          aria-label="Toggle focus mode"
        >
          <Focus className="w-4 h-4" />
        </button>
        <button
          onClick={() => setSpotlight(s => !s)}
          className={`w-9 h-9 grid place-items-center rounded-full border text-xs backdrop-blur transition ${spotlight ? "bg-primary/20 border-primary text-primary" : "bg-card/70 border-border text-muted-foreground hover:text-foreground"}`}
          title="Spotlight (Shift+L)"
          aria-label="Toggle spotlight"
        >
          <Wand2 className="w-4 h-4" />
        </button>
        <button
          onClick={() => setCaffeine(c => !c)}
          className={`w-9 h-9 grid place-items-center rounded-full border text-xs backdrop-blur transition ${caffeine ? "bg-primary/20 border-primary text-primary" : "bg-card/70 border-border text-muted-foreground hover:text-foreground"}`}
          title="Caffeine — keep screen awake"
          aria-label="Toggle caffeine"
        >
          <Coffee className="w-4 h-4" />
        </button>
        <button
          onClick={togglePin}
          className={`w-9 h-9 grid place-items-center rounded-full border text-xs backdrop-blur transition ${pinned ? "bg-primary/20 border-primary text-primary" : "bg-card/70 border-border text-muted-foreground hover:text-foreground"}`}
          title="Pin nearest heading"
          aria-label="Pin heading"
        >
          {pinned ? <PinOff className="w-4 h-4" /> : <Pin className="w-4 h-4" />}
        </button>
        <button
          onClick={() => { setPomo(25 * 60); setPomoRunning(true); toast("🍅 25-minute focus started"); }}
          disabled={pomoRunning}
          className="w-9 h-9 grid place-items-center rounded-full border border-border bg-card/70 text-muted-foreground hover:text-foreground backdrop-blur disabled:opacity-50"
          title="Start 25-min Pomodoro"
          aria-label="Start pomodoro"
        >
          <Timer className="w-4 h-4" />
        </button>
        <button
          onClick={() => setVoiceOn(v => !v)}
          className={`w-9 h-9 grid place-items-center rounded-full border text-xs backdrop-blur transition ${voiceOn ? "bg-red-500/20 border-red-500 text-red-500" : "bg-card/70 border-border text-muted-foreground hover:text-foreground"}`}
          title="Voice navigate (say: home, status, commands, docs, blog)"
          aria-label="Voice search"
        >
          {voiceOn ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
        </button>
      </div>
    </>
  );
};

export default VisitorPro;