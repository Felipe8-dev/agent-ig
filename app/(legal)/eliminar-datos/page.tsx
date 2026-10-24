import type { Metadata } from "next";
import { CONTACT_EMAIL, LAST_UPDATED } from "@/lib/legal";

export const metadata: Metadata = { title: "Eliminar tus datos · AgentIG" };

export default function EliminarDatos() {
  return (
    <>
      <h1>Cómo eliminar tus datos</h1>
      <p className="text-sm text-zinc-500">Última actualización: {LAST_UPDATED}</p>

      <h2>Desde tu panel</h2>
      <ol>
        <li>
          <strong>Desconectar Instagram:</strong> en tu panel, junto a tu cuenta de Instagram, haz clic en
          &quot;Desconectar&quot;. Eliminamos el token de acceso de inmediato y el asistente deja de responder.
        </li>
        <li>
          <strong>Eliminar un bot:</strong> entra al bot y haz clic en &quot;Eliminar bot&quot;. Se borran su
          configuración, sus documentos y todas sus conversaciones.
        </li>
      </ol>

      <h2>Desde Instagram</h2>
      <p>
        En la app de Instagram ve a Configuración → Apps y sitios web, selecciona AgentIG y elimínala. Esto
        revoca nuestro acceso a tu cuenta. Para borrar también los datos que ya guardamos, sigue el paso
        siguiente.
      </p>

      <h2>Eliminar todos tus datos</h2>
      <p>
        Escríbenos a <a href={`mailto:${CONTACT_EMAIL}?subject=Eliminar%20mis%20datos`}>{CONTACT_EMAIL}</a> con el
        asunto &quot;Eliminar mis datos&quot;, desde el correo con el que te registraste o indicando tu usuario de
        Instagram. Eliminaremos tu cuenta y todos los datos asociados (configuración, documentos, conversaciones y
        tokens) en un plazo máximo de 30 días y te confirmaremos por correo cuando esté hecho.
      </p>
    </>
  );
}
