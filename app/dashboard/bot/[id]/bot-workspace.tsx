"use client";

import { useRef, useState } from "react";
import { BotForm } from "./bot-form";
import { TestChat, type Draft } from "./test-chat";

type Props = Parameters<typeof BotForm>[0];

// The form and the phone side by side, from the first moment: the phone tests the bot with what is on the form at
// that instant, whether the bot already exists or is still being made.
export function BotWorkspace({ mode, bot, accounts, documents, avatars }: Omit<Props, "formRef" | "onNameChange">) {
  const form = useRef<HTMLFormElement>(null);
  const [name, setName] = useState(bot.name);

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
    };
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
      />

      <aside className="flex flex-col gap-3 lg:[@media(min-height:900px)]:sticky lg:[@media(min-height:900px)]:top-8">
        <h2 className="text-sm font-medium">Probar el bot</h2>
        <TestChat botId={mode === "edit" ? bot.id : undefined} botName={name.trim() || "Tu bot"} getDraft={getDraft} />
      </aside>
    </div>
  );
}
