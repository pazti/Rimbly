-- Speed Run mode for quiz sets: 20 questions, 15 minutes, Pro only.
-- Practice stays exactly as it is. Speed Run gets its own serving, submit
-- and review functions, modelled line for line on the proven practice
-- functions, so the answer bank protections carry over unchanged:
-- explanations stay empty while a run is live and appear only in review.
-- Attempts are tagged through the new mode column on quiz_set_attempts.

begin;

alter table public.quiz_set_attempts
  add column if not exists mode text not null default 'practice';

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'quiz_set_attempts_mode_check'
  ) then
    alter table public.quiz_set_attempts
      add constraint quiz_set_attempts_mode_check
      check (mode in ('practice', 'speed_run'));
  end if;
end $$;

create or replace function public.get_speed_run_questions(p_quiz_id uuid)
returns table(id uuid, quiz_id uuid, paper_id uuid, "position" integer, prompt text, options jsonb, explanation text)
language plpgsql
security definer
set search_path to 'pg_catalog', 'public'
as $function$
declare
  approved_question_count integer;
begin
  if auth.uid() is null or public.current_user_is_suspended() then
    raise exception 'An active signed-in account is required' using errcode = '42501';
  end if;
  if not public.is_rimbly_pro_active(auth.uid()) then
    raise exception 'Speed Run is a Rimbly Pro feature' using errcode = '42501';
  end if;
  if not exists (
    select 1
    from public.quiz_sets quiz
    where quiz.id = p_quiz_id and quiz.status = 'published'
  ) then
    raise exception 'This quiz is not published';
  end if;

  select count(*)::integer into approved_question_count
  from public.quiz_set_questions question
  where question.quiz_id = p_quiz_id
    and question.paper_id is not distinct from (
      select quiz.paper_id from public.quiz_sets quiz where quiz.id = p_quiz_id
    )
    and question.review_status = 'approved'
    and question.correct_index is not null;

  if approved_question_count < 20 then
    raise exception 'This quiz needs at least 20 approved questions for a Speed Run';
  end if;

  -- Explanations are deliberately returned empty here, exactly as in
  -- practice mode: they belong to the answer review only.
  return query
    select question.id, question.quiz_id, question.paper_id,
      question.position, question.prompt, question.options, ''::text as explanation
    from public.quiz_set_questions question
    where question.quiz_id = p_quiz_id
      and question.paper_id is not distinct from (
        select quiz.paper_id from public.quiz_sets quiz where quiz.id = p_quiz_id
      )
      and question.review_status = 'approved'
      and question.correct_index is not null
    order by random()
    limit 20;
end;
$function$;

create or replace function public.submit_speed_run_attempt(p_quiz_id uuid, p_answers jsonb, p_duration_seconds integer, p_submission_key uuid)
returns jsonb
language plpgsql
security definer
set search_path to 'pg_catalog', 'public'
as $function$
declare
  quiz_question record;
  question_total integer;
  correct_total integer := 0;
  answer_index integer;
  attempt_id uuid;
  points_earned integer;
  existing_attempt public.quiz_set_attempts%rowtype;
