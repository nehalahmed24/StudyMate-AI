-- StudyMate AI Supabase schema
-- Run this file once in the Supabase SQL Editor.

begin;

create extension if not exists "pgcrypto";

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  avatar_url text,
  learning_goal text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  model text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null check (char_length(content) > 0),
  model text,
  input_tokens integer check (input_tokens is null or input_tokens >= 0),
  output_tokens integer check (output_tokens is null or output_tokens >= 0),
  created_at timestamptz not null default now()
);

create table if not exists public.notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 160),
  content text not null,
  summary text,
  key_points jsonb,
  summary_generated_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.quizzes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  source_note_id uuid references public.notes(id) on delete set null,
  title text not null check (char_length(title) between 1 and 160),
  topic text not null check (char_length(topic) between 1 and 500),
  difficulty text not null check (difficulty in ('easy', 'medium', 'hard')),
  question_count integer not null check (question_count between 1 and 25),
  status text not null default 'ready' check (status in ('ready', 'failed')),
  created_at timestamptz not null default now()
);

create or replace function public.is_four_string_array(value jsonb)
returns boolean
language plpgsql
immutable
set search_path = public
as $$
begin
  if jsonb_typeof(value) is distinct from 'array'
    or jsonb_array_length(value) is distinct from 4
  then
    return false;
  end if;

  return not exists (
    select 1
    from jsonb_array_elements(value) as element
    where jsonb_typeof(element) is distinct from 'string'
  );
end;
$$;

create table if not exists public.quiz_questions (
  id uuid primary key default gen_random_uuid(),
  quiz_id uuid not null references public.quizzes(id) on delete cascade,
  position integer not null check (position >= 1),
  prompt text not null,
  options jsonb not null check (public.is_four_string_array(options)),
  correct_option_index integer not null check (correct_option_index between 0 and 3),
  explanation text not null,
  created_at timestamptz not null default now(),
  unique (quiz_id, position)
);

create table if not exists public.quiz_attempts (
  id uuid primary key default gen_random_uuid(),
  quiz_id uuid not null references public.quizzes(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'in_progress' check (status in ('in_progress', 'submitted')),
  score integer check (score is null or score between 0 and 100),
  correct_count integer check (correct_count is null or correct_count >= 0),
  started_at timestamptz not null default now(),
  submitted_at timestamptz
);

create table if not exists public.quiz_answers (
  id uuid primary key default gen_random_uuid(),
  attempt_id uuid not null references public.quiz_attempts(id) on delete cascade,
  question_id uuid not null references public.quiz_questions(id) on delete cascade,
  selected_option_index integer not null check (selected_option_index between 0 and 3),
  is_correct boolean not null,
  answered_at timestamptz not null default now(),
  unique (attempt_id, question_id)
);

create index if not exists conversations_user_updated_idx on public.conversations(user_id, updated_at desc);
create index if not exists chat_messages_conversation_created_idx on public.chat_messages(conversation_id, created_at);
create index if not exists notes_user_updated_idx on public.notes(user_id, updated_at desc);
create index if not exists quizzes_user_created_idx on public.quizzes(user_id, created_at desc);
create index if not exists quiz_questions_quiz_position_idx on public.quiz_questions(quiz_id, position);
create index if not exists quiz_attempts_user_started_idx on public.quiz_attempts(user_id, started_at desc);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(
      new.raw_user_meta_data->>'display_name',
      split_part(coalesce(new.email, 'student'), '@', 1)
    )
  )
  on conflict (id) do update
    set display_name = coalesce(public.profiles.display_name, excluded.display_name);
  return new;
end;
$$;

create or replace function public.touch_conversation_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  update public.conversations
  set updated_at = now()
  where id = new.conversation_id;
  return new;
end;
$$;

create or replace function public.ensure_quiz_source_note_owner()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.source_note_id is not null and not exists (
    select 1
    from public.notes
    where id = new.source_note_id
      and user_id = new.user_id
  ) then
    raise exception 'source_note_id must belong to the quiz owner';
  end;
  return new;
end;
$$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

