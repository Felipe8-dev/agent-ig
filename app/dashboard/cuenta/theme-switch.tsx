"use client";

import { useSyncExternalStore } from "react";
import { Icon, type IconName } from "@/components/icons";

type Theme = "system" | "dark" | "light";

const OPTIONS: { id: Theme; label: string; icon: IconName }[] = [
  { id: "system", label: "Sistema", icon: "monitor" },
  { id: "dark", label: "Oscuro", icon: "moon" },
  { id: "light", label: "Claro", icon: "sun" },
];

// The shell reads data-theme; dark is the default and has no attribute.
function apply(theme: Theme) {
  const shell = document.querySelector(".app-shell");
  if (theme === "dark") shell?.removeAttribute("data-theme");
  else shell?.setAttribute("data-theme", theme);
}

const listeners = new Set<() => void>();
const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => void listeners.delete(cb);
};

function read(): Theme {
  try {
    const saved = localStorage.getItem("theme");
    return saved === "system" || saved === "light" ? saved : "dark";
  } catch {
    return "dark";
  }
}

export function ThemeSwitch() {
  const theme = useSyncExternalStore(subscribe, read, () => "dark" as Theme);

  function choose(next: Theme) {
    apply(next);
    try {
      if (next === "dark") localStorage.removeItem("theme");
      else localStorage.setItem("theme", next);
    } catch {}
    listeners.forEach((cb) => cb());
  }

  return (
    <div role="radiogroup" aria-label="Tema de la interfaz" className="grid w-full grid-cols-3 gap-3">
      {OPTIONS.map((o) => {
        const selected = theme === o.id;
        return (
          <button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => choose(o.id)}
            className={`group flex min-w-0 flex-col items-center gap-3 rounded-2xl border p-3 text-center text-sm transition ${
              selected
                ? "border-limetext bg-raised text-white ring-4 ring-limetext/10"
                : "border-line bg-panel text-muted hover:border-zinc-600 hover:text-white"
            }`}
          >
            <Preview theme={o.id} />
            <span className="flex items-center justify-center gap-1.5 font-medium">
              <Icon name={o.icon} className={`size-4 ${selected ? "text-limetext" : ""}`} />
              {o.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}

// A miniature of each theme, in fixed colours so it looks the same whichever theme is active.
function Preview({ theme }: { theme: Theme }) {
  const dark = { page: "#0a0a0a", card: "#1a1a1a", line: "#2a2a2a" };
  const light = { page: "#edf0f4", card: "#ffffff", line: "#dde3eb" };
  const half = (c: typeof dark) => (
    <div className="flex h-full w-full flex-col gap-1.5 p-2.5" style={{ background: c.page }}>
      <span className="h-1.5 w-1/2 rounded-full" style={{ background: c.line }} />
      <span className="flex-1 rounded-md" style={{ background: c.card }} />
      <span className="h-1.5 w-1/3 rounded-full bg-[#c8f03a]" />
    </div>
  );
  return (
    <span className="flex aspect-[16/10] w-full overflow-hidden rounded-xl ring-1 ring-black/10" aria-hidden>
      {theme === "system" ? (
        <>
          <span className="w-1/2 overflow-hidden">{half(light)}</span>
          <span className="w-1/2 overflow-hidden">{half(dark)}</span>
        </>
      ) : (
        half(theme === "dark" ? dark : light)
      )}
    </span>
  );
}
