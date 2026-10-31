"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { extractText, getDocumentProxy } from "unpdf";
import { z } from "zod";
import { collectMissing, type MissingField } from "@/lib/bot-validation";
import { encrypt } from "@/lib/crypto";
import { PROVIDERS, isProvider } from "@/lib/providers";
import { PAUSE_FOREVER, TAKEOVER_MS, isPaused, replyDeadline } from "@/lib/conversations";
import { DEMO_BLOCKED, DEMO_MAX_BOTS, isDemoUser } from "@/lib/demo";
import { ensureFreshToken, flagIfTokenInvalid } from "@/lib/ig-accounts";
import { IgApiError, sendMessage } from "@/lib/instagram";
import { isReplyLength } from "@/lib/reply-length";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireUser } from "@/lib/supabase/server";

export type { BotField, MissingField } from "@/lib/bot-validation";
export type ActionState = { error?: string; ok?: boolean; missing?: MissingField[] } | undefined;

const MAX_UPLOAD_BYTES = 4 * 1024 * 1024 - 32 * 1024;

async function ownedBot(botId: string) {
  const { supabase, user } = await requireUser();
  const { data: bot } = await supabase.from("bots").select("id").eq("id", botId).maybeSingle();
  if (!bot) throw new Error("Bot no encontrado");
  return { supabase, user };
}

const botSchema = z.object({
  name: z.string().trim().min(1).max(80),
  context: z.string().max(20_000),
  tone: z.string().max(2_000),
  rules: z.string().max(5_000),
  reply_length: z.string().refine(isReplyLength, "Largo de respuesta inválido"),
  provider: z.string().refine(isProvider, "Proveedor inválido"),
  model: z.string().trim().min(1).max(100),
  ig_account_id: z.string().uuid().nullable(),
  active: z.boolean(),
  api_key: z.string().trim().max(500),
  clear_api_key: z.boolean(),
});

const INCOMPLETE = "Debes terminar de configurar el bot antes de guardarlo. Te marcamos lo que falta.";

function parseBot(formData: FormData) {
  return botSchema.safeParse({
    name: formData.get("name"),
    context: formData.get("context") ?? "",
    tone: formData.get("tone") ?? "",
    rules: formData.get("rules") ?? "",
    reply_length: formData.get("reply_length") ?? "short",
    provider: formData.get("provider"),
    model: formData.get("model"),
    ig_account_id: formData.get("ig_account_id") || null,
    active: formData.get("active") === "on",
    api_key: formData.get("api_key") ?? "",
    clear_api_key: formData.get("clear_api_key") === "on",
  });
}

// Creates a bot only when its configuration is complete. Documents picked beforehand are attached by the page right after.
export async function createBotFull(_prev: ActionState, formData: FormData): Promise<ActionState & { botId?: string }> {
  const { supabase, user } = await requireUser();
  const missing = collectMissing((k) => String(formData.get(k) ?? ""), { storedHasKey: false, clearKey: false });
  if (missing.length) return { error: INCOMPLETE, missing };

  const parsed = parseBot(formData);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { api_key, clear_api_key, ...fields } = parsed.data;
  void clear_api_key; // creating a bot has no saved key to clear

  const { data: account } = await supabase
    .from("ig_accounts")
    .select("id, is_demo")
    .eq("id", fields.ig_account_id!)
    .maybeSingle();
  if (!account) return { error: "Esa cuenta de Instagram ya no está conectada." };

  // A demo bot is only for trying in the phone: it never goes live and the visitor can only make a few.
  if (account.is_demo) {
    const { count } = await supabase.from("bots").select("id", { count: "exact", head: true });
    if ((count ?? 0) >= DEMO_MAX_BOTS) return { error: `En el demo puedes crear hasta ${DEMO_MAX_BOTS} bots.` };
    fields.active = false;
  }

  const { data, error } = await supabase.from("bots").insert({ user_id: user.id, ...fields }).select("id").single();
  if (error?.code === "23505") return { error: "Esa cuenta de Instagram ya tiene otro bot activo." };
  if (error) return { error: error.message };
  if (api_key) await createAdminClient().from("bots").update({ api_key: encrypt(api_key) }).eq("id", data.id);

  revalidatePath("/dashboard", "layout");
  // The page opens the new bot itself, after attaching the documents chosen while it was being made.
  return { ok: true, botId: data.id };
}

