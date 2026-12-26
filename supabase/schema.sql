-- Gold English Academy: backend foundation (Supabase PostgreSQL)
-- Apply only after creating the Supabase project. This schema does NOT create
-- the Supabase account/project; it prepares the database for that project.
create extension if not exists pgcrypto;

-- Every authenticated account receives a basic student profile.
-- Privileged roles must be assigned by a trusted administrator, never by signup.
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'Gold Student' check (char_length(display_name) between 1 and 60),
  role text not null default 'student' check (role in ('student','teacher','parent','admin')),
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path=public
as $$
begin
  insert into public.profiles(id,display_name,role)
  values(new.id,coalesce(nullif(trim(new.raw_user_meta_data->>'display_name'),''),'Gold Student'),'student')
  on conflict (id) do nothing;
  return new;
end;
$$;
drop trigger if exists on_auth_user_created_gold on auth.users;
create trigger on_auth_user_created_gold after insert on auth.users
for each row execute procedure public.handle_new_user();

create table if not exists public.classes (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 80),
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now()
);
create table if not exists public.class_members (
  class_id uuid not null references public.classes(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  member_role text not null check (member_role in ('student','teacher')),
  joined_at timestamptz not null default now(),
  primary key(class_id,user_id)
);

create table if not exists public.guardian_links (
  guardian_id uuid not null references public.profiles(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending','active','revoked')),
  created_at timestamptz not null default now(),
  primary key(guardian_id,student_id),
  check(guardian_id<>student_id)
);

create table if not exists public.student_progress (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  completed_lessons integer[] not null default '{}',
  xp integer not null default 0 check(xp>=0),
  streak integer not null default 0 check(streak>=0),
  words jsonb not null default '[]'::jsonb,
  review_items jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('direct','group')),
  title text,
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now(),
  check ((kind='direct' and title is null) or (kind='group' and title is not null))
);
create table if not exists public.conversation_members (
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  member_role text not null default 'member' check (member_role in ('owner','moderator','teacher','member')),
  joined_at timestamptz not null default now(),
  primary key(conversation_id,user_id)
);
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_id uuid not null references public.profiles(id),
  body text not null check (char_length(trim(body)) between 1 and 4000),
  created_at timestamptz not null default now(),
  edited_at timestamptz,
  deleted_at timestamptz
);
create index if not exists messages_conversation_created_idx on public.messages(conversation_id,created_at desc);

create table if not exists public.message_reports (
  id uuid primary key default gen_random_uuid(),
  message_id uuid not null references public.messages(id) on delete cascade,
  reporter_id uuid not null references public.profiles(id),
  reason text not null check(char_length(reason) between 3 and 500),
  status text not null default 'open' check(status in ('open','reviewing','resolved','dismissed')),
  created_at timestamptz not null default now()
);

create or replace function public.is_conversation_member(cid uuid)
returns boolean language sql stable security definer set search_path=public
as $$ select exists(select 1 from public.conversation_members m where m.conversation_id=cid and m.user_id=auth.uid()) $$;
create or replace function public.can_moderate_conversation(cid uuid)
returns boolean language sql stable security definer set search_path=public
as $$ select exists(select 1 from public.conversation_members m where m.conversation_id=cid and m.user_id=auth.uid() and m.member_role in ('owner','moderator','teacher')) $$;
create or replace function public.is_teacher_or_admin()
returns boolean language sql stable security definer set search_path=public
as $func$ select exists(select 1 from public.profiles p where p.id=auth.uid() and p.role in ('teacher','admin')) $func$;

