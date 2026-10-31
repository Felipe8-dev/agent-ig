import Link from "next/link";
import { DemoButton } from "@/components/demo-button";
import { HeroInstagram } from "@/components/hero-instagram";
import { HeroScene } from "@/components/hero-scene";
import { NavSurface } from "@/components/nav-surface";
import { BotMascot, Businesses, CapabilityStrip, Features, Problem, SoftCta, sectionTitle } from "@/components/landing-sections";
import { PanelPreview } from "@/components/panel-preview";
import { Particles } from "@/components/particles";
import { TaglineReveal } from "@/components/tagline-reveal";
import { Logo, btnPrimary, card } from "@/components/ui";

const steps = [
  {
    title: "Conecta tu Instagram",
    body: "Inicia sesión con tu cuenta de Empresa y autoriza los mensajes. Toma menos de un minuto.",
  },
  {
    title: "Cuéntale de tu negocio",
    body: "Escribe qué vendes, precios, horarios y reglas, o sube tu catálogo en PDF. Te damos ejemplos.",
  },
  {
    title: "Pruébalo y actívalo",
    body: "Chatea con tu bot antes de encenderlo. Cuando te guste, responde tus DMs solo.",
  },
];

const faqs = [
  {
    q: "¿Cuánto cuesta?",
    a: "Empezar es gratis: usamos un modelo de IA gratuito. Si prefieres OpenAI, Claude o Gemini, pones tu propia API key y pagas directo a ese proveedor.",
  },
  {
    q: "¿Qué tipo de cuenta de Instagram necesito?",
    a: "Una cuenta profesional de tipo Empresa. Puedes cambiarla gratis en Instagram → Configuración → Tipo de cuenta y herramientas.",
  },
  {
    q: "¿Qué pasa si un cliente pregunta algo que el bot no sabe?",
    a: "El bot solo usa la información que le diste. Si no sabe la respuesta, lo dice y ofrece que alguien del equipo le escriba.",
  },
  {
    q: "¿Puedo apagarlo?",
    a: "Sí. Desde el panel lo pausas o lo reactivas cuando quieras, y puedes leer todas las conversaciones.",
  },
  {
    q: "¿Puedo responder yo a un cliente?",
    a: "Sí, desde el panel o desde Instagram. Si contestas tú desde Instagram, el bot se pausa en ese chat para no interrumpirte.",
  },
  {
    q: "¿Entiende las notas de voz?",
    a: "Sí. Transcribe el audio del cliente y responde a lo que preguntó.",
  },
  {
    q: "¿Qué diferencia hay entre la prueba gratis y crear una cuenta?",
    a: "La prueba es una cuenta temporal de 48 horas para conocer el panel y chatear con tu bot dentro de él, con una cuenta de Instagram de muestra. Con tu cuenta definitiva conectas tu propio Instagram y el bot responde tus DMs.",
  },
  {
    q: "¿Usan mis mensajes para entrenar modelos de IA?",
    a: "No. No vendemos datos, no los usamos para publicidad ni para entrenar modelos. Los detalles están en la Política de privacidad.",
  },
];

