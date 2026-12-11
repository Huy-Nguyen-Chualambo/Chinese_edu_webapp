-- =====================================================================
-- Phase 3: grammar quiz grading and lesson completion.
-- user_grammar_progress is written only through these functions.
-- =====================================================================

-- Normalize an answer: lowercase, drop whitespace and punctuation
create or replace function public.answer_norm(t text)
returns text language sql immutable as $$
  select lower(regexp_replace(coalesce(t, ''), '[[:space:]。？！，、；：.?!,;:"“”]', '', 'g'));
$$;

-- `answer` may hold alternatives separated by "|"
create or replace function public.answer_matches(p_given text, p_answer text)
returns boolean language sql immutable as $$
  select public.answer_norm(p_given) <> ''
     and public.answer_norm(p_given) = any (
       select public.answer_norm(a) from unnest(string_to_array(p_answer, '|')) a
     );
$$;

-- Grade a quiz. p_answers: {"<question uuid>": "<answer text>", ...}
-- Score >= 70% completes the lesson; first completion gives +20 XP / +20 coins.
create or replace function public.submit_grammar_quiz(p_lesson_id uuid, p_answers jsonb)
returns table (score int, correct int, total int, completed boolean, xp_awarded int, results jsonb)
language plpgsql security definer set search_path = public as $$
declare
  v_total int;
  v_correct int;
  v_score int;
  v_results jsonb;
  v_was_completed boolean;
  v_xp int := 0;
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;

  select count(*)::int,
         count(*) filter (where public.answer_matches(p_answers->>q.id::text, q.answer))::int,
         coalesce(jsonb_object_agg(q.id, public.answer_matches(p_answers->>q.id::text, q.answer)), '{}'::jsonb)
    into v_total, v_correct, v_results
    from public.grammar_questions q where q.lesson_id = p_lesson_id;

  if v_total = 0 then raise exception 'lesson has no questions'; end if;
  v_score := round(100.0 * v_correct / v_total);

  select completed_at is not null into v_was_completed
    from public.user_grammar_progress where user_id = auth.uid() and lesson_id = p_lesson_id;

  insert into public.user_grammar_progress (user_id, lesson_id, best_score, completed_at)
  values (auth.uid(), p_lesson_id, v_score, case when v_score >= 70 then now() end)
  on conflict (user_id, lesson_id) do update set
    best_score = greatest(user_grammar_progress.best_score, excluded.best_score),
    completed_at = coalesce(user_grammar_progress.completed_at, excluded.completed_at);

  if v_score >= 70 and not coalesce(v_was_completed, false) then
    v_xp := 20;
    perform public.bump_activity(20, 20);
  elsif v_correct > 0 then
    perform public.bump_activity(0, 0);  -- counts toward the streak
  end if;

  return query select v_score, v_correct, v_total, (v_score >= 70 or coalesce(v_was_completed, false)), v_xp, v_results;
end;
$$;
grant execute on function public.submit_grammar_quiz(uuid, jsonb) to authenticated;

-- Manual "mark as completed" (no reward)
create or replace function public.mark_grammar_completed(p_lesson_id uuid)
returns void language sql security definer set search_path = public as $$
  insert into public.user_grammar_progress (user_id, lesson_id, completed_at)
  select auth.uid(), p_lesson_id, now() where auth.uid() is not null
  on conflict (user_id, lesson_id) do update
    set completed_at = coalesce(user_grammar_progress.completed_at, now());
$$;
grant execute on function public.mark_grammar_completed(uuid) to authenticated;

drop policy if exists "user_grammar_progress_owner" on public.user_grammar_progress;
create policy ugp_owner_select on public.user_grammar_progress for select using (auth.uid() = user_id);
create policy ugp_owner_delete on public.user_grammar_progress for delete using (auth.uid() = user_id);