export async function updateBot(botId: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase } = await ownedBot(botId);

  const { data: stored } = await supabase.from("bots").select("has_api_key").eq("id", botId).single();
  const missing = collectMissing((k) => String(formData.get(k) ?? ""), {
    storedHasKey: Boolean(stored?.has_api_key),
    clearKey: formData.get("clear_api_key") === "on",
  });
  if (missing.length) return { error: INCOMPLETE, missing };

  const parsed = parseBot(formData);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { api_key, clear_api_key, ...fields } = parsed.data;

  const db = createAdminClient();
  if (api_key || clear_api_key) {
    await db
      .from("bots")
      .update({ api_key: api_key ? encrypt(api_key) : null })
      .eq("id", botId);
  }

  const { data: target } = fields.ig_account_id
    ? await supabase.from("ig_accounts").select("is_demo").eq("id", fields.ig_account_id).maybeSingle()
    : { data: null };
  if (target?.is_demo) fields.active = false;

  const { error } = await supabase.from("bots").update(fields).eq("id", botId);
  if (error?.code === "23505") return { error: "Esa cuenta de Instagram ya tiene otro bot activo." };
  if (error) return { error: error.message };

  revalidatePath(`/dashboard/bot/${botId}`);
  revalidatePath("/dashboard");
  return { ok: true };
}

export async function deleteBot(botId: string) {
  const { supabase, user } = await ownedBot(botId);
  const { data: docs } = await supabase.from("documents").select("storage_path").eq("bot_id", botId);
  if (docs?.length) await supabase.storage.from("documents").remove(docs.map((d) => d.storage_path));
  await supabase.from("bots").delete().eq("id", botId).eq("user_id", user.id);
  revalidatePath("/dashboard", "layout");
  redirect("/dashboard/bots?eliminado=1");
}

async function extract(file: File) {
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf")) {
    const pdf = await getDocumentProxy(bytes);
    const { text } = await extractText(pdf, { mergePages: true });
    return text;
  }
  return new TextDecoder().decode(bytes);
}

export async function uploadDocument(botId: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase, user } = await ownedBot(botId);
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) return { error: "Selecciona un archivo." };
  if (file.size > MAX_UPLOAD_BYTES) return { error: "El archivo supera 4 MB." };
  if (!/\.(pdf|txt|md|csv)$/i.test(file.name)) return { error: "Formatos soportados: PDF, TXT, MD, CSV." };

  let text: string;
  try {
    text = (await extract(file)).trim();
  } catch {
    return { error: "No se pudo leer el archivo." };
  }
  if (!text) return { error: "El archivo no tiene texto legible (¿es un PDF escaneado?)." };

  const safeName = file.name.replace(/[^\w.\-]+/g, "_");
  const path = `${user.id}/${botId}/${randomUUID()}-${safeName}`;
  const { error: uploadError } = await supabase.storage.from("documents").upload(path, file);
  if (uploadError) return { error: uploadError.message };

  const { error } = await supabase
    .from("documents")
    .insert({ bot_id: botId, filename: file.name, storage_path: path, extracted_text: text });
  if (error) return { error: error.message };

  revalidatePath(`/dashboard/bot/${botId}`);
  return { ok: true };
}

