import { useEffect, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";

// Lightweight click-sound playground. Off by default.
const SoundToggle = () => {
  const [enabled, setEnabled] = useState(() => localStorage.getItem("sfx") === "1");

  useEffect(() => {
    if (!enabled) return;
    const ctx = typeof window !== "undefined" && "AudioContext" in window ? new AudioContext() : null;
    if (!ctx) return;
    const beep = () => {
      try {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.frequency.value = 880;
        g.gain.value = 0.04;
        o.connect(g); g.connect(ctx.destination);
        o.start();
        g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.08);
        o.stop(ctx.currentTime + 0.09);
      } catch { /* */ }
    };
    const handler = (e: MouseEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest("button, a, [role=button]")) beep();
    };
    document.addEventListener("click", handler);
    return () => { document.removeEventListener("click", handler); ctx.close(); };
  }, [enabled]);

  const toggle = () => {
    const next = !enabled;
    setEnabled(next);
    localStorage.setItem("sfx", next ? "1" : "0");
  };

  return (
    <button
      onClick={toggle}
      title={enabled ? "Mute UI sounds" : "Enable UI sounds"}
      className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
    >
      {enabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
    </button>
  );
};

export default SoundToggle;
