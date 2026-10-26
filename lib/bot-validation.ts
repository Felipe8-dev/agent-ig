import { PROVIDERS, isProvider } from "./providers";

export type BotField = "name" | "context" | "tone" | "rules" | "model" | "api_key" | "ig_account_id";
export type BotStep = "training" | "model" | "channel";
export type MissingField = { field: BotField; tab: BotStep; label: string; message: string };

export const MIN_CONTEXT = 30;

// The bot is only saved once it has everything it needs to answer. This says exactly what is still missing and in
// which step it lives. It runs in the browser (to check a step before moving on) and on the server (the real check).
export function collectMissing(
  value: (key: string) => string,
  { storedHasKey, clearKey }: { storedHasKey: boolean; clearKey: boolean },
): MissingField[] {
  const text = (k: string) => value(k).trim();
  const provider = text("provider");
  const requiresKey = isProvider(provider) && PROVIDERS[provider].requiresKey;
  const hasKey = (storedHasKey && !clearKey) || text("api_key") !== "";
  const out: MissingField[] = [];

  if (!text("name")) {
    out.push({ field: "name", tab: "training", label: "Nombre del bot", message: "Ponle un nombre al bot." });
  }
  if (text("tone") === "") {
    out.push({ field: "tone", tab: "training", label: "Tono", message: "Describe cómo debe hablar: formal o cercano, si tutea." });
  }
  if (text("context").length < MIN_CONTEXT) {
    out.push({
      field: "context",
      tab: "training",
      label: "Sobre tu negocio",
      message: `Cuéntale al bot qué vendes, precios y horarios (mínimo ${MIN_CONTEXT} caracteres).`,
    });
  }
  if (!text("rules")) {
    out.push({ field: "rules", tab: "training", label: "Reglas", message: "Escribe al menos una regla: qué debe hacer o evitar." });
  }
  if (!text("model")) {
    out.push({ field: "model", tab: "model", label: "Modelo", message: "Elige el modelo de IA que usará el bot." });
  }
  if (requiresKey && !hasKey) {
    out.push({ field: "api_key", tab: "model", label: "API key", message: "Este proveedor necesita tu propia API key." });
  }
  if (!text("ig_account_id")) {
    out.push({
      field: "ig_account_id",
      tab: "channel",
      label: "Cuenta de Instagram",
      message: "Elige la cuenta de Instagram que responderá. Se conectan en Configuración.",
    });
  }
  return out;
}