-- SECURITY DEFINER helpers avoid recursive RLS policies on class_members/profiles.
create or replace function public.current_user_role()
returns text language sql stable security definer set search_path=public
as $func$ select p.role from public.profiles p where p.id=auth.uid() $func$;
create or replace function public.is_class_teacher(cid uuid)
returns boolean language sql stable security definer set search_path=public
as $func$ select exists(select 1 from public.class_members cm where cm.class_id=cid and cm.user_id=auth.uid() and cm.member_role='teacher') $func$;
create or replace function public.is_class_member(cid uuid)
returns boolean language sql stable security definer set search_path=public
as $func$ select exists(select 1 from public.class_members cm where cm.class_id=cid and cm.user_id=auth.uid()) $func$;

-- Create a direct conversation or group and assign its creator as owner atomically.
create or replace function public.create_conversation(p_kind text,p_title text,p_other_members uuid[] default '{}')
returns uuid language plpgsql security definer set search_path=public
as $$
declare new_id uuid; other_count integer;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  if p_kind not in ('direct','group') then raise exception 'Invalid conversation type'; end if;
  if p_kind='group' and coalesce(length(trim(p_title)),0)=0 then raise exception 'Group title required'; end if;
  if p_kind='direct' and coalesce(array_length(p_other_members,1),0)<>1 then raise exception 'A direct chat needs exactly one other participant'; end if;
  if auth.uid() = any(coalesce(p_other_members,'{}'::uuid[])) then raise exception 'Cannot add yourself twice'; end if;
  select count(*) into other_count from public.profiles where id=any(coalesce(p_other_members,'{}'::uuid[]));
  if other_count <> coalesce(array_length(p_other_members,1),0) then raise exception 'Unknown participant'; end if;
  if p_kind='direct' and exists (
    select 1 from public.conversations c
    join public.conversation_members a on a.conversation_id=c.id and a.user_id=auth.uid()
    join public.conversation_members b on b.conversation_id=c.id and b.user_id=p_other_members[1]
    where c.kind='direct'
  ) then
    select c.id into new_id from public.conversations c
    join public.conversation_members a on a.conversation_id=c.id and a.user_id=auth.uid()
    join public.conversation_members b on b.conversation_id=c.id and b.user_id=p_other_members[1]
    where c.kind='direct' limit 1;
    return new_id;
  end if;
  insert into public.conversations(kind,title,created_by)
  values(p_kind,case when p_kind='group' then trim(p_title) else null end,auth.uid())
  returning id into new_id;
  insert into public.conversation_members(conversation_id,user_id,member_role)
  values(new_id,auth.uid(),'owner');
  insert into public.conversation_members(conversation_id,user_id,member_role)
  select new_id, unnest(coalesce(p_other_members,'{}'::uuid[])), 'member';
  return new_id;
end;
$$;
grant execute on function public.create_conversation(text,text,uuid[]) to authenticated;

-- Enable RLS everywhere.
alter table public.profiles enable row level security;
alter table public.classes enable row level security;
alter table public.class_members enable row level security;
alter table public.guardian_links enable row level security;
alter table public.student_progress enable row level security;
alter table public.conversations enable row level security;
alter table public.conversation_members enable row level security;
alter table public.messages enable row level security;
alter table public.message_reports enable row level security;

-- Profile visibility is limited to signed-in members; students can edit only their display name.
drop policy if exists "profiles visible to signed-in users" on public.profiles;
drop policy if exists "users update own profile" on public.profiles;
create policy "signed-in users can view basic profiles" on public.profiles for select to authenticated using (true);
create policy "users edit own display name" on public.profiles for update to authenticated
using(id=auth.uid()) with check(id=auth.uid() and role=public.current_user_role());

-- Classes are visible only to their members; teachers/admins create and manage classes.
create policy "class members read classes" on public.classes for select to authenticated
using(public.is_class_member(id) or created_by=auth.uid());
create policy "teachers create classes" on public.classes for insert to authenticated
with check(created_by=auth.uid() and public.is_teacher_or_admin());
create policy "class creators manage classes" on public.classes for update to authenticated
using(created_by=auth.uid() and public.is_teacher_or_admin()) with check(created_by=auth.uid() and public.is_teacher_or_admin());
create policy "class members view roster" on public.class_members for select to authenticated
using(user_id=auth.uid() or public.is_class_teacher(class_id));
create policy "teachers manage roster" on public.class_members for all to authenticated
using(public.is_teacher_or_admin()) with check(public.is_teacher_or_admin());

