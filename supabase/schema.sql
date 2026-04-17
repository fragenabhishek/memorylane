-- Enable UUID generation
create extension if not exists "pgcrypto";

-- ─── USERS (mirrors auth.users) ───────────────────────────────────────────────
create table public.users (
  id          uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '',
  avatar_url  text,
  joined_at   timestamptz not null default now()
);

-- ─── GROUPS ───────────────────────────────────────────────────────────────────
create table public.groups (
  id              uuid primary key default gen_random_uuid(),
  name            text not null,
  description     text,
  cover_photo_url text,
  invite_code     text unique not null default substring(gen_random_uuid()::text, 1, 8),
  created_by      uuid not null references public.users(id) on delete cascade,
  created_at      timestamptz not null default now()
);

-- ─── GROUP MEMBERS ────────────────────────────────────────────────────────────
create table public.group_members (
  group_id  uuid not null references public.groups(id) on delete cascade,
  user_id   uuid not null references public.users(id) on delete cascade,
  role      text not null default 'member' check (role in ('admin', 'member', 'viewer')),
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id)
);

-- ─── MEMORIES ─────────────────────────────────────────────────────────────────
create table public.memories (
  id          uuid primary key default gen_random_uuid(),
  group_id    uuid not null references public.groups(id) on delete cascade,
  author_id   uuid not null references public.users(id) on delete cascade,
  type        text not null check (type in ('photo', 'story', 'note', 'milestone')),
  title       text,
  body        text,
  media_url   text,
  memory_date date not null default current_date,
  posted_at   timestamptz not null default now()
);

-- ─── MEMORY TAGS ──────────────────────────────────────────────────────────────
create table public.memory_tags (
  memory_id      uuid not null references public.memories(id) on delete cascade,
  tagged_user_id uuid not null references public.users(id) on delete cascade,
  primary key (memory_id, tagged_user_id)
);

-- ─── REACTIONS ────────────────────────────────────────────────────────────────
create table public.reactions (
  id        uuid primary key default gen_random_uuid(),
  memory_id uuid not null references public.memories(id) on delete cascade,
  user_id   uuid not null references public.users(id) on delete cascade,
  emoji     text not null,
  unique (memory_id, user_id, emoji)
);

-- ─── COMMENTS ─────────────────────────────────────────────────────────────────
create table public.comments (
  id         uuid primary key default gen_random_uuid(),
  memory_id  uuid not null references public.memories(id) on delete cascade,
  author_id  uuid not null references public.users(id) on delete cascade,
  body       text not null,
  created_at timestamptz not null default now()
);

-- ─── INDEXES ──────────────────────────────────────────────────────────────────
create index on public.memories (group_id, memory_date desc);
create index on public.group_members (user_id);
create index on public.reactions (memory_id);
create index on public.comments (memory_id, created_at);

-- ─── AUTO-CREATE USER PROFILE ON SIGNUP ───────────────────────────────────────
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.users (id, display_name, avatar_url)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    new.raw_user_meta_data->>'avatar_url'
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