begin
  if auth.uid() is null or public.current_user_is_suspended() then
    raise exception 'An active signed-in account is required' using errcode = '42501';
  end if;
  if p_submission_key is null then
    raise exception 'A submission key is required';
  end if;

  perform pg_advisory_xact_lock(
    hashtextextended(auth.uid()::text || ':' || p_submission_key::text, 0)
  );

  select * into existing_attempt
  from public.quiz_set_attempts attempt
  where attempt.user_id = auth.uid()
    and attempt.submission_key = p_submission_key;
  if found then
    if existing_attempt.quiz_id <> p_quiz_id or existing_attempt.answers <> p_answers then
      raise exception 'This submission key was already used for different answers';
    end if;
    return jsonb_build_object(
      'id', existing_attempt.id,
      'paper_id', (select quiz.paper_id from public.quiz_sets quiz where quiz.id = existing_attempt.quiz_id),
      'quiz_id', existing_attempt.quiz_id,
      'quiz_title', (select quiz.title from public.quiz_sets quiz where quiz.id = existing_attempt.quiz_id),
      'score_percent', existing_attempt.score_percent,
      'correct_count', existing_attempt.correct_count,
      'total_questions', existing_attempt.total_questions,
      'duration_seconds', existing_attempt.duration_seconds,
      'created_at', existing_attempt.created_at,
      'points_earned', existing_attempt.correct_count * 10,
      'mode', existing_attempt.mode
    );
  end if;

  if not public.is_rimbly_pro_active(auth.uid()) then
    raise exception 'Speed Run is a Rimbly Pro feature' using errcode = '42501';
  end if;
  if jsonb_typeof(p_answers) is distinct from 'object' then
    raise exception 'Quiz answers are invalid';
  end if;
  -- A Speed Run lasts 15 minutes. Thirty seconds of grace covers clock
  -- drift between the student device and this server; anything beyond
  -- that is not a Speed Run.
  if p_duration_seconds is null or p_duration_seconds < 0 or p_duration_seconds > 930 then
    raise exception 'Speed Run answers or duration are invalid';
  end if;
  if not exists (
    select 1 from public.quiz_sets quiz
    where quiz.id = p_quiz_id and quiz.status = 'published'
  ) then
    raise exception 'This quiz is not published';
  end if;

  -- The clock can end a run before every question is answered, so a
  -- Speed Run accepts between 1 and 20 answers. Unanswered questions
  -- score as missed because the score is always reckoned over 20.
  question_total := (select count(*)::integer from jsonb_object_keys(p_answers));
  if question_total < 1 or question_total > 20 then
    raise exception 'A Speed Run attempt must contain between 1 and 20 answers';
  end if;

  if (
    select count(*)
    from jsonb_object_keys(p_answers) answer_key
    join public.quiz_set_questions question on question.id = answer_key::uuid
    where question.quiz_id = p_quiz_id
      and question.paper_id is not distinct from (
        select quiz.paper_id from public.quiz_sets quiz where quiz.id = p_quiz_id
      )
      and question.review_status = 'approved'
      and question.correct_index is not null
  ) <> question_total then
    raise exception 'Answers must match the approved questions in this quiz';
  end if;

  for quiz_question in
    select question.id, question.correct_index, question.options
    from jsonb_object_keys(p_answers) answer_key
    join public.quiz_set_questions question on question.id = answer_key::uuid
    where question.quiz_id = p_quiz_id
      and question.paper_id is not distinct from (
        select quiz.paper_id from public.quiz_sets quiz where quiz.id = p_quiz_id
      )
      and question.review_status = 'approved'
      and question.correct_index is not null
  loop
    if not (p_answers ? quiz_question.id::text)
      or jsonb_typeof(p_answers->quiz_question.id::text) <> 'number'
      or (p_answers->>quiz_question.id::text) !~ '^[0-5]$' then
      raise exception 'An answer is missing or invalid';
    end if;

    answer_index := (p_answers->>quiz_question.id::text)::integer;
    if answer_index >= jsonb_array_length(quiz_question.options) then
      raise exception 'An answer does not match its question options';
    end if;
    if answer_index = quiz_question.correct_index then
      correct_total := correct_total + 1;
    end if;
  end loop;

  insert into public.quiz_set_attempts (
    user_id, quiz_id, score_percent, correct_count, total_questions,
    duration_seconds, answers, submission_key, mode
  )
  values (
    auth.uid(), p_quiz_id,
    round(correct_total::numeric * 100 / 20)::integer,
    correct_total, 20, p_duration_seconds, p_answers, p_submission_key, 'speed_run'
  )
  returning id into attempt_id;

  points_earned := correct_total * 10;
  insert into public.player_game_stats (user_id, points, quizzes_completed)
  values (auth.uid(), points_earned, 1)
  on conflict (user_id) do update
  set points = public.player_game_stats.points + excluded.points,
      quizzes_completed = public.player_game_stats.quizzes_completed + 1,
      updated_at = now();

  return jsonb_build_object(
    'id', attempt_id,
    'paper_id', (select quiz.paper_id from public.quiz_sets quiz where quiz.id = p_quiz_id),
    'quiz_id', p_quiz_id,
    'quiz_title', (select quiz.title from public.quiz_sets quiz where quiz.id = p_quiz_id),
    'score_percent', round(correct_total::numeric * 100 / 20)::integer,
    'correct_count', correct_total,
    'total_questions', 20,
    'duration_seconds', p_duration_seconds,
    'created_at', now(),
    'points_earned', points_earned,
    'mode', 'speed_run'
  );
end;
$function$;

create or replace function public.get_speed_run_review(p_attempt_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path to 'pg_catalog', 'public'
as $function$
declare
  v_quiz_id uuid;
  v_saved_answers jsonb;
  review_items jsonb;
begin
  if auth.uid() is null or public.current_user_is_suspended() then
    raise exception 'An active signed-in account is required' using errcode = '42501';
  end if;

  select attempt.quiz_id, attempt.answers
  into v_quiz_id, v_saved_answers
  from public.quiz_set_attempts attempt
  where attempt.id = p_attempt_id
    and attempt.user_id = auth.uid()
    and attempt.mode = 'speed_run';
  if not found then
    raise exception 'Quiz attempt was not found' using errcode = '42501';
  end if;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', question.id,
        'position', question.position,
        'prompt', question.prompt,
        'options', question.options,
        'correct_index', question.correct_index,
        'selected_index', (v_saved_answers->>question.id::text)::integer,
        'explanation', coalesce(question.explanation, '')
      )
      order by question.position
    ),
    '[]'::jsonb
  )
  into review_items
  from (
    select source_question.id, source_question.position, source_question.prompt,
      source_question.options, source_question.correct_index, source_question.explanation
    from public.quiz_set_questions source_question
    where source_question.quiz_id = v_quiz_id
      and source_question.paper_id is not distinct from (
        select quiz.paper_id from public.quiz_sets quiz where quiz.id = v_quiz_id
      )
      and source_question.review_status = 'approved'
      and source_question.correct_index is not null
      and v_saved_answers ? source_question.id::text
    order by source_question.position
    limit 20
  ) question;

  return review_items;
end;
$function$;

revoke all on function public.get_speed_run_questions(uuid) from public, anon;
revoke all on function public.submit_speed_run_attempt(uuid, jsonb, integer, uuid) from public, anon;
revoke all on function public.get_speed_run_review(uuid) from public, anon;
grant execute on function public.get_speed_run_questions(uuid) to authenticated;
grant execute on function public.submit_speed_run_attempt(uuid, jsonb, integer, uuid) to authenticated;
grant execute on function public.get_speed_run_review(uuid) to authenticated;

notify pgrst, 'reload schema';
commit;
