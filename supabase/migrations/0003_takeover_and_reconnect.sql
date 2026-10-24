-- When the owner replies by hand from Instagram, the bot stays quiet in that chat until paused_until.
alter table public.conversations add column paused_until timestamptz;
alter table public.messages add column from_owner boolean not null default false;

-- Set when Instagram rejects the account's token, so the panel can ask the user to reconnect.
alter table public.ig_accounts add column needs_reconnect boolean not null default false;

grant select (needs_reconnect) on public.ig_accounts to authenticated;