export default function Home() {
  return (
    <div className="flex flex-1 flex-col">
      {/* No height of its own: the bar floats over the page, so the hero's lime runs behind it. */}
      <header className="sticky top-0 z-20 h-0">
        <NavSurface heroId="inicio">
        <nav className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-4">
          <Logo />
          <div className="hidden items-center gap-7 text-sm font-medium text-white md:flex">
            <a href="#como-funciona" className="underline-offset-4 hover:underline">Cómo funciona</a>
            <a href="#funciones" className="underline-offset-4 hover:underline">Funciones</a>
            <a href="#preguntas" className="underline-offset-4 hover:underline">Preguntas</a>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/login" className="px-3 py-2 text-sm font-medium text-white underline-offset-4 hover:underline">
              Entrar
            </Link>
            <Link href="/login?modo=registro" className={btnPrimary}>
              Crear cuenta
            </Link>
          </div>
        </nav>
        </NavSurface>
      </header>

      <main className="flex flex-1 flex-col">
        {/* Everything here sits on the lime, so text and focus rings switch to ink. */}
        <section id="inicio" className="relative overflow-hidden bg-lime text-ink [&_:focus-visible]:outline-ink">
          <div className="dots-bg [--dot:rgb(10_10_10/0.14)]" />
          <Particles color="#0a0a0a" quantity={80} />
          <div className="relative mx-auto grid w-full max-w-6xl items-center gap-12 px-4 pb-14 pt-24 lg:grid-cols-[1fr_1.05fr] lg:gap-10 lg:pb-20 lg:pt-28">
            <div className="flex flex-col gap-7">
              <h1 className="text-balance text-5xl font-bold leading-[1.02] tracking-tight sm:text-7xl">
                Tu Instagram responde{" "}
                <span className="whitespace-nowrap">
                  <span className="inline-block rounded-xl bg-ink px-3 pb-1 text-lime">solo</span>,
                </span>{" "}
                las 24 horas.
              </h1>
              <p className="max-w-xl text-lg leading-relaxed text-ink/80">
                Crea un asistente con IA que conoce tu negocio y contesta los mensajes directos de tus clientes:
                precios, horarios, envíos y pedidos, sin que tengas que estar pegado al celular.
              </p>
              <div className="flex flex-col gap-3">
                <div className="flex flex-wrap gap-3">
                  <DemoButton className="inline-flex items-center justify-center rounded-xl bg-ink px-6 py-3 text-base font-semibold text-lime [--spark:#c8f03a]" />
                  <Link
                    href="/login?modo=registro"
                    className="inline-flex items-center justify-center rounded-xl border-2 border-ink px-6 py-3 text-base font-semibold text-ink transition hover:bg-ink/10"
                  >
                    Crear mi bot gratis
                  </Link>
                </div>
                <p className="text-sm text-ink/75">La prueba es una cuenta temporal: solo necesitas confirmar tu correo.</p>
              </div>
            </div>

            <HeroInstagram />
          </div>
        </section>

        <CapabilityStrip />
        <Problem />

        <section id="como-funciona" className="scroll-mt-16 border-t border-line">
          <div className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-4 py-20 lg:py-28">
            <h2 className={`${sectionTitle} max-w-3xl`}>De cero a respondiendo DMs en tres pasos.</h2>
            <div className="grid items-center gap-10 lg:grid-cols-[1fr_1.1fr]">
              <ol className="flex flex-col gap-8">
                {steps.map((s, i) => (
                  <li key={s.title} className="flex gap-4">
                    <span className="grid size-9 shrink-0 place-items-center rounded-full bg-lime font-mono text-sm font-bold text-ink">
                      {i + 1}
                    </span>
                    <div className="flex flex-col gap-1">
                      <h3 className="text-lg font-semibold">{s.title}</h3>
                      <p className="text-sm leading-relaxed text-muted">{s.body}</p>
                    </div>
                  </li>
                ))}
              </ol>
              {/* The scene is drawn for a lime surface. */}
              <div className="rounded-3xl bg-lime p-5 sm:p-8">
                <HeroScene />
              </div>
            </div>
            <SoftCta />
          </div>
        </section>

        <section className="relative overflow-hidden">
          <Particles color="#c8f03a" quantity={90} />
          <div className="relative mx-auto w-full max-w-5xl px-4 py-24 lg:py-40">
            <TaglineReveal text="Tu cliente pregunta a medianoche. Tu bot le responde con tus precios. Tú sigues durmiendo." />
          </div>
        </section>

        <PanelPreview />
        <Features />
        <Businesses />

        <section id="preguntas" className="scroll-mt-16 border-t border-line">
          <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-20 lg:grid-cols-[1fr_1.5fr] lg:py-28">
            <h2 className={sectionTitle}>¿Dudas? Aquí van las respuestas.</h2>
            <div className="flex flex-col gap-3">
              {faqs.map((f) => (
                <details key={f.q} className={`${card} group px-5 py-4`}>
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium">
                    {f.q}
                    <span className="text-xl text-limetext transition group-open:rotate-45">+</span>
                  </summary>
                  <p className="mt-3 text-sm leading-relaxed text-muted">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="px-4 pb-20">
          <div className="mx-auto relative flex w-full max-w-6xl items-center justify-between gap-10 overflow-hidden rounded-3xl bg-lime p-8 text-ink sm:p-14 lg:p-20 [&_:focus-visible]:outline-ink">
            <div className="dots-bg [--dot:rgb(10_10_10/0.14)]" />
            <Particles color="#0a0a0a" quantity={50} />
            <div className="relative flex flex-col items-start gap-8">
            <h2 className="text-balance text-4xl font-bold leading-[1.05] tracking-tight sm:text-7xl">
              Deja de perder ventas por responder tarde.
            </h2>
            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap gap-3">
                <DemoButton className="inline-flex items-center justify-center rounded-xl bg-ink px-6 py-3 text-base font-semibold text-lime [--spark:#c8f03a]" />
                <Link
                  href="/login?modo=registro"
                  className="inline-flex items-center justify-center rounded-xl border-2 border-ink px-6 py-3 text-base font-semibold text-ink transition hover:bg-ink/10"
                >
                  Crear mi bot gratis
                </Link>
              </div>
              <p className="text-sm text-ink/75">Empezar es gratis con el modelo de IA incluido.</p>
            </div>
            </div>
            <BotMascot className="relative hidden h-72 shrink-0 lg:block" />
          </div>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-14 text-sm text-muted sm:grid-cols-[2fr_1fr_1fr]">
          <div className="flex flex-col gap-3 text-white">
            <Logo />
            <p className="max-w-xs text-muted">Bots con IA que responden los mensajes directos de tu negocio en Instagram.</p>
          </div>
          <nav aria-label="Producto" className="flex flex-col gap-2.5">
            <span className="font-medium text-white">Producto</span>
            <a href="#como-funciona" className="hover:text-white">Cómo funciona</a>
            <a href="#funciones" className="hover:text-white">Funciones</a>
            <a href="#preguntas" className="hover:text-white">Preguntas</a>
            <Link href="/prueba" className="hover:text-white">Prueba gratis</Link>
          </nav>
          <nav aria-label="Legal" className="flex flex-col gap-2.5">
            <span className="font-medium text-white">Legal</span>
            <Link href="/privacidad" className="hover:text-white">Privacidad</Link>
            <Link href="/terminos" className="hover:text-white">Términos</Link>
            <Link href="/eliminar-datos" className="hover:text-white">Eliminar datos</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
