-- =====================================================================
-- Phase 2: SRS review, game rewards, streak, progress helpers.
-- Writes to user_stats only happen here (security definer), so the
-- client can never set XP/coins directly.
-- =====================================================================

-- "Today" in Vietnam time, used for streaks and daily goals
create or replace function public.vn_today()
returns date language sql stable as $$
  select (now() at time zone 'Asia/Ho_Chi_Minh')::date;
$$;

-- Add XP/coins and update streak + weekly XP for the current user
create or replace function public.bump_activity(p_xp int, p_coins int)
returns public.user_stats
language plpgsql security definer set search_path = public as $$
declare
  s public.user_stats;
  today date := public.vn_today();
  wk date := date_trunc('week', today)::date;
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;

  insert into public.user_stats (user_id) values (auth.uid()) on conflict do nothing;
  select * into s from public.user_stats where user_id = auth.uid() for update;

  if s.week_start < wk then
    s.weekly_xp := 0;
    s.week_start := wk;
  end if;

  if s.last_active is null or s.last_active < today - 2 then
    s.streak := 1;
  elsif s.last_active = today - 2 then
    -- missed exactly one day: consume a freeze card if available
    if s.streak_freezes > 0 then
      s.streak_freezes := s.streak_freezes - 1;
      s.streak := s.streak + 1;
    else
      s.streak := 1;
    end if;
  elsif s.last_active = today - 1 then
    s.streak := s.streak + 1;
  end if;  -- last_active = today: unchanged

  s.last_active := today;
  s.longest_streak := greatest(s.longest_streak, s.streak);
  s.xp := s.xp + greatest(p_xp, 0);
  s.coins := s.coins + greatest(p_coins, 0);
  s.weekly_xp := s.weekly_xp + greatest(p_xp, 0);

  update public.user_stats set
    xp = s.xp, coins = s.coins, streak = s.streak, longest_streak = s.longest_streak,
    streak_freezes = s.streak_freezes, last_active = s.last_active,
    weekly_xp = s.weekly_xp, week_start = s.week_start
  where user_id = auth.uid();
  return s;
end;
$$;
revoke all on function public.bump_activity(int, int) from public, anon, authenticated;

-- SM-2 variant with two buttons: "Thuộc" (known=true) / "Quên" (known=false)
create or replace function public.review_word(p_word_id uuid, p_known boolean)
returns public.user_word_progress
language plpgsql security definer set search_path = public as $$
declare
  p public.user_word_progress;
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;

  insert into public.user_word_progress (user_id, word_id)
  values (auth.uid(), p_word_id) on conflict do nothing;
  select * into p from public.user_word_progress
   where user_id = auth.uid() and word_id = p_word_id for update;

  if p_known then
    p.interval_days := case
      when p.reps = 0 then 1
      when p.reps = 1 then 3
      else greatest(p.interval_days + 1, round(p.interval_days * p.ease)::int)
    end;
    p.reps := p.reps + 1;
    p.ease := least(p.ease + 0.1, 3.0);
    p.due_at := now() + make_interval(days => p.interval_days);
    p.status := case when p.interval_days >= 21 then 'mastered' else 'learning' end;
  else
    p.lapses := p.lapses + 1;
    p.reps := 0;
    p.interval_days := 0;
    p.ease := greatest(p.ease - 0.2, 1.3);
    p.due_at := now() + interval '10 minutes';
    p.status := 'learning';
  end if;
  p.last_reviewed_at := now();

  update public.user_word_progress set
    ease = p.ease, interval_days = p.interval_days, due_at = p.due_at, reps = p.reps,
    lapses = p.lapses, status = p.status, last_reviewed_at = p.last_reviewed_at
  where user_id = auth.uid() and word_id = p_word_id;

  perform public.bump_activity(1, 0);  -- +1 XP per review
  return p;
end;
$$;
grant execute on function public.review_word(uuid, boolean) to authenticated;

