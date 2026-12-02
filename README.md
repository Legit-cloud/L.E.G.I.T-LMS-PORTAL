# L.E.G.I.T Innovation Hub LMS

Set the exam. Share the link. Scores in seconds.

A lightweight online examination platform: an admin builds multi-section CBT exams, students sit them
through one link, grading happens server-side, and results export to CSV. Next.js 14 + Tailwind + Supabase,
designed for free-tier hosting (Vercel Hobby + Supabase free). Full spec: [`docs/PRD.md`](docs/PRD.md).

## Setup

1. Create a Supabase project. In the SQL editor run, in order:
   `supabase/migrations/001_initial_schema.sql`, `002_grading_rpc.sql`, `003_seed_students.sql`.
2. Auth: create the admin user (Authentication > Users) and **disable public sign-ups**, because any
   authenticated user is treated as an admin by the RLS policies.
3. Copy `.env.example` to `.env.local` and fill in the three keys. `SUPABASE_SERVICE_ROLE_KEY` is server-only.
4. `npm install && npm run dev`, then open `/admin/login`.
5. Deploy to Vercel with the same three environment variables. Point UptimeRobot at `/api/health`.

## How it fits together

| Area | Route |
| --- | --- |
| Admin login | `/admin/login` |
| Exam list / create | `/admin` |
| Quiz builder | `/admin/builder/[quizId]` |
| Results + CSV export | `/admin/results/[quizId]` |
| Student exam link | `/quiz/[quizId]` |
| Scorecard (post-submit only) | `/quiz/[quizId]/result` |

Security model: students read questions only through the `student_questions` view (no `correct_option`);
`questions`, `attempts` and `students` are closed to the anon role; grading, roster check and duplicate
lock live in `SECURITY DEFINER` functions; `UNIQUE(quiz_id, reg_number)` is the final guard.

Students must be on the approved roster (`students` table, seeded from `docs/approved_student_roster.md`).
To add students, insert rows into `students`.

## Design rules

Icons come from Phosphor (`@phosphor-icons/react`). Lucide icons and sparkle icons are not used anywhere.
Palette and type are defined in `tailwind.config.ts`. `docs/references/` holds the layout inspiration images.
