-- Public course page data for the static SEO course pages.
-- Run after guest-explore.sql.
-- Companion to scripts/generate-course-pages.mjs, which calls
-- get_guest_explore_catalog() for the course list and this function once per
-- course at build time. Returns metadata plus sample question STEMS only:
-- never options, never correct_index, never explanations, never file paths,
-- so nothing on a public page can reveal an answer key.
begin;

drop function if exists public.get_public_course_page(uuid);
create function public.get_public_course_page(p_course_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = pg_catalog, public
as $$
declare
  page jsonb;
begin
  if not public.maintenance_app_access_allowed() then
    raise exception 'Public course pages are unavailable during maintenance';
  end if;

  select jsonb_build_object(
    'course', jsonb_build_object(
      'id', course.id,
      'code', course.code,
      'title', course.title,
      'university', course.university,
      'faculty', course.faculty,
      'department', course.department,
      'level', course.level,
      'semester', course.semester,
      'is_verified', course.is_verified,
      'paper_count', (
        select count(*)::integer
        from public.papers paper
        where paper.course_id = course.id
          and paper.status = 'approved'
      )
    ),
    'quizzes', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'id', quiz.id,
          'title', quiz.title,
          'description', quiz.description,
          'question_count', quiz.question_count,
          'sample_questions', quiz.sample_questions
        )
        order by quiz.created_at desc
      )
      from (
        select quiz.id, quiz.title, quiz.description, quiz.created_at,
          count(question.id)::integer as question_count,
          coalesce((
            select jsonb_agg(sample.prompt order by sample.position)
            from (
              select question.prompt, question.position
              from public.quiz_set_questions question
              where question.quiz_id = quiz.id
                and question.paper_id is not distinct from quiz.paper_id
                and question.review_status = 'approved'
                and question.correct_index is not null
              order by question.position
              limit 5
            ) sample
          ), '[]'::jsonb) as sample_questions
        from public.quiz_sets quiz
        left join public.papers paper
          on paper.id = quiz.paper_id
         and paper.status = 'approved'
        join public.quiz_set_questions question
          on question.quiz_id = quiz.id
         and question.paper_id is not distinct from quiz.paper_id
         and question.review_status = 'approved'
         and question.correct_index is not null
        where quiz.status = 'published'
          and paper.course_id = p_course_id
        group by quiz.id, quiz.title, quiz.description, quiz.created_at
      ) quiz
    ), '[]'::jsonb)
  ) into page
  from public.courses course
  where course.id = p_course_id;

  return page;
end;
$$;

revoke all on function public.get_public_course_page(uuid) from public, anon, authenticated;
grant execute on function public.get_public_course_page(uuid) to anon;

comment on function public.get_public_course_page(uuid) is
  'Returns public metadata and up to five sample question stems per published quiz for one course. Never returns options, answers, explanations or file paths.';

notify pgrst, 'reload schema';
commit;