// Reads a document without saving it: used for files chosen while the bot is still being made, so a bad file is caught
// at once and the phone can already answer from it. They are saved with the bot once it is created.
export async function readDocumentText(formData: FormData): Promise<{ error?: string; text?: string }> {
  await requireUser();
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) return { error: "Selecciona un archivo." };
  if (file.size > MAX_UPLOAD_BYTES) return { error: "El archivo supera 4 MB." };
  if (!/\.(pdf|txt|md|csv)$/i.test(file.name)) return { error: "Formatos soportados: PDF, TXT, MD, CSV." };
  try {
    const text = (await extract(file)).trim();
    if (!text) return { error: "El archivo no tiene texto legible (¿es un PDF escaneado?)." };
    return { text };
  } catch {
    return { error: "No se pudo leer el archivo." };
  }
}

export async function deleteDocument(botId: string, documentId: string) {
  const { supabase } = await ownedBot(botId);
  const { data: doc } = await supabase
    .from("documents")
    .select("storage_path")
    .eq("id", documentId)
    .eq("bot_id", botId)
    .maybeSingle();
  if (!doc) return;
  await supabase.storage.from("documents").remove([doc.storage_path]);
  await supabase.from("documents").delete().eq("id", documentId);
  revalidatePath(`/dashboard/bot/${botId}`);
}

export async function disconnectInstagram(accountId: string) {
  const { supabase, user } = await requireUser();
  const { data: account } = await supabase.from("ig_accounts").select("is_demo").eq("id", accountId).maybeSingle();
  if (account?.is_demo) throw new Error(DEMO_BLOCKED);
  await supabase.from("bots").update({ active: false }).eq("ig_account_id", accountId);
  await supabase.from("ig_accounts").delete().eq("id", accountId).eq("user_id", user.id);
  revalidatePath("/dashboard", "layout");
}

const passwordSchema = z
  .object({
    // bcrypt, which Supabase uses, ignores bytes past 72.
    password: z.string().min(8, "La contraseña debe tener al menos 8 caracteres.").max(72, "Máximo 72 caracteres."),
    confirm: z.string(),
  })
  .refine((d) => d.password === d.confirm, { message: "Las contraseñas no coinciden." });

export async function setPassword(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase, user } = await requireUser();
  if (isDemoUser(user)) return { error: DEMO_BLOCKED };
  const parsed = passwordSchema.safeParse({ password: formData.get("password"), confirm: formData.get("confirm") });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    if (error.code === "weak_password") return { error: "Esa contraseña es muy débil. Usa una más larga o variada." };
    if (error.code === "same_password") return { error: "La nueva contraseña debe ser distinta a la actual." };
    console.error("[setPassword]", error);
    return { error: "No se pudo guardar la contraseña. Intenta de nuevo." };
  }

  // app_metadata is only writable server-side, so users can't fake this flag.
  await createAdminClient().auth.admin.updateUserById(user.id, {
    app_metadata: { ...user.app_metadata, has_password: true },
  });
  revalidatePath("/dashboard", "layout");
  return { ok: true };
}

// Turns a trial into a normal account on the same email: the password comes first, the bots stay, the mirror of the
// demo Instagram goes, and the person continues with the guided setup.
export async function convertDemo(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase, user } = await requireUser();
  if (!isDemoUser(user)) redirect("/dashboard");

  const parsed = passwordSchema.safeParse({ password: formData.get("password"), confirm: formData.get("confirm") });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const { error: passwordError } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (passwordError) {
    if (passwordError.code === "weak_password") return { error: "Esa contraseña es muy débil. Usa una más larga o variada." };
    console.error("[convertDemo] password", passwordError);
    return { error: "No se pudo guardar la contraseña. Intenta de nuevo." };
  }

  const db = createAdminClient();
  const { error: accountError } = await db.from("ig_accounts").delete().eq("user_id", user.id).eq("is_demo", true);
  if (accountError) throw accountError;

  // A null value removes the key from app_metadata.
  const { error } = await db.auth.admin.updateUserById(user.id, {
    app_metadata: { demo_expires_at: null, has_password: true },
  });
  if (error) throw error;

  console.log("[demo] trial converted", user.id);
  revalidatePath("/dashboard", "layout");
  redirect("/dashboard/empezar");
}

