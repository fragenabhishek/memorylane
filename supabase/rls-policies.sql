-- ─── ENABLE RLS ───────────────────────────────────────────────────────────────
alter table public.users enable row level security;
alter table public.groups enable row level security;
alter table public.group_members enable row level security;
alter table public.memories enable row level security;
alter table public.memory_tags enable row level security;
alter table public.reactions enable row level security;
alter table public.comments enable row level security;

-- ─── HELPER FUNCTION ──────────────────────────────────────────────────────────
create or replace function public.is_group_member(gid uuid)
returns boolean language sql security definer as $$
  select exists (
    select 1 from public.group_members
    where group_id = gid and user_id = auth.uid()
  );
$$;

create or replace function public.is_group_admin(gid uuid)
returns boolean language sql security definer as $$
  select exists (
    select 1 from public.group_members
    where group_id = gid and user_id = auth.uid() and role = 'admin'
  );
$$;

-- ─── USERS ────────────────────────────────────────────────────────────────────
create policy "Users can read their own profile"
  on public.users for select using (id = auth.uid());

create policy "Users can read profiles of fellow group members"
  on public.users for select using (
    exists (
      select 1 from public.group_members gm1
      join public.group_members gm2 on gm1.group_id = gm2.group_id
      where gm1.user_id = auth.uid() and gm2.user_id = users.id
    )
  );

create policy "Users can update their own profile"
  on public.users for update using (id = auth.uid());

-- ─── GROUPS ───────────────────────────────────────────────────────────────────
create policy "Members can view their groups"
  on public.groups for select using (is_group_member(id));

create policy "Authenticated users can create groups"
  on public.groups for insert with check (auth.uid() = created_by);

create policy "Admins can update their group"
  on public.groups for update using (is_group_admin(id));

create policy "Admins can delete their group"
  on public.groups for delete using (is_group_admin(id));

-- ─── GROUP MEMBERS ────────────────────────────────────────────────────────────
create policy "Members can view group membership"
  on public.group_members for select using (is_group_member(group_id));

create policy "Anyone can join via invite (insert own row)"
  on public.group_members for insert with check (user_id = auth.uid());

create policy "Admins can remove members"
  on public.group_members for delete using (
    is_group_admin(group_id) or user_id = auth.uid()
  );

create policy "Admins can update member roles"
  on public.group_members for update using (is_group_admin(group_id));

-- ─── MEMORIES ─────────────────────────────────────────────────────────────────
create policy "Group members can view memories"
  on public.memories for select using (is_group_member(group_id));

create policy "Group members can post memories"
  on public.memories for insert with check (
    is_group_member(group_id) and author_id = auth.uid()
  );

create policy "Authors and admins can update memories"
  on public.memories for update using (
    author_id = auth.uid() or is_group_admin(group_id)
  );

create policy "Authors and admins can delete memories"
  on public.memories for delete using (
    author_id = auth.uid() or is_group_admin(group_id)
  );

-- ─── MEMORY TAGS ──────────────────────────────────────────────────────────────
create policy "Group members can view tags"
  on public.memory_tags for select using (
    exists (
      select 1 from public.memories m
      where m.id = memory_id and is_group_member(m.group_id)
    )
  );

create policy "Memory authors can tag people"
  on public.memory_tags for insert with check (
    exists (
      select 1 from public.memories m
      where m.id = memory_id and m.author_id = auth.uid()
    )
  );

create policy "Memory authors can remove tags"
  on public.memory_tags for delete using (
    exists (
      select 1 from public.memories m
      where m.id = memory_id and m.author_id = auth.uid()
    )
  );

-- ─── REACTIONS ────────────────────────────────────────────────────────────────
create policy "Group members can view reactions"
  on public.reactions for select using (
    exists (
      select 1 from public.memories m
      where m.id = memory_id and is_group_member(m.group_id)
    )
  );

create policy "Group members can add reactions"
  on public.reactions for insert with check (
    user_id = auth.uid() and
    exists (
      select 1 from public.memories m
      where m.id = memory_id and is_group_member(m.group_id)
    )
  );

create policy "Users can remove their own reactions"
  on public.reactions for delete using (user_id = auth.uid());

-- ─── COMMENTS ─────────────────────────────────────────────────────────────────
create policy "Group members can view comments"
  on public.comments for select using (
    exists (
      select 1 from public.memories m
      where m.id = memory_id and is_group_member(m.group_id)
    )
  );

create policy "Group members can post comments"
  on public.comments for insert with check (
    author_id = auth.uid() and
    exists (
      select 1 from public.memories m
      where m.id = memory_id and is_group_member(m.group_id)
    )
  );

create policy "Authors can delete their comments"
  on public.comments for delete using (author_id = auth.uid());

-- ─── STORAGE BUCKET POLICIES ──────────────────────────────────────────────────
-- Run these in Supabase dashboard after creating a bucket named 'memories'
-- insert into storage.buckets (id, name, public) values ('memories', 'memories', false);

-- create policy "Authenticated users can upload memory media"
--   on storage.objects for insert with check (
--     bucket_id = 'memories' and auth.uid() is not null
--   );

-- create policy "Group members can view memory media"
--   on storage.objects for select using (
--     bucket_id = 'memories' and auth.uid() is not null
--   );
