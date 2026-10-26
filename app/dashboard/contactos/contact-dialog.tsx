"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Dialog } from "@/components/dialog";
import { Icon, type IconName } from "@/components/icons";
import { PopMenu } from "@/components/pop-menu";
import { Spinner } from "@/components/spinner";
import { btnPrimary, btnSecondary } from "@/components/ui";
import { pauseConversation, resumeConversation } from "../actions";
import { TagPicker } from "../conversaciones/tag-picker";
import { loadContactCard, type ContactCard } from "./card-action";

// The contact's sheet in a window: the photo and the quick actions on the left, the details on the right.
export function ContactDialog({
  id,
  card,
  error,
  onClose,
  onReload,
}: {
  id: string | null;
  card: ContactCard | null;
  error: string | null;
  onClose: () => void;
  onReload: () => void;
}) {
  return (
    <Dialog open={id !== null} title="" onClose={onClose} wide bare>
      {error ? (
        <p role="alert" className="flex items-start gap-2 p-8 text-sm text-red-400">
          <Icon name="alert" className="mt-0.5 size-4 shrink-0" /> {error}
        </p>
      ) : !card || card.id !== id ? (
        <div className="flex items-center justify-center gap-2 py-24 text-sm text-muted" role="status">
          <Spinner className="size-4 text-limetext" /> Cargando ficha…
        </div>
      ) : (
        <Sheet card={card} onClose={onClose} onReload={onReload} />
      )}
    </Dialog>
  );
}

const times = (n: number) => `${n.toLocaleString("es")} ${n === 1 ? "vez" : "veces"}`;

function Sheet({ card, onClose, onReload }: { card: ContactCard; onClose: () => void; onReload: () => void }) {
  const [busy, start] = useTransition();
  const router = useRouter();

  // Pausing or resuming the bot in this chat, then reading the sheet again so the state shown is the real one.
  function toggleBot() {
    start(async () => {
      await (card.paused ? resumeConversation(card.id) : pauseConversation(card.id, null));
      onReload();
    });
  }

  return (
    <div className="grid max-h-[calc(100vh-2rem)] gap-0 overflow-y-auto md:grid-cols-[17rem_minmax(0,1fr)]">
      {/* Left: who it is and what can be done right now */}
      <aside className="flex flex-col gap-5 p-6 md:border-r md:border-line">
        <div className="aspect-[4/3] w-full overflow-hidden rounded-2xl bg-raised ring-1 ring-line">
          {card.pic ? (
            // Instagram CDN links are signed and short-lived, so next/image would cache stale ones.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={card.pic} alt={card.name} className="size-full object-cover" />
          ) : (
            <span className="grid size-full place-items-center font-display text-6xl font-semibold uppercase text-limetext">
              {card.name.replace(/^@/, "").slice(0, 1)}
            </span>
          )}
        </div>

        <button type="button" onClick={toggleBot} disabled={busy} className={`${btnSecondary} w-full`}>
          {busy ? <Spinner /> : <Icon name={card.paused ? "play" : "pause"} className="size-4" />}
          {card.paused ? "Reanudar el bot" : "Pausar el bot"}
        </button>

        <ul className="flex flex-col gap-3 text-sm">
          <Fact icon={card.paused ? "pause" : "check"} on={!card.paused}>
            {card.botState}
          </Fact>
          <Fact icon="clock">{card.lastAt ? `Último mensaje: ${card.lastAt}` : "Sin mensajes"}</Fact>
          <Fact icon="idcard">{card.igId}</Fact>
          <Fact icon="users">
            {card.followers != null ? `${card.followers.toLocaleString("es")} seguidores` : "Seguidores sin datos"}
          </Fact>
          <Fact icon="userPlus">
            {[card.followsYou ? "Te sigue" : "No te sigue", card.youFollow ? "Lo sigues" : "No lo sigues"].join(" · ")}
          </Fact>
          {card.username && (
            <li>
              <a
                href={`https://instagram.com/${card.username}`}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-3 font-medium text-limetext hover:underline"
              >
                <span className="ig-bg grid size-5 shrink-0 place-items-center rounded-md text-[#fff]">
                  <Icon name="external" className="size-3" />
                </span>
                {card.username}
              </a>
            </li>
          )}
        </ul>

        <Link href={`/dashboard/conversaciones?c=${card.id}`} className={`${btnPrimary} w-full`}>
          <Icon name="chat" className="size-4" /> Abrir conversación
        </Link>
      </aside>

      {/* Right: the details, one block per topic */}
      <div className="flex min-w-0 flex-col p-6">
        <div className="flex items-center justify-between gap-3 border-b border-line pb-4">
          <h2 className="flex min-w-0 items-center gap-2 text-2xl font-semibold">
            <span className="truncate">{card.name}</span>
            {card.verified && <Icon name="verified" className="size-5 shrink-0 text-sky-400" />}
          </h2>
          <div className="flex shrink-0 items-center gap-1">
            <PopMenu
              label="Más opciones del contacto"
              items={[
                { label: "Ver la ficha completa", icon: "users", onSelect: () => router.push(`/dashboard/contactos/${card.id}`) },
                ...(card.username
                  ? [{ label: "Abrir en Instagram", icon: "external" as const, onSelect: () => window.open(`https://instagram.com/${card.username}`, "_blank") }]
                  : []),
              ]}
            />
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar"
              className="grid size-8 place-items-center rounded-lg text-muted transition hover:bg-raised hover:text-white"
            >
              <Icon name="x" className="size-4" />
            </button>
          </div>
        </div>

        <Block title="Etiquetas">
          <TagPicker conversationId={card.id} tags={card.tags} folders={card.folders} appliedIds={card.appliedIds} />
        </Block>

        <Block title="Llegó por">
          <div className="flex flex-wrap gap-2">
            <Chip>
              <span className="ig-bg size-2.5 rounded-full" /> Instagram
            </Chip>
            {card.bot && <Chip>{card.bot}</Chip>}
          </div>
        </Block>

        <Block title="Actividad">
          <dl className="grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
            <Row label="Mensajes" value={card.total.toLocaleString("es")} />
            <Row label="Escribió" value={times(card.fromCustomer)} />
            <Row label="Respondió el bot" value={times(card.fromBot)} />
            <Row label="Respondiste tú" value={times(card.fromOwner)} />
            <Row label="Tiempo de respuesta" value={card.avgReply ?? "—"} />
            <Row label="Contacto desde" value={card.firstAt ?? "—"} />
          </dl>
        </Block>

        <Block title="Datos del perfil">
          <div className="grid gap-2 sm:grid-cols-2">
            <Box label="Nombre" value={card.name} />
            <Box label="Usuario" value={card.username ? `@${card.username}` : "—"} />
          </div>
        </Block>

        {card.recent.length > 0 && (
          <Block title="Últimos mensajes" last>
            <ul className="flex flex-col gap-1.5">
              {card.recent.map((m) => (
                <li key={m.id} className="flex items-start gap-3 rounded-xl bg-raised px-3.5 py-2.5 text-sm">
                  <span className="mt-0.5 w-14 shrink-0 text-xs font-medium text-muted">{m.who}</span>
                  <span className="line-clamp-2 min-w-0 flex-1 whitespace-pre-wrap">{m.content}</span>
                  <span className="shrink-0 text-xs tabular-nums text-muted">{m.at}</span>
                </li>
              ))}
            </ul>
          </Block>
        )}
      </div>
    </div>
  );
}

