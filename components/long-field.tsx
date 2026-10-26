"use client";

import { useState } from "react";
import { field } from "./ui";

// A long text field with a live character count, so the limit is never a surprise.
export function LongField({
  id,
  name,
  defaultValue = "",
  rows = 6,
  maxLength,
  placeholder,
  inputRef,
}: {
  id: string;
  name: string;
  defaultValue?: string;
  rows?: number;
  maxLength: number;
  placeholder?: string;
  inputRef?: React.Ref<HTMLTextAreaElement>;
}) {
  const [length, setLength] = useState(defaultValue.length);
  return (
    <div className="relative">
      <textarea
        id={id}
        ref={inputRef}
        name={name}
        rows={rows}
        defaultValue={defaultValue}
        maxLength={maxLength}
        placeholder={placeholder}
        onInput={(e) => setLength(e.currentTarget.value.length)}
        className={`${field} min-h-32 resize-y pb-9 leading-relaxed`}
      />
      <span
        className={`pointer-events-none absolute bottom-3 right-4 text-[11px] tabular-nums ${
          length > maxLength * 0.9 ? "text-red-400" : "text-muted"
        }`}
        aria-live="off"
      >
        {length.toLocaleString("es")} / {maxLength.toLocaleString("es")}
      </span>
    </div>
  );
}
