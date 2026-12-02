-- 004 : service_role needs explicit privileges when "grant API access to new tables automatically" is off.
-- Used only by server-side API routes (create/activate quiz, delete attempt, /api/health).
grant select, insert, update, delete on quizzes, sections, questions, attempts, students to service_role;
grant select on student_questions to service_role;
