-- Customer profile from Instagram's User Profile API, refreshed every few days.
alter table public.conversations
  add column customer_name text,
  add column customer_username text,
  add column customer_pic text,
  add column customer_followers integer,
  add column customer_follows_you boolean,
  add column you_follow_customer boolean,
  add column customer_verified boolean,
  add column profile_fetched_at timestamptz,
  -- Who sent the last message, so the inbox can filter answered/unanswered without scanning messages.
  add column last_sender text check (last_sender in ('customer', 'bot', 'owner')),
  add column last_message_preview text;

update public.conversations c set
  last_sender = case when m.role = 'user' then 'customer' when m.from_owner then 'owner' else 'bot' end,
  last_message_preview = left(m.content, 200)
from (
  select distinct on (conversation_id) conversation_id, role, from_owner, content
  from public.messages
  order by conversation_id, created_at desc
) m
where m.conversation_id = c.id;

create index conversations_bot_last_message on public.conversations (bot_id, last_message_at desc);

create table public.tags (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 30),
  created_at timestamptz not null default now(),
  unique (user_id, name)
);

create table public.conversation_tags (
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  tag_id uuid not null references public.tags(id) on delete cascade,
  primary key (conversation_id, tag_id)
);

alter table public.tags enable row level security;
alter table public.conversation_tags enable row level security;

create policy "own tags" on public.tags
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "own conversation tags" on public.conversation_tags
  for all using (exists (select 1 from public.tags t where t.id = tag_id and t.user_id = auth.uid()))
  with check (
    exists (select 1 from public.tags t where t.id = tag_id and t.user_id = auth.uid())
    and exists (
      select 1 from public.conversations c join public.bots b on b.id = c.bot_id
      where c.id = conversation_id and b.user_id = auth.uid()
    )
  );

revoke all on public.tags, public.conversation_tags from anon;
grant select, insert, update, delete on public.tags, public.conversation_tags to authenticated;