drop trigger if exists conversations_set_updated_at on public.conversations;
create trigger conversations_set_updated_at
before update on public.conversations
for each row execute function public.set_updated_at();

drop trigger if exists notes_set_updated_at on public.notes;
create trigger notes_set_updated_at
before update on public.notes
for each row execute function public.set_updated_at();

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

drop trigger if exists chat_message_touches_conversation on public.chat_messages;
create trigger chat_message_touches_conversation
after insert on public.chat_messages
for each row execute function public.touch_conversation_updated_at();

drop trigger if exists quiz_source_note_owner on public.quizzes;
create trigger quiz_source_note_owner
before insert or update of source_note_id, user_id on public.quizzes
for each row execute function public.ensure_quiz_source_note_owner();

alter table public.profiles enable row level security;
alter table public.conversations enable row level security;
alter table public.chat_messages enable row level security;
alter table public.notes enable row level security;
alter table public.quizzes enable row level security;
alter table public.quiz_questions enable row level security;
alter table public.quiz_attempts enable row level security;
alter table public.quiz_answers enable row level security;

drop policy if exists profiles_select_own on public.profiles;
drop policy if exists profiles_insert_own on public.profiles;
drop policy if exists profiles_update_own on public.profiles;
drop policy if exists profiles_delete_own on public.profiles;
create policy profiles_select_own on public.profiles for select to authenticated using (auth.uid() = id);
create policy profiles_insert_own on public.profiles for insert to authenticated with check (auth.uid() = id);
create policy profiles_update_own on public.profiles for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);
create policy profiles_delete_own on public.profiles for delete to authenticated using (auth.uid() = id);

drop policy if exists conversations_select_own on public.conversations;
drop policy if exists conversations_insert_own on public.conversations;
drop policy if exists conversations_update_own on public.conversations;
drop policy if exists conversations_delete_own on public.conversations;
create policy conversations_select_own on public.conversations for select to authenticated using (auth.uid() = user_id);
create policy conversations_insert_own on public.conversations for insert to authenticated with check (auth.uid() = user_id);
create policy conversations_update_own on public.conversations for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy conversations_delete_own on public.conversations for delete to authenticated using (auth.uid() = user_id);

drop policy if exists chat_messages_select_own on public.chat_messages;
drop policy if exists chat_messages_insert_own on public.chat_messages;
drop policy if exists chat_messages_update_own on public.chat_messages;
drop policy if exists chat_messages_delete_own on public.chat_messages;
create policy chat_messages_select_own on public.chat_messages for select to authenticated using (exists (select 1 from public.conversations c where c.id = conversation_id and c.user_id = auth.uid()));
create policy chat_messages_insert_own on public.chat_messages for insert to authenticated with check (exists (select 1 from public.conversations c where c.id = conversation_id and c.user_id = auth.uid()));
create policy chat_messages_update_own on public.chat_messages for update to authenticated using (exists (select 1 from public.conversations c where c.id = conversation_id and c.user_id = auth.uid())) with check (exists (select 1 from public.conversations c where c.id = conversation_id and c.user_id = auth.uid()));
create policy chat_messages_delete_own on public.chat_messages for delete to authenticated using (exists (select 1 from public.conversations c where c.id = conversation_id and c.user_id = auth.uid()));

drop policy if exists notes_select_own on public.notes;
drop policy if exists notes_insert_own on public.notes;
drop policy if exists notes_update_own on public.notes;
drop policy if exists notes_delete_own on public.notes;
create policy notes_select_own on public.notes for select to authenticated using (auth.uid() = user_id);
create policy notes_insert_own on public.notes for insert to authenticated with check (auth.uid() = user_id);
create policy notes_update_own on public.notes for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy notes_delete_own on public.notes for delete to authenticated using (auth.uid() = user_id);

drop policy if exists quizzes_select_own on public.quizzes;
drop policy if exists quizzes_insert_own on public.quizzes;
drop policy if exists quizzes_update_own on public.quizzes;
drop policy if exists quizzes_delete_own on public.quizzes;
create policy quizzes_select_own on public.quizzes for select to authenticated using (auth.uid() = user_id);
create policy quizzes_insert_own on public.quizzes for insert to authenticated with check (auth.uid() = user_id);
create policy quizzes_update_own on public.quizzes for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy quizzes_delete_own on public.quizzes for delete to authenticated using (auth.uid() = user_id);

