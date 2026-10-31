"use client";

import { useEffect } from "react";

// Makes everything marked data-reveal rise into place the first time it scrolls into view; children of data-reveal-group
// follow one another. Nothing is hidden until this runs, so the page reads fine without scripts, and whatever already
// shows on load is left alone so nothing blinks.
export function ScrollReveal() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    document.querySelectorAll<HTMLElement>("[data-reveal-group]").forEach((group) => {
      Array.from(group.children).forEach((child, i) => {
        const el = child as HTMLElement;
        el.dataset.reveal = "";
        el.style.setProperty("--reveal-delay", `${Math.min(i * 70, 280)}ms`);
      });
    });

    const pending = Array.from(document.querySelectorAll<HTMLElement>("[data-reveal]")).filter(
      (el) => el.getBoundingClientRect().top > window.innerHeight * 0.92,
    );

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const el = entry.target as HTMLElement;
          observer.unobserve(el);
          el.classList.add("reveal-in");
          // Once settled it holds no transform, which could otherwise shift what is drawn inside it.
          const settle = (e: TransitionEvent) => {
            if (e.target !== el) return;
            el.removeEventListener("transitionend", settle);
            el.classList.remove("reveal-wait", "reveal-in");
          };
          el.addEventListener("transitionend", settle);
        }
      },
      { threshold: 0.08, rootMargin: "0px 0px -8% 0px" },
    );
    for (const el of pending) {
      el.classList.add("reveal-wait");
      observer.observe(el);
    }
    return () => observer.disconnect();
  }, []);

  return null;
}
