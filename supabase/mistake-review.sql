-- Mistake Review: every question a student has answered incorrectly,
-- assembled from the answers already stored on their quiz set attempts.
-- Apply after quiz-random-ten-questions.sql and gamification.sql.
--
-- Storage note: quiz_set_attempts.answers persists each served question id
-- with the option index the student picked, and get_quiz_attempt_review
-- already rebuilds a per attempt review from it. This file adds one RPC
-- that walks all of the caller's attempts at once, keeps the questions
-- where the picked index differs from the correct index, and returns the
-- latest occurrence of each missed question with a count of how often it
-- was missed. Legacy paper attempts (quiz_attempts) expose no per question
-- answers anywhere in this codebase (the review RPC reads only
-- quiz_set_attempts), so they cannot contribute here; the review covers
-- quiz set attempts, which is what the current quiz flow produces.
begin;

create or replace function public.get_my_mistakes()
returns jsonb
language plpgsql
stable
security definer
set search_path = pg_catalog, public
as $$
declare
  result jsonb;
begin
  if auth.uid() is null or public.current_user_is_suspended() then
    raise exception 'An active signed-in account is required' using errcode = '42501';
  end if;

  with missed as (
    select
      question.id as question_id,
      question.prompt,
      question.options,
      question.correct_index,
      (attempt.answers ->> question.id::text)::integer as selected_index,
      coalesce(question.explanation, '') as explanation,
      quiz.id as quiz_id,
      quiz.title as quiz_title,
      course.id as course_id,
      course.code as course_code,
      course.title as course_title,
      attempt.created_at as missed_at
    from public.quiz_set_attempts attempt
    join public.quiz_sets quiz on quiz.id = attempt.quiz_id
    join public.quiz_set_questions question on question.quiz_id = attempt.quiz_id
    left join public.papers paper on paper.id = quiz.paper_id
    left join public.courses course on course.id = paper.course_id
    where attempt.user_id = auth.uid()
      and question.paper_id is not distinct from quiz.paper_id
      and question.review_status = 'approved'
      and question.correct_index is not null
      and attempt.answers ? question.id::text
      and (attempt.answers ->> question.id::text)::integer
        is distinct from question.correct_index
  ),
  ranked as (
    select
      missed.*,
      (count(*) over (partition by missed.question_id))::integer as times_missed,
      row_number() over (
        partition by missed.question_id
        order by missed.missed_at desc
      ) as occurrence_rank
    from missed
  )
  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'question_id', ranked.question_id,
        'prompt', ranked.prompt,
        'options', ranked.options,
        'correct_index', ranked.correct_index,
        'selected_index', ranked.selected_index,
        'explanation', ranked.explanation,
        'quiz_id', ranked.quiz_id,
        'quiz_title', ranked.quiz_title,
        'course_id', ranked.course_id,
        'course_code', ranked.course_code,
        'course_title', ranked.course_title,
        'times_missed', ranked.times_missed,
        'last_missed_at', ranked.missed_at
      )
      order by ranked.course_code nulls last, ranked.quiz_title, ranked.missed_at desc
    ),
    '[]'::jsonb
  )
  into result
  from (
    select * from ranked where occurrence_rank = 1 order by missed_at desc limit 300
  ) ranked;

  return result;
end;
$$;

revoke all on function public.get_my_mistakes() from public, anon;
grant execute on function public.get_my_mistakes() to authenticated;

notify pgrst, 'reload schema';
commit;
