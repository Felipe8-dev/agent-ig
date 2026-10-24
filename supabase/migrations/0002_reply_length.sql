alter table public.bots
  add column reply_length text not null default 'short' check (reply_length in ('short', 'medium', 'long'));

grant select (reply_length), insert (reply_length), update (reply_length) on public.bots to authenticated;
