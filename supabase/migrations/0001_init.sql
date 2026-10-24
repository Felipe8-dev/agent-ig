create table public.ig_accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  ig_user_id text not null unique,
  username text not null,
  access_token text not null,
  token_expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create table public.bots (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  ig_account_id uuid references public.ig_accounts(id) on delete set null,
  name text not null,
  context text not null default '',
  tone text not null default '',
  rules text not null default '',
  provider text not null default 'groq' check (provider in ('groq', 'openai', 'anthropic', 'google')),
  model text not null default 'openai/gpt-oss-120b',
  api_key text,
  has_api_key boolean generated always as (api_key is not null) stored,
  active boolean not null default false,
  created_at timestamptz not null default now()
);

-- One active bot per Instagram account, so the webhook routes unambiguously.
create unique index bots_one_active_per_account on public.bots (ig_account_id) where active;

create table public.documents (
  id uuid primary key default gen_random_uuid(),
  bot_id uuid not null references public.bots(id) on delete cascade,
  filename text not null,
  storage_path text not null,
  extracted_text text not null default '',
  created_at timestamptz not null default now()
);

create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  bot_id uuid not null references public.bots(id) on delete cascade,
  ig_sender_id text not null,
  last_message_at timestamptz not null default now(),
  unique (bot_id, ig_sender_id)
);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  ig_message_id text unique,
  created_at timestamptz not null default now()
);

create index messages_conversation_created on public.messages (conversation_id, created_at desc);

alter table public.ig_accounts enable row level security;
alter table public.bots enable row level security;
alter table public.documents enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;

-- Tokens and API keys are never readable from the browser; only the service role reads them.
create policy "own ig accounts" on public.ig_accounts
  for select using (auth.uid() = user_id);
create policy "delete own ig accounts" on public.ig_accounts
  for delete using (auth.uid() = user_id);

create policy "own bots" on public.bots
  for all using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and (ig_account_id is null or exists (
      select 1 from public.ig_accounts a where a.id = ig_account_id and a.user_id = auth.uid()
    ))
  );

create policy "own documents" on public.documents
  for all using (exists (select 1 from public.bots b where b.id = bot_id and b.user_id = auth.uid()))
  with check (exists (select 1 from public.bots b where b.id = bot_id and b.user_id = auth.uid()));

create policy "own conversations" on public.conversations
  for select using (exists (select 1 from public.bots b where b.id = bot_id and b.user_id = auth.uid()));

create policy "own messages" on public.messages
  for select using (exists (
    select 1 from public.conversations c join public.bots b on b.id = c.bot_id
    where c.id = conversation_id and b.user_id = auth.uid()
  ));

-- Column-level revokes are ignored while a table-level grant exists, so grant columns explicitly.
revoke all on public.ig_accounts from anon, authenticated;
grant select (id, user_id, ig_user_id, username, token_expires_at, created_at) on public.ig_accounts to authenticated;
grant delete on public.ig_accounts to authenticated;

revoke all on public.bots from anon, authenticated;
grant select (id, user_id, ig_account_id, name, context, tone, rules, provider, model, has_api_key, active, created_at)
  on public.bots to authenticated;
grant insert (user_id, ig_account_id, name, context, tone, rules, provider, model, active) on public.bots to authenticated;
grant update (ig_account_id, name, context, tone, rules, provider, model, active) on public.bots to authenticated;
grant delete on public.bots to authenticated;

revoke all on public.documents, public.conversations, public.messages from anon;

insert into storage.buckets (id, name, public) values ('documents', 'documents', false)
  on conflict (id) do nothing;

create policy "own document files" on storage.objects
  for all using (bucket_id = 'documents' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'documents' and (storage.foldername(name))[1] = auth.uid()::text);
