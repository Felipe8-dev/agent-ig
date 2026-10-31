"use client";

import { useEffect, useRef } from "react";

// A statement that lights up word by word as it crosses the screen. Words stay fully lit until the script takes over,
// and for anyone who prefers reduced motion.
export function TaglineReveal({ text }: { text: string }) {
  const ref = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const words = Array.from(el.querySelectorAll("span"));
    let frame = 0;
    const update = () => {
      frame = 0;
      const box = el.getBoundingClientRect();
      const span = window.innerHeight * 0.55 + box.height;
      const progress = (window.innerHeight * 0.85 - box.top) / span;
      const lit = Math.floor(progress * (words.length + 1));
      words.forEach((word, i) => word.classList.toggle("is-dim", i >= lit));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <p ref={ref} className="tagline text-balance font-display text-4xl font-semibold leading-tight tracking-tight sm:text-6xl sm:leading-[1.08]">
      {text.split(" ").map((word, i) => (
        <span key={i}>{word} </span>
      ))}
    </p>
  );
}
