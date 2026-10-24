import Link from "next/link";
import { Tag, btnSecondary, card } from "@/components/ui";
import { requireUser } from "@/lib/supabase/server";
import { deleteTag, disconnectInstagram, signOut } from "../actions";
import { IgAvatar } from "../ig-avatar";
import { PasswordForm } from "./password-form";

export default async function AccountPage() {
  const { supabase, user } = await requireUser();
  const hasPassword = user.app_metadata?.has_password === true;
  const email = user.email ?? "";

  const [{ data: accounts }, { count: botCount }, { data: tags }] = await Promise.all([
    supabase.from("ig_accounts").select("id, username, created_at").order("created_at"),
    supabase.from("bots").select("id", { count: "exact", head: true }),
    supabase.from("tags").select("id, name, conversation_tags(count)").order("name"),
  ]);

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-8 lg:px-8">
      <header className={`${card} flex flex-col gap-5 p-6 sm:flex-row sm:items-center`}>
        <span className="grid size-16 shrink-0 place-items-center rounded-full bg-lime text-2xl font-semibold uppercase text-ink">
          {email.slice(0, 1)}
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <h1 className="truncate text-2xl font-semibold tracking-tight">{email}</h1>
          <p className="text-sm text-muted">
            Miembro desde {new Date(user.created_at).toLocaleDateString("es", { month: "long", year: "numeric" })} ·{" "}
            {botCount ?? 0} {botCount === 1 ? "bot" : "bots"}
          </p>
        </div>
        <form action={signOut}>
          <button className={btnSecondary}>Cerrar sesión</button>
        </form>
      </header>

      <section className={`${card} flex flex-col gap-4 p-6`}>
        <div className="flex flex-col gap-1">
          <h2 className="text-lg font-semibold">{hasPassword ? "Cambiar contraseña" : "Crea tu contraseña"}</h2>
          <p className="text-sm text-muted">
            {hasPassword
              ? "Usa al menos 8 caracteres."
              : `La próxima vez entrarás con ${email} y esta contraseña, sin esperar ningún correo.`}
          </p>
        </div>
        <PasswordForm />
      </section>

      <section className={`${card} flex flex-col gap-4 p-6`}>
        <div className="flex flex-col gap-1">
          <h2 className="text-lg font-semibold">Instagram</h2>
          <p className="text-sm text-muted">Cuentas que tus bots pueden usar para responder DMs.</p>
        </div>
        {accounts?.length ? (
          <ul className="flex flex-col divide-y divide-line">
            {accounts.map((a) => (
              <li key={a.id} className="flex items-center gap-3 py-3 first:pt-0">
                <IgAvatar userId={user.id} accountId={a.id} username={a.username} />
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate font-medium">@{a.username}</span>
                  <span className="text-xs text-muted">
                    Conectada el {new Date(a.created_at).toLocaleDateString("es")}
                  </span>
                </div>
                <form action={disconnectInstagram.bind(null, a.id)}>
                  <button className="text-sm text-zinc-500 hover:text-red-400">Desconectar</button>
                </form>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted">No tienes cuentas conectadas.</p>
        )}
        <a href="/api/instagram/connect" className={`${btnSecondary} w-fit`}>
          {accounts?.length ? "Conectar otra cuenta" : "Conectar Instagram"}
        </a>
      </section>

      <section className={`${card} flex flex-col gap-4 p-6`}>
        <div className="flex flex-col gap-1">
          <h2 className="text-lg font-semibold">Etiquetas</h2>
          <p className="text-sm text-muted">Se crean desde cada conversación. Al borrar una, se quita de todos los chats.</p>
        </div>
        {tags?.length ? (
          <ul className="flex flex-wrap gap-2">
            {tags.map((t) => (
              <li key={t.id}>
                <Tag name={t.name}>
                  <span className="opacity-60">
                    {(t.conversation_tags as unknown as { count: number }[])[0]?.count ?? 0}
                  </span>
                  <form action={deleteTag.bind(null, t.id)} className="contents">
                    <button className="opacity-60 hover:opacity-100" aria-label={`Borrar ${t.name}`}>
                      ×
                    </button>
                  </form>
                </Tag>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted">Aún no tienes etiquetas.</p>
        )}
      </section>

      <section className={`${card} flex flex-col gap-2 p-6`}>
        <h2 className="text-lg font-semibold">Tus datos</h2>
        <p className="text-sm text-muted">
          Para borrar tu cuenta y todos tus datos, sigue los pasos en{" "}
          <Link href="/eliminar-datos" className="text-lime hover:underline">
            Eliminar datos
          </Link>
          .
        </p>
      </section>
    </main>
  );
}