-- Guardians may see only their own links; student progress is private except to linked active guardians and teachers in a shared class.
create policy "guardian and student read links" on public.guardian_links for select to authenticated
using(guardian_id=auth.uid() or student_id=auth.uid());
create policy "guardian request link" on public.guardian_links for insert to authenticated
with check(guardian_id=auth.uid() and (select role from public.profiles where id=auth.uid())='parent');
create policy "guardian revoke own link" on public.guardian_links for update to authenticated
using(guardian_id=auth.uid()) with check(guardian_id=auth.uid());
create policy "students and authorized adults read progress" on public.student_progress for select to authenticated
using(user_id=auth.uid()
 or exists(select 1 from public.guardian_links g where g.student_id=user_id and g.guardian_id=auth.uid() and g.status='active')
 or exists(select 1 from public.class_members cm where cm.user_id=public.student_progress.user_id and cm.member_role='student'
   and cm.class_id in (select mine.class_id from public.class_members mine where mine.user_id=auth.uid() and mine.member_role='teacher')));
create policy "students update own progress" on public.student_progress for insert to authenticated with check(user_id=auth.uid());
create policy "students edit own progress" on public.student_progress for update to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid());

-- Conversation access and group management.
create policy "members read conversations" on public.conversations for select to authenticated using(public.is_conversation_member(id));
create policy "members see participant list" on public.conversation_members for select to authenticated using(public.is_conversation_member(conversation_id));
create policy "conversation managers add members" on public.conversation_members for insert to authenticated
with check(public.can_moderate_conversation(conversation_id) and member_role in ('moderator','teacher','member'));
create policy "conversation managers remove members" on public.conversation_members for delete to authenticated
using(public.can_moderate_conversation(conversation_id) or user_id=auth.uid());
create policy "conversation managers update members" on public.conversation_members for update to authenticated
using(public.can_moderate_conversation(conversation_id)) with check(public.can_moderate_conversation(conversation_id));
create policy "members read messages" on public.messages for select to authenticated using(public.is_conversation_member(conversation_id));
create policy "members send as themselves" on public.messages for insert to authenticated
with check(sender_id=auth.uid() and public.is_conversation_member(conversation_id));
create policy "sender or moderator edits messages" on public.messages for update to authenticated
using(sender_id=auth.uid() or public.can_moderate_conversation(conversation_id))
with check(sender_id=auth.uid() or public.can_moderate_conversation(conversation_id));
create policy "members report messages" on public.message_reports for insert to authenticated
with check(reporter_id=auth.uid() and public.is_conversation_member((select conversation_id from public.messages where id=message_id)));
create policy "reporters and admins read reports" on public.message_reports for select to authenticated
using(reporter_id=auth.uid() or public.is_teacher_or_admin());


-- Explicit table privileges for Supabase API roles; RLS still decides which rows are visible.
grant usage on schema public to authenticated;
grant select, update on public.profiles to authenticated;
grant select, insert, update on public.student_progress to authenticated;
grant select, insert, update, delete on public.classes to authenticated;
grant select, insert, update, delete on public.class_members to authenticated;
grant select, insert, update on public.guardian_links to authenticated;
grant select, insert, update, delete on public.conversations to authenticated;
grant select, insert, update, delete on public.conversation_members to authenticated;
grant select, insert, update on public.messages to authenticated;
grant select, insert, update on public.message_reports to authenticated;

-- Live messaging must be enabled for the messages table in Supabase Realtime settings.
-- Do not expose service_role keys in browser code. A production child-safe launch
-- additionally needs verified parent consent, role provisioning, moderation review,
-- rate limits, abuse escalation and age-appropriate contact restrictions.
