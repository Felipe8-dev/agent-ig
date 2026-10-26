"use client";

import { useFormStatus } from "react-dom";
import { Spinner } from "./spinner";

// A submit button that says it is working: its content gives way to a spinner (same width, nothing jumps)
// until the server action it belongs to finishes.
export function SubmitButton({
  children,
  className,
  label,
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { label?: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      {...rest}
      type="submit"
      disabled={pending || rest.disabled}
      aria-busy={pending}
      aria-label={rest["aria-label"] ?? label}
      className={`relative ${className ?? ""}`}
    >
      <span className={`inline-flex items-center justify-center gap-2 ${pending ? "invisible" : ""}`}>{children}</span>
      {pending && (
        <span className="absolute inset-0 grid place-items-center">
          <Spinner className="size-4" />
        </span>
      )}
    </button>
  );
}
