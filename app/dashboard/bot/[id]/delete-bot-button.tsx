"use client";

import { useState, useTransition } from "react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Icon } from "@/components/icons";
import { deleteBot } from "../../actions";

// Sits in the top corner of the bot's page. It always asks first; the action then redirects to the list,
// where a toast confirms the bot is gone.
export function DeleteBotButton({ botId, name }: { botId: string; name: string }) {
  const [confirming, setConfirming] = useState(false);
  const [deleting, startDelete] = useTransition();

  return (
    <>
      <button
        type="button"
        onClick={() => setConfirming(true)}
        className="inline-flex items-center gap-2 rounded-xl border border-red-900/70 px-3.5 py-2 text-sm font-medium text-red-400 transition hover:bg-red-950/50"
      >
        <Icon name="trash" className="size-4" /> Eliminar bot
      </button>
      <ConfirmDialog
        open={confirming}
        pending={deleting}
        title="¿Eliminar este bot?"
        description={
          <>
            Se borrarán <strong className="font-medium text-white">{name}</strong>, sus documentos y todas sus
            conversaciones. Esta acción no se puede deshacer.
          </>
        }
        confirmLabel="Sí, eliminar bot"
        onConfirm={() => startDelete(() => deleteBot(botId))}
        onCancel={() => setConfirming(false)}
      />
    </>
  );
}
