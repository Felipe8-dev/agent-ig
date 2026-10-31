"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "./icons";

// Wraps a looping CSS-animated scene: stops it while it is off screen and gives the visitor a pause button.
export function ScenePlayer({ className, buttonClassName, children }: { className: string; buttonClassName: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(false);
  const [offscreen, setOffscreen] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => setOffscreen(!entry.isIntersecting));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} className={`relative mx-auto w-full max-w-xl ${className}`} data-paused={paused || offscreen ? "" : undefined}>
      {children}
      <button
        type="button"
        onClick={() => setPaused((p) => !p)}
        aria-label={paused ? "Reanudar animación" : "Pausar animación"}
        className={`absolute grid size-9 place-items-center rounded-full bg-ink text-lime transition hover:bg-zinc-800 motion-reduce:hidden ${buttonClassName}`}
      >
        <Icon name={paused ? "play" : "pause"} className="size-4" />
      </button>
    </div>
  );
}
