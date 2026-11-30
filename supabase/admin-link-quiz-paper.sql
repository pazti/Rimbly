-- Admin tool for linking quizzes and past papers that are the same.
-- Run after admin-foundation.sql, admin-management.sql, quiz-battles.sql and
-- guest-explore.sql through the project's authorized Supabase migration workflow.
--
-- Background: quiz_sets.paper_id is a nullable foreign key to papers(id) with
-- no unique constraint, so one quiz carries at most one paper while one paper
-- can carry many quizzes. Every student surface serves a quiz's questions with
-- quiz_set_questions.paper_id is not distinct from quiz_sets.paper_id, so a
-- link change must move the questions' paper tag with the quiz or the quiz
-- would serve no questions at all. These RPCs keep that invariant in one place.
-- Before this file, an existing quiz's link could only be set at authoring
-- time or by raw database work; it could never be changed or cleared.
begin;

create or replace function public.quiz_paper_match(p_quiz_id uuid, p_paper_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = pg_catalog, public
as $$
declare
  quiz record;
  paper record;
  course record;
  quiz_code text;
  paper_code text;
  compact_title text;
  score integer := 0;
  reason text := null;
begin
  select * into quiz from public.quiz_sets where id = p_quiz_id;
  select * into paper from public.papers where id = p_paper_id;
  if quiz.id is null or paper.id is null then
    return jsonb_build_object('score', 0, 'reason', null);
  end if;
  select * into course from public.courses where id = paper.course_id;

  quiz_code := upper(coalesce((regexp_match(quiz.title, '^\s*([A-Za-z]{2,4})[\s\-]*([0-9]{3})'))[1], ''))
    || coalesce((regexp_match(quiz.title, '^\s*([A-Za-z]{2,4})[\s\-]*([0-9]{3})'))[2], '');
  paper_code := upper(regexp_replace(coalesce(course.code, ''), '[^A-Za-z0-9]', '', 'g'));
  compact_title := regexp_replace(lower(quiz.title), '[^a-z0-9]', '', 'g');

  if quiz_code <> '' and paper_code <> '' and quiz_code = paper_code then
    score := score + 100;
    reason := 'Same course code';
  elsif paper_code <> '' and position(lower(paper_code) in compact_title) > 0 then
    score := score + 40;
    reason := coalesce(reason, 'Course code appears in the quiz title');
  end if;

  if paper.academic_session is not null
     and paper.academic_session <> ''
     and position(lower(paper.academic_session) in lower(quiz.title)) > 0 then
    score := score + 20;
    reason := coalesce(reason, 'Same academic session');
  end if;

  if paper.exam_year is not null
     and position(paper.exam_year::text in quiz.title) > 0 then
    score := score + 20;
    reason := coalesce(reason, 'Same exam year');
  end if;

  if quiz.audience_university is not null
     and course.university is not null
     and lower(trim(quiz.audience_university)) = lower(trim(course.university)) then
    score := score + 25;
    reason := coalesce(reason, 'Same university');
  end if;

  if quiz.audience_department is not null
     and course.department is not null
     and lower(trim(quiz.audience_department)) = lower(trim(course.department)) then
    score := score + 15;
    reason := coalesce(reason, 'Same department');
  end if;

  if quiz.audience_level is not null
     and course.level is not null
     and lower(trim(quiz.audience_level)) = lower(trim(course.level)) then
    score := score + 10;
    reason := coalesce(reason, 'Same level');
  end if;

  return jsonb_build_object('score', score, 'reason', reason);
end;
$$;

revoke all on function public.quiz_paper_match(uuid, uuid) from public, anon, authenticated;

create or replace function public.admin_get_quiz_paper_links()
returns jsonb
language plpgsql
stable
security definer
set search_path = pg_catalog, public
as $$
declare
  overview jsonb;
begin
  if not public.has_admin_permission('quiz.manage') then
    raise exception 'Quiz management permission is required' using errcode = '42501';
  end if;
  if public.current_user_is_suspended() then
    raise exception 'This account is suspended' using errcode = '42501';
  end if;

  select jsonb_build_object(
    'counts', jsonb_build_object(
      'unlinked_quizzes', (
        select count(*)::integer from public.quiz_sets quiz where quiz.paper_id is null
      ),
      'unlinked_papers', (
        select count(*)::integer
        from public.papers paper
        where paper.status = 'approved'
          and not exists (
            select 1 from public.quiz_sets quiz where quiz.paper_id = paper.id
          )
      ),
      'linked_pairs', (
        select count(*)::integer from public.quiz_sets quiz where quiz.paper_id is not null
      )
    ),
    'unlinked_quizzes', coalesce((
      select jsonb_agg(row_data order by row_data->>'status' = 'published' desc nulls last, row_data->>'created_at' desc)
      from (
        select jsonb_build_object(
          'id', quiz.id,
          'title', quiz.title,
          'status', quiz.status,
          'question_count', (
            select count(*)::integer from public.quiz_set_questions question
            where question.quiz_id = quiz.id
              and question.paper_id is not distinct from quiz.paper_id
          ),
          'audience_university', quiz.audience_university,
          'audience_department', quiz.audience_department,
          'audience_level', quiz.audience_level,
          'created_at', quiz.created_at,
          'suggestions', coalesce((
            select jsonb_agg(suggestion order by (suggestion->>'score')::integer desc, suggestion->>'course_code')
            from (
              select jsonb_build_object(
                'paper_id', paper.id,
                'course_code', course.code,
                'course_title', course.title,
                'university', course.university,
                'academic_session', paper.academic_session,
                'semester', paper.semester,
                'exam_year', paper.exam_year,
                'linked_quiz_count', (
                  select count(*)::integer from public.quiz_sets other
                  where other.paper_id = paper.id
                ),
                'score', (match_data->>'score')::integer,
                'reason', match_data->>'reason'
              ) as suggestion
              from public.papers paper
              join public.courses course on course.id = paper.course_id
              cross join lateral (
                select public.quiz_paper_match(quiz.id, paper.id) as match_data
              ) scored
              where paper.status = 'approved'
                and (match_data->>'score')::integer > 0
              order by (match_data->>'score')::integer desc, course.code
              limit 5
            ) ranked
          ), '[]'::jsonb)
        ) as row_data
        from public.quiz_sets quiz
        where quiz.paper_id is null
        order by (quiz.status = 'published') desc, quiz.created_at desc
        limit 100
      ) unlinked
    ), '[]'::jsonb),
    'unlinked_papers', coalesce((
      select jsonb_agg(row_data order by row_data->>'course_code', row_data->>'exam_year' desc nulls last)
      from (
        select jsonb_build_object(
          'id', paper.id,
          'course_id', paper.course_id,
          'course_code', course.code,
          'course_title', course.title,
          'university', course.university,
          'academic_session', paper.academic_session,
          'semester', paper.semester,
          'exam_year', paper.exam_year,
          'created_at', paper.created_at,
          'suggestions', coalesce((
            select jsonb_agg(suggestion order by (suggestion->>'score')::integer desc, suggestion->>'title')
            from (
              select jsonb_build_object(
                'quiz_id', quiz.id,
                'title', quiz.title,
                'status', quiz.status,
                'question_count', (
                  select count(*)::integer from public.quiz_set_questions question
                  where question.quiz_id = quiz.id
                    and question.paper_id is not distinct from quiz.paper_id
                ),
                'score', (match_data->>'score')::integer,
                'reason', match_data->>'reason'
              ) as suggestion
              from public.quiz_sets quiz
              cross join lateral (
                select public.quiz_paper_match(quiz.id, paper.id) as match_data
              ) scored
              where quiz.paper_id is null
                and (match_data->>'score')::integer > 0
              order by (match_data->>'score')::integer desc, quiz.title
              limit 5
            ) ranked
          ), '[]'::jsonb)
        ) as row_data
        from public.papers paper
        join public.courses course on course.id = paper.course_id
        where paper.status = 'approved'
          and not exists (
            select 1 from public.quiz_sets quiz where quiz.paper_id = paper.id
          )
        order by course.code, paper.exam_year desc nulls last
        limit 100
      ) unlinked
    ), '[]'::jsonb),
    'all_papers', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'id', paper.id,
          'course_code', course.code,
          'course_title', course.title,
          'university', course.university,
          'academic_session', paper.academic_session,
          'semester', paper.semester,
          'exam_year', paper.exam_year,
          'linked_quiz_count', (
            select count(*)::integer from public.quiz_sets quiz where quiz.paper_id = paper.id
          )
        )
        order by lower(course.university), upper(course.code), paper.exam_year desc nulls last
      )
      from public.papers paper
      join public.courses course on course.id = paper.course_id
      where paper.status = 'approved'
    ), '[]'::jsonb),
    'linked_pairs', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'quiz_id', quiz.id,
          'quiz_title', quiz.title,
          'quiz_status', quiz.status,
          'paper_id', paper.id,
          'course_code', course.code,
          'course_title', course.title,
          'university', course.university,
          'academic_session', paper.academic_session,
          'semester', paper.semester,
          'exam_year', paper.exam_year
        )
        order by lower(course.university), upper(course.code), lower(quiz.title)
      )
      from public.quiz_sets quiz
      join public.papers paper on paper.id = quiz.paper_id
      left join public.courses course on course.id = paper.course_id
      where quiz.paper_id is not null
    ), '[]'::jsonb)
  ) into overview;

  return overview;
