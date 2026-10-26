"use client";

import { useRef, useState } from "react";
import { MIN_CONTEXT } from "@/lib/bot-validation";
import { PROVIDERS, isProvider } from "@/lib/providers";
import { BotForm } from "./bot-form";
import type { PendingDoc } from "./pending-documents";
import { TestChat, type Draft } from "./test-chat";

type Props = Parameters<typeof BotForm>[0];

// The form and the phone side by side, from the first moment: the phone tests the bot with what is on the form at
// that instant, whether the bot already exists or is still being made. Until there is something to test, the phone
// says what is missing instead of answering.
export function BotWorkspace({ mode, bot, accounts, documents, avatars }: Omit<Props, "formRef" | "onNameChange">) {
  const form = useRef<HTMLFormElement>(null);
  const [name, setName] = useState(bot.name);
  const [pending, setPending] = useState<PendingDoc[]>([]);
  const [values, setValues] = useState<Record<string, string>>({
    context: bot.context,
    provider: bot.provider,
    api_key: "",
  });

  // Read from the form only when a message is sent.
  function getDraft(): Draft | null {
    const f = form.current;
    if (!f) return null;
    const d = new FormData(f);
    const v = (k: string) => String(d.get(k) ?? "");
    return {
      name: v("name"),
      context: v("context"),
      tone: v("tone"),
      rules: v("rules"),
      replyLength: v("reply_length"),
      provider: v("provider"),
      model: v("model"),
      apiKey: v("api_key"),
      // Documents picked before the bot exists answer in the test too; a saved bot uses its own.
      documents: mode === "create" ? pending.map((p) => ({ filename: p.file.name, text: p.text.slice(0, 30_000) })) : undefined,
    };
  }

  // What the bot needs before it can be tried. The business information is the one thing it cannot answer without
  // (documents count as information too), and a paid provider needs its key.
  const blocked: string[] = [];
  const hasDocs = mode === "create" ? pending.length > 0 : documents.length > 0;
  if ((values.context ?? "").trim().length < MIN_CONTEXT && !hasDocs) {
    blocked.push("Escribe «Sobre tu negocio» (mínimo 30 caracteres) o sube un documento con tu información.");
  }
  const provider = values.provider ?? bot.provider;
  if (isProvider(provider) && PROVIDERS[provider].requiresKey && !(values.api_key ?? "").trim() && !bot.has_api_key) {
    blocked.push(`Pon tu API key de ${PROVIDERS[provider].label} en el paso «Modelo de IA».`);
  }

  return (
    <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-14">
      <BotForm
        mode={mode}
        bot={bot}
        accounts={accounts}
        documents={documents}
        avatars={avatars}
        formRef={form}
        onNameChange={setName}
        onSnapshot={setValues}
        pendingDocs={pending}
        onPendingChange={setPending}
      />

      <aside className="flex flex-col gap-3 lg:[@media(min-height:900px)]:sticky lg:[@media(min-height:900px)]:top-8">
        <h2 className="text-sm font-medium">Probar el bot</h2>
        <TestChat
          botId={mode === "edit" ? bot.id : undefined}
          botName={name.trim() || "Tu bot"}
          getDraft={getDraft}
          blocked={blocked}
        />
      </aside>
    </div>
  );
}