export async function signOut() {
  const { supabase } = await requireUser();
  await supabase.auth.signOut();
  redirect("/login");
}

const businessSchema = z.object({
  account_id: z.string().uuid(),
  context: z
    .string()
    .trim()
    .min(30, "Cuéntale un poco más: qué vendes, precios y horarios.")
    .max(20_000),
});

// Onboarding step 3: one bot per connected account, created on first save.
export async function saveBusiness(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase, user } = await requireUser();
  const parsed = businessSchema.safeParse({ account_id: formData.get("account_id"), context: formData.get("context") });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { account_id, context } = parsed.data;

  const { data: account } = await supabase.from("ig_accounts").select("username").eq("id", account_id).maybeSingle();
  if (!account) return { error: "Cuenta de Instagram no encontrada." };

  const { data: existing } = await supabase
    .from("bots")
    .select("id")
    .eq("ig_account_id", account_id)
    .order("active", { ascending: false })
    .limit(1)
    .maybeSingle();

  const { error } = existing
    ? await supabase.from("bots").update({ context }).eq("id", existing.id)
    : await supabase
        .from("bots")
        .insert({ user_id: user.id, name: `@${account.username}`, ig_account_id: account_id, context });
  if (error) return { error: error.message };

  revalidatePath("/dashboard", "layout");
  redirect("/dashboard/empezar?paso=4");
}

export async function activateBot(botId: string) {
  const { supabase } = await ownedBot(botId);
  const { data: bot } = await supabase
    .from("bots")
    .select("ig_account_id, provider, has_api_key, ig_accounts(is_demo)")
    .eq("id", botId)
    .single();
  if (!bot?.ig_account_id) throw new Error("El bot no tiene cuenta de Instagram");
  if ((bot.ig_accounts as unknown as { is_demo: boolean } | null)?.is_demo) throw new Error(DEMO_BLOCKED);
  if (isProvider(bot.provider) && PROVIDERS[bot.provider].requiresKey && !bot.has_api_key) {
    redirect(`/dashboard/bot/${botId}`);
  }

  // Only one bot can be active per account, so switch off any other first.
  await supabase.from("bots").update({ active: false }).eq("ig_account_id", bot.ig_account_id).neq("id", botId);
  await supabase.from("bots").update({ active: true }).eq("id", botId);
  revalidatePath("/dashboard", "layout");
  redirect("/dashboard/empezar");
}

async function ownedConversation(conversationId: string) {
  const { supabase, user } = await requireUser();
  // RLS only returns conversations of the user's own bots.
  const { data } = await supabase.from("conversations").select("id").eq("id", conversationId).maybeSingle();
  if (!data) throw new Error("Conversación no encontrada");
  return { supabase, user };
}

export async function pauseConversation(conversationId: string, hours: number | null) {
  await ownedConversation(conversationId);
  const until = hours ? new Date(Date.now() + hours * 3_600_000).toISOString() : PAUSE_FOREVER;
  await createAdminClient().from("conversations").update({ paused_until: until }).eq("id", conversationId);
  revalidatePath("/dashboard", "layout");
}

export async function resumeConversation(conversationId: string) {
  await ownedConversation(conversationId);
  await createAdminClient().from("conversations").update({ paused_until: null }).eq("id", conversationId);
  revalidatePath("/dashboard", "layout");
}

const tagName = z.string().trim().min(1, "Escribe un nombre.").max(30, "Máximo 30 caracteres.");

const FOLDERS_PENDING =
  "Para usar carpetas falta aplicar la migración 0005 en Supabase (supabase/migrations/0005_tag_folders.sql).";
// Postgres / PostgREST codes for "that table or column does not exist yet".
const schemaMissing = (e: { code?: string } | null) =>
  Boolean(e && ["42P01", "42703", "PGRST204", "PGRST205"].includes(e.code ?? ""));