end;
$$;

revoke all on function public.admin_get_quiz_paper_links() from public, anon;
grant execute on function public.admin_get_quiz_paper_links() to authenticated;

comment on function public.admin_get_quiz_paper_links() is
  'Admin only overview of quizzes with no paper, papers with no quiz, ranked link suggestions, every approved paper for manual picking, and the existing quiz to paper links.';

create or replace function public.admin_link_quiz_to_paper(p_quiz_id uuid, p_paper_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  quiz record;
  paper record;
  course record;
  previous_paper_id uuid;
begin
  if not public.has_admin_permission('quiz.manage') then
    raise exception 'Quiz management permission is required' using errcode = '42501';
  end if;
  if public.current_user_is_suspended() then
    raise exception 'This account is suspended' using errcode = '42501';
  end if;

  select * into quiz from public.quiz_sets where id = p_quiz_id for update;
  if quiz.id is null then
    raise exception 'That quiz could not be found';
  end if;

  select * into paper from public.papers where id = p_paper_id;
  if paper.id is null then
    raise exception 'That past paper could not be found';
  end if;
  if paper.status <> 'approved' then
    raise exception 'Only approved past papers can be linked to a quiz';
  end if;

  previous_paper_id := quiz.paper_id;

  if previous_paper_id is distinct from p_paper_id then
    update public.quiz_sets
    set paper_id = p_paper_id, updated_at = now()
    where id = p_quiz_id;

    update public.quiz_set_questions
    set paper_id = p_paper_id
    where quiz_id = p_quiz_id
      and paper_id is distinct from p_paper_id;

    insert into public.admin_audit_logs (actor_id, action, resource_type, resource_id, details)
    values (
      auth.uid(), 'quiz.paper_linked', 'quiz', p_quiz_id::text,
      jsonb_build_object(
        'paper_id', p_paper_id,
        'previous_paper_id', previous_paper_id
      )
    );
  end if;

  select * into course from public.courses where id = paper.course_id;

  return jsonb_build_object(
    'quiz_id', quiz.id,
    'quiz_title', quiz.title,
    'quiz_status', quiz.status,
    'paper_id', paper.id,
    'course_code', course.code,
    'course_title', course.title,
    'university', course.university,
    'academic_session', paper.academic_session,
    'semester', paper.semester,
    'exam_year', paper.exam_year,
    'previous_paper_id', previous_paper_id
  );
end;
$$;

revoke all on function public.admin_link_quiz_to_paper(uuid, uuid) from public, anon;
grant execute on function public.admin_link_quiz_to_paper(uuid, uuid) to authenticated;

comment on function public.admin_link_quiz_to_paper(uuid, uuid) is
  'Admin only. Links a quiz to an approved past paper and moves the quiz question paper tags with it, so the quiz keeps serving its questions. A paper may carry many quizzes; a quiz carries at most one paper.';

create or replace function public.admin_unlink_quiz_from_paper(p_quiz_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  quiz record;
  previous_paper_id uuid;
begin
  if not public.has_admin_permission('quiz.manage') then
    raise exception 'Quiz management permission is required' using errcode = '42501';
  end if;
  if public.current_user_is_suspended() then
    raise exception 'This account is suspended' using errcode = '42501';
  end if;

  select * into quiz from public.quiz_sets where id = p_quiz_id for update;
  if quiz.id is null then
    raise exception 'That quiz could not be found';
  end if;
  if quiz.paper_id is null then
    raise exception 'That quiz is not linked to a past paper';
  end if;

  previous_paper_id := quiz.paper_id;

  update public.quiz_sets
  set paper_id = null, updated_at = now()
  where id = p_quiz_id;

  update public.quiz_set_questions
  set paper_id = null
  where quiz_id = p_quiz_id
    and paper_id is not null;

  insert into public.admin_audit_logs (actor_id, action, resource_type, resource_id, details)
  values (
    auth.uid(), 'quiz.paper_unlinked', 'quiz', p_quiz_id::text,
    jsonb_build_object('previous_paper_id', previous_paper_id)
  );

  return jsonb_build_object(
    'quiz_id', quiz.id,
    'quiz_title', quiz.title,
    'quiz_status', quiz.status,
    'paper_id', null,
    'previous_paper_id', previous_paper_id
  );
end;
$$;

revoke all on function public.admin_unlink_quiz_from_paper(uuid) from public, anon;
grant execute on function public.admin_unlink_quiz_from_paper(uuid) to authenticated;

comment on function public.admin_unlink_quiz_from_paper(uuid) is
  'Admin only. Clears a quiz paper link and clears the paper tag on its questions, leaving the quiz working as a standalone quiz.';

notify pgrst, 'reload schema';
commit;
