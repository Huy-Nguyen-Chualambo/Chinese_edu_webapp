-- =====================================================================
-- HSK 3.0 (levels 1-6) learning app for Vietnamese learners
-- Initial schema: content tables (public read, admin write) and
-- user tables (owner only). RLS is enabled on every table.
-- =====================================================================

create extension if not exists pg_trgm;

-- ---------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------
create type public.word_status   as enum ('new', 'learning', 'mastered');
create type public.game_type     as enum ('flashcard', 'multiple_choice', 'matching', 'type_word', 'listen_type');
create type public.exam_section  as enum ('listening', 'reading', 'writing');
create type public.shop_category as enum ('avatar', 'background', 'streak_freeze');

-- ---------------------------------------------------------------------
-- Profiles (1:1 with auth.users)
-- ---------------------------------------------------------------------
create table public.profiles (
  id            uuid primary key references auth.users(id) on delete cascade,
  display_name  text not null default 'Học viên',
  avatar_item_id uuid,                     -- FK added after shop_items exists
  google_avatar_url text,
  daily_goal    int  not null default 10 check (daily_goal between 1 and 200),
  target_level  smallint not null default 1 check (target_level between 1 and 6),
  is_admin      boolean not null default false,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select is_admin from public.profiles where id = auth.uid()), false);
$$;

-- ---------------------------------------------------------------------
-- Vocabulary
-- ---------------------------------------------------------------------
create table public.words (
  id             uuid primary key default gen_random_uuid(),
  hanzi          text not null,
  pinyin         text not null,            -- with tone marks, e.g. "nǐ hǎo"
  meaning_vi     text not null,
  han_viet       text,                     -- Hán-Việt reading, e.g. "nễ hảo"
  part_of_speech text,
  radical        text,
  stroke_count   smallint,
  hsk_level      smallint not null check (hsk_level between 1 and 6),
  source         text,                     -- provenance (see README licenses)
  created_at     timestamptz not null default now(),
  unique (hanzi, pinyin)
);
create index words_level_idx  on public.words (hsk_level);
create index words_radical_idx on public.words (radical);
create index words_hanzi_trgm on public.words using gin (hanzi gin_trgm_ops);
create index words_pinyin_trgm on public.words using gin (pinyin gin_trgm_ops);

create table public.example_sentences (
  id         uuid primary key default gen_random_uuid(),
  word_id    uuid not null references public.words(id) on delete cascade,
  hanzi      text not null,
  pinyin     text not null,
  vi         text not null,
  sort_order smallint not null default 0,
  source     text
);
create index example_sentences_word_idx on public.example_sentences (word_id);

create table public.word_sets (
  id         uuid primary key default gen_random_uuid(),
  hsk_level  smallint not null check (hsk_level between 1 and 6),
  set_number int not null,
  title_vi   text not null,
  unique (hsk_level, set_number)
);

create table public.word_set_items (
  set_id     uuid not null references public.word_sets(id) on delete cascade,
  word_id    uuid not null references public.words(id) on delete cascade,
  sort_order smallint not null default 0,
  primary key (set_id, word_id)
);

-- SRS state (SM-2 variant)
create table public.user_word_progress (
  user_id       uuid not null references auth.users(id) on delete cascade,
  word_id       uuid not null references public.words(id) on delete cascade,
  ease          real not null default 2.5 check (ease >= 1.3),
  interval_days int  not null default 0,
  due_at        timestamptz not null default now(),
  reps          int  not null default 0,
  lapses        int  not null default 0,
  status        public.word_status not null default 'new',
  last_reviewed_at timestamptz,
  primary key (user_id, word_id)
);
create index uwp_due_idx on public.user_word_progress (user_id, due_at);

create table public.game_sessions (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users(id) on delete cascade,
  game         public.game_type not null,
  set_id       uuid references public.word_sets(id) on delete set null,
  settings     jsonb not null default '{}'::jsonb,  -- filter, order, count
  total        int not null default 0,
  correct      int not null default 0,
  xp_earned    int not null default 0,
  coins_earned int not null default 0,
  started_at   timestamptz not null default now(),
  finished_at  timestamptz
);
create index game_sessions_user_idx on public.game_sessions (user_id, started_at desc);

