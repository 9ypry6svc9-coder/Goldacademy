-- Gold English Academy: Supabase starter schema
-- Run in Supabase SQL Editor after creating a project.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'Gold Student',
  role text not null default 'student' check (role in ('student','teacher','parent','admin')),
  created_at timestamptz not null default now()
);

create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('direct','group')),
  title text,
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now(),
  check ((kind='direct' and title is null) or kind='group')
);

create table if not exists public.conversation_members (
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  member_role text not null default 'member' check (member_role in ('owner','moderator','teacher','member')),
  joined_at timestamptz not null default now(),
  primary key (conversation_id,user_id)
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_id uuid not null references public.profiles(id),
  body text not null check (char_length(body) between 1 and 4000),
  created_at timestamptz not null default now(),
  edited_at timestamptz,
  deleted_at timestamptz
);
create index if not exists messages_conversation_created_idx on public.messages(conversation_id,created_at desc);

create or replace function public.is_conversation_member(cid uuid)
returns boolean language sql stable security definer set search_path=public
as $$ select exists(select 1 from public.conversation_members m where m.conversation_id=cid and m.user_id=auth.uid()) $$;

create or replace function public.can_moderate_conversation(cid uuid)
returns boolean language sql stable security definer set search_path=public
as $$ select exists(select 1 from public.conversation_members m where m.conversation_id=cid and m.user_id=auth.uid() and m.member_role in ('owner','moderator','teacher')) $$;

alter table public.profiles enable row level security;
alter table public.conversations enable row level security;
alter table public.conversation_members enable row level security;
alter table public.messages enable row level security;

create policy "profiles visible to signed-in users" on public.profiles for select to authenticated using (true);
create policy "users update own profile" on public.profiles for update to authenticated using (id=auth.uid()) with check (id=auth.uid() and role='student');

create policy "members read conversations" on public.conversations for select to authenticated using (public.is_conversation_member(id));
create policy "signed-in users create conversations" on public.conversations for insert to authenticated with check (created_by=auth.uid());
create policy "group managers update conversations" on public.conversations for update to authenticated using (public.can_moderate_conversation(id)) with check (public.can_moderate_conversation(id));

create policy "members see participant list" on public.conversation_members for select to authenticated using (public.is_conversation_member(conversation_id));
create policy "conversation managers add members" on public.conversation_members for insert to authenticated with check (public.can_moderate_conversation(conversation_id) or user_id=auth.uid());
create policy "conversation managers remove members" on public.conversation_members for delete to authenticated using (public.can_moderate_conversation(conversation_id) or user_id=auth.uid());

create policy "members read messages" on public.messages for select to authenticated using (public.is_conversation_member(conversation_id));
create policy "members send as themselves" on public.messages for insert to authenticated with check (sender_id=auth.uid() and public.is_conversation_member(conversation_id));
create policy "sender or moderator edits messages" on public.messages for update to authenticated using (sender_id=auth.uid() or public.can_moderate_conversation(conversation_id)) with check (sender_id=auth.uid() or public.can_moderate_conversation(conversation_id));

-- IMPORTANT:
-- This is a starter schema, not a complete child-safety/moderation system.
-- Do not expose service_role keys in the browser. Add verified role assignment,
-- guardian consent/controls, invite restrictions, reporting, moderation audit,
-- rate limits and age-appropriate contact rules before opening student messaging.
