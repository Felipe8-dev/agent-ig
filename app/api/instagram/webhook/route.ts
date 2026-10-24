import { after } from "next/server";
import type { ModelMessage } from "ai";
import { generateReply } from "@/lib/agent";
import { decrypt, encrypt } from "@/lib/crypto";
import {
  messagingEvents,
  refreshToken,
  sendMessage,
  verifySignature,
  type WebhookPayload,
} from "@/lib/instagram";
import { isProvider } from "@/lib/providers";
import { isReplyLength } from "@/lib/reply-length";
import { createAdminClient } from "@/lib/supabase/admin";

export const maxDuration = 60;

const HISTORY_LIMIT = 20;
const REFRESH_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  if (
    params.get("hub.mode") === "subscribe" &&
    params.get("hub.verify_token") === process.env.META_WEBHOOK_VERIFY_TOKEN
  ) {
    return new Response(params.get("hub.challenge"), { status: 200 });
  }
  return new Response("Forbidden", { status: 403 });
}

export async function POST(request: Request) {
  const raw = await request.text();
  if (!verifySignature(raw, request.headers.get("x-hub-signature-256"))) {
    console.warn("[webhook] rejected: invalid signature", { bytes: raw.length });
    return new Response("Invalid signature", { status: 401 });
  }

  const payload = JSON.parse(raw) as WebhookPayload;
  console.log("[webhook] received", {
    object: payload.object,
    entries: payload.entry?.map((e) => ({ id: e.id, events: messagingEvents(e).length })),
  });
  if (payload.object === "instagram") {
    after(() => processPayload(payload));
  }
  return new Response("EVENT_RECEIVED", { status: 200 });
}

async function processPayload(payload: WebhookPayload) {
  for (const entry of payload.entry ?? []) {
    for (const event of messagingEvents(entry)) {
      const msg = event.message;
      if (!msg?.text || msg.is_echo || msg.is_deleted || event.sender.id === entry.id) continue;
      try {
        await handleMessage(entry.id, event.sender.id, msg.mid, msg.text);
      } catch (err) {
        console.error("[webhook] failed to handle message", msg.mid, err);
      }
    }
  }
}

async function handleMessage(igUserId: string, senderId: string, mid: string, text: string) {
  const db = createAdminClient();

  const { data: account } = await db
    .from("ig_accounts")
    .select("id, access_token, token_expires_at")
    .eq("ig_user_id", igUserId)
    .maybeSingle();
  if (!account) return console.warn("[webhook] no connected account for", igUserId);

  const { data: bot } = await db
    .from("bots")
    .select("id, name, context, tone, rules, reply_length, provider, model, api_key")
    .eq("ig_account_id", account.id)
    .eq("active", true)
    .maybeSingle();
  if (!bot || !isProvider(bot.provider)) return console.warn("[webhook] no active bot for account", account.id);

  const { data: conversation, error: convError } = await db
    .from("conversations")
    .upsert(
      { bot_id: bot.id, ig_sender_id: senderId, last_message_at: new Date().toISOString() },
      { onConflict: "bot_id,ig_sender_id" },
    )
    .select("id")
    .single();
  if (convError) throw convError;

  // The unique ig_message_id makes Meta's webhook retries a no-op.
  const { error: insertError } = await db
    .from("messages")
    .insert({ conversation_id: conversation.id, role: "user", content: text, ig_message_id: mid });
  if (insertError?.code === "23505") return;
  if (insertError) throw insertError;

  const [{ data: recent }, { data: documents }] = await Promise.all([
    db
      .from("messages")
      .select("role, content")
      .eq("conversation_id", conversation.id)
      .order("created_at", { ascending: false })
      .limit(HISTORY_LIMIT),
    db.from("documents").select("filename, extracted_text").eq("bot_id", bot.id),
  ]);

  const history = (recent ?? []).reverse() as ModelMessage[];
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
    history,
  );
  if (!reply) return;

  const accessToken = await ensureFreshToken(db, account);
  await sendMessage(accessToken, senderId, reply);
  await db.from("messages").insert({ conversation_id: conversation.id, role: "assistant", content: reply });
  console.log("[webhook] replied", { conversation: conversation.id });
}

async function ensureFreshToken(
  db: ReturnType<typeof createAdminClient>,
  account: { id: string; access_token: string; token_expires_at: string },
) {
  const token = decrypt(account.access_token);
  if (new Date(account.token_expires_at).getTime() - Date.now() > REFRESH_WINDOW_MS) return token;

  try {
    const fresh = await refreshToken(token);
    await db
      .from("ig_accounts")
      .update({ access_token: encrypt(fresh.accessToken), token_expires_at: fresh.expiresAt.toISOString() })
      .eq("id", account.id);
    return fresh.accessToken;
  } catch (err) {
    console.error("[webhook] token refresh failed", account.id, err);
    return token;
  }
}
