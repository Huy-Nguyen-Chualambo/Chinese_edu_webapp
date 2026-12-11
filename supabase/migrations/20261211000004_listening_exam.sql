-- =====================================================================
-- Phase 4: mock exams. Questions are never readable directly; the client
-- gets them without answers via get_exam_questions(), and answers only
-- appear in get_exam_review() after the attempt is submitted.
-- =====================================================================

-- Attempts/answers are written only by the functions below
drop policy if exists "exam_attempts_owner" on public.exam_attempts;
create policy exam_attempts_owner_select on public.exam_attempts for select using (auth.uid() = user_id);
drop policy if exists "exam_answers_owner" on public.exam_answers;
create policy exam_answers_owner_select on public.exam_answers for select using (auth.uid() = user_id);

-- Questions without answers
create or replace function public.get_exam_questions(p_paper_id uuid)
returns table (id uuid, section public.exam_section, sort_order int, prompt text, tts_text text, options jsonb, points int)
language sql stable security definer set search_path = public as $$
  select q.id, q.section, q.sort_order, q.prompt, q.tts_text, q.options, q.points
  from public.exam_questions q
  join public.exam_papers p on p.id = q.paper_id
  where q.paper_id = p_paper_id and p.is_published and auth.uid() is not null
  order by q.section, q.sort_order;
$$;
grant execute on function public.get_exam_questions(uuid) to authenticated;

-- Start (or resume an unfinished, still-running) attempt
create or replace function public.start_exam(p_paper_id uuid)
returns public.exam_attempts
language plpgsql security definer set search_path = public as $$
declare
  a public.exam_attempts;
  lim int;
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  select time_limit_min into lim from public.exam_papers where id = p_paper_id and is_published;
  if lim is null then raise exception 'paper not found'; end if;

  select * into a from public.exam_attempts
   where user_id = auth.uid() and paper_id = p_paper_id and submitted_at is null
     and started_at + make_interval(mins => lim) > now()
   order by started_at desc limit 1;
  if found then return a; end if;

  insert into public.exam_attempts (user_id, paper_id) values (auth.uid(), p_paper_id) returning * into a;
  return a;
end;
$$;
grant execute on function public.start_exam(uuid) to authenticated;

-- Grade and close an attempt. p_answers: {"<question uuid>": "<answer>"}.
-- Late submissions (past the limit + 2 min grace) are still graded but flagged auto_submitted.
-- First passed attempt of a paper: +30 XP / +30 coins.
create or replace function public.submit_exam(p_attempt_id uuid, p_answers jsonb, p_auto boolean default false)
returns public.exam_attempts
language plpgsql security definer set search_path = public as $$
declare
  a public.exam_attempts;
  paper public.exam_papers;
  v_score int;
  passed_before boolean;
begin
  select * into a from public.exam_attempts where id = p_attempt_id and user_id = auth.uid() for update;
  if not found then raise exception 'attempt not found'; end if;
  if a.submitted_at is not null then return a; end if;
  select * into paper from public.exam_papers where id = a.paper_id;

  insert into public.exam_answers (attempt_id, question_id, user_id, answer, is_correct)
  select a.id, q.id, auth.uid(), p_answers->>q.id::text, public.answer_matches(p_answers->>q.id::text, q.answer)
  from public.exam_questions q where q.paper_id = a.paper_id;

  select coalesce(sum(q.points), 0) into v_score
  from public.exam_answers x join public.exam_questions q on q.id = x.question_id
  where x.attempt_id = a.id and x.is_correct;

  select exists (select 1 from public.exam_attempts
                  where user_id = auth.uid() and paper_id = a.paper_id and passed) into passed_before;

  update public.exam_attempts set
    submitted_at = now(),
    auto_submitted = p_auto or now() > a.started_at + make_interval(mins => paper.time_limit_min + 2),
    score = v_score,
    passed = v_score >= paper.pass_score
  where id = a.id returning * into a;

  if a.passed and not passed_before then
    perform public.bump_activity(30, 30);
  else
    perform public.bump_activity(0, 0);
  end if;
  return a;
end;
$$;
grant execute on function public.submit_exam(uuid, jsonb, boolean) to authenticated;

-- Review of a submitted attempt, with correct answers
create or replace function public.get_exam_review(p_attempt_id uuid)
returns table (question_id uuid, section public.exam_section, sort_order int, prompt text, tts_text text,
               options jsonb, answer text, points int, explanation_vi text, given text, is_correct boolean)
language sql stable security definer set search_path = public as $$
  select q.id, q.section, q.sort_order, q.prompt, q.tts_text, q.options, q.answer, q.points, q.explanation_vi,
         x.answer, coalesce(x.is_correct, false)
  from public.exam_attempts a
  join public.exam_questions q on q.paper_id = a.paper_id
  left join public.exam_answers x on x.attempt_id = a.id and x.question_id = q.id
  where a.id = p_attempt_id and a.user_id = auth.uid() and a.submitted_at is not null
  order by q.section, q.sort_order;
$$;
grant execute on function public.get_exam_review(uuid) to authenticated;

-- Listening practice counts toward the daily streak (no XP)
create or replace function public.record_listening_practice()
returns void language sql security definer set search_path = public as $$
  select public.bump_activity(0, 0) where auth.uid() is not null;
$$;
grant execute on function public.record_listening_practice() to authenticated;
