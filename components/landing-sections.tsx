import { ClaudeLogo, GeminiLogo, GroqLogo, InstagramLogo, OpenAiLogo } from "./brand-logos";
import { BusinessIcon, FreeAiIcon, ProvidersIcon, VoiceIcon } from "./capability-icons";
import { DemoButton } from "./demo-button";
import { Icon, PdfIllustration } from "./icons";
import { Robot } from "./robot";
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

const LOGOS = [
  { name: "Instagram", el: <InstagramLogo className="size-7 [fill:url(#logo-ig)]" /> },
  { name: "Groq", el: <GroqLogo className="size-7 text-[#f55036]" /> },
  { name: "ChatGPT", el: <OpenAiLogo className="size-7 text-white" /> },
  { name: "Claude", el: <ClaudeLogo className="size-7 text-[#d97757]" /> },
  { name: "Gemini", el: <GeminiLogo className="size-7 text-[#4285f4]" /> },
];

// The set repeats enough to outrun a wide screen, and the track holds two copies so sliding by half loops seamlessly.
const LOGO_RUN = Array.from({ length: 4 }, () => LOGOS).flat();

export function LogoCarousel() {
  return (
    <section aria-label="Funciona con Instagram, Groq, ChatGPT, Claude y Gemini" data-reveal className="logo-carousel overflow-hidden border-b border-line py-8">
      <svg width="0" height="0" className="absolute" aria-hidden>
        <linearGradient id="logo-ig" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="#feda75" />
          <stop offset=".3" stopColor="#fa7e1e" />
          <stop offset=".6" stopColor="#d62976" />
          <stop offset="1" stopColor="#4f5bd5" />
        </linearGradient>
      </svg>
      <div aria-hidden className="logo-track flex w-max">
        {[...LOGO_RUN, ...LOGO_RUN].map((logo, i) => (
          <span key={i} className="flex shrink-0 items-center gap-3 px-8 text-lg font-semibold text-white sm:px-12">
            {logo.el}
            {logo.name}
          </span>
        ))}
      </div>
    </section>
  );
}

export function Problem() {
  return (
    <section className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-4 py-20 lg:py-28">
      <div data-reveal className="flex max-w-3xl flex-col gap-4">
        <h2 className={sectionTitle}>Un DM sin responder es una venta que se enfría.</h2>
        <p className="text-lg leading-relaxed text-muted">
          Tus clientes escriben cuando pueden, no en tu horario. El que responde primero suele quedarse con la venta.
        </p>
      </div>
      <div data-reveal-group className="grid gap-5 md:grid-cols-2">
        <article className="flex flex-col gap-3 rounded-3xl border border-line p-6">
          <h3 className="mb-2 text-lg font-semibold text-muted">Respondiendo a mano</h3>
          <Stamp>Martes, 11:42 p. m.</Stamp>
          <Bubble from="client">Hola, ¿tienen la torta de chocolate para el sábado?</Bubble>
          <Stamp end>Miércoles, 9:15 a. m.</Stamp>
          <Bubble from="you">¡Hola! Sí, claro. ¿Para cuántas personas?</Bubble>
          <Stamp>Miércoles, 9:40 a. m.</Stamp>
          <Bubble from="client">Gracias, ya la pedí en otro lado.</Bubble>
        </article>
        <article className="relative flex flex-col gap-3 rounded-3xl border border-line bg-panel p-6">
          <span className="shine-border" aria-hidden />
          <h3 className="mb-2 text-lg font-semibold text-limetext">Con AgentIG</h3>
          <Stamp>Martes, 11:42 p. m.</Stamp>
          <Bubble from="client">Hola, ¿tienen la torta de chocolate para el sábado?</Bubble>
          <Stamp end>Martes, 11:42 p. m.</Stamp>
          <Bubble from="bot">¡Hola! Sí, cuesta $65.000 y es de 8 porciones. ¿Te la llevamos o la recoges?</Bubble>
          <Stamp>Martes, 11:44 p. m.</Stamp>
          <Bubble from="client">Domicilio, por favor. Te paso la dirección.</Bubble>
        </article>
      </div>
      <p data-reveal className="text-xs text-muted">Conversaciones de ejemplo.</p>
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

export function Features() {
  return (
    <section id="funciones" className="relative scroll-mt-16 border-t border-line">
      <div className="dots-bg [--dot:rgb(255_255_255/0.07)]" />
      <div className="relative mx-auto flex w-full max-w-6xl flex-col gap-10 px-4 py-20 lg:py-28">
        <h2 data-reveal className={`${sectionTitle} max-w-3xl`}>Un vendedor más en tu equipo, que nunca duerme.</h2>
        <div data-reveal-group className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <FeatureCard wide title="Entiende notas de voz" body="Si un cliente manda un audio, el bot lo transcribe y responde a lo que preguntó.">
            <VoiceIcon />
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
          <FeatureCard wide title="Elige tu IA" body="Empieza gratis con Groq, sin API key. O usa ChatGPT, Claude o Gemini con tu API key y le pagas directo a ellos.">
            <div className="flex flex-wrap items-center gap-5">
              <FreeAiIcon />
              <span className="h-10 w-px bg-line" aria-hidden />
              <ProvidersIcon />
            </div>
          </FeatureCard>
          <FeatureCard title="Hecho para Instagram" body="Conecta tu cuenta de Empresa en menos de un minuto.">
            <BusinessIcon />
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
          <FeatureCard wide title="Contactos y etiquetas" body="Mira quién te ha escrito y organízalos con etiquetas y carpetas.">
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
        <div data-reveal className="flex max-w-3xl flex-col gap-4">
          <h2 className={sectionTitle}>Sirve para cualquier negocio que venda por DM.</h2>
          <p className="text-lg leading-relaxed text-muted">Le enseñas lo tuyo y responde con tus precios, tus horarios y tus reglas.</p>
        </div>
        <div data-reveal-group className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {BUSINESSES.map((b) => (
            <article key={b.name} className="flex flex-col gap-3 rounded-3xl border border-line p-5">
              <h3 className="mb-1 text-lg font-semibold">{b.name}</h3>
              <Bubble from="client">{b.ask}</Bubble>
              <Bubble from="bot">{b.reply}</Bubble>
            </article>
          ))}
        </div>
        <p data-reveal className="text-xs text-muted">Respuestas de ejemplo. Tu bot responde con la información que le des.</p>
      </div>
    </section>
  );
}

// The hero's bot, standing still.
export function BotMascot({ className }: { className?: string }) {
  return (
    <svg viewBox="70 0 360 480" className={className} aria-hidden>
      <Robot />
      <circle cx="396" cy="280" r="23" className="fill-ink" />
    </svg>
  );
}

export function SoftCta() {
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
      <DemoButton className={`${btnPrimary} px-6 py-3 text-base [--spark:#0a0a0a]`} />
      <span className="text-sm text-muted">Solo confirmas tu correo.</span>
    </div>
  );
}
