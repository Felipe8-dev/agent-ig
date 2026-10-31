import type { Metadata } from "next";
import { CONTACT_EMAIL, LAST_UPDATED } from "@/lib/legal";

export const metadata: Metadata = { title: "Términos de uso · AgentIG" };

export default function Terminos() {
  return (
    <>
      <h1>Términos de uso</h1>
      <p className="text-sm text-zinc-500">Última actualización: {LAST_UPDATED}</p>

      <h2>El servicio</h2>
      <p>
        AgentIG es una herramienta para que negocios configuren un asistente con inteligencia artificial que
        responde automáticamente los mensajes directos de su cuenta profesional de Instagram.
      </p>

      <h2>Tu cuenta</h2>
      <ul>
        <li>Debes usar una cuenta de Instagram de tipo Empresa que te pertenezca o que estés autorizado a administrar.</li>
        <li>Eres responsable de mantener segura tu contraseña y de la actividad que ocurra en tu cuenta.</li>
      </ul>

      <h2>Prueba gratis</h2>
      <p>
        La prueba gratis es una cuenta temporal para conocer el producto. A las 48 horas pierdes el acceso y la cuenta
        se elimina con todo su contenido, salvo que antes crees tu contraseña y la conviertas en tu cuenta definitiva. Usa una cuenta de
        Instagram de demostración que solo se puede ver, no permite conectar ni desconectar cuentas, el bot se prueba
        dentro del panel y tiene límites de uso. Cada correo puede usarla una vez cada 30 días.
      </p>

      <h2>Uso permitido</h2>
      <ul>
        <li>
          Debes cumplir las Condiciones de uso de Instagram y las Políticas de la Plataforma de Meta, incluidas
          las reglas sobre mensajería.
        </li>
        <li>No puedes usar el servicio para enviar spam, engañar a personas ni difundir contenido ilegal.</li>
        <li>
          Eres responsable de la información que le das al asistente y de lo que este responde en nombre de tu
          negocio. Revisa su configuración y sus respuestas con regularidad.
        </li>
      </ul>

      <h2>Respuestas generadas por IA</h2>
      <p>
        Las respuestas las genera un modelo de inteligencia artificial y pueden contener errores. AgentIG no
        garantiza que sean exactas o completas.
      </p>

      <h2>Proveedores de IA y API keys</h2>
      <p>
        Si usas tu propia API key de un proveedor de IA, los costos de ese proveedor corren por tu cuenta y su uso
        se rige por sus propios términos.
      </p>

      <h2>Disponibilidad</h2>
      <p>
        El servicio se ofrece &quot;tal cual&quot;. Podemos modificarlo, suspenderlo o interrumpirlo, y podemos
        suspender cuentas que incumplan estos términos.
      </p>

      <h2>Cambios</h2>
      <p>Si cambiamos estos términos, actualizaremos la fecha de esta página.</p>

      <h2>Contacto</h2>
      <p>
        <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
      </p>
    </>
  );
}
