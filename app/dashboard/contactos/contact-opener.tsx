"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { Dialog } from "@/components/dialog";
import { Icon, type IconName } from "@/components/icons";
import { Spinner } from "@/components/spinner";
import { Avatar, btnPrimary, btnSecondary } from "@/components/ui";
import { TagPicker } from "../conversaciones/tag-picker";
import { loadContactCard, type ContactCard } from "./card-action";

// A contact in the table. Choosing it opens that person's sheet in a window over the list, so the list stays where
// it was; the sheet is loaded when the window opens.
export function ContactOpener({ id, children }: { id: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const [card, setCard] = useState<ContactCard | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, start] = useTransition();

  function show() {
    setOpen(true);
    setError(null);
    start(async () => {
      const res = await loadContactCard(id);
      if (res.card) setCard(res.card);
      else setError(res.error ?? "No se pudo cargar el contacto.");
    });
  }

  return (
    <>
      <button type="button" onClick={show} className="flex w-full items-center gap-3 text-left hover:text-limetext" aria-haspopup="dialog">
        {children}
      </button>
      <Dialog open={open} title="Ficha del contacto" onClose={() => setOpen(false)} wide>
        {error ? (
          <p role="alert" className="flex items-start gap-2 text-sm text-red-400">
            <Icon name="alert" className="mt-0.5 size-4 shrink-0" /> {error}
          </p>
        ) : !card || card.id !== id ? (
          <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted" role="status">
            <Spinner className="size-4 text-limetext" /> {loading ? "Cargando ficha…" : ""}
          </div>
        ) : (
          <CardBody card={card} />
        )}
      </Dialog>
    </>
  );
}

const yesNo = (v: boolean | null) => (v === null ? "—" : v ? "Sí" : "No");
const times = (n: number) => `${n.toLocaleString("es")} ${n === 1 ? "vez" : "veces"}`;

function CardBody({ card }: { card: ContactCard }) {
  return (
    <div className="flex max-h-[calc(100vh-12rem)] flex-col gap-6 overflow-y-auto pr-1">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <span className="shrink-0 rounded-full p-1 ring-2 ring-line">
          <Avatar src={card.pic} name={card.name} size="size-20" />
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <h3 className="flex items-center gap-2 truncate text-2xl font-semibold">
            {card.name}
            {card.verified && <Icon name="verified" className="size-5 shrink-0 text-sky-400" />}
          </h3>
          <p className="truncate text-sm text-muted">
            {card.username ? `@${card.username}` : "Usuario de Instagram"}
            {card.firstAt ? ` · desde el ${card.firstAt}` : ""}
          </p>
        </div>
      </header>

      <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat icon="users" label="Seguidores" value={card.followers?.toLocaleString("es") ?? "—"} />
        <Stat icon="userPlus" label="Te sigue" value={yesNo(card.followsYou)} on={card.followsYou === true} />
        <Stat icon="user" label="Lo sigues" value={yesNo(card.youFollow)} on={card.youFollow === true} />
        <Stat icon="chat" label="Mensajes" value={card.total.toLocaleString("es")} />
      </dl>

      <div className="grid gap-6 sm:grid-cols-2">
        <section className="flex flex-col gap-2">
          <h4 className="text-sm font-semibold">Actividad</h4>
          <dl className="flex flex-col gap-0.5 text-sm">
            <Row label="Último mensaje" value={card.lastAt ?? "—"} />
            <Row label="Escribió" value={times(card.fromCustomer)} />
            <Row label="Respondió el bot" value={times(card.fromBot)} />
            <Row label="Respondiste tú" value={times(card.fromOwner)} />
            <Row label="Tiempo medio de respuesta" value={card.avgReply ?? "—"} />
            <Row label="Bot" value={card.bot ?? "—"} />
            <Row label="Bot en este chat" value={card.botState} />
          </dl>
        </section>

        <section className="flex flex-col gap-3">
          <h4 className="text-sm font-semibold">Etiquetas</h4>
          <TagPicker conversationId={card.id} tags={card.tags} folders={card.folders} appliedIds={card.appliedIds} />
        </section>
      </div>

      {card.recent.length > 0 && (
        <section className="flex flex-col gap-2">
          <h4 className="text-sm font-semibold">Últimos mensajes</h4>
          <ul className="flex flex-col gap-1.5">
            {card.recent.map((m) => (
              <li key={m.id} className="flex items-start gap-3 rounded-xl bg-raised px-3.5 py-2.5 text-sm">
                <span className="mt-0.5 w-14 shrink-0 text-xs font-medium text-muted">{m.who}</span>
                <span className="line-clamp-2 min-w-0 flex-1 whitespace-pre-wrap">{m.content}</span>
                <span className="shrink-0 text-xs tabular-nums text-muted">{m.at}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="flex flex-wrap justify-end gap-2">
        <Link href={`/dashboard/contactos/${card.id}`} className={btnSecondary}>
          <Icon name="users" className="size-4" /> Ficha completa
        </Link>
        <Link href={`/dashboard/conversaciones?c=${card.id}`} className={btnPrimary}>
          <Icon name="chat" className="size-4" /> Abrir conversación
        </Link>
      </div>
    </div>
  );
}

function Stat({ icon, label, value, on }: { icon: IconName; label: string; value: string; on?: boolean }) {
  return (
    <div className="flex flex-col items-center gap-1 rounded-2xl bg-raised px-2 py-3 text-center">
      <Icon name={icon} className={`size-5 ${on ? "text-limetext" : "text-muted"}`} />
      <dd className="font-display text-xl font-semibold leading-none tabular-nums">{value}</dd>
      <dt className="text-[11px] text-muted">{label}</dt>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4 rounded-lg px-2 py-1.5">
      <dt className="text-muted">{label}</dt>
      <dd className="text-right font-medium">{value}</dd>
    </div>
  );
}
