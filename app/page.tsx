import Link from "next/link";
import { DemoButton } from "@/components/demo-button";
import { InstagramIcon, Logo, btnPrimary, btnSecondary, card } from "@/components/ui";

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

const features = [
  { title: "Responde al instante", body: "Tus clientes reciben respuesta en segundos, a cualquier hora, incluso fines de semana." },
  { title: "Habla como tu marca", body: "Define el tono, el largo de las respuestas y las reglas que nunca debe romper." },
  { title: "Aprende de tus documentos", body: "Sube catálogos, menús o políticas en PDF y el bot los usa para responder." },
  { title: "No inventa", body: "Si no sabe algo, lo dice y avisa que una persona del equipo responderá." },
  { title: "Elige tu IA", body: "Empieza con un modelo gratuito o usa tu propia API key de OpenAI, Claude o Gemini." },
  { title: "Todo bajo control", body: "Revisa cada conversación y pausa el bot cuando quieras con un clic." },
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
];

const chat = [
  { from: "client", text: "Hola! ¿Cuánto cuesta la torta de chocolate? 🍫" },
  { from: "bot", text: "¡Hola! La torta de chocolate de 8 porciones cuesta $65.000 😊 ¿Para qué fecha la necesitas?" },
  { from: "client", text: "Para el sábado, ¿hacen domicilio?" },
  { from: "bot", text: "¡Sí! Domicilio en Medellín por $8.000. Pásame tu dirección y nombre, y un asesor confirma el pago." },
];

