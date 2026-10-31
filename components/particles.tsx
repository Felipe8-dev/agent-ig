"use client";

import { useEffect, useRef } from "react";

type Dot = { x: number; y: number; shiftX: number; shiftY: number; size: number; alpha: number; maxAlpha: number; dx: number; dy: number; pull: number };

// Drifting specks that lean toward the pointer, adapted from Magic UI's Particles (MIT, magicui.design). Rewritten to
// stop while off screen, thin out on phones and stand still for anyone who prefers reduced motion.
export function Particles({ color, quantity = 70, className = "" }: { color: string; quantity?: number; className?: string }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const box = boxRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!box || !canvas || !ctx) return;

    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const mouse = { x: 0, y: 0 };
    let w = 0;
    let h = 0;
    let dots: Dot[] = [];
    let frame = 0;
    let visible = false;

    const newDot = (): Dot => ({
      x: Math.random() * w,
      y: Math.random() * h,
      shiftX: 0,
      shiftY: 0,
      size: Math.random() * 2 + 0.6,
      alpha: 0,
      maxAlpha: Math.random() * 0.5 + 0.15,
      dx: (Math.random() - 0.5) * 0.25,
      dy: (Math.random() - 0.5) * 0.25,
      pull: 0.1 + Math.random() * 4,
    });

    const draw = (dot: Dot) => {
      ctx.globalAlpha = dot.alpha;
      ctx.beginPath();
      ctx.arc(dot.x + dot.shiftX, dot.y + dot.shiftY, dot.size, 0, Math.PI * 2);
      ctx.fill();
    };

    const resize = () => {
      w = box.offsetWidth;
      h = box.offsetHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = color;
      dots = Array.from({ length: w < 640 ? Math.ceil(quantity / 2) : quantity }, newDot);
      if (still) {
        for (const dot of dots) {
          dot.alpha = dot.maxAlpha;
          draw(dot);
        }
      }
    };

    const tick = () => {
      frame = 0;
      if (!visible) return;
      ctx.clearRect(0, 0, w, h);
      dots = dots.map((dot) => {
        // Fades out near the edges, so specks never pop in or out.
        const edge = Math.min(dot.x, w - dot.x, dot.y, h - dot.y);
        const fade = Math.max(0, Math.min(1, edge / 20));
        dot.alpha = fade < 1 ? dot.maxAlpha * fade : Math.min(dot.maxAlpha, dot.alpha + 0.02);
        dot.x += dot.dx;
        dot.y += dot.dy;
        dot.shiftX += (mouse.x / (50 / dot.pull) - dot.shiftX) / 50;
        dot.shiftY += (mouse.y / (50 / dot.pull) - dot.shiftY) / 50;
        draw(dot);
        return dot.x < 0 || dot.x > w || dot.y < 0 || dot.y > h ? newDot() : dot;
      });
      frame = requestAnimationFrame(tick);
    };

    const onMove = (e: PointerEvent) => {
      const rect = box.getBoundingClientRect();
      const x = e.clientX - rect.left - w / 2;
      const y = e.clientY - rect.top - h / 2;
      if (Math.abs(x) < w / 2 && Math.abs(y) < h / 2) {
        mouse.x = x;
        mouse.y = y;
      }
    };

    resize();
    const sizes = new ResizeObserver(resize);
    sizes.observe(box);
    if (still) return () => sizes.disconnect();

    const seen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !frame) frame = requestAnimationFrame(tick);
    });
    seen.observe(box);
    window.addEventListener("pointermove", onMove, { passive: true });

    return () => {
      sizes.disconnect();
      seen.disconnect();
      window.removeEventListener("pointermove", onMove);
      cancelAnimationFrame(frame);
    };
  }, [color, quantity]);

  return (
    <div ref={boxRef} aria-hidden className={`pointer-events-none absolute inset-0 ${className}`}>
      <canvas ref={canvasRef} className="size-full" />
    </div>
  );
}
