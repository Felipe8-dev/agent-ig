"use client";

import { useActionState } from "react";
import { btnSecondary } from "@/components/ui";
import { uploadDocument } from "../../actions";

export function DocumentUpload({ botId }: { botId: string }) {
  const [state, action, pending] = useActionState(uploadDocument.bind(null, botId), undefined);

  return (
    <form action={action} className="flex flex-col gap-2">
      <div className="flex flex-col gap-2 rounded-xl border border-dashed border-line p-3 sm:flex-row sm:items-center">
        <input
          name="file"
          type="file"
          accept=".pdf,.txt,.md,.csv"
          required
          className="min-w-0 flex-1 text-sm text-muted file:mr-3 file:rounded-lg file:border-0 file:bg-raised file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-white"
        />
        <button disabled={pending} className={btnSecondary}>
          {pending ? "Subiendo..." : "Subir"}
        </button>
      </div>
      <p className="text-xs text-zinc-600">PDF, TXT, MD o CSV · máximo 4 MB</p>
      {state?.error && <p className="text-sm text-red-400">{state.error}</p>}
    </form>
  );
}
