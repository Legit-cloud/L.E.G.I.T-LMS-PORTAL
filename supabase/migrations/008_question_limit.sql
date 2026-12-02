-- 008 : exam-wide question limit. Upload 100 questions, show each student 60.
-- Run this once in the Supabase SQL editor (or: psql -f). Safe to run again.
alter table quizzes add column if not exists question_limit int check (question_limit is null or question_limit > 0);

-- Identity gate + paper generation in one call.
-- Quota per section:
--   * a section with its own "questions per student" (draw_count) keeps it;
--   * the exam-wide question_limit is shared out, in proportion to section size (largest remainder), over the
--     sections that have no count of their own, after the fixed ones are taken off;
--   * no limit: everyone gets every question.
create or replace function start_exam(p_quiz_id uuid, p_reg_number text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_reg text := upper(trim(p_reg_number));
  z quizzes%rowtype; s exam_sessions%rowtype;
  v_sections jsonb := '[]'::jsonb; v_opts jsonb := '{}'::jsonb;
  q record; qids uuid[]; perm int[]; v_id uuid;
  ids uuid[]; draws int[]; pools int[]; quotas int[]; rems int[]; taken boolean[];
  n int; i int; k int; pick int;
  v_remaining int; v_free_pool int := 0; v_leftover int;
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

  select array_agg(t.id order by t.order_index), array_agg(t.draw_count order by t.order_index), array_agg(t.pool order by t.order_index)
    into ids, draws, pools
    from (select sc.id, sc.order_index, sc.draw_count, (select count(*)::int from questions qq where qq.section_id = sc.id) as pool
            from sections sc where sc.quiz_id = p_quiz_id) t;
  n := coalesce(array_length(ids, 1), 0);
  quotas := array_fill(0, array[greatest(n, 1)]); rems := array_fill(0, array[greatest(n, 1)]); taken := array_fill(false, array[greatest(n, 1)]);

  -- sections with their own count keep it; everything else starts at "all of it"
  v_remaining := coalesce(z.question_limit, 0);
  for i in 1..n loop
    if draws[i] is not null then
      quotas[i] := least(draws[i], pools[i]);
      v_remaining := v_remaining - quotas[i];
    else
      quotas[i] := pools[i];
      v_free_pool := v_free_pool + pools[i];
    end if;
  end loop;

  -- share the exam-wide limit over the free sections, proportionally (largest remainder)
  if z.question_limit is not null and v_free_pool > 0 and greatest(v_remaining, 0) < v_free_pool then
    v_remaining := greatest(v_remaining, 0);
    v_leftover := v_remaining;
    for i in 1..n loop
      if draws[i] is null then
        quotas[i] := (v_remaining * pools[i]) / v_free_pool;               -- floor
        rems[i] := (v_remaining * pools[i]) % v_free_pool;
        v_leftover := v_leftover - quotas[i];
      end if;
    end loop;
    for k in 1..v_leftover loop
      select t.i into pick from unnest(rems) with ordinality as t(r, i)
       where t.i <= n and draws[t.i] is null and not taken[t.i] and quotas[t.i] < pools[t.i]
       order by t.r desc, random() limit 1;
      exit when pick is null;
      quotas[pick] := quotas[pick] + 1; taken[pick] := true;
    end loop;
  end if;

  for i in 1..n loop
    continue when quotas[i] <= 0;
    -- random draw of this student's quota from the section pool, then (optionally) a random order
    select coalesce(array_agg(d.id order by case when z.shuffle_questions then random() else null end, d.order_index), '{}')
      into qids
      from (select id, order_index from questions where section_id = ids[i] order by random() limit quotas[i]) d;
    if array_length(qids, 1) is null then continue; end if;
    v_sections := v_sections || jsonb_build_object('section_id', ids[i], 'question_ids', to_jsonb(qids));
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
