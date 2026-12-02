# L.E.G.I.T Innovation Hub LMS

Set the exam. Share the link. Scores in seconds.

A lightweight online examination platform: an admin builds multi-section CBT exams, students sit them
through one link, grading happens server-side, and results export to CSV. Next.js 14 + Tailwind + Supabase,
designed for free-tier hosting (Vercel Hobby + Supabase free). Full spec: [`docs/PRD.md`](docs/PRD.md).

## Setup

1. Create a Supabase project. In the SQL editor run, in order:
   `supabase/migrations/001` to `008` in order (schema, grading, roster seed, grants, shuffle and question pool, integrity, activity log, question limit).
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

## Anti-cheating: question pools and shuffling

Each student gets their own paper, generated on the server when they start (`start_exam`) and stored in
`exam_sessions`, so a refresh returns the same paper. Per section you can set "Questions per student" to
draw a random subset from a bigger pool (for example a pool of 100 with 60 drawn). Per exam you can shuffle
question order and answer options. Grading only counts the questions on that student's own paper, and the
exam clock comes from the server, not the browser.

## Question limit

Upload as many questions as you like and set **Questions per student** in the exam settings (for example 60 of 100).
Each student gets a different random selection, shared across the sections in proportion to their size, then
shuffled. A section's own "Fixed number from this section" overrides the share. Needs migration 008.

## Question images

Best: **SVG** for diagrams (uploaded untouched, tiny and sharp on any screen) and **WebP/JPEG** for photos (resized
to 1200 px wide and compressed automatically). In the builder you can upload a file, or press **Use a web link** and
paste a Wikimedia Commons link: the image is copied into your own storage so exam day never depends on Wikimedia.
Limits: SVG 300 KB, imported photos 700 KB. Each image's size is saved with its link so the page reserves the right
space, and all of a student's images are fetched in the background when the exam starts.

## Team use and the activity log

Several teammates can sign in to one shared account at the same time. Each person enters their own name when
they sign in, and every action (creating or editing exams, activating, student changes, deleting an attempt,
sign-ins) is recorded under that name on the **Activity** page. Signing out only ends your own session.
Run `supabase/migrations/007_audit_log.sql` once in the Supabase SQL editor to create the log. A shared account
cannot prove who is typing a name, so use separate accounts if you ever need that guarantee.

## Capacity and load testing

Students talk straight to Supabase (not through Vercel functions), so the limit is your Supabase plan. Before an
important exam run `scripts/loadtest.mjs` against a test exam (see the header of that file).

## Exam integrity (anti-cheating)

During an exam, copy, cut, paste, right-click, drag, text selection, printing and the developer-tool shortcuts
are blocked, and the page prints blank. Leaving the page (switching tab or app, losing window focus, exiting
fullscreen, or opening a docked developer panel) counts as a warning. Each exam has a warnings limit (default 5);
reaching it submits the exam automatically with the answers so far. Warning counts are stored on the server
(`exam_sessions`, migration 006), so a refresh does not reset them, and Results shows each student's warnings
and why they were submitted. A faint watermark of the student's registration number covers the page.
A browser cannot make cheating impossible (for example a second phone), so this deters and records rather than guarantees.

## Importing questions from a document

In the exam builder choose **Import from document** and upload a Word (.docx), .txt or .md file, or paste the
text. Number the questions, label the options A to D, and mark the right one with `Answer: B`, a star or tick,
bold text, or an `Answers` list at the end. Start a new section with `Section 2: English`. The importer shows
what it found and lets you fix anything before adding it. PDF is not supported yet.

## Managing students

Admin, then Students: add, edit (name, class, registration number), delete, or bulk-add from pasted lines or a
CSV. Missing registration numbers are generated in the `LEGIT-S3-000` format. Changes save to the `students` table.

## Design rules

Icons come from Phosphor (`@phosphor-icons/react`). Lucide icons and sparkle icons are not used anywhere.
Palette and type are defined in `tailwind.config.ts`. `docs/references/` holds the layout inspiration images.
