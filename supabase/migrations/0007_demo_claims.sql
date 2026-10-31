-- One row per email that asked for the free trial. Only a keyed hash of the email is kept, and the row outlives
-- the deleted account so the same address can't restart the trial during the cooldown.
create table public.demo_claims (
  email_hash text primary key,
  ip_hash text,
  requested_at timestamptz not null default now(),
  started_at timestamptz
);

create index demo_claims_ip_requested on public.demo_claims (ip_hash, requested_at desc);

alter table public.demo_claims enable row level security;

revoke all on public.demo_claims from anon, authenticated;
grant all on public.demo_claims to service_role;

-- Lets the trial form tell a real account from a new email without paging through every user.
create function public.confirmed_user_exists(p_email text) returns boolean
  language sql security definer set search_path = ''
  as $$
    select exists (
      select 1 from auth.users where lower(email) = lower(p_email) and email_confirmed_at is not null
    );
  $$;

revoke all on function public.confirmed_user_exists(text) from public, anon, authenticated;
grant execute on function public.confirmed_user_exists(text) to service_role;
