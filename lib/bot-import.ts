import "server-only";
import { generateObject } from "ai";
import { z } from "zod";
import { getModel } from "./models";
import { MIN_CONTEXT } from "./bot-validation";
import type { ReplyLength } from "./reply-length";

export type ImportedBot = { name: string; context: string; tone: string; rules: string; replyLength: ReplyLength | null };

const plain = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9 ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const SECTIONS: Record<string, "name" | "context" | "tone" | "rules" | "length"> = {
  "nombre del bot": "name",
  nombre: "name",
  "sobre el negocio": "context",
  "sobre tu negocio": "context",
  "sobre la empresa": "context",
  "informacion del negocio": "context",
  negocio: "context",
  tono: "tone",
  "tono de voz": "tone",
  "tono y estilo": "tone",
  reglas: "rules",
  "reglas del bot": "rules",
  normas: "rules",
  "largo de las respuestas": "length",
  "largo de respuestas": "length",
  largo: "length",
};
// Headings that are about the document itself, not about the business.
const SKIP = new Set(["como usarla", "como usar esta plantilla", "instrucciones", "plantilla para crear tu bot en agentig"]);

function lengthFrom(text: string): ReplyLength | null {
  const t = plain(text);
  if (t.includes("larg")) return "long";
  if (t.includes("medi")) return "medium";
  if (t.includes("cort")) return "short";
  return null;
}

// Reads a document that follows the template (or one that uses the same headings). Returns null when it does not
// look like one, so the caller can hand it to the model instead.
export function parseTemplate(raw: string): ImportedBot | null {
  const text = raw.replace(/<!--[\s\S]*?-->/g, "").replace(/\r\n/g, "\n");
  const blocks: { heading: string; body: string[] }[] = [];
  for (const line of text.split("\n")) {
    const h = line.match(/^#{1,6}\s+(.+?)\s*#*\s*$/);
    if (h) blocks.push({ heading: h[1].trim(), body: [] });
    else if (blocks.length && !/^\s*>/.test(line)) blocks[blocks.length - 1].body.push(line);
  }

  const out: ImportedBot = { name: "", context: "", tone: "", rules: "", replyLength: null };
  const extra: string[] = [];
  let known = 0;
  for (const b of blocks) {
    const body = b.body.join("\n").trim();
    // The "(escribe aquí ...)" lines of the template are placeholders, not answers.
    const value = /^\(escribe aqu/i.test(body) ? "" : body;
    const key = plain(b.heading);
    if (SKIP.has(key)) continue;
    const kind = SECTIONS[key];
    if (kind === "name") out.name = value.split("\n")[0].trim();
    else if (kind === "context") out.context = value;
    else if (kind === "tone") out.tone = value;
    else if (kind === "rules") out.rules = value;
    else if (kind === "length") out.replyLength = lengthFrom(value);
    else if (value) extra.push(`## ${b.heading}\n${value}`);
    if (kind && value) known++;
  }
  if (known < 2) return null;
  out.context = [out.context, ...extra].filter(Boolean).join("\n\n");
  return out;
}

const schema = z.object({
  name: z.string().describe("El nombre del bot o asistente, si el documento lo dice. Vacío si no."),
  context: z
    .string()
    .describe(
      "Toda la información del negocio: qué vende, precios, horarios, ubicación, envíos, pagos, preguntas frecuentes. Conserva los datos tal cual, sin inventar.",
    ),
  tone: z.string().describe("Cómo debe hablar el bot (formal o cercano, si tutea, emojis). Vacío si no se indica."),
  rules: z
    .string()
    .describe("Reglas que el bot debe cumplir o evitar, una por línea con guion. Vacío si no se indican."),
  replyLength: z.enum(["short", "medium", "long", "unknown"]).describe("Largo de respuestas pedido, o unknown."),
});

// A document with no fixed shape: the model sorts what it says into the bot's fields, without adding anything.
export async function classifyDocument(text: string, apiKey: string | null): Promise<ImportedBot> {
  const { object } = await generateObject({
    model: getModel("groq", "openai/gpt-oss-120b", apiKey),
    schema,
    prompt: [
      "Eres un asistente que configura bots de atención por mensajes directos de Instagram.",
      "Del siguiente documento de un negocio, extrae los datos para configurar el bot y colócalos en los campos.",
      "Usa solo lo que el documento dice. No inventes datos, precios ni políticas. Escribe en español.",
      "Todo lo que sea información del negocio (productos, precios, horarios, envíos, pagos, preguntas frecuentes) va en context, completo.",
      "",
      "DOCUMENTO:",
      text.slice(0, 40_000),
    ].join("\n"),
  });
  return {
    name: object.name.trim(),
    context: object.context.trim(),
    tone: object.tone.trim(),
    rules: object.rules.trim(),
    replyLength: object.replyLength === "unknown" ? null : object.replyLength,
  };
}

export function isUsable(bot: ImportedBot) {
  return bot.context.length >= MIN_CONTEXT || bot.tone !== "" || bot.rules !== "" || bot.name !== "";
}
