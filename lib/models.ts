import "server-only";
import { createAnthropic } from "@ai-sdk/anthropic";
import { createGoogle } from "@ai-sdk/google";
import { createGroq } from "@ai-sdk/groq";
import { createOpenAI } from "@ai-sdk/openai";
import { PROVIDERS, type Provider } from "./providers";

// Groq falls back to the platform key so new users can start free; paid providers need the user's own key.
export function getModel(provider: Provider, model: string, userApiKey: string | null) {
  if (PROVIDERS[provider].requiresKey && !userApiKey) {
    throw new Error(`El proveedor ${PROVIDERS[provider].label} requiere tu propia API key`);
  }
  switch (provider) {
    case "groq":
      return createGroq({ apiKey: userApiKey ?? process.env.GROQ_API_KEY })(model);
    case "openai":
      return createOpenAI({ apiKey: userApiKey! })(model);
    case "anthropic":
      return createAnthropic({ apiKey: userApiKey! })(model);
    case "google":
      return createGoogle({ apiKey: userApiKey! })(model);
  }
}
