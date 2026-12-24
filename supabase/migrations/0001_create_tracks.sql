create type public.track_status as enum ('pending', 'ready');

create table public.tracks (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 200),
  artist text check (char_length(artist) <= 200),
  duration_sec integer check (duration_sec > 0),
  content_type text not null default '',
  size_bytes bigint not null default 0 check (size_bytes >= 0),
  storage_key text,
  status public.track_status not null default 'pending',
  created_at timestamptz not null default now()
);

create index tracks_owner_created_idx on public.tracks (owner_id, created_at desc);

-- The API uses the service role key; RLS blocks any direct client access.
alter table public.tracks enable row level security;
