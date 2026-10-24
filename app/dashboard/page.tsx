import Link from "next/link";
import { InstagramIcon, StatusPill, btnPrimary, btnSecondary, card } from "@/components/ui";
import { PROVIDERS, isProvider } from "@/lib/providers";
import { requireUser } from "@/lib/supabase/server";
import { createBot, disconnectInstagram } from "./actions";
import { IgAvatar } from "./ig-avatar";

const igStatusMessages: Record<string, { text: string; ok: boolean }> = {
  connected: { text: "Instagram conectado.", ok: true },
  taken: { text: "Esa cuenta de Instagram ya está conectada a otro usuario.", ok: false },
  not_business: {
    text: "Esa cuenta no es de Empresa. En Instagram ve a Configuración → Tipo de cuenta y herramientas → Cambiar a cuenta profesional → Empresa, y vuelve a conectarla.",
    ok: false,
  },
  error: { text: "No se pudo conectar Instagram. Intenta de nuevo.", ok: false },
};

export default async function Dashboard(props: PageProps<"/dashboard">) {
  const { ig } = await props.searchParams;
  const { supabase, user } = await requireUser();

  const [{ data: accounts }, { data: bots }, { count: conversationCount }] = await Promise.all([
    supabase.from("ig_accounts").select("id, username, needs_reconnect").order("created_at"),
    supabase.from("bots").select("id, name, active, provider, model, ig_account_id").order("created_at"),
    supabase.from("conversations").select("id", { count: "exact", head: true }),
  ]);
  const status = typeof ig === "string" ? igStatusMessages[ig] : undefined;
  const activeCount = bots?.filter((b) => b.active).length ?? 0;
  const firstName = (user.email ?? "").split("@")[0];

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-10">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="flex flex-col gap-1">
          <h1 className="text-3xl font-semibold tracking-tight">Hola, {firstName} 👋</h1>
          <p className="text-muted">Administra tus bots y tu cuenta de Instagram.</p>
        </div>
        <form action={createBot}>
          <button className={btnPrimary}>
            <span className="text-lg leading-none">+</span> Crear bot
          </button>
        </form>
      </header>

      {status && (
        <p
          className={`rounded-xl border px-4 py-3 text-sm ${
            status.ok ? "border-lime/30 bg-lime/10 text-lime" : "border-red-900/60 bg-red-950/40 text-red-300"
          }`}
        >
          {status.text}
        </p>
      )}

      {user.app_metadata?.has_password !== true && (
        <Link
          href="/dashboard/cuenta"
          className="flex flex-col justify-between gap-2 rounded-xl border border-lime/30 bg-lime/5 px-4 py-3 text-sm sm:flex-row sm:items-center"
        >
          <span>Crea una contraseña para entrar la próxima vez sin esperar un correo.</span>
          <span className="font-medium text-lime">Crear ahora →</span>
        </Link>
      )}

      {activeCount === 0 && (
        <Link
          href="/dashboard/empezar"
          className="group flex flex-col justify-between gap-4 rounded-2xl bg-lime p-6 text-ink sm:flex-row sm:items-center"
        >
          <span className="flex flex-col gap-1">
            <span className="text-lg font-semibold">
              {accounts?.length ? "Termina de configurar tu bot" : "Configura tu bot en 4 pasos"}
            </span>
            <span className="text-sm text-ink/70">
              Conecta Instagram, cuéntale de tu negocio, pruébalo y actívalo. Toma unos 5 minutos.
            </span>
          </span>
          <span className="shrink-0 rounded-xl bg-ink px-5 py-2.5 text-sm font-semibold text-lime transition group-hover:bg-zinc-800">
            {accounts?.length ? "Continuar →" : "Empezar →"}
          </span>
        </Link>
      )}

      {accounts?.some((a) => a.needs_reconnect) && (
        <a
          href="/api/instagram/connect"
          className="flex flex-col justify-between gap-2 rounded-xl border border-red-900/60 bg-red-950/40 px-4 py-3 text-sm text-red-300 sm:flex-row sm:items-center"
        >
          <span>
            Instagram desconectó{" "}
            {accounts
              .filter((a) => a.needs_reconnect)
              .map((a) => `@${a.username}`)
              .join(", ")}
            . Tu bot no puede responder hasta que la vuelvas a conectar.
          </span>
          <span className="font-medium text-white">Reconectar →</span>
        </a>
      )}

      <section className="grid gap-4 sm:grid-cols-3">
        <Stat label="Bots activos" value={`${activeCount}/${bots?.length ?? 0}`} />
        <Stat label="Conversaciones" value={String(conversationCount ?? 0)} />
        <Stat label="Instagram" value={accounts?.length ? `@${accounts[0].username}` : "Sin conectar"} />
      </section>

      <div className="grid items-start gap-6 lg:grid-cols-[1fr_340px]">
        <section className="flex flex-col gap-4">
          <h2 className="text-lg font-semibold">Tus bots</h2>
          {bots?.length ? (
            <ul className="grid gap-3 md:grid-cols-2">
              {bots.map((b) => {
                const account = accounts?.find((a) => a.id === b.ig_account_id);
                const provider = isProvider(b.provider) ? PROVIDERS[b.provider].label : b.provider;
                return (
                  <li key={b.id}>
                    <Link
                      href={`/dashboard/bot/${b.id}`}
                      className={`${card} group flex h-full flex-col gap-4 p-5 transition hover:border-lime/50`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <span className="grid size-10 place-items-center rounded-xl bg-raised text-lg font-semibold uppercase text-lime">
                          {b.name.slice(0, 1)}
                        </span>
                        <StatusPill active={b.active} />
                      </div>
                      <div className="flex flex-col gap-1">
                        <span className="font-semibold group-hover:text-lime">{b.name}</span>
                        <span className="text-sm text-muted">{account ? `@${account.username}` : "Sin cuenta de Instagram"}</span>
                      </div>
                      <span className="mt-auto truncate border-t border-line pt-3 font-mono text-xs text-zinc-500">
                        {provider} · {b.model}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className={`${card} flex flex-col items-center gap-4 border-dashed px-6 py-14 text-center`}>
              <span className="grid size-12 place-items-center rounded-2xl bg-lime/10 text-2xl text-lime">+</span>
              <div className="flex flex-col gap-1">
                <p className="font-semibold">Aún no tienes bots</p>
                <p className="text-sm text-muted">Crea el primero; te guiamos con ejemplos para configurarlo.</p>
              </div>
              <Link href="/dashboard/empezar" className={btnPrimary}>
                Crear mi primer bot
              </Link>
            </div>
          )}
        </section>

        <aside className="flex flex-col gap-4">
          <h2 className="text-lg font-semibold">Instagram</h2>
          <div className={`${card} flex flex-col gap-4 p-5`}>
            {accounts?.length ? (
              <>
                <ul className="flex flex-col gap-3">
                  {accounts.map((a) => (
                    <li key={a.id} className="flex items-center gap-3">
                      <IgAvatar userId={user.id} accountId={a.id} username={a.username} size="size-12" />
                      <div className="flex min-w-0 flex-1 flex-col">
                        <a
                          href={`https://instagram.com/${a.username}`}
                          target="_blank"
                          rel="noreferrer"
                          className="truncate font-semibold hover:text-lime"
                        >
                          @{a.username}
                        </a>
                        {a.needs_reconnect ? (
                          <a href="/api/instagram/connect" className="flex items-center gap-1.5 text-xs text-red-400 hover:underline">
                            <span className="size-1.5 rounded-full bg-red-400" /> Reconectar
                          </a>
                        ) : (
                          <span className="flex items-center gap-1.5 text-xs text-lime">
                            <span className="size-1.5 rounded-full bg-lime" /> Conectada
                          </span>
                        )}
                      </div>
                      <form action={disconnectInstagram.bind(null, a.id)}>
                        <button className="text-xs text-zinc-500 hover:text-red-400">Desconectar</button>
                      </form>
                    </li>
                  ))}
                </ul>
                <a href="/api/instagram/connect" className={`${btnSecondary} w-full`}>
                  Conectar otra cuenta
                </a>
              </>
            ) : (
              <>
                <span className="grid size-12 place-items-center rounded-2xl bg-raised text-lime">
                  <InstagramIcon className="size-6" />
                </span>
                <div className="flex flex-col gap-1">
                  <p className="font-semibold">Conecta tu cuenta</p>
                  <p className="text-sm text-muted">
                    Necesitas una cuenta de Instagram de tipo <span className="text-white">Empresa</span> para que el bot
                    pueda responder tus DMs.
                  </p>
                </div>
                <a href="/api/instagram/connect" className={`${btnPrimary} w-full`}>
                  <InstagramIcon className="size-4" /> Conectar Instagram
                </a>
              </>
            )}
          </div>
        </aside>
      </div>
    </main>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className={`${card} flex flex-col gap-1 p-5`}>
      <span className="text-sm text-muted">{label}</span>
      <span className="truncate text-2xl font-semibold tracking-tight">{value}</span>
    </div>
  );
}