-- ---------------------------------------------------------------------
-- Grammar
-- ---------------------------------------------------------------------
create table public.grammar_lessons (
  id          uuid primary key default gen_random_uuid(),
  hsk_level   smallint not null check (hsk_level between 1 and 6),
  sort_order  int not null default 0,
  slug        text not null unique,
  title_hanzi text not null,
  title_pinyin text not null,
  title_vi    text not null,
  summary_vi  text not null,
  common_mistakes jsonb not null default '[]'::jsonb,  -- [{wrong, right, note}]
  confused_words  jsonb not null default '[]'::jsonb,  -- [{a, b, note}]
  created_at  timestamptz not null default now()
);
create index grammar_lessons_search_trgm on public.grammar_lessons
  using gin ((title_hanzi || ' ' || title_pinyin || ' ' || title_vi) gin_trgm_ops);

create table public.grammar_patterns (
  id          uuid primary key default gen_random_uuid(),
  lesson_id   uuid not null references public.grammar_lessons(id) on delete cascade,
  sort_order  smallint not null default 0,
  formula     text not null,       -- e.g. "S + 是 + N"
  explanation_vi text not null
);

create table public.grammar_examples (
  id         uuid primary key default gen_random_uuid(),
  pattern_id uuid not null references public.grammar_patterns(id) on delete cascade,
  sort_order smallint not null default 0,
  hanzi      text not null,
  pinyin     text not null,
  vi         text not null
);

create table public.grammar_questions (
  id          uuid primary key default gen_random_uuid(),
  lesson_id   uuid not null references public.grammar_lessons(id) on delete cascade,
  sort_order  smallint not null default 0,
  kind        text not null check (kind in ('choice', 'fill', 'order')),
  prompt      text not null,
  options     jsonb not null default '[]'::jsonb,
  answer      text not null,
  explanation_vi text
);

create table public.user_grammar_progress (
  user_id      uuid not null references auth.users(id) on delete cascade,
  lesson_id    uuid not null references public.grammar_lessons(id) on delete cascade,
  best_score   int not null default 0,
  completed_at timestamptz,
  primary key (user_id, lesson_id)
);

-- ---------------------------------------------------------------------
-- Listening
-- ---------------------------------------------------------------------
create table public.listening_lessons (
  id         uuid primary key default gen_random_uuid(),
  hsk_level  smallint not null check (hsk_level between 1 and 6),
  slug       text not null unique,
  title_vi   text not null,
  title_hanzi text,
  audio_url  text,                 -- null => use browser TTS
  sort_order int not null default 0
);

create table public.listening_lines (
  id         uuid primary key default gen_random_uuid(),
  lesson_id  uuid not null references public.listening_lessons(id) on delete cascade,
  sort_order smallint not null,
  speaker    text,
  hanzi      text not null,
  pinyin     text not null,
  vi         text not null,
  start_ms   int,
  end_ms     int
);

-- ---------------------------------------------------------------------
-- Mock exams
-- ---------------------------------------------------------------------
create table public.exam_papers (
  id             uuid primary key default gen_random_uuid(),
  hsk_level      smallint not null check (hsk_level between 1 and 6),
  slug           text not null unique,
  title_vi       text not null,
  time_limit_min int not null,
  pass_score     int not null,
  max_score      int not null,
  is_published   boolean not null default true
);

create table public.exam_questions (
  id         uuid primary key default gen_random_uuid(),
  paper_id   uuid not null references public.exam_papers(id) on delete cascade,
  section    public.exam_section not null,
  sort_order int not null,
  prompt     text not null,
  tts_text   text,                 -- listening: text read by TTS
  options    jsonb not null default '[]'::jsonb,
  answer     text not null,
  points     int not null default 1,
  explanation_vi text
);

create table public.exam_attempts (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  paper_id    uuid not null references public.exam_papers(id) on delete cascade,
  started_at  timestamptz not null default now(),
  submitted_at timestamptz,
  auto_submitted boolean not null default false,
  score       int,
  passed      boolean
);
create index exam_attempts_user_idx on public.exam_attempts (user_id, started_at desc);

create table public.exam_answers (
  attempt_id  uuid not null references public.exam_attempts(id) on delete cascade,
  question_id uuid not null references public.exam_questions(id) on delete cascade,
  user_id     uuid not null references auth.users(id) on delete cascade,
  answer      text,
  is_correct  boolean,
  primary key (attempt_id, question_id)
);

