import { DemoButton } from "./demo-button";
import { Icon, PdfIllustration } from "./icons";
import { Tag, btnPrimary } from "./ui";

export const sectionTitle = "text-balance text-4xl font-semibold leading-[1.08] tracking-tight sm:text-5xl";

// Every chat on this page is an illustration, so it says so wherever a reader could take it as real.
function Bubble({ from, children }: { from: "client" | "bot" | "you"; children: React.ReactNode }) {
  const style =
    from === "client"
      ? "self-start rounded-bl-md bg-raised text-zinc-200"
      : from === "bot"
        ? "self-end rounded-br-md bg-lime text-ink"
        : "self-end rounded-br-md border border-line text-zinc-200";
  return <p className={`max-w-[88%] rounded-2xl px-3.5 py-2 text-sm leading-snug ${style}`}>{children}</p>;
}

function Stamp({ children, end }: { children: React.ReactNode; end?: boolean }) {
  return <span className={`text-xs tabular-nums text-muted ${end ? "self-end" : "self-start"}`}>{children}</span>;
}

export function CapabilityStrip() {
  const items = ["Cuentas de Instagram Empresa", "Modelo de IA gratis incluido", "OpenAI, Claude y Gemini con tu API key", "Entiende notas de voz"];
  return (
    <section aria-label="Lo esencial" className="border-b border-line">
      <ul className="mx-auto grid w-full max-w-6xl grid-cols-2 gap-x-6 gap-y-4 px-4 py-7 text-sm font-medium lg:grid-cols-4">
        {items.map((item) => (
          <li key={item} className="flex items-start gap-2.5">
            <Icon name="check" className="mt-0.5 size-4 text-limetext" />
            {item}
          </li>
        ))}
      </ul>
    </section>
  );
}

export function Problem() {
  return (
    <section className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-4 py-20 lg:py-28">
      <div className="flex max-w-3xl flex-col gap-4">
        <h2 className={sectionTitle}>Un DM sin responder es una venta que se enfría.</h2>
        <p className="text-lg leading-relaxed text-muted">
          Tus clientes escriben cuando pueden, no en tu horario. El que responde primero suele quedarse con la venta.
        </p>
      </div>
      <div className="grid gap-5 md:grid-cols-2">
        <article className="flex flex-col gap-3 rounded-3xl border border-line p-6">
          <h3 className="mb-2 text-lg font-semibold text-muted">Respondiendo a mano</h3>
          <Stamp>Martes, 11:42 p. m.</Stamp>
          <Bubble from="client">Hola, ¿tienen la torta de chocolate para el sábado?</Bubble>
          <Stamp end>Miércoles, 9:15 a. m.</Stamp>
          <Bubble from="you">¡Hola! Sí, claro. ¿Para cuántas personas?</Bubble>
          <Stamp>Miércoles, 9:40 a. m.</Stamp>
          <Bubble from="client">Gracias, ya la pedí en otro lado.</Bubble>
        </article>
        <article className="flex flex-col gap-3 rounded-3xl border border-lime/40 bg-panel p-6">
          <h3 className="mb-2 text-lg font-semibold text-limetext">Con AgentIG</h3>
          <Stamp>Martes, 11:42 p. m.</Stamp>
          <Bubble from="client">Hola, ¿tienen la torta de chocolate para el sábado?</Bubble>
          <Stamp end>Martes, 11:42 p. m.</Stamp>
          <Bubble from="bot">¡Hola! Sí, cuesta $65.000 y es de 8 porciones. ¿Te la llevamos o la recoges?</Bubble>
          <Stamp>Martes, 11:44 p. m.</Stamp>
          <Bubble from="client">Domicilio, por favor. Te paso la dirección.</Bubble>
        </article>
      </div>
      <p className="text-xs text-muted">Conversaciones de ejemplo.</p>
    </section>
  );
}

const PANEL_NAV = ["Dashboard", "Conversaciones", "Contactos", "Mis bots", "Etiquetas"];
const PANEL_FIGURES = [
  ["Sin responder", "0"],
  ["Chats de hoy", "27"],
  ["En pausa", "2"],
  ["Atendidas", "96%"],
];
const PANEL_CHATS = [
  { name: "Laura Gómez", text: "Bot: Te confirmo el pedido para el sábado.", tag: "Pedido", when: "2 min" },
  { name: "Andrés Mejía", text: "Bot: Abrimos de lunes a sábado desde las 9:00.", tag: "Consulta", when: "14 min" },
  { name: "Camila Ríos", text: "Tú: Ya revisé tu pedido, te escribo en un rato.", tag: "Reclamo", when: "1 h" },
];

