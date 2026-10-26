-- Folders to organise tags. A tag may sit in one folder or stay loose; deleting a folder frees its tags.
create table public.tag_folders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 30),
  created_at timestamptz not null default now(),
  unique (user_id, name)
);

alter table public.tags
  add column folder_id uuid references public.tag_folders(id) on delete set null;

create index tags_folder on public.tags (folder_id);

alter table public.tag_folders enable row level security;

create policy "own tag folders" on public.tag_folders
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

revoke all on public.tag_folders from anon;
grant select, insert, update, delete on public.tag_folders to authenticated;
