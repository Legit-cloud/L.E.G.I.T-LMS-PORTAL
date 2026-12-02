-- 005 : per-student question pools + shuffling, server-side.
-- Each student gets their own random draw (pool) and order of questions/options, fixed at exam start
-- and stored in exam_sessions so a refresh returns the same paper. Grading only counts the assigned questions.

alter table quizzes  add column if not exists shuffle_questions boolean not null default true;
alter table quizzes  add column if not exists shuffle_options   boolean not null default true;
-- draw_count: how many questions each student gets from this section's pool (null = all of them)
alter table sections add column if not exists draw_count int check (draw_count is null or draw_count > 0);

create table if not exists exam_sessions (
  id uuid primary key default gen_random_uuid(),
  quiz_id uuid not null references quizzes(id) on delete cascade,
  reg_number text not null,
  layout jsonb not null,
  started_at timestamptz not null default now(),
  constraint exam_sessions_quiz_reg_unique unique (quiz_id, reg_number)
);
alter table exam_sessions enable row level security;
create policy exam_sessions_admin on exam_sessions for all to authenticated using (true) with check (true);
revoke all on exam_sessions from anon;
grant select, insert, update, delete on exam_sessions to authenticated, service_role;

-- Admin deletes an attempt so a student can retake: also reset their paper and clock.
create or replace function reset_session_on_attempt_delete() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  delete from exam_sessions where quiz_id = old.quiz_id and reg_number = old.reg_number;
  return old;
end $$;
drop trigger if exists trg_attempt_delete on attempts;
create trigger trg_attempt_delete after delete on attempts for each row execute function reset_session_on_attempt_delete();

-- Students no longer read questions directly; they only receive their own paper from start_exam().
revoke select on student_questions from anon;
-- The old name-returning check allowed enumerating the roster. Gone.
drop function if exists verify_student(text);

-- Build the student-facing paper (no correct answers). Options carry their ORIGINAL index (i),
-- which the client sends back, so shuffling needs no extra mapping on the client.
create or replace function build_exam_payload(p_session_id uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare s exam_sessions%rowtype; v_limit int; v_secs jsonb;
begin
  select * into s from exam_sessions where id = p_session_id;
  select time_limit_minutes into v_limit from quizzes where id = s.quiz_id;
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
    'seconds_left', greatest(0, floor(v_limit * 60 - extract(epoch from (now() - s.started_at)))::int),
    'sections', v_secs);
end $$;
revoke all on function build_exam_payload(uuid) from public, anon, authenticated;

