import type { Metadata } from "next";
import { CONTACT_EMAIL, LAST_UPDATED } from "@/lib/legal";

export const metadata: Metadata = { title: "Política de privacidad · AgentIG" };

export default function Privacidad() {
  return (
    <>
      <h1>Política de privacidad</h1>
      <p className="text-sm text-zinc-500">Última actualización: {LAST_UPDATED}</p>

      <p>
        AgentIG permite a negocios conectar su cuenta profesional de Instagram y configurar un asistente con
        inteligencia artificial que responde los mensajes directos que reciben. Esta política explica qué datos
        tratamos, para qué y cómo puedes pedir que se eliminen.
      </p>

      <h2>Datos que recopilamos</h2>
      <ul>
        <li>
          <strong>De tu cuenta en AgentIG:</strong> tu correo electrónico y, si la creas, tu contraseña (guardada
          cifrada por nuestro proveedor de autenticación; nosotros no podemos verla).
        </li>
        <li>
          <strong>De tu cuenta de Instagram:</strong> tu identificador y nombre de usuario de Instagram, y el token
          de acceso que Instagram nos entrega al autorizar la conexión. El token se guarda cifrado.
        </li>
        <li>
          <strong>Mensajes:</strong> el texto de los mensajes directos que tus clientes envían a tu cuenta, el
          identificador de Instagram de quien los envía y las respuestas que genera el asistente. No guardamos
          imágenes, audios ni otros adjuntos.
        </li>
        <li>
          <strong>Configuración del asistente:</strong> la información de tu negocio, el tono, las reglas, los
          documentos que subas y, si la agregas, tu propia API key de un proveedor de IA (guardada cifrada).
        </li>
      </ul>

      <h2>Para qué usamos los datos</h2>
      <ul>
        <li>Recibir los mensajes directos de tu cuenta de Instagram y responderlos con el asistente que configuraste.</li>
        <li>Mostrarte el historial de conversaciones en tu panel.</li>
        <li>Mantener tu sesión y la seguridad del servicio.</li>
      </ul>
      <p>No vendemos datos, no los usamos para publicidad y no los usamos para entrenar modelos de IA.</p>

      <h2>Con quién se comparten</h2>
      <ul>
        <li>
          <strong>Proveedor de IA que elijas</strong> (Groq, OpenAI, Anthropic o Google): para generar cada respuesta
          le enviamos el mensaje del cliente, el historial reciente de esa conversación y la información de tu
          negocio.
        </li>
        <li>
          <strong>Meta (Instagram):</strong> para recibir los mensajes y enviar las respuestas.
        </li>
        <li>
          <strong>Proveedores de infraestructura:</strong> Supabase (base de datos y autenticación) y Vercel
          (alojamiento de la aplicación).
        </li>
      </ul>

      <h2>Cuánto tiempo los guardamos</h2>
      <p>
        Guardamos los datos mientras tu cuenta esté activa. Si desconectas tu Instagram, eliminamos el token de
        acceso de inmediato. Si eliminas un bot, se borran sus conversaciones y documentos. Puedes pedir la
        eliminación total de tus datos en cualquier momento; ver <a href="/eliminar-datos">Eliminar datos</a>.
      </p>
      <p>
        Las cuentas de prueba pierden el acceso a las 48 horas y se eliminan con sus datos en el siguiente proceso
        diario de limpieza. Para evitar pruebas repetidas conservamos hasta 90 días un valor cifrado de una sola vía
        derivado del correo y de la dirección IP, que no permite recuperarlos.
      </p>

      <h2>Seguridad</h2>
      <p>
        Los tokens de Instagram y las API keys se guardan cifrados. Cada usuario solo puede acceder a sus propios
        datos, y toda la comunicación usa conexiones cifradas (HTTPS).
      </p>

      <h2>Contacto</h2>
      <p>
        Para cualquier pregunta sobre esta política o tus datos, escríbenos a{" "}
        <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
      </p>
    </>
  );
}