function Fact({ icon, on, children }: { icon: IconName; on?: boolean; children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-3">
      <Icon name={icon} className={`mt-0.5 size-[18px] shrink-0 ${on ? "text-limetext" : "text-muted"}`} />
      <span className={`min-w-0 break-words ${on ? "text-limetext" : "text-zinc-200"}`}>{children}</span>
    </li>
  );
}

function Block({ title, children, last }: { title: string; children: React.ReactNode; last?: boolean }) {
  return (
    <section className={`flex flex-col gap-3 py-5 ${last ? "" : "border-b border-line"}`}>
      <h3 className="text-base font-semibold">{title}</h3>
      {children}
    </section>
  );
}

function Chip({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-2 rounded-full bg-raised px-3 py-1 text-sm text-zinc-200 ring-1 ring-line">
      {children}
    </span>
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

function Box({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5 rounded-xl bg-raised px-3.5 py-2.5 ring-1 ring-line">
      <span className="text-xs text-muted">{label}</span>
      <span className="truncate text-sm font-medium">{value}</span>
    </div>
  );
}

// Loads a contact's sheet. Kept as a hook-like helper so the table can open one window for every row.
export function useContactSheet() {
  const [id, setId] = useState<string | null>(null);
  const [card, setCard] = useState<ContactCard | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [, start] = useTransition();

  function load(target: string) {
    start(async () => {
      const res = await loadContactCard(target);
      if (res.card) setCard(res.card);
      else setError(res.error ?? "No se pudo cargar el contacto.");
    });
  }

  return {
    id,
    card,
    error,
    open(target: string) {
      setId(target);
      setError(null);
      load(target);
    },
    reload() {
      if (id) load(id);
    },
    close() {
      setId(null);
    },
  };
}
