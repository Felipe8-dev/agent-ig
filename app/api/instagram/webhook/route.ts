import { after } from "next/server";
import type { ModelMessage } from "ai";
import { generateReply } from "@/lib/agent";
import { TAKEOVER_MS, isPaused } from "@/lib/conversations";
import { profileIsStale, syncCustomerProfile } from "@/lib/customer-profiles";
import { decrypt } from "@/lib/crypto";
import { ensureFreshToken, flagIfTokenInvalid } from "@/lib/ig-accounts";
import { audioUrl, messagingEvents, sendMessage, verifySignature, type WebhookPayload } from "@/lib/instagram";
import { isProvider } from "@/lib/providers";
import { isReplyLength } from "@/lib/reply-length";
import { createAdminClient } from "@/lib/supabase/admin";
import { transcribeAudio } from "@/lib/transcribe";

export const maxDuration = 60;

const HISTORY_LIMIT = 20;
// Our own replies come back as echoes too; one matching a recent bot message is ours, not the owner's.
const ECHO_MATCH_WINDOW_MS = 5 * 60 * 1000;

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
      if (!msg || msg.is_deleted) continue;
      try {
        if (msg.is_echo || event.sender.id === entry.id) {
          await handleOwnerEcho(entry.id, event.recipient.id, msg.mid, msg.text ?? "[adjunto]");
        } else if (msg.text) {
          await handleMessage(entry.id, event.sender.id, msg.mid, msg.text);
        } else {
          const voice = audioUrl(msg);
          if (voice) await handleAudio(entry.id, event.sender.id, msg.mid, voice);
        }
      } catch (err) {
        console.error("[webhook] failed to handle message", msg.mid, err);
      }
    }
  }
}

async function findActiveBot(db: ReturnType<typeof createAdminClient>, igUserId: string) {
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
  return { account, bot: { ...bot, provider: bot.provider } };
}

type Sender = "customer" | "bot" | "owner";

function lastMessage(sender: Sender, text: string) {
  return { last_sender: sender, last_message_preview: text.slice(0, 200), last_message_at: new Date().toISOString() };
}

async function upsertConversation(
  db: ReturnType<typeof createAdminClient>,
  botId: string,
  customerId: string,
  sender: Sender,
  text: string,
) {
  const { data, error } = await db
    .from("conversations")
    .upsert({ bot_id: botId, ig_sender_id: customerId, ...lastMessage(sender, text) }, { onConflict: "bot_id,ig_sender_id" })
    .select("id, paused_until, profile_fetched_at")
    .single();
  if (error) throw error;
  return data;
}

// A message the business account sent: either our own reply echoing back, or the owner answering by hand.
async function handleOwnerEcho(igUserId: string, customerId: string, mid: string, text: string) {
  const db = createAdminClient();
  const found = await findActiveBot(db, igUserId);
  if (!found) return;

  const { data: existing } = await db
    .from("conversations")
    .select("id")
    .eq("bot_id", found.bot.id)
    .eq("ig_sender_id", customerId)
    .maybeSingle();
  if (existing) {
    const { data: recent } = await db
      .from("messages")
      .select("content, ig_message_id, created_at")
      .eq("conversation_id", existing.id)
      .eq("role", "assistant")
      .eq("from_owner", false)
      .order("created_at", { ascending: false })
      .limit(10);
    const cutoff = Date.now() - ECHO_MATCH_WINDOW_MS;
    const ours = recent?.some(
      (m) => m.ig_message_id === mid || (m.content === text && new Date(m.created_at).getTime() > cutoff),
    );
    if (ours) return;
  }

  const conversation = await upsertConversation(db, found.bot.id, customerId, "owner", text);
  const { error } = await db
    .from("messages")
    .insert({ conversation_id: conversation.id, role: "assistant", content: text, ig_message_id: mid, from_owner: true });
  if (error?.code === "23505") return;
  if (error) throw error;
  await db
    .from("conversations")
    .update({ paused_until: new Date(Date.now() + TAKEOVER_MS).toISOString() })
    .eq("id", conversation.id);
  console.log("[webhook] owner replied, bot paused", { conversation: conversation.id });
}

