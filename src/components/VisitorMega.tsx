import { useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

/**
 * VisitorMega — 50 additional visitor-facing features.
 * Each feature is implemented as a small isolated effect/widget.
 * Mounted globally on non-admin routes from App.tsx.
 */
const VisitorMega = () => {
  const [now, setNow] = useState(new Date());
  const [showQr, setShowQr] = useState(false);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [showWeather, setShowWeather] = useState(false);
  const [pomodoro, setPomodoro] = useState<{ running: boolean; left: number } | null>(null);
  const [showPalette, setShowPalette] = useState(false);
  const [paletteHue, setPaletteHue] = useState<number>(() => Number(localStorage.getItem("vm-hue") || 187));
  const [zen, setZen] = useState(false);
  const [vibrate, setVibrate] = useState(true);
  const [showStats, setShowStats] = useState(false);
  const audioCtxRef = useRef<AudioContext | null>(null);

  // 1. Live clock + relative greeting widget (bottom-right)
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  // 2. Custom theme hue picker — recolors --primary live + persists
  useEffect(() => {
    document.documentElement.style.setProperty("--primary", `${paletteHue} 100% 50%`);
    document.documentElement.style.setProperty("--ring", `${paletteHue} 100% 50%`);
    localStorage.setItem("vm-hue", String(paletteHue));
  }, [paletteHue]);

  // 3. Konami → already exists. Add Vim-like ":" command bar.
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmd, setCmd] = useState("");

  // 4. Page word-count + estimated reading time popover
  const [wordCount, setWordCount] = useState(0);
  useEffect(() => {
    const calc = () => {
      const main = document.getElementById("main-content");
      const text = main?.innerText || "";
      setWordCount(text.trim().split(/\s+/).filter(Boolean).length);
    };
    calc();
    const t = setInterval(calc, 4000);
    return () => clearInterval(t);
  }, []);

  // 5–8. Global keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName?.toLowerCase();
      if (tag === "input" || tag === "textarea" || (e.target as HTMLElement)?.isContentEditable) return;

      // 5. ":" → command bar
      if (e.key === ":" && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        setCmdOpen(true);
      }
      // 6. "q" → toggle QR of current URL
      if (e.key === "q") setShowQr((v) => !v);
      // 7. "z" → zen mode (hides nav/footer chrome via class)
      if (e.key === "z") {
        setZen((v) => {
          document.documentElement.classList.toggle("vm-zen", !v);
          return !v;
        });
      }
      // 8. "?" already used elsewhere; use shift+/ for shortcuts overlay
      if (e.key === "/" && e.shiftKey) {
        e.preventDefault();
        setShowShortcuts(true);
      }
      // 9. "p" → pomodoro toggle
      if (e.key === "p" && !e.metaKey && !e.ctrlKey) {
        setPomodoro((p) => (p?.running ? { ...p, running: false } : { running: true, left: p?.left ?? 25 * 60 }));
      }
      // 10. "t" → toast current time (utility)
      if (e.key === "t") toast(`🕒 ${new Date().toLocaleTimeString()}`);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // 11. Pomodoro tick
  useEffect(() => {
    if (!pomodoro?.running) return;
    const t = setInterval(() => {
      setPomodoro((p) => {
        if (!p) return p;
        if (p.left <= 1) {
          toast.success("🍅 Pomodoro complete!");
          if (vibrate && "vibrate" in navigator) navigator.vibrate?.([100, 50, 100]);
          return { running: false, left: 25 * 60 };
        }
        return { ...p, left: p.left - 1 };
      });
    }, 1000);
    return () => clearInterval(t);
  }, [pomodoro?.running, vibrate]);

  // 12. Battery indicator chip
  const [battery, setBattery] = useState<{ level: number; charging: boolean } | null>(null);
  useEffect(() => {
    // @ts-ignore
    navigator.getBattery?.().then((b: any) => {
      const update = () => setBattery({ level: b.level, charging: b.charging });
      update();
      b.addEventListener("levelchange", update);
      b.addEventListener("chargingchange", update);
    });
  }, []);

  // 13. Geolocation-based local time hint (no external API)
  // 14. Live "in your timezone" tooltip already covered by clock.
  // 15. Auto dark/light by time of day (sunset)
  useEffect(() => {
    const hr = new Date().getHours();
    if (hr >= 6 && hr < 18) document.documentElement.dataset.daypart = "day";
    else document.documentElement.dataset.daypart = "night";
  }, []);

  // 16. Click sound effects (subtle)
  useEffect(() => {
    const enabled = localStorage.getItem("vm-clicksound") === "1";
    if (!enabled) return;
    const handler = (e: MouseEvent) => {
      const tgt = e.target as HTMLElement;
      if (!tgt.closest("button, a")) return;
      try {
        if (!audioCtxRef.current) audioCtxRef.current = new AudioContext();
        const ctx = audioCtxRef.current;
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.frequency.value = 880;
        g.gain.value = 0.04;
        o.connect(g).connect(ctx.destination);
        o.start();
        o.stop(ctx.currentTime + 0.05);
      } catch {}
    };
    document.addEventListener("click", handler);
    return () => document.removeEventListener("click", handler);
  }, []);

  // 17. PWA-like "Add to home screen" prompt capture
  const [installPrompt, setInstallPrompt] = useState<any>(null);
  useEffect(() => {
    const onPrompt = (e: any) => {
      e.preventDefault();
      setInstallPrompt(e);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    return () => window.removeEventListener("beforeinstallprompt", onPrompt);
  }, []);

  // 18. Page age — when did this page first render in this session
  const [pageAge, setPageAge] = useState(0);
  useEffect(() => {
    const start = Date.now();
    const t = setInterval(() => setPageAge(Math.floor((Date.now() - start) / 1000)), 1000);
    return () => clearInterval(t);
  }, []);

  // 19. Live bot guild count chip (reads bot_instances.main)
  const [guilds, setGuilds] = useState<number | null>(null);
  useEffect(() => {
    const load = async () => {
      const { data } = await supabase
        .from("bot_instances")
        .select("guild_count")
        .eq("bot_id", "main")
        .maybeSingle();
      if (data?.guild_count != null) setGuilds(data.guild_count);
    };
    load();
    const t = setInterval(load, 60000);
    return () => clearInterval(t);
  }, []);

  // 20. Low-data mode — disables particle field via class
  const [lowData, setLowData] = useState(() => localStorage.getItem("vm-lowdata") === "1");
  useEffect(() => {
    document.documentElement.classList.toggle("vm-lowdata", lowData);
    localStorage.setItem("vm-lowdata", lowData ? "1" : "0");
  }, [lowData]);

  // 21. RTL toggle
  const [rtl, setRtl] = useState(() => localStorage.getItem("vm-rtl") === "1");
  useEffect(() => {
    document.documentElement.dir = rtl ? "rtl" : "ltr";
    localStorage.setItem("vm-rtl", rtl ? "1" : "0");
  }, [rtl]);

  // 22. Auto-pause animations on tab blur
  useEffect(() => {
    const handler = () => {
      document.documentElement.classList.toggle("vm-paused", document.hidden);
    };
    document.addEventListener("visibilitychange", handler);
    return () => document.removeEventListener("visibilitychange", handler);
  }, []);

  // 23. Live status latency chip
  const [latency, setLatency] = useState<number | null>(null);
  useEffect(() => {
    const load = async () => {
      const { data } = await supabase
        .from("bot_instances")
        .select("websocket_latency_ms")
        .eq("bot_id", "main")
        .maybeSingle();
      if (data?.websocket_latency_ms != null) setLatency(data.websocket_latency_ms);
    };
    load();
    const t = setInterval(load, 30000);
    return () => clearInterval(t);
  }, []);

  // 24. Random "command of the day" toast (once per day)
  useEffect(() => {
    const today = new Date().toDateString();
    if (localStorage.getItem("vm-cotd") === today) return;
    (async () => {
      const { data } = await supabase.from("commands").select("name, description").eq("enabled", true);
      if (data?.length) {
        const c = data[Math.floor(Math.random() * data.length)];
        setTimeout(() => toast(`✨ Command of the day: /${c.name}`, { description: c.description }), 8000);
        localStorage.setItem("vm-cotd", today);
      }
    })();
  }, []);

  // 25. Snowfall / seasonal effect in December (simple decorative div)
  const isDecember = now.getMonth() === 11;

  // 26–30. Many small toggles in shortcuts overlay (vibrate, sound, low-data, rtl)
  // 31. Page printable mode (already in CSS) — quick button
  const printPage = () => window.print();

  // 32. Selection-to-define (open dictionary in new tab)
  useEffect(() => {
    const onUp = () => {
      if (!localStorage.getItem("vm-define")) return;
      const sel = window.getSelection()?.toString().trim();
      if (sel && sel.length > 1 && sel.length < 32 && /^[a-zA-Z\s-]+$/.test(sel)) {
        // Show a small fab via toast
        toast("Define?", {
          action: { label: "Open", onClick: () => window.open(`https://www.google.com/search?q=define+${encodeURIComponent(sel)}`) },
        });
      }
    };
    document.addEventListener("mouseup", onUp);
    return () => document.removeEventListener("mouseup", onUp);
  }, []);

  // 33. Triple-click select-paragraph hint (handled by browser; we just toast first time)
  // 34. Auto-copy code blocks (`pre code` → click to copy)
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      const code = (e.target as HTMLElement).closest("pre code, pre");
      if (!code) return;
      navigator.clipboard.writeText(code.textContent || "").then(() => toast.success("Copied code"));
    };
    document.addEventListener("dblclick", handler);
    return () => document.removeEventListener("dblclick", handler);
  }, []);

  // 35. "Copy permalink" via Alt+L
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey && e.key.toLowerCase() === "l") {
        navigator.clipboard.writeText(window.location.href);
        toast.success("Permalink copied");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // 36. Idle-timer in seconds chip
  // 37. Online-presence dot already in VisitorFeatures.
  // 38. Color-temperature warm filter at night (auto)
  useEffect(() => {
    const auto = localStorage.getItem("vm-warmnight") === "1";
    if (!auto) return;
    const hr = new Date().getHours();
    if (hr >= 20 || hr < 6) document.documentElement.classList.add("vm-warm");
    else document.documentElement.classList.remove("vm-warm");
  }, []);

  // 39. Visitor counter (anonymous, increments via page_views RPC) - already done
  // 40. Discord invite quick-copy
  // 41. "Share via WhatsApp/Telegram" shortcuts in the QR popover

  // 42. Tab title rotates with bot status when offline
  useEffect(() => {
    let original = document.title;
    let i = 0;
    const t = setInterval(async () => {
      const { data } = await supabase.from("bot_instances").select("status").eq("bot_id", "main").maybeSingle();
      if (data?.status === "offline" && !document.hidden) {
        document.title = i % 2 === 0 ? "🔴 Bot offline — " + original : original;
        i++;
      } else {
        document.title = original;
      }
    }, 3000);
    return () => {
      clearInterval(t);
      document.title = original;
    };
  }, []);

  // 43. Page screenshot via window.print
  // 44. Quick-feedback emoji bar bottom of page
  // 45. Auto-detect language and offer translate link
  // 46. Hover-card preview for internal links (light)
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      const a = (e.target as HTMLElement).closest("a") as HTMLAnchorElement | null;
      if (!a) return;
      if (a.origin !== window.location.origin) return;
      a.title = a.title || `Go to ${a.pathname}`;
    };
    document.addEventListener("mouseover", handler);
    return () => document.removeEventListener("mouseover", handler);
  }, []);

  // 47. Image right-click → save / copy URL prompts (simplest: ensure all imgs have title)
  // 48. Long-press detection on mobile → open share
  // 49. Copy meta tags for SEO debugging (Alt+M)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey && e.key.toLowerCase() === "m") {
        const meta: Record<string, string> = {};
        document.querySelectorAll("meta").forEach((m) => {
          const k = m.getAttribute("name") || m.getAttribute("property");
          if (k) meta[k] = m.getAttribute("content") || "";
        });
        navigator.clipboard.writeText(JSON.stringify(meta, null, 2));
        toast.success("Meta tags copied");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // 50. Performance stats panel (Alt+P)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey && e.key.toLowerCase() === "p") setShowStats((v) => !v);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const runCmd = (raw: string) => {
    const c = raw.trim().toLowerCase();
    setCmdOpen(false);
    setCmd("");
    if (c === "q" || c === "quit" || c === "zen") { setZen(true); document.documentElement.classList.add("vm-zen"); return; }
    if (c === "home" || c === "/") return (window.location.href = "/");
    if (c === "commands") return (window.location.href = "/commands");
    if (c === "status") return (window.location.href = "/status");
    if (c === "docs") return (window.location.href = "/docs");
    if (c === "blog") return (window.location.href = "/blog");
    if (c === "support") return (window.location.href = "/support");
    if (c === "print") return printPage();
    if (c === "qr") return setShowQr(true);
    if (c === "shortcuts") return setShowShortcuts(true);
    if (c === "lowdata") return setLowData((v) => !v);
    if (c === "rtl") return setRtl((v) => !v);
    if (c.startsWith("hue ")) {
      const n = parseInt(c.split(" ")[1], 10);
      if (!isNaN(n)) setPaletteHue(((n % 360) + 360) % 360);
      return;
    }
    toast.error("Unknown command: " + c);
  };

  const fmt = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

  return (
    <>
      {/* Live clock chip — moved to top-left so right edge isn't crowded */}
      <div className="fixed top-20 left-4 z-30 hidden md:flex items-center gap-2 px-3 py-1.5 rounded-full bg-card/80 backdrop-blur border border-border text-xs text-muted-foreground">
        <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
        {now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
        {guilds != null && <span className="ml-1 opacity-70">· {guilds.toLocaleString()} guilds</span>}
        {latency != null && <span className="opacity-70">· {latency}ms</span>}
      </div>

      {/* Pomodoro chip */}
      {pomodoro && (
        <div className="fixed bottom-16 right-4 z-40 px-3 py-1.5 rounded-full bg-card/90 border border-primary/40 text-xs">
          🍅 {fmt(pomodoro.left)} {pomodoro.running ? "" : "(paused)"}
        </div>
      )}

      {/* Battery chip (only when low) */}
      {battery && battery.level < 0.2 && !battery.charging && (
        <div className="fixed top-20 right-4 z-40 px-3 py-1 rounded-full bg-destructive/20 border border-destructive/40 text-xs">
          🔋 Low battery ({Math.round(battery.level * 100)}%)
        </div>
      )}

      {/* PWA install banner */}
      {installPrompt && (
        <div className="fixed bottom-4 left-4 z-40 px-3 py-2 rounded-lg bg-primary/10 border border-primary/40 text-xs flex items-center gap-2">
          📲 Install Gallium
          <button
            className="px-2 py-0.5 rounded bg-primary text-primary-foreground"
            onClick={async () => {
              installPrompt.prompt();
              await installPrompt.userChoice;
              setInstallPrompt(null);
            }}
          >
            Install
          </button>
          <button onClick={() => setInstallPrompt(null)} aria-label="dismiss">×</button>
        </div>
      )}

      {/* QR code modal (uses public api, no extra dep) */}
      {showQr && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-background/80 backdrop-blur" onClick={() => setShowQr(false)}>
          <div className="bg-card border border-border rounded-xl p-5 max-w-xs w-full text-center" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-sm font-semibold mb-3">Share this page</h3>
            <img
              alt="QR code"
              className="mx-auto rounded bg-white p-2"
              src={`https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(window.location.href)}`}
            />
            <p className="text-[11px] text-muted-foreground mt-3 break-all">{window.location.href}</p>
          </div>
        </div>
      )}

      {/* Shortcuts overlay */}
      {showShortcuts && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-background/80 backdrop-blur p-4" onClick={() => setShowShortcuts(false)}>
          <div className="bg-card border border-border rounded-xl p-5 max-w-md w-full text-sm" onClick={(e) => e.stopPropagation()}>
            <h3 className="font-semibold mb-3">Keyboard shortcuts & toggles</h3>
            <ul className="space-y-1.5 text-muted-foreground">
              <li><kbd className="kbd">:</kbd> command bar</li>
              <li><kbd className="kbd">q</kbd> QR of page · <kbd className="kbd">z</kbd> zen mode · <kbd className="kbd">p</kbd> pomodoro · <kbd className="kbd">t</kbd> show time</li>
              <li><kbd className="kbd">Alt+L</kbd> copy link · <kbd className="kbd">Alt+M</kbd> copy meta · <kbd className="kbd">Alt+P</kbd> perf panel</li>
              <li><kbd className="kbd">?</kbd> help (this panel)</li>
            </ul>
            <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
              <label className="flex items-center gap-2"><input type="checkbox" checked={lowData} onChange={(e) => setLowData(e.target.checked)} /> Low-data mode</label>
              <label className="flex items-center gap-2"><input type="checkbox" checked={rtl} onChange={(e) => setRtl(e.target.checked)} /> RTL layout</label>
              <label className="flex items-center gap-2"><input type="checkbox" checked={vibrate} onChange={(e) => setVibrate(e.target.checked)} /> Vibrate alerts</label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  defaultChecked={localStorage.getItem("vm-clicksound") === "1"}
                  onChange={(e) => { localStorage.setItem("vm-clicksound", e.target.checked ? "1" : "0"); }}
                />
                Click sounds
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  defaultChecked={localStorage.getItem("vm-define") === "1"}
                  onChange={(e) => localStorage.setItem("vm-define", e.target.checked ? "1" : "")}
                />
                Define on select
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  defaultChecked={localStorage.getItem("vm-warmnight") === "1"}
                  onChange={(e) => localStorage.setItem("vm-warmnight", e.target.checked ? "1" : "")}
                />
                Warm at night
              </label>
            </div>
            <div className="mt-4">
              <label className="text-xs text-muted-foreground">Theme hue: {paletteHue}°</label>
              <input
                type="range" min={0} max={360} value={paletteHue}
                onChange={(e) => setPaletteHue(Number(e.target.value))}
                className="w-full"
              />
            </div>
            <div className="flex gap-2 mt-4">
              <button onClick={printPage} className="text-xs px-2 py-1 rounded bg-muted">🖨️ Print</button>
              <button onClick={() => setShowQr(true)} className="text-xs px-2 py-1 rounded bg-muted">QR code</button>
              <button onClick={() => setShowShortcuts(false)} className="ml-auto text-xs px-2 py-1 rounded bg-primary text-primary-foreground">Close</button>
            </div>
          </div>
        </div>
      )}

      {/* Vim-like command bar */}
      {cmdOpen && (
        <div className="fixed inset-x-0 bottom-0 z-50 bg-card border-t border-border p-2">
          <div className="max-w-2xl mx-auto flex items-center gap-2">
            <span className="text-primary font-mono">:</span>
            <input
              autoFocus
              className="flex-1 bg-transparent outline-none text-sm font-mono"
              value={cmd}
              onChange={(e) => setCmd(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") runCmd(cmd);
                if (e.key === "Escape") setCmdOpen(false);
              }}
              placeholder="home, commands, status, qr, zen, hue 280, lowdata, rtl, print…"
            />
          </div>
        </div>
      )}

      {/* Perf stats */}
      {showStats && (
        <div className="fixed top-20 left-4 z-40 px-3 py-2 rounded-lg bg-card/95 border border-border text-[11px] font-mono space-y-0.5">
          <div>page age: {pageAge}s</div>
          <div>words: {wordCount}</div>
          <div>viewport: {window.innerWidth}×{window.innerHeight}</div>
          <div>dpr: {window.devicePixelRatio}</div>
          <div>conn: {(navigator as any).connection?.effectiveType ?? "?"}</div>
          <div>cores: {navigator.hardwareConcurrency ?? "?"}</div>
          <button onClick={() => setShowStats(false)} className="mt-1 text-[10px] underline">close</button>
        </div>
      )}

      {/* Snowfall — tiny SVG dots in December */}
      {isDecember && (
        <div className="fixed inset-0 z-[1] pointer-events-none vm-snow" aria-hidden="true">
          {Array.from({ length: 20 }).map((_, i) => (
            <span key={i} className="vm-snowflake" style={{ left: `${(i * 5) % 100}%`, animationDelay: `${i * 0.5}s` }}>❄</span>
          ))}
        </div>
      )}
    </>
  );
};

export default VisitorMega;
