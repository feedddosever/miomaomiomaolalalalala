-- Run this once in your Supabase project's SQL editor.
-- (Dashboard -> SQL Editor -> New query -> paste -> Run)

create table if not exists daily_content (
  date date primary key,
  quests jsonb not null default '[]'::jsonb,
  bonus_type text not null check (bonus_type in ('recipe', 'instagram')),
  bonus jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists collected_treasures (
  date date primary key,
  quests jsonb not null default '[]'::jsonb,
  bonus_type text not null,
  bonus jsonb not null default '{}'::jsonb,
  opened_at timestamptz not null default now()
);

alter table daily_content enable row level security;
alter table collected_treasures enable row level security;

-- This app has a single user and talks to Supabase straight from the
-- browser with the public "anon" key, so the simplest policy is "anyone
-- with this key can read/write." That's fine for a personal hobby app,
-- but remember it means anyone who finds your deployed URL and reads the
-- key from the page could also write to these tables. Don't put anything
-- sensitive in them, and see the README for a slightly stronger option.

create policy "anon full access - daily_content"
  on daily_content for all
  using (true)
  with check (true);

create policy "anon full access - collected_treasures"
  on collected_treasures for all
  using (true)
  with check (true);

-- A single note Mio "brings" to the top of every page while it's active,
-- with an optional number for a Call button. Unlike the tables above,
-- visitors can only read it: it is switched on, changed and switched off
-- from the database itself (the SQL editor), never from the site.
create table if not exists mio_note (
  id smallint primary key default 1 check (id = 1),
  message text not null check (char_length(message) between 1 and 1000),
  phone text check (phone is null or phone ~ '^\+?[0-9]{6,15}$'),
  active boolean not null default false,
  updated_at timestamptz not null default now()
);

alter table mio_note enable row level security;

create policy "anyone can read the note"
  on mio_note for select
  to anon, authenticated
  using (true);

grant select on mio_note to anon, authenticated;
revoke insert, update, delete on mio_note from anon, authenticated;

-- To show a note:   update mio_note set message = '…', phone = '+…', active = true, updated_at = now() where id = 1;
-- (or insert the row the first time)
-- To hide it again: update mio_note set active = false, updated_at = now() where id = 1;
