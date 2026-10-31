-- Lets the browser that asked for a trial enter once the emailed link is opened on another device.
-- The token lives in that browser's cookie; only its keyed hash is stored here. The person opening the link must
-- pick the number that browser shows, so a stranger typing someone else's email can't be let in by accident.
alter table public.demo_claims
  add column wait_token_hash text,
  add column match_code text,
  add column approved_at timestamptz,
  add column approved_user_id uuid references auth.users(id) on delete set null;

create unique index demo_claims_wait_token on public.demo_claims (wait_token_hash) where wait_token_hash is not null;
