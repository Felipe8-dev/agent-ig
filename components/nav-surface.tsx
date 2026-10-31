"use client";

import { useEffect, useRef, useState } from "react";

// The landing's menu blends into the lime hero and turns dark once the sections below reach it. Starts on the hero,
// which is what the page shows first, so nothing flashes.
export function NavSurface({ heroId, children }: { heroId: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [onHero, setOnHero] = useState(true);

  useEffect(() => {
    const hero = document.getElementById(heroId);
    if (!hero || !ref.current) return;
    // Watches only the thin line behind the middle of the bar.
    const middle = ref.current.offsetHeight / 2;
    const observer = new IntersectionObserver(([entry]) => setOnHero(entry.isIntersecting), {
      rootMargin: `-${middle}px 0px -${window.innerHeight - middle - 1}px 0px`,
    });
    observer.observe(hero);
    return () => observer.disconnect();
  }, [heroId]);

  return (
    <div ref={ref} className="nav-matte" data-on-hero={onHero ? "" : undefined}>
      {children}
    </div>
  );
}
