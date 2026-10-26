-- Demo mode: each anonymous visitor gets a read-only mirror of the showcase Instagram account, so the whole
-- "create a bot" flow works for them without ever touching the real account or its token.
alter table public.ig_accounts
  add column is_demo boolean not null default false,
  add column demo_source_id uuid references public.ig_accounts(id) on delete cascade;

grant select (is_demo, demo_source_id) on public.ig_accounts to authenticated;