-- Identity gate + paper generation in one call.
create or replace function start_exam(p_quiz_id uuid, p_reg_number text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_reg text := upper(trim(p_reg_number));
  z quizzes%rowtype; s exam_sessions%rowtype;
  v_sections jsonb := '[]'::jsonb; v_opts jsonb := '{}'::jsonb;
  sec record; q record; qids uuid[]; perm int[]; v_id uuid;
begin
  select * into z from quizzes where id = p_quiz_id and is_active;
  if not found then raise exception 'This exam is not active.'; end if;
  if not exists (select 1 from students where reg_number = v_reg) then
    raise exception 'Registration number % is not on the approved roster.', v_reg;
  end if;
  if exists (select 1 from attempts where quiz_id = p_quiz_id and reg_number = v_reg) then
    return jsonb_build_object('already_submitted', true);
  end if;

  select * into s from exam_sessions where quiz_id = p_quiz_id and reg_number = v_reg;
  if found then return build_exam_payload(s.id); end if;

  for sec in select id, draw_count from sections where quiz_id = p_quiz_id order by order_index loop
    -- random draw from the pool, then (optionally) a random order
    select coalesce(array_agg(d.id order by case when z.shuffle_questions then random() else null end, d.order_index), '{}')
      into qids
      from (select id, order_index from questions where section_id = sec.id
            order by random() limit coalesce(sec.draw_count, 1000000)) d;
    if array_length(qids, 1) is null then continue; end if;
    v_sections := v_sections || jsonb_build_object('section_id', sec.id, 'question_ids', to_jsonb(qids));
    for q in select id, jsonb_array_length(options) as n from questions where id = any(qids) loop
      perm := array(select g - 1 from generate_series(1, q.n) g order by case when z.shuffle_options then random() else g end);
      v_opts := v_opts || jsonb_build_object(q.id::text, to_jsonb(perm));
    end loop;
  end loop;

  if jsonb_array_length(v_sections) = 0 then raise exception 'This exam has no questions yet.'; end if;

  insert into exam_sessions (quiz_id, reg_number, layout)
  values (p_quiz_id, v_reg, jsonb_build_object('sections', v_sections, 'options', v_opts))
  on conflict (quiz_id, reg_number) do nothing returning id into v_id;
  if v_id is null then select id into v_id from exam_sessions where quiz_id = p_quiz_id and reg_number = v_reg; end if;
  return build_exam_payload(v_id);
end $$;
grant execute on function start_exam(uuid, text) to anon, authenticated;

-- Scorecard + review, in the order and option layout this student saw.
create or replace function build_attempt_result(p_attempt_id uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare a attempts%rowtype; s exam_sessions%rowtype; review jsonb;
begin
  select * into a from attempts where id = p_attempt_id;
  if not found then return null; end if;
  select * into s from exam_sessions where quiz_id = a.quiz_id and reg_number = a.reg_number;

  select coalesce(jsonb_agg(t.sec order by t.ord), '[]'::jsonb) into review from (
    select l.ord,
      jsonb_build_object('section_id', sc.id, 'section_title', sc.title, 'questions', (
        select coalesce(jsonb_agg(jsonb_build_object(
            'question_id', q.id, 'text', q.text, 'image_url', q.image_url, 'marks', q.marks,
            'options', (select jsonb_agg(q.options ->> p.v::int order by p.ord)
                        from jsonb_array_elements_text(s.layout -> 'options' -> (q.id::text)) with ordinality as p(v, ord)),
            'correct', (select (p.ord - 1)::int
                        from jsonb_array_elements_text(s.layout -> 'options' -> (q.id::text)) with ordinality as p(v, ord)
                        where p.v::int = q.correct_option),
            'selected', (select (p.ord - 1)::int
                        from jsonb_array_elements_text(s.layout -> 'options' -> (q.id::text)) with ordinality as p(v, ord)
                        where p.v::int = case when (a.answers ->> q.id::text) ~ '^[0-9]{1,2}$'
                                              then (a.answers ->> q.id::text)::int else -1 end)
          ) order by qq.ord), '[]'::jsonb)
        from jsonb_array_elements_text(l.sec -> 'question_ids') with ordinality as qq(id, ord)
        join questions q on q.id = qq.id::uuid
      )) as sec
    from jsonb_array_elements(s.layout -> 'sections') with ordinality as l(sec, ord)
    join sections sc on sc.id = (l.sec ->> 'section_id')::uuid
  ) t;

  return jsonb_build_object('attempt_id', a.id, 'student_name', a.student_name, 'reg_number', a.reg_number,
    'total_score', a.total_score, 'max_score', a.max_score, 'section_scores', a.section_scores, 'review', review);
end $$;
revoke all on function build_attempt_result(uuid) from public, anon, authenticated;

-- Submit: grade ONLY the questions in this student's own paper.
create or replace function submit_quiz_attempt(p_quiz_id uuid, p_student_name text, p_reg_number text, p_answers jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_reg text := upper(trim(p_reg_number)); v_name text; s exam_sessions%rowtype;
  v_total int := 0; v_max int := 0; v_sections jsonb := '[]'::jsonb; v_aid uuid;
  lsec jsonb; qid text; q record; sec_score int; sec_max int; sel int; v_title text;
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
    insert into attempts (quiz_id, student_name, reg_number, total_score, max_score, section_scores, answers)
    values (p_quiz_id, upper(v_name), v_reg, v_total, v_max, v_sections, p_answers) returning id into v_aid;
  exception when unique_violation then
    raise exception 'Registration number % has already submitted this test.', v_reg;
  end;
  return build_attempt_result(v_aid);
end $$;
grant execute on function submit_quiz_attempt(uuid, text, text, jsonb) to anon, authenticated;