// Looks a tag up by name ignoring case, so "VIP" and "vip" are one tag.
async function findTagByName(supabase: Awaited<ReturnType<typeof requireUser>>["supabase"], name: string) {
  // % and _ are wildcards in ILIKE, so they are escaped to match literally.
  const escaped = name.replace(/[\\%_]/g, (c) => "\\" + c);
  const { data } = await supabase.from("tags").select("id").ilike("name", escaped).limit(1).maybeSingle();
  return data?.id as string | undefined;
}

// An existing tag onto a chat: no retyping, so the same tag can go on as many people as wanted.
export async function applyTag(conversationId: string, tagId: string) {
  const { supabase } = await ownedConversation(conversationId);
  await supabase
    .from("conversation_tags")
    .upsert({ conversation_id: conversationId, tag_id: tagId }, { ignoreDuplicates: true });
  revalidatePath("/dashboard", "layout");
}

export async function removeTag(conversationId: string, tagId: string) {
  const { supabase } = await ownedConversation(conversationId);
  await supabase.from("conversation_tags").delete().eq("conversation_id", conversationId).eq("tag_id", tagId);
  revalidatePath("/dashboard", "layout");
}

export async function deleteTag(tagId: string) {
  const { supabase } = await requireUser();
  await supabase.from("tags").delete().eq("id", tagId);
  revalidatePath("/dashboard", "layout");
}

const ownerMessage = z.string().trim().min(1, "Escribe un mensaje.").max(1000, "Máximo 1000 caracteres.");

// Reply to a customer from the panel. It goes out through the Instagram API, so it shows up in the app
// exactly like a message typed there, and the bot stays quiet in this chat afterwards.
export async function sendOwnerMessage(conversationId: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = ownerMessage.safeParse(formData.get("text"));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const text = parsed.data;

  // Ownership check and the reads run together; nothing is sent until the check has passed.
  const db = createAdminClient();
  const [, { data: conversation }, { data: lastCustomer }] = await Promise.all([
    ownedConversation(conversationId),
    db
      .from("conversations")
      .select(
        "id, ig_sender_id, paused_until, bots(ig_account_id, ig_accounts(id, access_token, token_expires_at, needs_reconnect))",
      )
      .eq("id", conversationId)
      .single(),
    db
      .from("messages")
      .select("created_at")
      .eq("conversation_id", conversationId)
      .eq("role", "user")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);
  const bot = conversation?.bots as unknown as {
    ig_account_id: string | null;
    ig_accounts: { id: string; access_token: string; token_expires_at: string; needs_reconnect: boolean } | null;
  } | null;
  if (!conversation || !bot?.ig_account_id) return { error: "Este bot no tiene una cuenta de Instagram conectada." };
  const account = bot.ig_accounts;
  if (!account) return { error: "La cuenta de Instagram ya no está conectada." };
  if (account.needs_reconnect) {
    return { error: "Instagram desconectó la cuenta. Reconéctala en Configuración para poder responder." };
  }
  if (!replyDeadline(lastCustomer?.created_at)) {
    return {
      error: "Pasaron más de 24 horas desde el último mensaje del cliente. Instagram solo permite responder dentro de ese plazo.",
    };
  }

  let messageId: string | undefined;
  try {
    const token = await ensureFreshToken(db, account);
    messageId = (await sendMessage(token, conversation.ig_sender_id, text)).message_id;
  } catch (err) {
    await flagIfTokenInvalid(db, account.id, err);
    console.error("[sendOwnerMessage]", err);
    if (err instanceof IgApiError && err.tokenInvalid) {
      return { error: "Instagram desconectó la cuenta. Reconéctala en Configuración para poder responder." };
    }
    if (err instanceof IgApiError && err.code === 10) {
      return { error: "Instagram no permite responder a este cliente todavía o ya pasó el plazo de 24 horas." };
    }
    return { error: "No se pudo enviar el mensaje. Intenta de nuevo." };
  }

  // Saved after sending: Instagram echoes this message back with the same id, and the unique id makes whichever
  // of the two arrives second a no-op, so it is never stored twice.
  const takeover = new Date(Date.now() + TAKEOVER_MS).toISOString();
  // A longer pause set by hand ("siempre") is kept.
  const keepPause = isPaused(conversation.paused_until) && conversation.paused_until! > takeover;
  const [{ error }] = await Promise.all([
    db
      .from("messages")
      .insert({ conversation_id: conversationId, role: "assistant", content: text, ig_message_id: messageId, from_owner: true }),
    db
      .from("conversations")
      .update({
        last_sender: "owner",
        last_message_preview: text.slice(0, 200),
        last_message_at: new Date().toISOString(),
        ...(keepPause ? {} : { paused_until: takeover }),
      })
      .eq("id", conversationId),
  ]);
  if (error && error.code !== "23505") console.error("[sendOwnerMessage] save failed", error);
  revalidatePath("/dashboard", "layout");
  return { ok: true };
}

// ---- Tag manager (Configuración) ------------------------------------------------------------------------------

export async function createTag(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase, user } = await requireUser();
  const parsed = tagName.safeParse(formData.get("name"));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const folderId = String(formData.get("folder_id") ?? "") || null;
  if (await findTagByName(supabase, parsed.data)) return { error: "Ya tienes una etiqueta con ese nombre." };

  const { error } = await supabase
    .from("tags")
    .insert({ user_id: user.id, name: parsed.data, ...(folderId ? { folder_id: folderId } : {}) });
  if (schemaMissing(error)) return { error: FOLDERS_PENDING };
  if (error) return { error: "No se pudo crear la etiqueta." };
  revalidatePath("/dashboard", "layout");
  return { ok: true };
}

