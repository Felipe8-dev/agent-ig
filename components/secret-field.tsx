"use client";

import { useState } from "react";
import { Icon } from "./icons";
import { field } from "./ui";

// A key or password field with a show/hide button.
export function SecretField({
  name,
  placeholder,
  autoComplete = "off",
  required,
  minLength,
  maxLength,
}: {
  name: string;
  placeholder?: string;
  autoComplete?: string;
  required?: boolean;
  minLength?: number;
  maxLength?: number;
}) {
  const [shown, setShown] = useState(false);
  return (
    <div className="relative">
      <input
        name={name}
        type={shown ? "text" : "password"}
        autoComplete={autoComplete}
        placeholder={placeholder}
        spellCheck={false}
        required={required}
        minLength={minLength}
        maxLength={maxLength}
        className={`${field} pr-12 font-mono`}
      />
      <button
        type="button"
        onClick={() => setShown((s) => !s)}
        aria-label={shown ? "Ocultar" : "Mostrar"}
        aria-pressed={shown}
        className="absolute right-2 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-lg text-muted transition hover:bg-raised hover:text-white"
      >
        <Icon name={shown ? "eyeOff" : "eye"} className="size-4" />
      </button>
    </div>
  );
}
