-- 006 : exam integrity. Violations are counted on the SERVER so a refresh or cleared storage cannot reset them.

alter table quizzes add column if not exists max_violations int not null default 5 check (max_violations >= 0); -- 0 = off
alter table quizzes add column if not exists require_fullscreen boolean not null default true;
alter table exam_sessions add column if not exists violations int not null default 0;
alter table exam_sessions add column if not exists violation_log jsonb not null default '[]'::jsonb;
alter table attempts add column if not exists violations int not null default 0;
alter table attempts add column if not exists violation_log jsonb not null default '[]'::jsonb;
alter table attempts add column if not exists submit_reason text not null default 'manual'
  check (submit_reason in ('manual', 'time', 'violations'));

-- Paper payload now also carries the integrity settings and the student's current count.
create or replace function build_exam_payload(p_session_id uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare s exam_sessions%rowtype; z quizzes%rowtype; v_secs jsonb;
begin
  select * into s from exam_sessions where id = p_session_id;
  select * into z from quizzes where id = s.quiz_id;
  select coalesce(jsonb_agg(t.sec order by t.ord), '[]'::jsonb) into v_secs from (
    select l.ord,
      jsonb_build_object('id', sc.id, 'title', sc.title, 'questions', (
        select coalesce(jsonb_agg(jsonb_build_object(
            'id', q.id, 'section_id', sc.id, 'text', q.text, 'image_url', q.image_url, 'marks', q.marks,
            'options', (select jsonb_agg(jsonb_build_object('i', p.v::int, 't', q.options ->> p.v::int) order by p.ord)
                        from jsonb_array_elements_text(s.layout -> 'options' -> (q.id::text)) with ordinality as p(v, ord))
          ) order by qq.ord), '[]'::jsonb)
        from jsonb_array_elements_text(l.sec -> 'question_ids') with ordinality as qq(id, ord)
        join questions q on q.id = qq.id::uuid
      )) as sec
    from jsonb_array_elements(s.layout -> 'sections') with ordinality as l(sec, ord)
    join sections sc on sc.id = (l.sec ->> 'section_id')::uuid
  ) t;
  return jsonb_build_object(
    'session_id', s.id,
    'seconds_left', greatest(0, floor(z.time_limit_minutes * 60 - extract(epoch from (now() - s.started_at)))::int),
    'violations', s.violations,
    'max_violations', z.max_violations,
    'require_fullscreen', z.require_fullscreen,
    'sections', v_secs);
end $$;
revoke all on function build_exam_payload(uuid) from public, anon, authenticated;

-- Record one integrity violation for this student's running exam.
create or replace function report_violation(p_quiz_id uuid, p_reg_number text, p_kind text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_reg text := upper(trim(p_reg_number)); s exam_sessions%rowtype; z quizzes%rowtype;
  v_kind text := case when p_kind in ('copy','paste','cut','print','devtools_key','devtools_open','tab_hidden','window_blur','fullscreen_exit')
                      then p_kind else 'other' end;
  v_last jsonb;
begin
  select * into z from quizzes where id = p_quiz_id;
  if not found then raise exception 'Unknown exam.'; end if;
  if exists (select 1 from attempts where quiz_id = p_quiz_id and reg_number = v_reg) then
    return jsonb_build_object('count', 0, 'max', z.max_violations, 'locked', false, 'submitted', true);
  end if;
  select * into s from exam_sessions where quiz_id = p_quiz_id and reg_number = v_reg for update;
  if not found then raise exception 'Please start the exam first.'; end if;

  -- ignore the same kind repeated within 1 second (one real event can fire several browser events)
  v_last := s.violation_log -> (jsonb_array_length(s.violation_log) - 1);
  if v_last is not null and v_last ->> 'kind' = v_kind and (v_last ->> 'at')::timestamptz > now() - interval '1 second' then
    return jsonb_build_object('count', s.violations, 'max', z.max_violations, 'locked', z.max_violations > 0 and s.violations >= z.max_violations);
  end if;

  update exam_sessions
     set violations = violations + 1,
         violation_log = case when jsonb_array_length(violation_log) >= 100 then violation_log
                              else violation_log || jsonb_build_object('kind', v_kind, 'at', now()) end
   where id = s.id returning * into s;
  return jsonb_build_object('count', s.violations, 'max', z.max_violations, 'locked', z.max_violations > 0 and s.violations >= z.max_violations);
end $$;
grant execute on function report_violation(uuid, text, text) to anon, authenticated;

-- Submit now also records why it was submitted and copies the violation record onto the attempt.
drop function if exists submit_quiz_attempt(uuid, text, text, jsonb);
create or replace function submit_quiz_attempt(p_quiz_id uuid, p_student_name text, p_reg_number text, p_answers jsonb, p_reason text default 'manual')
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_reg text := upper(trim(p_reg_number)); v_name text; s exam_sessions%rowtype;
  v_total int := 0; v_max int := 0; v_sections jsonb := '[]'::jsonb; v_aid uuid;
  lsec jsonb; qid text; q record; sec_score int; sec_max int; sel int; v_title text;
  v_reason text := case when p_reason in ('manual','time','violations') then p_reason else 'manual' end;
begin
  if not exists (select 1 from quizzes where id = p_quiz_id and is_active) then
    raise exception 'This exam is not active.';
  end if;
  select full_name into v_name from students where reg_number = v_reg;
  if v_name is null then raise exception 'Registration number % is not on the approved roster.', v_reg; end if;
  if exists (select 1 from attempts where quiz_id = p_quiz_id and reg_number = v_reg) then
    raise exception 'Registration number % has already submitted this test.', v_reg;
  end if;
  select * into s from exam_sessions where quiz_id = p_quiz_id and reg_number = v_reg;
  if not found then raise exception 'Please start the exam before submitting.'; end if;

  if p_answers is null or jsonb_typeof(p_answers) <> 'object' then p_answers := '{}'::jsonb; end if;

  for lsec in select value from jsonb_array_elements(s.layout -> 'sections') loop
    sec_score := 0; sec_max := 0;
    select title into v_title from sections where id = (lsec ->> 'section_id')::uuid;
    for qid in select value from jsonb_array_elements_text(lsec -> 'question_ids') loop
      select correct_option, marks, jsonb_array_length(options) as n into q from questions where id = qid::uuid;
      sec_max := sec_max + q.marks;
      sel := null;
      if (p_answers ->> qid) ~ '^[0-9]{1,2}$' then
        sel := (p_answers ->> qid)::int;
        if sel >= q.n then sel := null; end if;
      end if;
      if sel is not null and sel = q.correct_option then sec_score := sec_score + q.marks; end if;
    end loop;
    v_total := v_total + sec_score; v_max := v_max + sec_max;
    v_sections := v_sections || jsonb_build_object(
      'section_id', lsec ->> 'section_id', 'section_title', v_title, 'score', sec_score, 'max_score', sec_max);
  end loop;

  begin
    insert into attempts (quiz_id, student_name, reg_number, total_score, max_score, section_scores, answers, violations, violation_log, submit_reason)
    values (p_quiz_id, upper(v_name), v_reg, v_total, v_max, v_sections, p_answers, s.violations, s.violation_log, v_reason)
    returning id into v_aid;
  exception when unique_violation then
    raise exception 'Registration number % has already submitted this test.', v_reg;
  end;
  return build_attempt_result(v_aid);
end $$;
grant execute on function submit_quiz_attempt(uuid, text, text, jsonb, text) to anon, authenticated;
