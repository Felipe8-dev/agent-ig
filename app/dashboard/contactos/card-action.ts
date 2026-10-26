"use server";

import { PAUSE_FOREVER_YEAR, customerName, isPaused } from "@/lib/conversations";
import { formatDuration, summarizeMessages } from "@/lib/contacts";
import { requireUser } from "@/lib/supabase/server";
import { loadTagLibrary, type TagFolder, type TagItem } from "@/lib/tags";
import { formatDateTime, getTimeZone } from "@/lib/time";

export type ContactCard = {
  id: string;
  igId: string;
  name: string;
  username: string | null;
  pic: string | null;
  verified: boolean;
  followers: number | null;
  followsYou: boolean | null;
  youFollow: boolean | null;
  bot: string | null;
  botState: string;
  paused: boolean;
  firstAt: string | null;
  lastAt: string | null;
  fromCustomer: number;
  fromBot: number;
  fromOwner: number;
  total: number;
  avgReply: string | null;
  recent: { id: string; who: "Cliente" | "Bot" | "Tú"; content: string; at: string }[];
  appliedIds: string[];
  tags: TagItem[];
  folders: TagFolder[];
};

// Everything the contact's pop-up window shows, loaded when it opens. Dates arrive already written for the
// person's time zone.
export async function loadContactCard(id: string): Promise<{ card?: ContactCard; error?: string }> {
  const [{ supabase }, tz] = await Promise.all([requireUser(), getTimeZone()]);
  const [{ data: c }, { data: messages }, library] = await Promise.all([
    supabase
      .from("conversations")
      .select(
        "id, ig_sender_id, customer_name, customer_username, customer_pic, customer_followers, customer_follows_you, you_follow_customer, customer_verified, paused_until, bots(name), conversation_tags(tags(id))",
      )
      .eq("id", id)
      .maybeSingle(),
    supabase
      .from("messages")
      .select("id, role, content, created_at, from_owner")
      .eq("conversation_id", id)
      .order("created_at")
      .limit(1000),
    loadTagLibrary(supabase),
  ]);
  if (!c) return { error: "No se encontró este contacto." };

  const sum = summarizeMessages(messages ?? []);
  const paused = isPaused(c.paused_until);
  return {
    card: {
      id: c.id,
      igId: c.ig_sender_id,
      name: customerName(c),
      username: c.customer_username,
      pic: c.customer_pic,
      verified: Boolean(c.customer_verified),
      followers: c.customer_followers,
      followsYou: c.customer_follows_you,
      youFollow: c.you_follow_customer,
      bot: (c.bots as unknown as { name: string } | null)?.name ?? null,
      paused,
      botState: paused
        ? c.paused_until?.startsWith(PAUSE_FOREVER_YEAR)
          ? "En pausa"
          : `En pausa hasta ${formatDateTime(c.paused_until!, tz)}`
        : "Respondiendo",
      firstAt: sum.firstAt ? formatDateTime(sum.firstAt, tz) : null,
      lastAt: sum.lastAt ? formatDateTime(sum.lastAt, tz) : null,
      fromCustomer: sum.fromCustomer,
      fromBot: sum.fromBot,
      fromOwner: sum.fromOwner,
      total: sum.total,
      avgReply: sum.avgReplyMs !== null ? formatDuration(sum.avgReplyMs) : null,
      recent: (messages ?? [])
        .slice(-4)
        .reverse()
        .map((m) => ({
          id: m.id,
          who: m.role === "user" ? "Cliente" : m.from_owner ? "Tú" : "Bot",
          content: m.content,
          at: formatDateTime(m.created_at, tz),
        })),
      appliedIds: (c.conversation_tags as unknown as { tags: { id: string } | null }[])
        .map((ct) => ct.tags?.id)
        .filter((x): x is string => Boolean(x)),
      tags: library.tags,
      folders: library.folders,
    },
  };
}
