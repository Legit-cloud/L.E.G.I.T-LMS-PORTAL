-- L.E.G.I.T Innovation Hub LMS : 001 initial schema
create extension if not exists "pgcrypto";

create table quizzes (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  time_limit_minutes int not null default 60 check (time_limit_minutes > 0),
  is_active boolean not null default false,
  created_at timestamptz not null default now()
);

create table sections (
  id uuid primary key default gen_random_uuid(),
  quiz_id uuid not null references quizzes(id) on delete cascade,
  title text not null,
  order_index int not null default 0
);

create table questions (
  id uuid primary key default gen_random_uuid(),
  section_id uuid not null references sections(id) on delete cascade,
  text text not null,
  image_url text,
  options jsonb not null check (jsonb_typeof(options) = 'array' and jsonb_array_length(options) between 2 and 6),
  correct_option int not null check (correct_option >= 0),
  marks int not null default 1 check (marks > 0),
  order_index int not null default 0
);

create table students (
  reg_number text primary key,
  full_name text not null,
  class_level text not null,
  gender text
);

create table attempts (
  id uuid primary key default gen_random_uuid(),
  quiz_id uuid not null references quizzes(id) on delete cascade,
  student_name text not null,
  reg_number text not null,
  total_score int not null,
  max_score int not null,
  section_scores jsonb not null,
  answers jsonb not null default '{}'::jsonb,
  submitted_at timestamptz not null default now(),
  constraint attempts_quiz_reg_unique unique (quiz_id, reg_number)
);

create index idx_sections_quiz on sections(quiz_id, order_index);
create index idx_questions_section on questions(section_id, order_index);
create index idx_attempts_quiz on attempts(quiz_id, submitted_at);

-- Student-facing view: every question column EXCEPT correct_option.
-- quiz_id is joined in so a student fetches everything in one query.
-- Only questions of active quizzes are visible.
create view student_questions as
  select q.id, q.section_id, s.quiz_id, q.text, q.image_url, q.options, q.marks, q.order_index
  from questions q
  join sections s on s.id = q.section_id
  join quizzes z on z.id = s.quiz_id
  where z.is_active = true;

-- Row level security
alter table quizzes   enable row level security;
alter table sections  enable row level security;
alter table questions enable row level security;
alter table attempts  enable row level security;
alter table students  enable row level security;

create policy quizzes_anon_select on quizzes for select to anon using (is_active = true);
create policy sections_anon_select on sections for select to anon
  using (exists (select 1 from quizzes z where z.id = sections.quiz_id and z.is_active));

create policy quizzes_admin   on quizzes   for all to authenticated using (true) with check (true);
create policy sections_admin  on sections  for all to authenticated using (true) with check (true);
create policy questions_admin on questions for all to authenticated using (true) with check (true);
create policy attempts_admin  on attempts  for all to authenticated using (true) with check (true);
create policy students_admin  on students  for all to authenticated using (true) with check (true);

-- anon: no access to questions, attempts, students base tables
revoke all on questions, attempts, students from anon;
grant select on quizzes, sections to anon;
grant select on student_questions to anon, authenticated;
-- Admin (authenticated) needs explicit table privileges when 'grant API access to new tables automatically' is off.
grant select, insert, update, delete on quizzes, sections, questions, attempts, students to authenticated;
grant select, insert, update, delete on quizzes, sections, questions, attempts, students to service_role;
grant select on student_questions to service_role;

-- Storage bucket for question images (public read, admin write)
insert into storage.buckets (id, name, public) values ('quiz-images', 'quiz-images', true)
  on conflict (id) do nothing;
create policy quiz_images_admin_write on storage.objects for all to authenticated
  using (bucket_id = 'quiz-images') with check (bucket_id = 'quiz-images');
