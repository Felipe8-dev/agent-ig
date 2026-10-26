import Link from "next/link";
import { Icon } from "@/components/icons";
import { SubmitButton } from "@/components/submit-button";
import { InstagramIcon, btnPrimary, btnSecondary, card } from "@/components/ui";
import { redirect } from "next/navigation";
import { isDemoUser } from "@/lib/demo";
import { requireUser } from "@/lib/supabase/server";
import { activateBot } from "../actions";
import { TestChat } from "../bot/[id]/test-chat";
import { BusinessForm } from "./business-form";

const STEPS = ["Conecta Instagram", "Permite los mensajes", "Tu negocio", "Prueba y activa"];

export default async function OnboardingPage(props: PageProps<"/dashboard/empezar">) {
  const { paso } = await props.searchParams;
  const { supabase, user } = await requireUser();
  // The demo account is already connected and never goes live, so the guided activation does not apply.
  if (isDemoUser(user)) redirect("/dashboard/bot/nuevo");

  const { data: accounts } = await supabase.from("ig_accounts").select("id, username").order("created_at");
  const account = accounts?.[0];
  const { data: bot } = account
    ? await supabase
        .from("bots")
        .select("id, name, context, active")
        .eq("ig_account_id", account.id)
        .order("active", { ascending: false })
        .limit(1)
        .maybeSingle()
    : { data: null };

  // Furthest step the user can be on; a ?paso= beyond it falls back so steps can't be skipped.
  const maxStep = !account ? 1 : !bot?.context ? 3 : 4;
  const fallback = !account ? 1 : !bot?.context ? 2 : 4;
  const requested = Number(paso);
  const step = requested >= 1 && requested <= maxStep ? requested : fallback;
  const done = bot?.active && !paso;

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-4 py-8 lg:px-8">
      <header className="flex flex-col gap-1">
        <h1 className="text-3xl font-semibold">Configura tu bot</h1>
        <p className="text-muted">Cuatro pasos y tu Instagram empieza a responder solo.</p>
      </header>

      <ol className="grid grid-cols-4 gap-2">
        {STEPS.map((label, i) => {
          const n = i + 1;
          const complete = done || n < step;
          const current = !done && n === step;
          return (
            <li key={label} className="flex flex-col gap-2">
              <span className={`h-1.5 rounded-full ${complete || current ? "bg-lime" : "bg-line"}`} />
              <span className={`text-xs sm:text-sm ${current ? "font-medium text-white" : "text-muted"}`}>
                <span className="hidden sm:inline">{n}. </span>
                {label}
              </span>
            </li>
          );
        })}
      </ol>

      {done ? (
        <section className={`${card} flex flex-col items-center gap-4 px-6 py-12 text-center`}>
          <span className="grid size-14 place-items-center rounded-full bg-lime text-onlime"><Icon name="check" className="size-7" /></span>
          <h2 className="text-2xl font-semibold">¡Tu bot está activo!</h2>
          <p className="max-w-md text-muted">
            Ya responde los DMs de <span className="text-white">@{account?.username}</span>. Si contestas tú un chat
            desde Instagram, el bot se pausa en esa conversación por 12 horas para no interrumpirte.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link href="/dashboard" className={btnPrimary}>
              Ir al panel
            </Link>
            <Link href={`/dashboard/bot/${bot.id}`} className={btnSecondary}>
              Ajustar tono, reglas y más
            </Link>
          </div>
        </section>
      ) : step === 1 ? (
        <Step title="Conecta tu cuenta de Instagram" description="El bot responderá los DMs de la cuenta que conectes.">
          <div className="flex flex-col gap-3 rounded-xl border border-line bg-ink p-4 text-sm text-muted">
            <p className="font-medium text-white">Antes de conectar, revisa que sea una cuenta de Empresa:</p>
            <p>
              Instagram → Menú ☰ → <span className="text-white">Tipo de cuenta y herramientas</span> →{" "}
              <span className="text-white">Cambiar a cuenta profesional</span> → Empresa. Es gratis y no pierdes nada.
            </p>
          </div>
          <a href="/api/instagram/connect" className={`${btnPrimary} w-fit`}>
            <InstagramIcon className="size-4" /> Conectar Instagram
          </a>
        </Step>
      ) : step === 2 ? (
        <Step
          title="Permite que el bot lea tus mensajes"
          description={`Conectaste @${account?.username}. Falta un ajuste en la app de Instagram, sin él el bot no recibe nada.`}
        >
          <ol className="flex flex-col gap-3 text-sm">
            {[
              <>Abre Instagram con la cuenta <span className="text-white">@{account?.username}</span>.</>,
              <>Menú ☰ → <span className="text-white">Mensajes y respuestas a historias</span>.</>,
              <>Entra a <span className="text-white">Herramientas conectadas</span> y activa <span className="text-white">Permitir acceso a mensajes</span>.</>,
              <>En <span className="text-white">Controles de mensajes</span>, deja que &quot;Otras personas en Instagram&quot; puedan enviarte <span className="text-white">solicitudes de mensajes</span>, para que te escriban clientes que no te siguen.</>,
            ].map((text, i) => (
              <li key={i} className="flex gap-3 rounded-xl border border-line bg-ink p-3.5 text-muted">
                <span className="grid size-6 shrink-0 place-items-center rounded-full bg-raised font-mono text-xs text-limetext">
                  {i + 1}
                </span>
                <span>{text}</span>
              </li>
            ))}
          </ol>
          <Link href="/dashboard/empezar?paso=3" className={`${btnPrimary} w-fit`}>
            Listo, ya lo activé
          </Link>
        </Step>
      ) : step === 3 && account ? (
        <Step
          title="Cuéntale al bot sobre tu negocio"
          description="Escribe lo que le dirías a un empleado nuevo: qué vendes, precios, horarios, envíos y formas de pago. El bot solo responde con esto, nunca inventa."
        >
          <BusinessForm accountId={account.id} defaultContext={bot?.context ?? ""} />
        </Step>
      ) : bot ? (
        <Step
          title="Pruébalo y actívalo"
          description="Escribe como si fueras un cliente. Si algo no te gusta, vuelve al paso anterior y agrega la información que falte."
        >
          <TestChat botId={bot.id} botName={bot.name} />
          <div className="flex flex-wrap items-center gap-3">
            <form action={activateBot.bind(null, bot.id)}>
              <SubmitButton className={btnPrimary}>Activar mi bot</SubmitButton>
            </form>
            <Link href="/dashboard/empezar?paso=3" className={btnSecondary}>
              Editar información
            </Link>
          </div>
        </Step>
      ) : null}
    </main>
  );
}

function Step({ title, description, children }: { title: string; description: string; children: React.ReactNode }) {
  return (
    <section className={`${card} flex flex-col gap-5 p-6`}>
      <div className="flex flex-col gap-1">
        <h2 className="text-xl font-semibold">{title}</h2>
        <p className="text-sm text-muted">{description}</p>
      </div>
      {children}
    </section>
  );
}