export function PanelPreview() {
  return (
    <section className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-4 pb-20 lg:pb-28">
      <div className="flex max-w-3xl flex-col gap-4">
        <h2 className={sectionTitle}>Todo lo que pasa en tus DMs, en un solo panel.</h2>
        <p className="text-lg leading-relaxed text-muted">
          Lee cada conversación, mira quién te escribe y a qué hora, ordena con etiquetas y entra a responder cuando quieras.
        </p>
      </div>
      <figure className="flex flex-col gap-3">
        <div className="rounded-3xl bg-lime p-3 sm:p-6 lg:p-10">
          <div aria-hidden className="flex overflow-hidden rounded-2xl bg-ink shadow-2xl shadow-black/30">
            <div className="hidden w-48 shrink-0 flex-col gap-1 bg-panel p-4 md:flex">
              <span className="mb-4 flex items-center gap-2 text-sm font-semibold text-white">
                <span className="size-5 rounded-md bg-lime" /> AgentIG
              </span>
              {PANEL_NAV.map((item, i) => (
                <span key={item} className={`rounded-lg px-3 py-2 text-sm ${i === 0 ? "bg-lime/15 font-medium text-limetext" : "text-muted"}`}>
                  {item}
                </span>
              ))}
            </div>
            <div className="flex min-w-0 flex-1 flex-col gap-4 p-4 sm:p-6">
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                {PANEL_FIGURES.map(([label, value]) => (
                  <div key={label} className="rounded-xl bg-panel p-3.5">
                    <p className="truncate text-xs text-muted">{label}</p>
                    <p className="mt-1 font-display text-3xl font-semibold tabular-nums text-white">{value}</p>
                  </div>
                ))}
              </div>
              <div className="rounded-xl bg-panel p-4">
                <p className="mb-3 text-sm font-medium text-white">Mensajes de clientes</p>
                <svg viewBox="0 0 550 120" className="w-full" preserveAspectRatio="none">
                  <path d="M0 96 50 82l50 10 50-30 50 12 50-34 50 16 50-26 50 8 50-30 50 10 50-24V120H0Z" className="fill-lime/15" />
                  <path d="M0 96 50 82l50 10 50-30 50 12 50-34 50 16 50-26 50 8 50-30 50 10 50-24" fill="none" strokeWidth="2.5" vectorEffect="non-scaling-stroke" className="stroke-lime" />
                </svg>
              </div>
              <ul className="flex flex-col divide-y divide-line rounded-xl bg-panel">
                {PANEL_CHATS.map((c) => (
                  <li key={c.name} className="flex items-center gap-3 px-3.5 py-3">
                    <span className="grid size-9 shrink-0 place-items-center rounded-full bg-raised text-sm font-semibold text-limetext">{c.name[0]}</span>
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate text-sm font-medium text-white">{c.name}</span>
                      <span className="truncate text-xs text-muted">{c.text}</span>
                    </span>
                    <span className="hidden sm:inline">
                      <Tag name={c.tag} />
                    </span>
                    <span className="shrink-0 text-xs text-muted">{c.when}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
        <figcaption className="text-xs text-muted">Vista ilustrativa del panel, con datos de ejemplo.</figcaption>
      </figure>
    </section>
  );
}

function FeatureCard({ title, body, wide, children }: { title: string; body: string; wide?: boolean; children: React.ReactNode }) {
  return (
    <article className={`flex flex-col justify-between gap-6 overflow-hidden rounded-3xl bg-panel p-6 ${wide ? "lg:col-span-2" : ""}`}>
      <div className="flex min-h-28 flex-col justify-center gap-2.5">{children}</div>
      <div className="flex flex-col gap-1.5">
        <h3 className="text-xl font-semibold">{title}</h3>
        <p className="text-sm leading-relaxed text-muted">{body}</p>
      </div>
    </article>
  );
}

const WAVE = [8, 14, 22, 12, 26, 18, 30, 16, 24, 10, 20, 28, 14, 22, 8, 18, 26, 12, 20, 10];

export function Features() {
  return (
    <section id="funciones" className="scroll-mt-16 border-t border-line">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-4 py-20 lg:py-28">
        <h2 className={`${sectionTitle} max-w-3xl`}>Un vendedor más en tu equipo, que nunca duerme.</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <FeatureCard wide title="Entiende notas de voz" body="Si un cliente manda un audio, el bot lo transcribe y responde a lo que preguntó.">
            <div className="flex w-fit items-center gap-3 rounded-2xl rounded-bl-md bg-raised px-3.5 py-2.5">
              <Icon name="play" className="size-4 text-limetext" />
              <span className="flex h-8 items-center gap-[3px]" aria-hidden>
                {WAVE.map((h, i) => (
                  <span key={i} className="w-[3px] rounded-full bg-muted" style={{ height: h }} />
                ))}
              </span>
            </div>
            <Bubble from="bot">¡Claro! Sí tenemos a domicilio en Medellín por $8.000.</Bubble>
          </FeatureCard>
          <FeatureCard title="No inventa" body="Solo usa lo que le enseñaste. Si no lo sabe, lo dice y avisa que alguien del equipo responderá.">
            <Bubble from="client">¿Envían a Cali?</Bubble>
            <Bubble from="bot">No tengo ese dato. Una persona del equipo te escribe pronto.</Bubble>
          </FeatureCard>
          <FeatureCard title="Aprende de tus documentos" body="Sube tu catálogo, menú o políticas en PDF, y el bot los usa para responder.">
            <PdfIllustration className="h-24 w-auto self-start" />
          </FeatureCard>
          <FeatureCard wide title="Tú entras cuando quieras" body="Responde desde el panel o desde Instagram, y pausa el bot en cualquier chat. Nada se sale de tu control.">
            <Bubble from="client">Quiero hablar con una persona, por favor.</Bubble>
            <Bubble from="you">Hola, cuéntame. Te ayudo yo.</Bubble>
            <span className="flex w-fit items-center gap-2 self-end rounded-full bg-raised px-3 py-1 text-xs font-medium text-zinc-200">
              <Icon name="pause" className="size-3.5" /> Bot en pausa en este chat
            </span>
          </FeatureCard>
          <FeatureCard title="Habla como tu marca" body="Define el tono, el largo de las respuestas y las reglas que nunca debe romper.">
            <div className="flex flex-wrap gap-2">
              {["Cercano", "Tutea", "Respuestas cortas", "Sin descuentos"].map((t) => (
                <span key={t} className="rounded-full border border-line px-3 py-1.5 text-sm">
                  {t}
                </span>
              ))}
            </div>
          </FeatureCard>
          <FeatureCard title="Elige tu IA" body="Empieza con el modelo gratuito, o usa tu propia API key y le pagas directo a ese proveedor.">
            <div className="flex flex-wrap gap-2">
              <span className="rounded-full bg-lime px-3 py-1.5 text-sm font-medium text-ink">Groq gratis</span>
              {["OpenAI", "Claude", "Gemini"].map((t) => (
                <span key={t} className="rounded-full border border-line px-3 py-1.5 text-sm">
                  {t}
                </span>
              ))}
            </div>
          </FeatureCard>
          <FeatureCard title="Contactos y etiquetas" body="Mira quién te ha escrito y organízalos con etiquetas y carpetas.">
            <div className="flex flex-wrap gap-2">
              {["Pedido", "Cliente VIP", "Reclamo", "Consulta"].map((t) => (
                <Tag key={t} name={t} />
              ))}
            </div>
          </FeatureCard>
        </div>
      </div>
    </section>
  );
}

const BUSINESSES = [
  { name: "Pastelería", ask: "¿Hacen tortas personalizadas?", reply: "Sí, desde $90.000 y con 3 días de anticipación. ¿Me envías una foto de referencia?" },
  { name: "Tienda de ropa", ask: "¿Tienen esa chaqueta en talla M?", reply: "Sí, la tenemos en M. ¿Te la enviamos o pasas por la tienda?" },
  { name: "Restaurante", ask: "¿Tienen mesa para 4 el viernes?", reply: "Déjame tu nombre y la hora, y una persona del equipo te confirma la reserva." },
  { name: "Salón de belleza", ask: "¿Cuánto vale el corte y color?", reply: "Te paso los precios de hoy. ¿Para qué día quieres tu cita?" },
];

export function Businesses() {
  return (
    <section className="border-t border-line">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-4 py-20 lg:py-28">
        <div className="flex max-w-3xl flex-col gap-4">
          <h2 className={sectionTitle}>Sirve para cualquier negocio que venda por DM.</h2>
          <p className="text-lg leading-relaxed text-muted">Le enseñas lo tuyo y responde con tus precios, tus horarios y tus reglas.</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {BUSINESSES.map((b) => (
            <article key={b.name} className="flex flex-col gap-3 rounded-3xl border border-line p-5">
              <h3 className="mb-1 text-lg font-semibold">{b.name}</h3>
              <Bubble from="client">{b.ask}</Bubble>
              <Bubble from="bot">{b.reply}</Bubble>
            </article>
          ))}
        </div>
        <p className="text-xs text-muted">Respuestas de ejemplo. Tu bot responde con la información que le des.</p>
      </div>
    </section>
  );
}

// The bot from the hero, standing still.
export function BotMascot({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 150 130" className={className} aria-hidden>
      <path d="M75 36V12" fill="none" strokeWidth="7" strokeLinecap="round" className="stroke-ink" />
      <circle cx="75" cy="10" r="10" className="fill-ink" />
      <rect x="0" y="56" width="16" height="36" rx="8" className="fill-ink" />
      <rect x="134" y="56" width="16" height="36" rx="8" className="fill-ink" />
      <rect x="15" y="36" width="120" height="92" rx="28" className="fill-ink" />
      <circle cx="51" cy="76" r="11" className="fill-lime" />
      <circle cx="99" cy="76" r="11" className="fill-lime" />
      <path d="M61 102q14 12 28 0" fill="none" strokeWidth="6" strokeLinecap="round" className="stroke-lime" />
    </svg>
  );
}

export function SoftCta() {
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
      <DemoButton className={`${btnPrimary} px-6 py-3 text-base`} />
      <span className="text-sm text-muted">Solo confirmas tu correo.</span>
    </div>
  );
}