async function handleMessage(igUserId: string, senderId: string, mid: string, text: string) {
  const db = createAdminClient();
  const found = await findActiveBot(db, igUserId);
  if (!found) return;
  const { account, bot } = found;

  const conversation = await upsertConversation(db, bot.id, senderId, "customer", text);

  // The unique ig_message_id makes Meta's webhook retries a no-op.
  const { error: insertError } = await db
    .from("messages")
    .insert({ conversation_id: conversation.id, role: "user", content: text, ig_message_id: mid });
  if (insertError?.code === "23505") return;
  if (insertError) throw insertError;

  // Runs alongside the reply and is awaited at the end, so the function stays alive until it finishes.
  const profileSync = profileIsStale(conversation.profile_fetched_at)
    ? ensureFreshToken(db, account).then((token) => syncCustomerProfile(conversation.id, senderId, token))
    : null;
  try {
    if (isPaused(conversation.paused_until)) {
      return console.log("[webhook] conversation paused, owner is handling it", { conversation: conversation.id });
    }
    await sendBotReply(db, found, conversation.id, senderId);
  } finally {
    await profileSync;
  }
}

// What the bot says when a voice message cannot be turned into text.
const AUDIO_FALLBACK = "No pude escuchar tu audio. ¿Me lo puedes escribir, por favor?";

// A voice message is turned into text and then handled like any message the customer typed, so the bot answers it
// with text. The saved message starts with "[Audio]" so the owner can tell it was spoken.
async function handleAudio(igUserId: string, senderId: string, mid: string, url: string) {
  const db = createAdminClient();
  const found = await findActiveBot(db, igUserId);
  if (!found) return;
  const { account, bot } = found;

  // Meta retries deliveries; do not transcribe the same audio twice.
  const { data: seen } = await db.from("messages").select("id").eq("ig_message_id", mid).maybeSingle();
  if (seen) return;

  let transcript: string | null = null;
  try {
    const token = await ensureFreshToken(db, account);
    // A bot on Groq with its own key transcribes with it; everyone else uses the app's key.
    const apiKey = bot.provider === "groq" && bot.api_key ? decrypt(bot.api_key) : null;
    transcript = await transcribeAudio(url, { accessToken: token, apiKey });
  } catch (err) {
    console.error("[webhook] could not transcribe audio", mid, err);
  }

  if (transcript) return handleMessage(igUserId, senderId, mid, `[Audio] ${transcript}`);

  // No transcript: keep the voice message in the chat and ask the customer to write it.
  const conversation = await upsertConversation(db, bot.id, senderId, "customer", "[Audio]");
  const { error } = await db
    .from("messages")
    .insert({ conversation_id: conversation.id, role: "user", content: "[Audio] (no se pudo transcribir)", ig_message_id: mid });
  if (error?.code === "23505") return;
  if (error) throw error;
  if (isPaused(conversation.paused_until)) return;

  const { data: saved } = await db
    .from("messages")
    .insert({ conversation_id: conversation.id, role: "assistant", content: AUDIO_FALLBACK })
    .select("id")
    .single();
  try {
    const token = await ensureFreshToken(db, account);
    const { message_id } = await sendMessage(token, senderId, AUDIO_FALLBACK);
    if (saved && message_id) await db.from("messages").update({ ig_message_id: message_id }).eq("id", saved.id);
    await db.from("conversations").update(lastMessage("bot", AUDIO_FALLBACK)).eq("id", conversation.id);
  } catch (err) {
    if (saved) await db.from("messages").delete().eq("id", saved.id);
    await flagIfTokenInvalid(db, account.id, err);
    throw err;
  }
}

type ActiveBot = Exclude<Awaited<ReturnType<typeof findActiveBot>>, void>;

async function sendBotReply(
  db: ReturnType<typeof createAdminClient>,
  { account, bot }: ActiveBot,
  conversationId: string,
  senderId: string,
) {
  const conversation = { id: conversationId };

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

  // Stored before sending so the echo Instagram sends back is recognised as ours, not the owner's.
  const { data: saved, error: saveError } = await db
    .from("messages")
    .insert({ conversation_id: conversation.id, role: "assistant", content: reply })
    .select("id")
    .single();
  if (saveError) throw saveError;

  try {
    const accessToken = await ensureFreshToken(db, account);
    const { message_id } = await sendMessage(accessToken, senderId, reply);
    if (message_id) await db.from("messages").update({ ig_message_id: message_id }).eq("id", saved.id);
    await db.from("conversations").update(lastMessage("bot", reply)).eq("id", conversation.id);
  } catch (err) {
    await db.from("messages").delete().eq("id", saved.id);
    await flagIfTokenInvalid(db, account.id, err);
    throw err;
  }
  console.log("[webhook] replied", { conversation: conversation.id });
}
