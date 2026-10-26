"use client";

import { Icon } from "@/components/icons";

export const EXAMPLES = {
  context: `Somos Dulce Hogar, pastelería artesanal en Medellín (barrio Laureles, Cra 76 #33-10).
Horario: lunes a sábado 9:00–19:00, domingos 10:00–14:00.

Productos y precios:
- Torta de chocolate (8 porciones): $65.000
- Cheesecake de frutos rojos (8 porciones): $72.000
- Caja de 6 cupcakes: $38.000
- Tortas personalizadas: desde $90.000, se piden con 3 días de anticipación.

Envíos: domicilio en Medellín $8.000 (gratis en compras desde $120.000). No enviamos fuera del área metropolitana.
Pagos: transferencia Bancolombia, Nequi o efectivo contra entrega.

Preguntas frecuentes:
- ¿Tienen opciones sin azúcar? Sí, la torta de zanahoria sin azúcar ($70.000).
- ¿Puedo recoger en tienda? Sí, en el horario de atención.`,
  tone: "Cercano y alegre, tutea al cliente, usa 1 o 2 emojis por mensaje como máximo, respuestas cortas",
  rules: `- No ofrecer descuentos ni promociones que no estén escritas aquí.
- Para pedidos, pedir: producto, fecha de entrega, dirección y nombre. Luego decir que un asesor confirmará el pago.
- Si preguntan por tortas personalizadas, pedir que envíen una foto de referencia.
- Si el cliente tiene una queja o reclamo, disculparse y decir que una persona del equipo le escribirá pronto.
- No hablar de temas que no tengan que ver con el negocio.`,
};

export function Example({ text, onUse }: { text: string; onUse: () => void }) {
  return (
    <details className="group text-sm">
      <summary className="inline-flex w-fit cursor-pointer select-none list-none items-center gap-1.5 rounded-lg bg-raised px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:text-white [&::-webkit-details-marker]:hidden">
        <Icon name="spark" className="size-3.5 text-limetext" />
        <span className="group-open:hidden">Ver ejemplo</span>
        <span className="hidden group-open:inline">Ocultar ejemplo</span>
      </summary>
      <div className="mt-2.5 rounded-xl bg-panel p-4 ring-1 ring-line">
        <pre className="whitespace-pre-wrap font-sans text-[13px] leading-relaxed text-zinc-300">{text}</pre>
        <button type="button" onClick={onUse} className="mt-3 text-xs font-semibold text-limetext hover:underline">
          Usar este ejemplo
        </button>
      </div>
    </details>
  );
}

// Appends the example so whatever the user already wrote is kept.
export function fill(el: HTMLInputElement | HTMLTextAreaElement | null, text: string, sep: string) {
  if (!el) return;
  el.value = el.value.trim() ? `${el.value.trim()}${sep}${text}` : text;
  // Lets listeners such as the character counter know the value changed.
  el.dispatchEvent(new Event("input", { bubbles: true }));
  el.focus();
}
