import Link from "next/link";
import { Icon, type IconName } from "@/components/icons";
import { SubmitButton } from "@/components/submit-button";
import { InstagramIcon, Tag, btnSecondary } from "@/components/ui";
import { requireUser } from "@/lib/supabase/server";
import { deleteTag, disconnectInstagram, signOut } from "../actions";
import { IgAvatar } from "../ig-avatar";
import { PasswordForm } from "./password-form";
import { ThemeSwitch } from "./theme-switch";

const igStatusMessages: Record<string, { text: string; ok: boolean }> = {
  connected: { text: "Instagram conectado.", ok: true },
  taken: { text: "Esa cuenta de Instagram ya está conectada a otro usuario.", ok: false },
  not_business: {
    text: "Esa cuenta no es de Empresa. En Instagram ve a Configuración → Tipo de cuenta y herramientas → Cambiar a cuenta profesional → Empresa, y vuelve a conectarla.",
    ok: false,
  },
  error: { text: "No se pudo conectar Instagram. Intenta de nuevo.", ok: false },
};

export default async function AccountPage(props: PageProps<"/dashboard/cuenta">) {
  const { ig } = await props.searchParams;
  const { supabase, user } = await requireUser();
  const hasPassword = user.app_metadata?.has_password === true;
  const email = user.email ?? "";
  const status = typeof ig === "string" ? igStatusMessages[ig] : undefined;

  const [{ data: accounts }, { count: botCount }, { data: tags }] = await Promise.all([
    supabase.from("ig_accounts").select("id, username, created_at, needs_reconnect").order("created_at"),
    supabase.from("bots").select("id", { count: "exact", head: true }),
    supabase.from("tags").select("id, name, conversation_tags(count)").order("name"),
  ]);

  return (
    <main className="mx-auto flex w-full max-w-4xl flex-col gap-8 px-4 py-8 lg:px-8 lg:py-10">
      <header className="flex flex-col gap-5 sm:flex-row sm:items-center">
        <span className="grid size-16 shrink-0 place-items-center rounded-full bg-raised font-display text-2xl font-semibold uppercase text-limetext ring-1 ring-line">
          {email.slice(0, 1)}
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <h1 className="truncate text-3xl font-semibold">Mi cuenta</h1>
          <p className="truncate text-sm text-muted">
            {email} · desde {new Date(user.created_at).toLocaleDateString("es", { month: "long", year: "numeric" })} ·{" "}
            {botCount ?? 0} {botCount === 1 ? "bot" : "bots"}
          </p>
        </div>
        <form action={signOut}>
          <SubmitButton className={btnSecondary}>
            <Icon name="logout" className="size-4" /> Cerrar sesión
          </SubmitButton>
        </form>
      </header>

      {status && (
        <p
          role="status"
          className={`flex items-start gap-3 rounded-xl px-4 py-3 text-sm ${
            status.ok ? "bg-lime/15 text-limetext" : "bg-red-950/40 text-red-300"
          }`}
        >
          <Icon name={status.ok ? "check" : "alert"} className="mt-0.5" />
          {status.text}
        </p>
      )}

      {/* Instagram: its own gradient frame, so the connection that matters most reads at a glance. */}
      <section className="ig-bg rounded-3xl p-[1.5px]">
        <div className="flex flex-col gap-6 rounded-[calc(1.5rem-1.5px)] bg-panel p-6 sm:p-7">
          <div className="flex items-start gap-4">
            <span className="ig-bg grid size-12 shrink-0 place-items-center rounded-2xl text-[#fff] shadow-lg shadow-black/20">
              <InstagramIcon className="size-6" />
            </span>
            <div className="flex flex-col gap-1">
              <h2 className="text-xl font-semibold">Instagram</h2>
              <p className="text-sm text-muted">
                Las cuentas cuyos mensajes pueden responder tus bots. Solo se administran aquí.
              </p>
            </div>
          </div>

          {accounts?.length ? (
            <ul className="grid gap-3 sm:grid-cols-2">
              {accounts.map((a) => (
                <li key={a.id} className="flex items-center gap-3.5 rounded-2xl bg-raised p-3.5">
                  <span className="ig-bg shrink-0 rounded-full p-[2.5px]">
                    <span className="block rounded-full bg-raised p-0.5">
                      <IgAvatar userId={user.id} accountId={a.id} username={a.username} size="size-12" />
                    </span>
                  </span>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <a
                      href={`https://instagram.com/${a.username}`}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-1.5 truncate font-semibold hover:underline"
                    >
                      @{a.username} <Icon name="external" className="size-3.5 text-muted" />
                    </a>
                    {a.needs_reconnect ? (
                      <a href="/api/instagram/connect" className="flex items-center gap-1.5 text-xs text-red-400 hover:underline">
                        <span className="size-1.5 rounded-full bg-red-400" /> Desconectada · reconectar
                      </a>
                    ) : (
                      <span className="flex items-center gap-1.5 text-xs text-muted">
                        <span className="size-1.5 rounded-full bg-lime" /> Conectada el{" "}
                        {new Date(a.created_at).toLocaleDateString("es")}
                      </span>
                    )}
                  </div>
                  <form action={disconnectInstagram.bind(null, a.id)}>
                    <SubmitButton className="rounded-lg px-2.5 py-1.5 text-xs text-muted transition hover:bg-panel hover:text-red-400">
                      Desconectar
                    </SubmitButton>
                  </form>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted">
              No tienes cuentas conectadas. Necesitas una cuenta de Instagram de tipo{" "}
              <span className="text-white">Empresa</span> para que el bot pueda responder tus DMs.
            </p>
          )}

          <a
            href="/api/instagram/connect"
            className="ig-bg inline-flex w-fit items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-[#fff] shadow-lg shadow-black/20 transition hover:brightness-110"
          >
            <InstagramIcon className="size-4" /> {accounts?.length ? "Conectar otra cuenta" : "Conectar Instagram"}
          </a>
        </div>
      </section>

      <div className="grid gap-5 md:grid-cols-2">
        <Card icon="sun" title="Apariencia" description="Cómo se ve el panel en este navegador. Sistema sigue el modo de tu dispositivo.">
          <ThemeSwitch />
        </Card>

        <Card
          icon="lock"
          title={hasPassword ? "Cambiar contraseña" : "Crea tu contraseña"}
          description={
            hasPassword
              ? "Usa al menos 8 caracteres."
              : `La próxima vez entrarás con ${email} y esta contraseña, sin esperar ningún correo.`
          }
        >
          <PasswordForm />
        </Card>

        <Card icon="tag" title="Etiquetas" description="Se crean desde cada conversación. Al borrar una, se quita de todos los chats.">
          {tags?.length ? (
            <ul className="flex flex-wrap gap-2">
              {tags.map((t) => (
                <li key={t.id}>
                  <Tag name={t.name}>
                    <span className="tabular-nums text-muted">
                      {(t.conversation_tags as unknown as { count: number }[])[0]?.count ?? 0}
                    </span>
                    <form action={deleteTag.bind(null, t.id)} className="contents">
                      <SubmitButton className="text-muted transition hover:text-white" aria-label={`Borrar ${t.name}`}>
                        <Icon name="x" className="size-3.5" />
                      </SubmitButton>
                    </form>
                  </Tag>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted">Aún no tienes etiquetas.</p>
          )}
        </Card>

        <Card icon="shield" title="Tus datos" description="Para borrar tu cuenta y todos tus datos, sigue los pasos en la página de eliminación.">
          <Link
            href="/eliminar-datos"
            className="inline-flex w-fit items-center gap-1.5 text-sm font-medium text-limetext hover:underline"
          >
            Eliminar mis datos <Icon name="arrowRight" className="size-3.5" />
          </Link>
        </Card>
      </div>
    </main>
  );
}

// One category, one surface: a tone step from the page, no borders and no inner dividers.
function Card({
  icon,
  title,
  description,
  children,
}: {
  icon: IconName;
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <section className="flex flex-col gap-5 rounded-2xl bg-panel p-6">
      <div className="flex items-start gap-3.5">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-raised text-limetext">
          <Icon name={icon} className="size-5" />
        </span>
        <div className="flex flex-col gap-1">
          <h2 className="text-lg font-semibold">{title}</h2>
          <p className="text-sm leading-relaxed text-muted">{description}</p>
        </div>
      </div>
      {children}
    </section>
  );
}