export default function Home() {
  return (
    <div className="flex flex-1 flex-col">
      <header className="sticky top-0 z-10 border-b border-line/60 bg-ink/80 backdrop-blur">
        <nav className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-4">
          <Logo />
          <div className="hidden items-center gap-7 text-sm text-muted md:flex">
            <a href="#como-funciona" className="hover:text-white">Cómo funciona</a>
            <a href="#funciones" className="hover:text-white">Funciones</a>
            <a href="#preguntas" className="hover:text-white">Preguntas</a>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/login" className="px-3 py-2 text-sm font-medium text-muted hover:text-white">
              Entrar
            </Link>
            <Link href="/login?modo=registro" className={btnPrimary}>
              Crear cuenta
            </Link>
          </div>
        </nav>
      </header>

      <main className="flex flex-1 flex-col">
        <section className="relative overflow-hidden">
          <div className="pointer-events-none absolute -top-40 right-0 size-[520px] rounded-full bg-lime/10 blur-3xl" />
          <div className="relative mx-auto grid w-full max-w-6xl items-center gap-14 px-4 py-20 lg:grid-cols-[1.1fr_1fr] lg:py-28">
            <div className="flex flex-col gap-6">
              <span className="inline-flex w-fit items-center gap-2 rounded-full border border-line bg-panel px-3 py-1 text-xs text-muted">
                <span className="size-1.5 rounded-full bg-lime" /> Gratis para empezar
              </span>
              <h1 className="text-4xl font-semibold leading-[1.05] tracking-tight sm:text-6xl">
                Tu Instagram responde <span className="text-limetext">solo</span>, las 24 horas.
              </h1>
              <p className="max-w-xl text-lg text-muted">
                Crea un asistente con IA que conoce tu negocio y contesta los mensajes directos de tus clientes:
                precios, horarios, envíos y pedidos, sin que tengas que estar pegado al celular.
              </p>
              <div className="flex flex-wrap gap-3">
                <DemoButton className={`${btnPrimary} px-6 py-3 text-base`} />
                <Link href="/login?modo=registro" className={`${btnSecondary} px-6 py-3 text-base`}>
                  Crear mi bot gratis
                </Link>
              </div>
              <p className="text-sm text-zinc-500">La prueba es una cuenta temporal: solo necesitas confirmar tu correo.</p>
            </div>

            <div className={`${card} mx-auto w-full max-w-md overflow-hidden shadow-2xl shadow-lime/5`}>
              <div className="flex items-center gap-3 border-b border-line px-4 py-3">
                <span className="grid size-9 place-items-center rounded-full bg-lime text-ink">
                  <InstagramIcon className="size-5" />
                </span>
                <div className="flex flex-col leading-tight">
                  <span className="text-sm font-semibold">@dulcehogar</span>
                  <span className="flex items-center gap-1.5 text-xs text-limetext">
                    <span className="size-1.5 rounded-full bg-lime" /> Bot activo
                  </span>
                </div>
              </div>
              <div className="flex flex-col gap-2.5 p-4">
                {chat.map((m, i) => (
                  <p
                    key={i}
                    className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-sm ${
                      m.from === "client"
                        ? "self-start rounded-bl-md bg-raised text-zinc-200"
                        : "self-end rounded-br-md bg-lime text-ink"
                    }`}
                  >
                    {m.text}
                  </p>
                ))}
                <span className="self-end text-[11px] text-zinc-600">Respondido por AgentIG · 2 s</span>
              </div>
            </div>
          </div>
        </section>

        <section id="como-funciona" className="scroll-mt-16 border-t border-line/60">
          <div className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-4 py-20">
            <div className="flex max-w-2xl flex-col gap-3">
              <span className="text-sm font-medium text-limetext">Cómo funciona</span>
              <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">De cero a respondiendo DMs en tres pasos.</h2>
            </div>
            <ol className="grid gap-4 md:grid-cols-3">
              {steps.map((s, i) => (
                <li key={s.title} className={`${card} flex flex-col gap-3 p-6`}>
                  <span className="grid size-9 place-items-center rounded-full bg-lime font-mono text-sm font-bold text-ink">
                    {i + 1}
                  </span>
                  <h3 className="text-lg font-semibold">{s.title}</h3>
                  <p className="text-sm leading-relaxed text-muted">{s.body}</p>
                </li>
              ))}
            </ol>
            <div className="flex flex-col items-start gap-4 rounded-2xl bg-lime p-6 text-ink sm:flex-row sm:items-center sm:justify-between sm:p-8">
              <div className="flex flex-col gap-1">
                <h3 className="text-xl font-semibold">Míralo funcionando en 2 minutos.</h3>
                <p className="text-sm text-ink/70">
                  Crea un bot de prueba y chatea con él. Solo confirmas tu correo, sin contraseña y sin conectar nada.
                </p>
              </div>
              <DemoButton className="shrink-0 rounded-xl bg-ink px-6 py-3 text-base font-semibold text-limetext transition hover:bg-zinc-800 disabled:opacity-60" />
            </div>
          </div>
        </section>

        <section id="funciones" className="scroll-mt-16 border-t border-line/60">
          <div className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-4 py-20">
            <div className="flex max-w-2xl flex-col gap-3">
              <span className="text-sm font-medium text-limetext">Funciones</span>
              <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">Un vendedor más en tu equipo, que nunca duerme.</h2>
            </div>
            <div className="grid gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
              {features.map((f) => (
                <div key={f.title} className="flex flex-col gap-2 bg-panel p-6">
                  <span className="mb-1 h-1 w-8 rounded-full bg-lime" />
                  <h3 className="font-semibold">{f.title}</h3>
                  <p className="text-sm leading-relaxed text-muted">{f.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="preguntas" className="scroll-mt-16 border-t border-line/60">
          <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-20 lg:grid-cols-[1fr_1.5fr]">
            <div className="flex flex-col gap-3">
              <span className="text-sm font-medium text-limetext">Preguntas frecuentes</span>
              <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">¿Dudas? Aquí van las respuestas.</h2>
            </div>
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
          <div className="mx-auto flex w-full max-w-6xl flex-col items-start gap-6 rounded-3xl bg-lime p-10 text-ink sm:p-14 md:flex-row md:items-center md:justify-between">
            <div className="flex flex-col gap-2">
              <h2 className="text-3xl font-semibold tracking-tight">Deja de perder ventas por responder tarde.</h2>
              <p className="text-ink/70">Crea tu bot hoy y pruébalo gratis.</p>
            </div>
            <Link
              href="/login?modo=registro"
              className="shrink-0 rounded-xl bg-ink px-6 py-3 font-semibold text-limetext transition hover:bg-zinc-800"
            >
              Empezar ahora
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-line/60">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-4 py-8 text-sm text-muted sm:flex-row sm:items-center sm:justify-between">
          <Logo />
          <div className="flex gap-5">
            <Link href="/privacidad" className="hover:text-white">Privacidad</Link>
            <Link href="/terminos" className="hover:text-white">Términos</Link>
            <Link href="/eliminar-datos" className="hover:text-white">Eliminar datos</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