export async function renameTag(tagId: string, name: string): Promise<ActionState> {
  const { supabase } = await requireUser();
  const parsed = tagName.safeParse(name);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const clash = await findTagByName(supabase, parsed.data);
  if (clash && clash !== tagId) return { error: "Ya tienes una etiqueta con ese nombre." };
  const { error } = await supabase.from("tags").update({ name: parsed.data }).eq("id", tagId);
  if (error) return { error: "No se pudo renombrar la etiqueta." };
  revalidatePath("/dashboard", "layout");
  return { ok: true };
}

export async function moveTag(tagId: string, folderId: string | null): Promise<ActionState> {
  const { supabase } = await requireUser();
  const { error } = await supabase.from("tags").update({ folder_id: folderId }).eq("id", tagId);
  if (schemaMissing(error)) return { error: FOLDERS_PENDING };
  if (error) return { error: "No se pudo mover la etiqueta." };
  revalidatePath("/dashboard", "layout");
  return { ok: true };
}

export async function createFolder(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase, user } = await requireUser();
  const parsed = tagName.safeParse(formData.get("name"));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { error } = await supabase.from("tag_folders").insert({ user_id: user.id, name: parsed.data });
  if (schemaMissing(error)) return { error: FOLDERS_PENDING };
  if (error?.code === "23505") return { error: "Ya tienes una carpeta con ese nombre." };
  if (error) return { error: "No se pudo crear la carpeta." };
  revalidatePath("/dashboard", "layout");
  return { ok: true };
}

export async function renameFolder(folderId: string, name: string): Promise<ActionState> {
  const { supabase } = await requireUser();
  const parsed = tagName.safeParse(name);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { error } = await supabase.from("tag_folders").update({ name: parsed.data }).eq("id", folderId);
  if (error?.code === "23505") return { error: "Ya tienes una carpeta con ese nombre." };
  if (error) return { error: "No se pudo renombrar la carpeta." };
  revalidatePath("/dashboard", "layout");
  return { ok: true };
}

// The tags inside stay: they just go back to being loose.
export async function deleteFolder(folderId: string) {
  const { supabase } = await requireUser();
  await supabase.from("tag_folders").delete().eq("id", folderId);
  revalidatePath("/dashboard", "layout");
}
