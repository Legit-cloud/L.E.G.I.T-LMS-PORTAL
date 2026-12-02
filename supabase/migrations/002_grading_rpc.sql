-- 002 : server-side grading. All functions are SECURITY DEFINER so they can read
-- questions.correct_option, which the anon role can never query.

-- Internal: build the scorecard + review payload for one attempt.
create or replace function build_attempt_result(p_attempt_id uuid)
returns jsonb
language plpgsql security definer set search_path = public
as $$
declare
  a attempts%rowtype;
  review jsonb;
begin
  select * into a from attempts where id = p_attempt_id;
  if not found then return null; end if;

  select coalesce(jsonb_agg(sec order by ord), '[]'::jsonb) into review from (
    select s.order_index as ord,
      jsonb_build_object(
        'section_id', s.id,
        'section_title', s.title,
        'questions', coalesce((
          select jsonb_agg(jsonb_build_object(
            'question_id', q.id,
            'text', q.text,
            'image_url', q.image_url,
            'options', q.options,
            'marks', q.marks,
            'correct', q.correct_option,
            'selected', case when (a.answers ->> q.id::text) ~ '^[0-9]{1,2}$'
                              and (a.answers ->> q.id::text)::int < jsonb_array_length(q.options)
                             then (a.answers ->> q.id::text)::int else null end
          ) order by q.order_index)
          from questions q where q.section_id = s.id), '[]'::jsonb)
      ) as sec
    from sections s where s.quiz_id = a.quiz_id
  ) t;

  return jsonb_build_object(
    'attempt_id', a.id,
    'student_name', a.student_name,
    'reg_number', a.reg_number,
    'total_score', a.total_score,
    'max_score', a.max_score,
    'section_scores', a.section_scores,
    'review', review
  );
end;
$$;
revoke all on function build_attempt_result(uuid) from public, anon, authenticated;

-- Identity gate: is this reg number on the approved roster?
create or replace function verify_student(p_reg_number text)
returns jsonb
language plpgsql security definer set search_path = public
as $$
declare s students%rowtype;
begin
  select * into s from students where reg_number = upper(trim(p_reg_number));
  if not found then return null; end if;
  return jsonb_build_object('reg_number', s.reg_number, 'full_name', s.full_name);
end;
$$;
grant execute on function verify_student(text) to anon, authenticated;

-- Identity gate: has this student already submitted? Returns the scorecard if so.
create or replace function get_attempt_result(p_quiz_id uuid, p_reg_number text)
returns jsonb
language plpgsql security definer set search_path = public
as $$
declare aid uuid;
begin
  select id into aid from attempts
   where quiz_id = p_quiz_id and reg_number = upper(trim(p_reg_number));
  if aid is null then return null; end if;
  return build_attempt_result(aid);
end;
$$;
grant execute on function get_attempt_result(uuid, text) to anon, authenticated;

-- Submit + grade. Client only sends { question_id: selected_index }.
create or replace function submit_quiz_attempt(
  p_quiz_id uuid, p_student_name text, p_reg_number text, p_answers jsonb)
returns jsonb
language plpgsql security definer set search_path = public
as $$
declare
  v_reg text := upper(trim(p_reg_number));
  v_name text;
  v_total int := 0;
  v_max int := 0;
  v_sections jsonb := '[]'::jsonb;
  v_aid uuid;
  sec record;
  q record;
  sec_score int;
  sec_max int;
  sel int;
begin
  if not exists (select 1 from quizzes where id = p_quiz_id and is_active) then
    raise exception 'This exam is not active.';
  end if;

  select full_name into v_name from students where reg_number = v_reg;
  if v_name is null then
    raise exception 'Registration number % is not on the approved roster.', v_reg;
  end if;

  if exists (select 1 from attempts where quiz_id = p_quiz_id and reg_number = v_reg) then
    raise exception 'Registration number % has already submitted this test.', v_reg;
  end if;

  if p_answers is null or jsonb_typeof(p_answers) <> 'object' then
    p_answers := '{}'::jsonb;
  end if;

  for sec in select id, title from sections where quiz_id = p_quiz_id order by order_index loop
    sec_score := 0; sec_max := 0;
    for q in select id, correct_option, marks, jsonb_array_length(options) as n
             from questions where section_id = sec.id order by order_index loop
      sec_max := sec_max + q.marks;
      sel := null;
      -- ignore anything that is not a valid integer option index
      if (p_answers ->> q.id::text) ~ '^[0-9]{1,2}$' then
        sel := (p_answers ->> q.id::text)::int;
        if sel >= q.n then sel := null; end if;
      end if;
      if sel is not null and sel = q.correct_option then
        sec_score := sec_score + q.marks;
      end if;
    end loop;
    v_total := v_total + sec_score;
    v_max := v_max + sec_max;
    v_sections := v_sections || jsonb_build_object(
      'section_id', sec.id, 'section_title', sec.title, 'score', sec_score, 'max_score', sec_max);
  end loop;

  begin
    insert into attempts (quiz_id, student_name, reg_number, total_score, max_score, section_scores, answers)
    values (p_quiz_id, upper(v_name), v_reg, v_total, v_max, v_sections, p_answers)
    returning id into v_aid;
  exception when unique_violation then
    raise exception 'Registration number % has already submitted this test.', v_reg;
  end;

  return build_attempt_result(v_aid);
end;
$$;
grant execute on function submit_quiz_attempt(uuid, text, text, jsonb) to anon, authenticated;