drop policy if exists quiz_questions_select_own on public.quiz_questions;
drop policy if exists quiz_questions_insert_own on public.quiz_questions;
drop policy if exists quiz_questions_update_own on public.quiz_questions;
drop policy if exists quiz_questions_delete_own on public.quiz_questions;
create policy quiz_questions_select_own on public.quiz_questions for select to authenticated using (exists (select 1 from public.quizzes q where q.id = quiz_id and q.user_id = auth.uid()));
create policy quiz_questions_insert_own on public.quiz_questions for insert to authenticated with check (exists (select 1 from public.quizzes q where q.id = quiz_id and q.user_id = auth.uid()));
create policy quiz_questions_update_own on public.quiz_questions for update to authenticated using (exists (select 1 from public.quizzes q where q.id = quiz_id and q.user_id = auth.uid())) with check (exists (select 1 from public.quizzes q where q.id = quiz_id and q.user_id = auth.uid()));
create policy quiz_questions_delete_own on public.quiz_questions for delete to authenticated using (exists (select 1 from public.quizzes q where q.id = quiz_id and q.user_id = auth.uid()));

drop policy if exists quiz_attempts_select_own on public.quiz_attempts;
drop policy if exists quiz_attempts_insert_own on public.quiz_attempts;
drop policy if exists quiz_attempts_update_own on public.quiz_attempts;
drop policy if exists quiz_attempts_delete_own on public.quiz_attempts;
create policy quiz_attempts_select_own on public.quiz_attempts for select to authenticated using (auth.uid() = user_id);
create policy quiz_attempts_insert_own on public.quiz_attempts for insert to authenticated with check (
  auth.uid() = user_id
  and exists (
    select 1 from public.quizzes q
    where q.id = quiz_id and q.user_id = auth.uid()
  )
);
create policy quiz_attempts_update_own on public.quiz_attempts for update to authenticated using (auth.uid() = user_id) with check (
  auth.uid() = user_id
  and exists (
    select 1 from public.quizzes q
    where q.id = quiz_id and q.user_id = auth.uid()
  )
);
create policy quiz_attempts_delete_own on public.quiz_attempts for delete to authenticated using (auth.uid() = user_id);

drop policy if exists quiz_answers_select_own on public.quiz_answers;
drop policy if exists quiz_answers_insert_own on public.quiz_answers;
drop policy if exists quiz_answers_update_own on public.quiz_answers;
drop policy if exists quiz_answers_delete_own on public.quiz_answers;
create policy quiz_answers_select_own on public.quiz_answers for select to authenticated using (
  exists (
    select 1
    from public.quiz_attempts a
    join public.quiz_questions q on q.quiz_id = a.quiz_id
    where a.id = attempt_id
      and q.id = question_id
      and a.user_id = auth.uid()
  )
);
create policy quiz_answers_insert_own on public.quiz_answers for insert to authenticated with check (
  exists (
    select 1
    from public.quiz_attempts a
    join public.quiz_questions q on q.quiz_id = a.quiz_id
    where a.id = attempt_id
      and q.id = question_id
      and a.user_id = auth.uid()
  )
);
create policy quiz_answers_update_own on public.quiz_answers for update to authenticated using (
  exists (
    select 1
    from public.quiz_attempts a
    join public.quiz_questions q on q.quiz_id = a.quiz_id
    where a.id = attempt_id
      and q.id = question_id
      and a.user_id = auth.uid()
  )
) with check (
  exists (
    select 1
    from public.quiz_attempts a
    join public.quiz_questions q on q.quiz_id = a.quiz_id
    where a.id = attempt_id
      and q.id = question_id
      and a.user_id = auth.uid()
  )
);
create policy quiz_answers_delete_own on public.quiz_answers for delete to authenticated using (exists (select 1 from public.quiz_attempts a where a.id = attempt_id and a.user_id = auth.uid()));

commit;
