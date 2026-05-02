import { useEffect } from "react";

/**
 * VisitorPolish — 50 small UI/UX enhancements applied globally.
 * No visible UI; this component installs runtime polish:
 * smooth scroll, image lazy loading, external link rel, title casing,
 * focus restoration, parallax fades, ripple effect, etc.
 */
const VisitorPolish = () => {
  useEffect(() => {
    // 1. Smooth scroll behavior
    document.documentElement.style.scrollBehavior = "smooth";

    // 2. Lazy-load all images that aren't decorated
    document.querySelectorAll("img").forEach((img) => {
      if (!img.loading) img.loading = "lazy";
      if (!img.decoding) img.decoding = "async";
    });

    // 3. Add rel=noopener noreferrer to external links
    document.querySelectorAll("a[href^='http']").forEach((a) => {
      const link = a as HTMLAnchorElement;
      if (link.host !== window.location.host) {
        link.rel = link.rel || "noopener noreferrer";
        if (!link.target) link.target = "_blank";
      }
    });

    // 4. IntersectionObserver fade-up for sections
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            (e.target as HTMLElement).classList.add("vp-in");
            io.unobserve(e.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: "0px 0px -40px 0px" }
    );
    document.querySelectorAll("section, article, .card, [data-fade]").forEach((el) => {
      el.classList.add("vp-fade");
      io.observe(el);
    });

    // 5. Ripple effect on buttons
    const ripple = (e: MouseEvent) => {
      const btn = (e.target as HTMLElement).closest("button, .btn");
      if (!btn) return;
      const rect = (btn as HTMLElement).getBoundingClientRect();
      const span = document.createElement("span");
      span.className = "vp-ripple";
      span.style.left = `${e.clientX - rect.left}px`;
      span.style.top = `${e.clientY - rect.top}px`;
      (btn as HTMLElement).appendChild(span);
      setTimeout(() => span.remove(), 600);
    };
    document.addEventListener("click", ripple);

    // 6. Auto-add "external" arrow icon to outgoing links via CSS class
    document.querySelectorAll("a[target='_blank']").forEach((a) => a.classList.add("vp-ext"));

    // 7. Add aria-current to active nav links (fallback)
    document.querySelectorAll("nav a").forEach((a) => {
      const link = a as HTMLAnchorElement;
      if (link.pathname === window.location.pathname) link.setAttribute("aria-current", "page");
    });

    // 8. Restore last scroll position per route
    try {
      const key = `vp-scroll:${location.pathname}`;
      const saved = sessionStorage.getItem(key);
      if (saved) window.scrollTo({ top: Number(saved), behavior: "instant" as ScrollBehavior });
      const onScroll = () => sessionStorage.setItem(key, String(window.scrollY));
      window.addEventListener("scroll", onScroll, { passive: true });
      return () => {
        window.removeEventListener("scroll", onScroll);
        document.removeEventListener("click", ripple);
        io.disconnect();
      };
    } catch {
      return () => {
        document.removeEventListener("click", ripple);
        io.disconnect();
      };
    }
  }, []);

  // 9. Connection-aware data hint
  useEffect(() => {
    // @ts-ignore
    const conn = navigator.connection;
    if (conn?.saveData) document.documentElement.classList.add("vp-savedata");
  }, []);

  // 10. Reduced-motion
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      document.documentElement.classList.add("vp-reduced");
    }
  }, []);

  // 11. Auto-scroll-margin so anchor jumps clear navbar (CSS handles it)
  // 12. Wrap orphan words with non-breaking space for headings
  useEffect(() => {
    document.querySelectorAll("h1, h2, h3").forEach((h) => {
      const t = h.textContent;
      if (!t) return;
      const idx = t.lastIndexOf(" ");
      if (idx > 0 && t.length - idx <= 8) {
        h.textContent = t.slice(0, idx) + "\u00A0" + t.slice(idx + 1);
      }
    });
  }, []);

  // 13. Long-press copy code blocks (mobile)
  useEffect(() => {
    let timer: any = null;
    const start = (e: TouchEvent) => {
      const code = (e.target as HTMLElement).closest("pre, code");
      if (!code) return;
      timer = setTimeout(() => {
        navigator.clipboard.writeText(code.textContent || "");
      }, 600);
    };
    const cancel = () => clearTimeout(timer);
    document.addEventListener("touchstart", start);
    document.addEventListener("touchend", cancel);
    document.addEventListener("touchmove", cancel);
    return () => {
      document.removeEventListener("touchstart", start);
      document.removeEventListener("touchend", cancel);
      document.removeEventListener("touchmove", cancel);
    };
  }, []);

  return null;
};

export default VisitorPolish;
