export const PROVIDERS = {
  groq: {
    label: "Groq (gratis)",
    requiresKey: false,
    models: ["openai/gpt-oss-120b", "openai/gpt-oss-20b", "qwen/qwen3.8-27b"],
  },
  openai: { label: "OpenAI", requiresKey: true, models: ["gpt-5.4-mini", "gpt-5.6"] },
  anthropic: { label: "Anthropic (Claude)", requiresKey: true, models: ["claude-haiku-5-5", "claude-sonnet-5-5"] },
  google: { label: "Google Gemini", requiresKey: true, models: ["gemini-flash-latest", "gemini-pro-latest"] },
} as const;

export type Provider = keyof typeof PROVIDERS;

export function isProvider(value: string): value is Provider {
  return value in PROVIDERS;
}
