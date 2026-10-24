export const REPLY_LENGTHS = {
  short: { label: "Corta", hint: "1 o 2 frases", instruction: "Responde en 1 o 2 frases, directo al punto." },
  medium: { label: "Media", hint: "3 o 4 frases", instruction: "Responde en 3 o 4 frases como máximo." },
  long: {
    label: "Larga",
    hint: "con detalles cuando haga falta",
    instruction: "Puedes dar respuestas detalladas cuando la pregunta lo requiera, sin relleno.",
  },
} as const;

export type ReplyLength = keyof typeof REPLY_LENGTHS;

export function isReplyLength(value: string): value is ReplyLength {
  return value in REPLY_LENGTHS;
}
