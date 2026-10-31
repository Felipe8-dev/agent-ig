import { z } from "zod";
import { generateReply } from "@/lib/agent";
import { decrypt } from "@/lib/crypto";
import { DEMO_MAX_TEST_MESSAGES, isDemoUser } from "@/lib/demo";
import { PROVIDERS, isProvider } from "@/lib/providers";
import { isReplyLength } from "@/lib/reply-length";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export const maxDuration = 60;

// The phone can test a bot that is not saved yet (or has unsaved edits): `draft` carries what is on the form and
// wins over what is stored. With a `botId`, the stored key and documents are used too.
const bodySchema = z.object({
  botId: z.string().uuid().optional(),
  draft: z
    .object({
      name: z.string().max(80).optional(),
      context: z.string().max(20_000).optional(),
      tone: z.string().max(2_000).optional(),
      rules: z.string().max(5_000).optional(),
      replyLength: z.string().optional(),
      provider: z.string().optional(),
      model: z.string().max(100).optional(),
      apiKey: z.string().max(500).optional(),
      // Documents chosen while the bot is still being made; they are not saved yet.
      documents: z.array(z.object({ filename: z.string().max(200), text: z.string().max(40_000) })).max(10).optional(),
    })
    .optional(),
  messages: z
    .array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().max(2_000) }))
    .min(1)
    .max(30),
});

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return Response.json({ error: "No autorizado" }, { status: 401 });

  const parsed = bodySchema.safeParse(await request.json());
  if (!parsed.success) return Response.json({ error: "Solicitud inválida" }, { status: 400 });
  const { botId, draft, messages } = parsed.data;

  const stored = botId
    ? (
        await createAdminClient()
          .from("bots")
          .select("name, context, tone, rules, reply_length, provider, model, api_key")
          .eq("id", botId)
          .eq("user_id", user.id)
          .maybeSingle()
      ).data
    : null;
  if (botId && !stored) return Response.json({ error: "Bot no encontrado" }, { status: 404 });
  if (!stored && !draft) return Response.json({ error: "Solicitud inválida" }, { status: 400 });

  // Demo visitors use the free model on our key, capped, so the demo can't be used to burn it.
  const demo = isDemoUser(user);
  if (demo) {
    const used = Number(user.app_metadata?.demo_messages ?? 0);
    if (used >= DEMO_MAX_TEST_MESSAGES) {
      return Response.json({ error: "Llegaste al límite de mensajes de la prueba. Crea tu cuenta para seguir." }, { status: 429 });
    }
    await createAdminClient().auth.admin.updateUserById(user.id, {
      app_metadata: { ...user.app_metadata, demo_messages: used + 1 },
    });
  }

  const provider = demo ? "groq" : (draft?.provider ?? stored?.provider ?? "groq");
  if (!isProvider(provider)) return Response.json({ error: "Proveedor inválido" }, { status: 400 });
  const model = demo ? PROVIDERS.groq.models[0] : (draft?.model || stored?.model || PROVIDERS[provider].models[0]).trim();
  const replyLength = draft?.replyLength ?? stored?.reply_length ?? "short";

  // A key typed on the form wins; otherwise the saved one (only if the provider did not change under it).
  const savedKey = stored?.api_key && stored.provider === provider ? decrypt(stored.api_key) : null;
  const apiKey = demo ? null : draft?.apiKey?.trim() || savedKey;
  if (PROVIDERS[provider].requiresKey && !apiKey) {
    return Response.json(
      { error: `Para probar con ${PROVIDERS[provider].label} escribe tu API key en el paso "Modelo de IA".` },
      { status: 400 },
    );
  }

  const { data: savedDocs } = botId
    ? await supabase.from("documents").select("filename, extracted_text").eq("bot_id", botId)
    : { data: [] };
  const documents = draft?.documents?.length
    ? draft.documents.map((d) => ({ filename: d.filename, extracted_text: d.text }))
    : (savedDocs ?? []);

  try {
    const reply = await generateReply(
      {
        name: draft?.name || stored?.name || "Tu bot",
        context: draft?.context ?? stored?.context ?? "",
        tone: draft?.tone ?? stored?.tone ?? "",
        rules: draft?.rules ?? stored?.rules ?? "",
        replyLength: isReplyLength(replyLength) ? replyLength : "short",
        provider,
        model,
        apiKey,
        documents,
      },
      messages,
    );
    return Response.json({ reply });
  } catch (err) {
    console.error("[chat/test]", err);
    const message = err instanceof Error ? err.message : "Error del modelo";
    return Response.json({ error: message }, { status: 502 });
  }
}