-- ---------------------------------------------------------------------
-- Gamification
-- ---------------------------------------------------------------------
create table public.user_stats (
  user_id        uuid primary key references auth.users(id) on delete cascade,
  xp             int not null default 0,
  coins          int not null default 0,
  streak         int not null default 0,
  longest_streak int not null default 0,
  streak_freezes int not null default 0,
  last_active    date,
  weekly_xp      int not null default 0,
  week_start     date not null default date_trunc('week', now())::date
);

create table public.shop_items (
  id          uuid primary key default gen_random_uuid(),
  slug        text not null unique,
  category    public.shop_category not null,
  name_vi     text not null,
  price_coins int not null check (price_coins >= 0),
  image_url   text,
  data        jsonb not null default '{}'::jsonb,  -- e.g. {emoji, gradient}
  is_active   boolean not null default true
);

alter table public.profiles
  add constraint profiles_avatar_item_fk foreign key (avatar_item_id)
  references public.shop_items(id) on delete set null;

create table public.user_inventory (
  user_id     uuid not null references auth.users(id) on delete cascade,
  item_id     uuid not null references public.shop_items(id) on delete cascade,
  acquired_at timestamptz not null default now(),
  primary key (user_id, item_id)
);

-- Public leaderboard view (only non-sensitive columns)
create view public.weekly_leaderboard with (security_invoker = false) as
  select p.id as user_id, p.display_name, p.avatar_item_id, s.weekly_xp
  from public.user_stats s join public.profiles p on p.id = s.user_id
  where s.week_start = date_trunc('week', now())::date
  order by s.weekly_xp desc
  limit 100;

-- ---------------------------------------------------------------------
-- New user trigger: profile + stats
-- ---------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name, google_avatar_url)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', 'Học viên'),
    new.raw_user_meta_data->>'avatar_url'
  )
  on conflict (id) do nothing;
  insert into public.user_stats (user_id) values (new.id) on conflict do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end;
$$;
create trigger profiles_touch before update on public.profiles
  for each row execute function public.touch_updated_at();

-- Users must not escalate themselves to admin
create or replace function public.protect_profile_admin()
returns trigger language plpgsql as $$
begin
  if new.is_admin is distinct from old.is_admin and not public.is_admin() then
    raise exception 'not allowed to change is_admin';
  end if;
  return new;
end;
$$;
create trigger profiles_protect_admin before update on public.profiles
  for each row execute function public.protect_profile_admin();

-- =====================================================================
-- Row Level Security
-- =====================================================================
do $$
declare t text;
begin
  -- Content tables: anyone can read, only admins write
  foreach t in array array[
    'words','example_sentences','word_sets','word_set_items',
    'grammar_lessons','grammar_patterns','grammar_examples',
    'listening_lessons','listening_lines','exam_papers','shop_items'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "%s_read" on public.%I for select using (true)', t, t);
    execute format('create policy "%s_admin_write" on public.%I for all using (public.is_admin()) with check (public.is_admin())', t, t);
  end loop;

  -- User-owned tables: owner only
  foreach t in array array[
    'user_word_progress','game_sessions','user_grammar_progress',
    'exam_attempts','exam_answers'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "%s_owner" on public.%I for all using (auth.uid() = user_id) with check (auth.uid() = user_id)', t, t);
  end loop;
end $$;

-- Questions with answers: only authenticated users read (answers needed for review).
-- Phase 4 will move exam grading into a server route so answers are not exposed pre-submit.
alter table public.grammar_questions enable row level security;
create policy grammar_questions_read on public.grammar_questions for select to authenticated using (true);
create policy grammar_questions_admin on public.grammar_questions for all using (public.is_admin()) with check (public.is_admin());

alter table public.exam_questions enable row level security;
create policy exam_questions_admin on public.exam_questions for all using (public.is_admin()) with check (public.is_admin());
-- (no direct read policy: served through a security-definer function in phase 4)

-- profiles: owner read/update (leaderboard uses the view)
alter table public.profiles enable row level security;
create policy profiles_owner_select on public.profiles for select using (auth.uid() = id);
create policy profiles_owner_update on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);

-- user_stats & user_inventory: owner can READ only; writes go through
-- security-definer functions (phase 2/5) so coins/XP cannot be forged.
alter table public.user_stats enable row level security;
create policy user_stats_owner_select on public.user_stats for select using (auth.uid() = user_id);

alter table public.user_inventory enable row level security;
create policy user_inventory_owner_select on public.user_inventory for select using (auth.uid() = user_id);

grant select on public.weekly_leaderboard to anon, authenticated;
