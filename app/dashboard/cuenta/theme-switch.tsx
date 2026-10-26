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
    <div role="radiogroup" aria-label="Tema de la interfaz" className="grid max-w-md grid-cols-3 gap-2">
      {OPTIONS.map((o) => {
        const selected = theme === o.id;
        return (
          <button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => choose(o.id)}
            className={`flex flex-col items-center gap-2 rounded-lg border px-3 py-3.5 text-sm transition ${
              selected
                ? "border-limetext/70 bg-raised text-white"
                : "border-line bg-panel text-muted hover:border-zinc-600 hover:text-white"
            }`}
          >
            <Icon name={o.icon} className={`size-5 ${selected ? "text-limetext" : ""}`} />
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
