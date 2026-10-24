import { z } from "zod";
import { generateReply } from "@/lib/agent";
import { decrypt } from "@/lib/crypto";
import { isProvider } from "@/lib/providers";
import { isReplyLength } from "@/lib/reply-length";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export const maxDuration = 60;

const bodySchema = z.object({
  botId: z.string().uuid(),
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
  const { botId, messages } = parsed.data;

  const { data: bot } = await createAdminClient()
    .from("bots")
    .select("name, context, tone, rules, reply_length, provider, model, api_key")
    .eq("id", botId)
    .eq("user_id", user.id)
    .maybeSingle();
  if (!bot || !isProvider(bot.provider)) return Response.json({ error: "Bot no encontrado" }, { status: 404 });

  const { data: documents } = await supabase.from("documents").select("filename, extracted_text").eq("bot_id", botId);

  try {
    const reply = await generateReply(
      {
        name: bot.name,
        context: bot.context,
        tone: bot.tone,
        rules: bot.rules,
        replyLength: isReplyLength(bot.reply_length) ? bot.reply_length : "short",
        provider: bot.provider,
        model: bot.model,
        apiKey: bot.api_key ? decrypt(bot.api_key) : null,
        documents: documents ?? [],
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
