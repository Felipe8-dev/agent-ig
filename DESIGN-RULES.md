# Reglas de diseño del panel

Salen de una auditoría con `design-taste-frontend` (pantallas de app: `references/app-screens.md`) y se
aplican con `impeccable`. **Paleta y tipografía de VolteOS**: acento volt `#c8f03a`, Inter para el texto y Barlow Semi
Condensed para títulos y cifras. Tema oscuro en negro neutro (`#0a0a0a`, `#121212`, `#1a1a1a`) por defecto; el
claro usa los tonos de VolteOS (`#edf0f4`, `#0b1524`, `#dde3eb`).

## Lo que se detectó como genérico (y por qué)

| Patrón encontrado | Dónde estaba | Por qué es genérico |
| --- | --- | --- |
| Saludo con emoji ("Hola, x 👋") como título | Inicio | Título de plantilla; el emoji no aporta. |
| Fila de 4 tarjetas-métrica idénticas | Inicio | Widgets iguales sin jerarquía; ninguna responde "qué hago ahora". |
| Todo dentro de `rounded-2xl border` | Todas las pantallas | Cada bloque en su caja: ruido de bordes, nada destaca. |
| Cuenta de Instagram como widget lateral | Inicio | Ocupa el lugar de lo importante; ya existe "Configuración". |
| Emoji como icono (💬 ⏸ ▶ ✓ ● 👋) | Bandeja, detalle, onboarding | Se ve distinto en cada sistema; no es parte de un set. |
| Todos los filtros a la vista (4 filas de chips) | Bandeja | Muro de controles; el 90 % del tiempo no se usa. |
| Etiquetas en cada fila de la lista | Bandeja | Repite información que ya está en la ficha del chat. |
| Etiquetas lila/rosa/celeste/ámbar por nombre | Etiquetas | Arcoíris sin significado; el color debe ir en datos, no en decoración. |
| Etiquetas en mayúsculas pequeñas con tracking | Ficha, filtros | "Eyebrow" de plantilla. |
| Barra de guardar flotante en caja con blur | Editor de bot | Vidrio + sombra; separa "guardar" del contenido y tapa campos. |
| Formulario largo en 3 tarjetas apiladas | Editor de bot | Sin estructura: no se sabe qué es entrenar y qué es configurar. |
| Subida de archivo = `<input type=file>` nativo | Documentos | Parece de 2005; sin estados ni feedback. |
| Chat de prueba en tarjeta rectangular | Probar bot | No dice quién es quién ni parece Instagram. |
| Documentos fuera del entrenamiento | Editor de bot | Es parte del conocimiento del bot, no un módulo aparte. |

## Reglas (obligatorias en cada pantalla nueva o editada)

1. **El título es un sustantivo** ("Inicio", "Mis bots"). Nunca saludo ni emoji.
2. **Sin emoji en la interfaz.** Iconos SVG de trazo (1.6 px, 16–20 px, `currentColor`) de un solo set
   (`components/icons.tsx`). Los estados vacíos llevan un SVG dibujado, no un emoji.
3. **No hay "wall of widgets".** Las cifras van como texto sobre el fondo (cifra grande + etiqueta), separadas por
   espacio. Una tarjeta solo si agrupa un formulario o un objeto con acciones.
4. **Una pantalla responde una pregunta.** Inicio: ¿quién está esperando respuesta? Lo primero y más grande es eso.
5. **Listas = filas, no cajas.** Filas con línea inferior sutil, sin borde por fila ni tarjeta por ítem.
6. **Filtros agrupados por categoría y plegados.** Se ve una fila de categorías (Estado, Fecha, Etiqueta, Bot); cada
   una abre su menú. Lo activo se muestra como chip quitable. Los conjuntos largos (etiquetas) tienen buscador.
7. **Cada dato en su sitio.** Las etiquetas viven en la ficha del cliente; la lista de chats solo muestra nombre,
   último mensaje, hora y estado de lectura/pausa.
8. **El acento lima va en datos y en la acción principal**, no en el chrome (nav activa, bordes, fondos tintados).
9. **Etiquetas de formulario en 14 px, sentence case.** Nada de mayúsculas diminutas con tracking.
10. **Guardar va al final del formulario**, en el flujo normal, sin caja, sin sticky, sin blur. Una sola acción de
    guardado por vista.
11. **Sin sombras en reposo ni vidrio.** Separar con un salto de tono (`ink` → `panel` → `raised`) o espacio.
12. **Instagram se gestiona solo en "Configuración".** Las demás pantallas solo muestran un aviso si hay que reconectar.
13. **Los estados importan:** vacío, carga, error, foco y deshabilitado se diseñan; nada depende de datos llenos.
14. **El color de una etiqueta no codifica nada**: todas comparten un mismo tono neutro con punto del acento.

Antes de dar por terminada una pantalla: ejecutar `impeccable detect` sobre los archivos tocados y revisar cada
regla de esta lista.
