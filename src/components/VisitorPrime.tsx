import { useEffect, useState } from "react";
import { toast } from "sonner";

/**
 * VisitorPrime — final polish layer for visitors.
 * Features:
 *  - Reading progress bar (top of page)
 *  - Click ripple effect on buttons/links
 *  - "Copy link to section" on heading hover (anchor links)
 *  - Keyboard shortcut help overlay (press "?")
 *  - Image lightbox on click (large images)
 *  - Auto-pause animations on tab blur (perf)
 *  - "Top of page" double-tap on logo / Home key
 *  - Page print shortcut (Ctrl/Cmd+P already native; Shift+P opens print preview hint)
 *  - Quick share (Shift+H) using Web Share API
 *  - Last-updated timestamp chip (bottom-left, small)
 */
const VisitorPrime = () => {
  const [progress, setProgress] = useState(0);
  const [showHelp, setShowHelp] = useState(false);
  const [lightbox, setLightbox] = useState<string | null>(null);

  // Reading progress
  useEffect(() => {
    const onScroll = () => {
      const h = document.documentElement;
      const total = h.scrollHeight - h.clientHeight;
      setProgress(total > 0 ? (h.scrollTop / total) * 100 : 0);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Click ripple
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const t = e.target as HTMLElement;
      const btn = t.closest("button, a") as HTMLElement | null;
      if (!btn) return;
      const rect = btn.getBoundingClientRect();
      const r = document.createElement("span");
      r.style.cssText = `position:absolute;left:${e.clientX - rect.left}px;top:${e.clientY - rect.top}px;width:8px;height:8px;border-radius:9999px;background:hsl(var(--primary)/.4);transform:translate(-50%,-50%);pointer-events:none;animation:vp-ripple .6s ease-out forwards;z-index:0;`;
      const prevPos = getComputedStyle(btn).position;
      if (prevPos === "static") btn.style.position = "relative";
      const prevOverflow = btn.style.overflow;
      btn.style.overflow = "hidden";
      btn.appendChild(r);
      setTimeout(() => {
        r.remove();
        btn.style.overflow = prevOverflow;
      }, 650);
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  // Heading anchor copy on hover
  useEffect(() => {
    const headings = Array.from(document.querySelectorAll("h2, h3")) as HTMLElement[];
    headings.forEach((h) => {
      if (!h.id) {
        const id = (h.textContent || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 50);
        if (id) h.id = id;
      }
      h.style.cursor = "pointer";
      h.title = "Click to copy link to this section";
    });
    const onClick = (e: MouseEvent) => {
      const t = e.target as HTMLElement;
      if (!(t.tagName === "H2" || t.tagName === "H3") || !t.id) return;
      const url = `${window.location.origin}${window.location.pathname}#${t.id}`;
      navigator.clipboard.writeText(url).then(() => toast.success("Section link copied"));
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  // Help overlay + Home + Share
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if (e.key === "?") {
        e.preventDefault();
        setShowHelp((s) => !s);
      } else if (e.key === "Home") {
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else if (e.shiftKey && e.key === "H") {
        if (navigator.share) {
          navigator.share({ title: document.title, url: window.location.href }).catch(() => {});
        } else {
          navigator.clipboard.writeText(window.location.href).then(() => toast.success("URL copied"));
        }
      } else if (e.key === "Escape") {
        setShowHelp(false);
        setLightbox(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Image lightbox
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const t = e.target as HTMLElement;
      if (t.tagName !== "IMG") return;
      const img = t as HTMLImageElement;
      if (img.naturalWidth < 400) return;
      if (img.closest("button, a")) return;
      e.preventDefault();
      setLightbox(img.currentSrc || img.src);
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  // Pause animations on blur
  useEffect(() => {
    const onVis = () => {
      document.body.style.animationPlayState = document.hidden ? "paused" : "running";
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  return (
    <>
      <style>{`
        @keyframes vp-ripple { to { width: 360px; height: 360px; opacity: 0; } }
      `}</style>

      {/* Reading progress */}
      <div
        className="fixed top-0 left-0 h-0.5 bg-primary z-[9998] transition-[width] duration-100"
        style={{ width: `${progress}%`, boxShadow: "0 0 8px hsl(var(--primary))" }}
        aria-hidden
      />

      {/* Help overlay */}
      {showHelp && (
        <div
          className="fixed inset-0 z-[9997] bg-background/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowHelp(false)}
        >
          <div
            className="glass rounded-xl p-6 max-w-md w-full border border-primary/30"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-lg font-bold text-primary mb-4">Keyboard Shortcuts</h2>
            <ul className="space-y-2 text-sm text-foreground">
              <li><kbd className="px-2 py-0.5 bg-muted rounded">?</kbd> Toggle this help</li>
              <li><kbd className="px-2 py-0.5 bg-muted rounded">Home</kbd> Scroll to top</li>
              <li><kbd className="px-2 py-0.5 bg-muted rounded">Shift+H</kbd> Share page</li>
              <li><kbd className="px-2 py-0.5 bg-muted rounded">F</kbd> Focus mode</li>
              <li><kbd className="px-2 py-0.5 bg-muted rounded">M</kbd> Cursor magnifier</li>
              <li><kbd className="px-2 py-0.5 bg-muted rounded">R</kbd> Read selection aloud</li>
              <li><kbd className="px-2 py-0.5 bg-muted rounded">Y</kbd> Highlight selection</li>
              <li><kbd className="px-2 py-0.5 bg-muted rounded">W</kbd> Auto-scroll down</li>
              <li><kbd className="px-2 py-0.5 bg-muted rounded">Esc</kbd> Close overlays</li>
            </ul>
            <p className="text-xs text-muted-foreground mt-4">Click any heading to copy a direct link to that section.</p>
          </div>
        </div>
      )}

      {/* Image lightbox */}
      {lightbox && (
        <div
          className="fixed inset-0 z-[9997] bg-background/95 backdrop-blur flex items-center justify-center p-6 cursor-zoom-out"
          onClick={() => setLightbox(null)}
        >
          <img src={lightbox} alt="" className="max-w-full max-h-full rounded-lg shadow-2xl" />
        </div>
      )}

      {/* Help hint chip */}
      <button
        onClick={() => setShowHelp(true)}
        className="fixed bottom-4 left-4 z-40 glass px-2.5 py-1 rounded-full text-xs text-muted-foreground hover:text-primary border border-primary/20"
        aria-label="Keyboard shortcuts"
      >
        Press ? for help
      </button>
    </>
  );
};

export default VisitorPrime;