-- Finish a practice game: record history and award the fixed reward.
-- Reward per finished session (min 5 questions), scaled by accuracy:
-- flashcard 5, multiple_choice/matching/type_word 10, listen_type 15.
-- XP = reward, coins = reward when accuracy >= 50%, else half.
-- Capped at 40 rewarded sessions per day to limit farming.
create or replace function public.finish_game(
  p_game public.game_type, p_set_id uuid, p_settings jsonb, p_total int, p_correct int
) returns public.game_sessions
language plpgsql security definer set search_path = public as $$
declare
  reward int := case p_game when 'flashcard' then 5 when 'listen_type' then 15 else 10 end;
  xp int := 0;
  coins int := 0;
  today_count int;
  g public.game_sessions;
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  if p_total < 0 or p_total > 100 or p_correct < 0 or p_correct > p_total then
    raise exception 'invalid score';
  end if;

  select count(*) into today_count from public.game_sessions
   where user_id = auth.uid() and xp_earned > 0
     and (started_at at time zone 'Asia/Ho_Chi_Minh')::date = public.vn_today();

  if p_total >= 5 and today_count < 40 then
    if p_correct * 2 >= p_total then xp := reward; else xp := reward / 2; end if;
    coins := xp;
  end if;

  insert into public.game_sessions (user_id, game, set_id, settings, total, correct, xp_earned, coins_earned, finished_at)
  values (auth.uid(), p_game, p_set_id, coalesce(p_settings, '{}'), p_total, p_correct, xp, coins, now())
  returning * into g;

  if xp > 0 then perform public.bump_activity(xp, coins); end if;
  return g;
end;
$$;
grant execute on function public.finish_game(public.game_type, uuid, jsonb, int, int) to authenticated;

-- Words for a practice session, filtered by the user's progress.
-- p_filter: all | unknown (not mastered) | known (mastered)
create or replace function public.practice_words(
  p_set_id uuid, p_level smallint, p_filter text, p_random boolean, p_limit int
) returns setof public.words
language sql stable security invoker set search_path = public as $$
  select w.* from public.words w
  left join public.word_set_items i on i.word_id = w.id and i.set_id = p_set_id
  left join public.user_word_progress p on p.word_id = w.id and p.user_id = auth.uid()
  where (p_set_id is null or i.set_id is not null)
    and (p_level is null or w.hsk_level = p_level)
    and case p_filter
          when 'unknown' then coalesce(p.status, 'new') <> 'mastered'
          when 'known'   then p.status = 'mastered'
          else true end
  order by case when p_random then random() end, i.sort_order, w.pinyin
  limit least(greatest(p_limit, 1), 200);
$$;
grant execute on function public.practice_words(uuid, smallint, text, boolean, int) to authenticated;

-- Per-set progress for the roadmap
create or replace function public.set_progress(p_level smallint)
returns table (set_id uuid, set_number int, title_vi text, total int, learning int, mastered int)
language sql stable security invoker set search_path = public as $$
  select s.id, s.set_number, s.title_vi,
         count(i.word_id)::int,
         count(*) filter (where p.status = 'learning')::int,
         count(*) filter (where p.status = 'mastered')::int
  from public.word_sets s
  left join public.word_set_items i on i.set_id = s.id
  left join public.user_word_progress p on p.word_id = i.word_id and p.user_id = auth.uid()
  where s.hsk_level = p_level
  group by s.id
  order by s.set_number;
$$;
grant execute on function public.set_progress(smallint) to authenticated;

-- Per-level summary
create or replace function public.level_progress()
returns table (hsk_level smallint, total int, learning int, mastered int)
language sql stable security invoker set search_path = public as $$
  select w.hsk_level,
         count(*)::int,
         count(*) filter (where p.status = 'learning')::int,
         count(*) filter (where p.status = 'mastered')::int
  from public.words w
  left join public.user_word_progress p on p.word_id = w.id and p.user_id = auth.uid()
  group by w.hsk_level
  order by w.hsk_level;
$$;
grant execute on function public.level_progress() to authenticated;

-- Remove the direct-write path for SRS rows: only review_word() may write,
-- so intervals/status cannot be forged. Owner can still read and reset (delete).
drop policy if exists "user_word_progress_owner" on public.user_word_progress;
create policy uwp_owner_select on public.user_word_progress for select using (auth.uid() = user_id);
create policy uwp_owner_delete on public.user_word_progress for delete using (auth.uid() = user_id);

-- Same for game history: written only by finish_game()
drop policy if exists "game_sessions_owner" on public.game_sessions;
create policy game_sessions_owner_select on public.game_sessions for select using (auth.uid() = user_id);
