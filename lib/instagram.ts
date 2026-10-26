import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cacheLife } from "next/cache";
import { decrypt } from "./crypto";

const GRAPH = `https://graph.instagram.com/${process.env.IG_GRAPH_VERSION ?? "v23.0"}`;
const SCOPES = ["instagram_business_basic", "instagram_business_manage_messages"];

export function redirectUri() {
  return `${process.env.NEXT_PUBLIC_APP_URL}/api/instagram/oauth`;
}

export function authorizeUrl(state: string) {
  const url = new URL("https://www.instagram.com/oauth/authorize");
  url.searchParams.set("client_id", process.env.INSTAGRAM_APP_ID!);
  url.searchParams.set("redirect_uri", redirectUri());
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", SCOPES.join(","));
  url.searchParams.set("state", state);
  return url.toString();
}

export class IgApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: number | undefined,
    body: unknown,
  ) {
    super(`Instagram API ${status}: ${JSON.stringify(body)}`);
  }

  // 190 = token expired, revoked, or the user removed the app; only reconnecting fixes it.
  get tokenInvalid() {
    return this.code === 190;
  }
}

async function igFetch<T>(input: string, init?: RequestInit): Promise<T> {
  const res = await fetch(input, init);
  const body = await res.json();
  if (!res.ok || body.error) {
    const error = body.error ?? body;
    throw new IgApiError(res.status, error?.code, error);
  }
  return body as T;
}

export async function exchangeCode(code: string) {
  const short = await igFetch<{ access_token: string }>("https://api.instagram.com/oauth/access_token", {
    method: "POST",
    body: new URLSearchParams({
      client_id: process.env.INSTAGRAM_APP_ID!,
      client_secret: process.env.INSTAGRAM_APP_SECRET!,
      grant_type: "authorization_code",
      redirect_uri: redirectUri(),
      code,
    }),
  });

  const url = new URL("https://graph.instagram.com/access_token");
  url.searchParams.set("grant_type", "ig_exchange_token");
  url.searchParams.set("client_secret", process.env.INSTAGRAM_APP_SECRET!);
  url.searchParams.set("access_token", short.access_token);
  const long = await igFetch<{ access_token: string; expires_in: number }>(url.toString());

  return { accessToken: long.access_token, expiresAt: new Date(Date.now() + long.expires_in * 1000) };
}

export async function refreshToken(accessToken: string) {
  const url = new URL("https://graph.instagram.com/refresh_access_token");
  url.searchParams.set("grant_type", "ig_refresh_token");
  url.searchParams.set("access_token", accessToken);
  const res = await igFetch<{ access_token: string; expires_in: number }>(url.toString());
  return { accessToken: res.access_token, expiresAt: new Date(Date.now() + res.expires_in * 1000) };
}

// `user_id` (not `id`) is the professional account id that webhooks send as `entry.id`.
export async function getProfile(accessToken: string) {
  return igFetch<{ user_id: string; username: string; account_type: string }>(
    `${GRAPH}/me?fields=user_id,username,account_type&access_token=${encodeURIComponent(accessToken)}`,
  );
}

// Instagram's CDN links are signed and expire after a few days, so fetch a fresh one every few hours.
export async function getProfilePicture(encryptedToken: string): Promise<string | null> {
  try {
    return await cachedProfilePicture(encryptedToken);
  } catch (err) {
    // Errors are thrown out of the cached scope so a temporary failure isn't cached for hours.
    console.error("[instagram] profile picture failed", err);
    return null;
  }
}

async function cachedProfilePicture(encryptedToken: string) {
  "use cache";
  cacheLife("hours");
  const { profile_picture_url } = await igFetch<{ profile_picture_url?: string }>(
    `${GRAPH}/me?fields=profile_picture_url&access_token=${encodeURIComponent(decrypt(encryptedToken))}`,
  );
  return profile_picture_url ?? null;
}

export type CustomerProfile = {
  name?: string;
  username?: string;
  profile_pic?: string;
  follower_count?: number;
  is_user_follow_business?: boolean;
  is_business_follow_user?: boolean;
  is_verified_user?: boolean;
};

// User Profile API: available for anyone who has messaged the business.
export async function getCustomerProfile(accessToken: string, igsid: string) {
  const fields =
    "name,username,profile_pic,follower_count,is_user_follow_business,is_business_follow_user,is_verified_user";
  return igFetch<CustomerProfile>(
    `${GRAPH}/${igsid}?fields=${fields}&access_token=${encodeURIComponent(accessToken)}`,
  );
}

export async function subscribeToMessages(accessToken: string) {
  await igFetch(`${GRAPH}/me/subscribed_apps?subscribed_fields=messages`, {
    method: "POST",
    headers: { Authorization: `Bearer ${accessToken}` },
  });
}

export async function sendMessage(accessToken: string, recipientId: string, text: string) {
  return igFetch<{ message_id?: string }>(`${GRAPH}/me/messages`, {
    method: "POST",
    headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
    body: JSON.stringify({ recipient: { id: recipientId }, message: { text } }),
  });
}

// Meta may sign with the Instagram app secret or the parent Meta app secret, depending on the product setup.
export function verifySignature(rawBody: string, header: string | null) {
  if (!header?.startsWith("sha256=")) return false;
  const received = Buffer.from(header.slice("sha256=".length), "hex");
  return [process.env.INSTAGRAM_APP_SECRET, process.env.META_APP_SECRET]
    .filter((s): s is string => Boolean(s))
    .some((secret) => {
      const expected = createHmac("sha256", secret).update(rawBody).digest();
      return received.length === expected.length && timingSafeEqual(received, expected);
    });
}

export type MessagingEvent = {
  sender: { id: string };
  recipient: { id: string };
  timestamp: number;
  message?: {
    mid: string;
    text?: string;
    is_echo?: boolean;
    is_deleted?: boolean;
    attachments?: { type?: string; payload?: { url?: string } }[];
  };
};

// The link of a voice message, when the message is one.
export function audioUrl(message: NonNullable<MessagingEvent["message"]>) {
  return message.attachments?.find((a) => a.type === "audio" && a.payload?.url)?.payload?.url;
}

// Real DMs arrive in `messaging`; dashboard "Test" deliveries use `changes` with field "messages".
export type WebhookPayload = {
  object: string;
  entry?: {
    id: string;
    messaging?: MessagingEvent[];
    changes?: { field: string; value: MessagingEvent }[];
  }[];
};

export function messagingEvents(entry: NonNullable<WebhookPayload["entry"]>[number]) {
  return [
    ...(entry.messaging ?? []),
    ...(entry.changes ?? []).filter((c) => c.field === "messages" && c.value?.sender).map((c) => c.value),
  ];
}
