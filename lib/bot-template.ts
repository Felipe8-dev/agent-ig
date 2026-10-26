// The document people can download, fill in and upload to create a bot. Lines that start with ">" are guidance for the
// person and are ignored when the document is read.
export const BOT_TEMPLATE = `# Plantilla para crear tu bot en AgentIG

> CÓMO USARLA
> 1. Escribe tu información debajo de cada título que empieza con "##". Puedes borrar las líneas que empiezan con ">": son solo explicaciones.
> 2. No cambies los títulos "##": AgentIG los usa para saber a qué campo del bot corresponde cada dato.
> 3. Escribe como si le explicaras el negocio a un empleado nuevo. Mientras más completo, mejor responde el bot. El bot solo contesta con lo que escribas aquí.
> 4. Guarda el archivo y súbelo en "Cargar un documento", al crear el bot. Formatos: .md, .txt, .pdf o .csv, hasta 4 MB.
> 5. AgentIG llena los campos con tu documento y te los muestra para que los revises y corrijas antes de crear el bot.

## Nombre del bot

> Cómo se llama el asistente. Una línea.
> Ejemplo: Asistente de Dulce Hogar

(escribe aquí el nombre)

## Sobre el negocio

> Todo lo que el bot debe saber: qué vendes, precios, horarios, ubicación, envíos, formas de pago y preguntas frecuentes. Mínimo 30 caracteres.
> Puedes agregar tus propias secciones con "## " (por ejemplo "## Catálogo" o "## Preguntas frecuentes"). Todo lo que no sea nombre, tono, reglas o largo se guarda como información del negocio.
> Ejemplo:
> Somos Dulce Hogar, pastelería artesanal en Medellín. Horario: lunes a sábado de 9:00 a 19:00.
> Torta de chocolate (8 porciones): $65.000. Envíos en Medellín: $8.000.

(escribe aquí la información de tu negocio)

## Tono

> Cómo debe sonar: formal o cercano, si tutea, si usa emojis. Una o dos líneas.
> Ejemplo: Cercano y alegre, tutea al cliente, máximo un emoji por mensaje.

(escribe aquí el tono)

## Reglas

> Qué debe hacer o evitar siempre: cómo tomar pedidos, cuándo pasar a una persona, temas prohibidos. Una regla por línea, con guion.
> Ejemplo:
> - No ofrecer descuentos que no estén escritos aquí.
> - Para pedidos, pedir producto, fecha, dirección y nombre.

(escribe aquí las reglas)

## Largo de las respuestas

> Escribe una sola palabra: corta (1 o 2 frases), media (3 o 4 frases) o larga (con detalles cuando haga falta).

corta
`;
