# L.E.G.I.T Innovation Hub LMS — Product Requirements Document

Dec 2, 2026 · @Plutonium

## Executive Summary

L.E.G.I.T Innovation Hub LMS is a lightweight, full-stack online examination platform designed to deliver a Google Forms-like experience for academic institutions. It enables an administrator to build multi-section CBT exams, deploy them to students, auto-grade submissions server-side, and export per-student, per-section results as a CSV — all on free hosting tiers.

The platform targets institutions that run structured exams with 10+ sections (e.g., JAMB-style papers), 20–30 concurrent test-takers, and a need for instant, tamper-proof results. It replaces fragile paper scoring and expensive LMS licensing with a self-hosted tool that any developer-instructor can spin up in a weekend.

**Core value proposition:** One admin. One exam link. Instant, section-by-section scorecards. Zero infrastructure cost.

## Problem Statement & Goals

Academic institutions running in-class CBT exams face three recurring problems:

1. **No affordable tool built for structured, multi-section exams.** Google Forms has no native section scoring or per-section analytics. Commercial LMS platforms (Moodle, Canvas) are over-engineered and costly for small institutions.
2. **Answers are exposed client-side.** Most DIY quiz tools store correct answers in the browser network response, making it trivial for a tech-savvy student to cheat via DevTools.
3. **Results are slow and manual.** Lecturers either mark papers by hand or export raw data and score it themselves in Excel — a process that takes hours after a 60-student exam.

### Goals for Version 1.0

| # | Goal | Success Condition |
| --- | --- | --- |
| G1 | Admin can create a full exam in under 30 minutes | Quiz builder with sections, questions, and image upload live |
| G2 | 30 students can sit the same exam concurrently with no errors | Zero failed submissions under 30-user load |
| G3 | Auto-grade and show scorecard within 3 seconds of submission | Server-side RPC grades and returns result |
| G4 | No student can submit the same exam twice | Unique constraint on (quiz\_id, reg\_number) enforced at DB level |
| G5 | Admin exports full results CSV in one click | PapaParse flattens section\_scores JSON into columns |
| G6 | Correct answers are never exposed to the browser | student\_questions view omits correct\_option column |

## Target Users & Personas

### Persona 1 — The Exam Administrator (Primary)

**Who:** A lecturer, HOD, or exam officer at a polytechnic, university, or secondary school. Likely not a full-stack developer but comfortable with web apps.

**Goals:** Set up an exam quickly, share one link with students, download results the same day, and never deal with paper scripts.

**Pain points:** Spending 3–4 hours marking 50 scripts by hand; Google Forms doesn't show per-section breakdowns; Moodle is too complex to configure.

**Key workflows:** Build quiz → activate → share link → monitor → export CSV.

---

### Persona 2 — The Student (End User)

**Who:** An undergraduate or SS3 student aged 16–25, sitting an exam on a phone or shared laptop. Mobile data may be intermittent.

**Goals:** Complete the exam without losing answers to a network blip; see their score the moment they submit.

**Pain points:** Fear of accidental refresh wiping answers; confusion about which section they're on; waiting days for results.

**Key workflows:** Enter name + reg number → answer each section → submit → see instant scorecard.

---

### Persona 3 — The Developer-Deployer (Technical Owner)

**Who:** A student developer or junior engineer who sets up and maintains the platform for the institution. Comfortable with Next.js and Supabase.

**Goals:** Deploy in one day, keep hosting costs at ₦0, hand off a URL that just works.

**Pain points:** Complex DevOps; RLS misconfiguration exposing data; Supabase cold-start pausing the DB before exam day.

## Branding & Design System

### Name & Tagline

**Full product name:** L.E.G.I.T Innovation Hub LMS

**Short display name:** L.E.G.I.T LMS

**Tagline:** *Set the exam. Share the link. Scores in seconds.*

The full name is authoritative and immediately tells students where they are and what the platform is for. The short form prevents awkward line-wrapping on mobile screens during a timed test.

---

### Logo Concept

A minimal wordmark: L.E.G.I.T in bold followed by Innovation Hub LMS in a lighter weight, with the accent colour applied to the dot-separated letters. No icon needed at MVP. The mark should work at 24 px tall (favicon, navbar) and 48 px (login/landing page header).

**Where to use each name:**

| Context | Name to use |
| --- | --- |
| Login / landing page title | L.E.G.I.T Innovation Hub LMS Portal |
| Browser title tag | L.E.G.I.T Innovation Hub LMS |
| Exported CSV filename | LEGIT\_Innovation\_Hub\_Results.csv |
| Mobile nav bar | L.E.G.I.T LMS |
| Desktop nav bar | L.E.G.I.T Innovation Hub LMS |
| Vercel subdomain | legit-lms.vercel.app or legit-portal.vercel.app |

---

### Colour Palette

| Token | Hex | Use |
| --- | --- | --- |
| Primary Blue | `#2563EB` | Buttons, active states, section accent bar |
| Primary Blue (hover) | `#1D4ED8` | Hover/focus on primary actions |
| Accent Teal | `#0D9488` | Score highlights, correct-answer indicators |
| Neutral 50 | `#F8FAFC` | Page background |
| Neutral 100 | `#F1F5F9` | Card backgrounds, section cards |
| Neutral 300 | `#CBD5E1` | Borders, dividers |
| Neutral 700 | `#334155` | Body text |
| Neutral 900 | `#0F172A` | Headings |
| White | `#FFFFFF` | Card surfaces |
| Red 500 | `#EF4444` | Error states, duplicate-submission warning |

Background is always off-white (#F8FAFC) — never pure white — to reduce eye strain during long exams.

---

### Typography

| Role | Font | Weight | Size |
| --- | --- | --- | --- |
| Headings | Inter | 700 | 24 / 20 / 16 px |
| Body | Inter | 400 | 15 px |
| Labels / captions | Inter | 500 | 13 px |
| Timer & score | Inter | 700 | 32 px (timer), 48 px (score) |
| Monospace (reg no) | JetBrains Mono | 400 | 14 px |

Inter is loaded from Google Fonts. It is highly legible on low-resolution screens common in Nigerian secondary schools and universities.

---

### UI Patterns

**Section card:** White card with 8 px corner radius, 1 px Neutral 300 border, and a 4 px left accent bar in Primary Blue. Each question lives inside its parent section card — identical to the Google Forms section block aesthetic.

**Question item:** Stacked layout. Question text (15 px, Neutral 900) on top, then the image (if present, max-height 240 px, object-fit contain), then four radio-button options in a vertical list. Selected option highlights with a Primary Blue radio fill and a Teal 50 background row.

**Progress bar:** A thin (4 px) blue bar spanning the full width below the navbar. Updates after each section is completed.

**Timer:** Fixed top-right, large bold digits in Neutral 900. Turns Red 500 when ≤ 5 minutes remain.

**\*\*Scorecard:\*\* Centred card with a large score fraction (e.g., 78 / 100) in Accent Teal at 48 px, then a 10-row table of section breakdowns. A subtle confetti animation (CSS keyframes only, no library) plays if the student scores ≥ 70%.**

---

### Icon & Decoration Rules

These rules apply across every page — admin and student — without exception.

**No Lucide icons.** Do not use the `lucide-react` package or any icon from that library. All UI actions and states must be communicated through text labels, button text, or plain typographic characters (e.g., `×` for close, `›` for next, `‹` for back).

**No emojis in the UI.** No emojis in buttons, labels, headings, status messages, scorecard text, or any part of the student or admin interface. The only permitted emoji is a single character in the browser favicon.

**No sparkle or celebration icons.** No ✨, 🎉, 🌟, or any SVG sparkle/star/confetti shape anywhere in the UI. The score celebration on the scorecard is a CSS keyframe animation of coloured rectangles only — no icon shapes.

**No decorative SVG flourishes.** No background blobs, gradient orbs, wavy dividers, or abstract shape decorations. Every visual element must be structural (a border, a progress bar, a card surface) or informational (a score, a label, a table row).

**What is allowed for emphasis:** font weight, Primary Blue colour, a 1 px border, or a background tint from the palette. If a developer is tempted to reach for an icon or emoji, they should use a text label instead.

---

### Admin vs Student Visual Split

Admin pages use a sidebar layout with a light navy left rail (`#1E293B`) and white content area — clearly distinct from the student-facing light/white pages. This prevents any confusion between builder and test-runner views.

## System Architecture & Infrastructure

&#91;embedded content: Three-tier architecture — browser, Vercel edge, Supabase cluster\]

L.E.G.I.T Innovation Hub LMS is a three-tier system: a Next.js React client (browser), Vercel Edge for routing and SSR, and a Supabase cluster for database, auth, storage, and server-side grading.

### Infrastructure Decisions

| Concern | Decision | Rationale |
| --- | --- | --- |
| Frontend hosting | Vercel Hobby (free) | 100 GB bandwidth/month, global edge CDN, zero config |
| Database | Supabase PostgreSQL (free) | 500 MB storage, 200 concurrent connections, built-in RLS |
| Auth | Supabase Auth (email+password) | Admin-only auth; students are anonymous |
| Image storage | Supabase Storage — `quiz-images` bucket | 1 GB free; images served via public CDN URL |
| Server-side grading | Supabase RPC (Postgres function) | Keeps correct answers off the client entirely |
| Anti-pause | UptimeRobot free ping (every 5 days) | Prevents Supabase free-tier DB from sleeping |
| CSV export | PapaParse in-browser | Zero server load; runs entirely on admin's machine |

## Database Schema Design

Four tables plus one secure view. All foreign keys cascade on delete. Correct answers never reach the browser — they are hidden by the `student_questions` view and only accessed inside the server-side RPC.

### Table Overview

| Table | Primary Key | Purpose |
| --- | --- | --- |
| `quizzes` | `id UUID` | Stores exam metadata (title, time limit, active flag) |
| `sections` | `id UUID` | Groups questions into ordered sections (e.g., Section 1–10) |
| `questions` | `id UUID` | Holds question text, image URL, JSONB options, correct answer index, marks |
| `attempts` | `id UUID` | Records each student submission — scores, reg number, section breakdown |

### Key Design Decisions

**JSONB for options and section\_scores.** Question options are stored as a JSONB array (`["Option A", "Option B", "Option C", "Option D"]`) so the admin can have 2–6 options per question without schema changes. The section\_scores column in `attempts` stores an array of `{section_title, score, max_score}` objects — enabling both instant scorecard rendering and flat CSV export.

**Duplicate-submission lock.** The `attempts` table enforces `UNIQUE(quiz_id, reg_number)` at the database level. The grading RPC also performs an existence check before computing scores, so even a network retry cannot create a duplicate row.

**Reg number normalisation.** The RPC applies `UPPER(TRIM(p_reg_number))` before all checks and inserts, so `stu/2026/001`, `STU/2026/001`, and `  STU/2026/001  ` all resolve to the same identity.

**order\_index columns.** Both `sections` and `questions` carry an `order_index INT` column. The UI always fetches with `ORDER BY order_index ASC` so sections and questions render in the exact sequence the admin set.

### student\_questions View (Security)

The view `student_questions` selects every column from `questions` **except** `correct_option`. All student-facing queries must target this view, not the base table. Supabase RLS policies on `questions` block direct student SELECT access to the base table, so the correct answer index never appears in any network response visible to the browser.

### Supabase RLS Policy Summary

| Table / View | Public (anon) | Admin (authenticated) |
| --- | --- | --- |
| `quizzes` | SELECT (active only) | All |
| `sections` | SELECT | All |
| `student_questions` (view) | SELECT | All |
| `questions` (base table) | No access | All |
| `attempts` | No access | All |

## Core Features & User Workflows

### Feature 1 — Admin Quiz Builder (`/admin/builder/[quizId]`)

**What it does:** A Google Forms-style page where the admin creates the exam structure — sections and questions — before activating the exam link.

**Workflow:**

1. Admin logs in with Supabase Auth (email + password).
2. Creates a new quiz: sets title, description, and time limit in minutes.
3. Adds sections using the **Add Section** button. Each section renders as a white card with a blue top accent bar and an editable title.
4. Inside each section, clicks **Add Question** to append a question block: text input, optional image upload, four option fields, correct-answer radio selector, and marks value.
5. For image questions: clicks Upload Image → browser compresses the file client-side → uploads to `quiz-images` bucket → URL auto-fills the `image_url` field.
6. Reorders sections and questions via drag handles (order\_index updates on drop).
7. Toggles the quiz to **Active** when ready. The shareable link `/quiz/[quizId]` is now live.

**Key components:** `SectionCard`, `QuestionCard`, `ImageUploader`, `QuizSettings` drawer.

---

### Feature 2 — Student Identity Gate (`/quiz/[quizId]` — Step 0)

**What it does:** Collects Full Name and Registration Number before unlocking the exam. Prevents unknown or repeat submissions.

**Workflow:**

1. Student opens the exam link.
2. Sees a centred card: exam title, time limit, and two inputs — **Full Name** and **Registration Number** (e.g., STU/2026/001).
3. On **Start Exam**, the app queries `attempts` for `(quiz_id, reg_number.trim().toUpperCase())`.
   - If a row exists → shows their previously submitted scorecard. No re-entry.
   - If no row → loads all sections and questions in one fetch and starts the timer.

---

### Feature 3 — Multi-Section Test Runner (`/quiz/[quizId]` — Steps 1–N)

**What it does:** Presents one section at a time with Previous / Next navigation, a progress bar, and offline-resilient answer saving.

**Workflow:**

1. All 10 sections and their questions are fetched once from `student_questions` on exam start. No further network calls until submit.
2. Student sees Section N of 10 header, the section title, and its questions with radio-button options.
3. Clicking any radio button instantly saves the answer to `localStorage` under `quiz_draft_${quizId}`.
4. **Next Section** advances the stepper; **Previous Section** goes back. Navigation does not trigger any API calls.
5. On the final section, the **Next Section** button becomes **Submit Exam**.
6. Time runs out → auto-submits with whatever answers are in localStorage.

**Key components:** `SectionStepper`, `QuestionList`, `RadioOption`, `ProgressBar`, `CountdownTimer`.

---

### Feature 4 — Server-Side Auto-Grading & Scorecard (`/quiz/[quizId]/result`)

**What it does:** Sends the student's answers to Supabase RPC, receives instant scores, and renders a visual scorecard.

**Workflow:**

1. Submit triggers `supabase.rpc('submit_quiz_attempt', { p_quiz_id, p_student_name, p_reg_number, p_answers })`.
2. The Postgres function loops through every section → every question → compares the student's selection against `correct_option` → accumulates per-section and total scores → inserts one row into `attempts` → returns the scorecard JSON.
3. The result page renders:
   - Large **Total Score** (e.g., 78 / 100) in Accent Teal.
   - A 10-row breakdown table: Section | Your Score | Max Score | Percentage.
   - A CSS confetti burst if score ≥ 70%.
   - A **Review Answers** button that expands a full read-only walkthrough of every question across all sections — showing the student's selected answer and the correct answer (marked ✓ / ✗).
4. **Post-submission review only.** No correct answer, no answer indicator, and no result of any kind is shown at any point during the test. The result page — including the Review Answers walkthrough — is only reachable after the RPC returns a valid `attempt_id`. Navigating to `/quiz/[quizId]/result` without a completed submission redirects the student back to the test. 5. Inside the review, the student can scroll through every section and every question, see what they selected, and see the correct answer. The view is read-only — no re-answering, no re-submission. 6. Student can screenshot or close — no further actions.

---

### Feature 5 — Admin Results Dashboard & CSV Export (`/admin/results/[quizId]`)

**What it does:** Shows all submissions in a sortable table and exports them as a one-click CSV.

**Workflow:**

1. Admin navigates to the results page for a quiz.
2. Table shows: Reg Number | Full Name | Total Score | Max Score | Submitted At | S1 … S10 scores.
3. Admin clicks **Export CSV** → `PapaParse.unparse()` flattens `section_scores` JSONB into individual columns and triggers a `.csv` download with no server call.
4. Admin can delete a single attempt (e.g., to allow a student to retake) using a row-level Delete action — requires admin auth.

**Key components:** `AttemptsTable`, `ExportButton`, `DeleteAttemptModal`.

## Security & Anti-Cheat Design

### Threat Model

| Threat | Severity | Mitigation |
| --- | --- | --- |
| Student inspects network tab to find correct answers | High | `student_questions` view excludes `correct_option`; RLS blocks base-table SELECT for anon role |
| \| Student navigates directly to `/result` page before submitting \| High \| Page checks for a valid `attempt_id` in session state; missing or invalid → redirect to test; no answer or score data is sent to the browser before the RPC completes \| \| Student tries to view correct answers during the test \| High \| Correct answers are never in any network response during the test; the Review Answers UI only renders when `attempt_id` is present — i.e. after submission \| Student submits twice with same reg number | High | `UNIQUE(quiz_id, reg_number)` DB constraint + pre-check in RPC raises exception before scoring |
| Student manipulates score in transit | High | Grading happens entirely in Postgres RPC; client only sends `{question_id: selected_index}` map |
| Student shares exam link before it's active | Medium | `is_active` flag on `quizzes`; inactive quiz returns 403 from API route |
| Admin dashboard accessed by student | High | Supabase Auth (email+password) on all `/admin/*` routes; middleware redirects to `/login` if no session |
| Reg number spoofing (case/whitespace bypass) | Medium | RPC normalises to `UPPER(TRIM(...))` before all checks and inserts |
| Supabase DB cold start on exam day | Low | UptimeRobot free ping every 5 days keeps project warm; manual warm-up call 1 hour before exam |
| Tab switching / window blur | Low | `visibilitychange` event logs blur count to state (shown to admin in attempts metadata — optional MVP+ feature) |

### Authentication Architecture

- **Admin:** Supabase Auth email+password session. Protected via Next.js middleware that checks `supabase.auth.getSession()` on every `/admin/*` request. Session cookie is HttpOnly and Secure.
- **Students:** Fully anonymous. No login, no token. Identity is established by (name, reg\_number) pair on quiz start and locked by the DB unique constraint on submit.
- **API security:** All Supabase client calls from the browser use the **anon** public key with RLS doing the row-level gating. The service-role key is never sent to the browser — only used in server-side Next.js API routes for admin operations.

### RPC SECURITY DEFINER

The grading function is declared `SECURITY DEFINER`, meaning it runs with the privileges of its owner (the admin), not the calling anonymous role. This allows the function to access `correct_option` from the base `questions` table that the student role cannot query directly — without ever exposing that data in a network response.

### localStorage Security Note

The draft answers saved to `localStorage` contain only `{question_uuid: selected_option_index}` — no question text, no option text, no correct answers. Even if a student inspects localStorage, they see only their own selections. The grading function ignores any value that is not a valid integer 0–3, so crafted localStorage values cannot inflate scores.

## API Design & Integration Points

L.E.G.I.T Innovation Hub LMS uses Supabase's auto-generated REST API for simple CRUD and a single custom RPC for the critical grading path. There is no custom Express or FastAPI server.

### Supabase Client Calls (Auto-generated REST)

| Operation | Table / View | Called By | Method |
| --- | --- | --- | --- |
| Fetch active quiz metadata | `quizzes` | Student gate | `select().eq('id', quizId).eq('is_active', true)` |
| Fetch all sections for a quiz | `sections` | Student gate | `select().eq('quiz_id', quizId).order('order_index')` |
| Fetch questions (no answers) | `student_questions` | Student gate | `select().in('section_id', sectionIds).order('order_index')` |
| Check prior submission | `attempts` | Student gate | `select('id').eq('quiz_id', q).eq('reg_number', r)` |
| **Submit & grade** | RPC | Student submit | `rpc('submit_quiz_attempt', payload)` |
| List all attempts (admin) | `attempts` | Admin results | `select('*').eq('quiz_id', quizId).order('submitted_at', {ascending: false})` |
| Delete an attempt (admin) | `attempts` | Admin results | `delete().eq('id', attemptId)` |
| Upload image | Storage bucket | Admin builder | `storage.from('quiz-images').upload(path, file)` |
| Get image public URL | Storage bucket | Admin builder | `storage.from('quiz-images').getPublicUrl(path)` |

### RPC: `submit_quiz_attempt`

**Input:**

```json
{
  "p_quiz_id": "uuid",
  "p_student_name": "string",
  "p_reg_number": "string",
  "p_answers": { "question-uuid-1": 2, "question-uuid-2": 0 }
}
```

**Output (success):**

```json
{
  "attempt_id": "uuid",
  "student_name": "JOHN DOE",
  "reg_number": "STU/2026/001",
  "total_score": 78,
  "max_score": 100,
  "section_scores": [
    { "section_id": "uuid", "section_title": "Section 1", "score": 8, "max_score": 10 }
  ]
}
```

**Output (duplicate):** Postgres EXCEPTION → Supabase returns HTTP 400 with message `"Registration number STU/2026/001 has already submitted this test."`

### Next.js API Routes (Server-Side Only)

Minimal server routes are needed — most logic runs client-side via Supabase client. The only server routes in v1.0:

| Route | Purpose |
| --- | --- |
| `POST /api/admin/quiz` | Create a new quiz (uses service-role key) |
| `PATCH /api/admin/quiz/[id]` | Toggle is\_active flag |
| `DELETE /api/admin/attempt/[id]` | Admin deletes a single attempt |

All three verify the admin session before executing. Students never call these routes.

### Image Upload Integration

The admin builder uses `browser-image-compression` before uploading:

```
browserCompress(file, { maxSizeMB: 0.5, maxWidthOrHeight: 1200 })
  → compressed Blob
  → supabase.storage.from('quiz-images').upload(`${quizId}/${uuid()}`, blob)
  → getPublicUrl() → saved to questions.image_url
```

This keeps question diagram images under 500 KB, ensuring fast load even on mobile data.

## Performance & Scalability Plan

### Concurrency Strategy

L.E.G.I.T Innovation Hub LMS handles 20–30 simultaneous students through a "fetch once, navigate locally" pattern:

1. **Single fetch on start.** When a student enters their details and starts the exam, one Supabase query retrieves all sections and all questions in a single round trip. This is the only database read the student makes until submission.
2. **In-memory navigation.** Section switching (Section 1 → Section 2) is a React state update — zero network calls, zero latency.
3. **localStorage backup.** Every radio-button click persists to `localStorage` synchronously. If the browser crashes or the tab is accidentally closed, the student reopens the link, re-enters their details, and answers are pre-filled from the draft.
4. **Single RPC on submit.** The grading function is one PostgreSQL function call. Supabase free tier supports 200 concurrent database connections — 30 students submitting simultaneously produces 30 short-lived calls that complete in < 500 ms each.

### Database Indexing

| Index | Column(s) | Benefit |
| --- | --- | --- |
| `idx_sections_quiz` | `sections(quiz_id, order_index)` | Fast section fetch for a given quiz |
| `idx_questions_section` | `questions(section_id, order_index)` | Fast question fetch per section |
| `idx_attempts_quiz` | `attempts(quiz_id, submitted_at)` | Fast admin results listing |
| `idx_attempts_reg` | `attempts(quiz_id, reg_number)` | Instant duplicate check on student gate |

All four indexes should be created after the tables — the unique constraint on `attempts(quiz_id, reg_number)` automatically creates the fourth.

### Free-Tier Limits & Mitigations

| Resource | Free Limit | Expected Usage | Mitigation |
| --- | --- | --- | --- |
| Supabase DB storage | 500 MB | \~5 MB per 1,000 questions | No images in DB; 500 MB holds 100K+ questions |
| Supabase file storage | 1 GB | \~100 KB per image × 500 questions = 50 MB | Compress client-side before upload |
| Supabase connections | 200 | Peak 30 concurrent | Well within limit |
| Vercel bandwidth | 100 GB/month | \~2 MB per student × 1,000 exams = 2 GB | Well within limit |
| Supabase DB pause | After 7 days inactivity | Active during exam periods | UptimeRobot ping + manual warm-up 1 hr before exam |

### MVP+ Scalability Path

If usage grows beyond the free tier (100+ concurrent students, multiple institutions), the upgrade path is:

- **Supabase Pro ($25/month):** No DB pause, 8 GB storage, 500 connections, daily backups.
- **Connection pooling:** Enable Supabase's built-in PgBouncer pooling (available on Pro) to handle burst concurrency.
- **CDN for images:** Move image hosting to Cloudinary (free tier: 25 GB) for edge-optimised image delivery.
- **Caching:** Add Redis (Upstash free tier) to cache the full quiz payload (sections + questions) for 60 minutes — eliminates DB reads for all students in the same exam session.

## Engineering Concepts Applied to This Project

The list below maps standard backend engineering topics to their relevance for this specific build. Most enterprise concerns do not apply at this scale; the ones that do are already addressed in the architecture and schema above.

### Applied — Built Into the Design

| Concept | How it applies |
| --- | --- |
| **Database Indexing** | Four indexes on `sections`, `questions`, and `attempts` — already specified in the Performance section. Without them, queries slow down as exam data grows. |
| **N+1 Queries** | Avoided by design: all sections and questions are fetched in a single query on exam start. Navigation between sections is a React state change with zero additional DB calls. |
| **Connection Pooling** | Supabase's built-in PgBouncer handles this on the free tier. Enable transaction-mode pooling on Pro if concurrency scales beyond 30. |
| **Query Optimisation** | The `student_questions` view strips `correct_option` before the query reaches the client — one fewer column in every network response, and no post-fetch filtering needed. |
| **Idempotency** | The `UNIQUE(quiz_id, reg_number)` DB constraint makes the submit RPC idempotent — calling it twice with the same reg number is safe: the second call raises an exception and nothing is double-inserted. |
| **Optimistic Locking (light)** | The `if_version` pattern on the grading RPC's duplicate check (`IF EXISTS … RAISE EXCEPTION`) is a soft form of this — the write proceeds only if no prior row exists. |
| **Race Conditions** | A race where two tabs submit simultaneously with the same reg number is handled at the DB level by the unique constraint — Postgres serialises the inserts and the second one fails cleanly. |
| **Caching (client-side)** | `localStorage` caches the student's in-progress answers on every click. The full quiz payload (sections + questions) is cached in React state for the duration of the session — zero re-fetches. |
| **CDN / Edge Caching** | Vercel's edge network caches static assets globally. Question images served from Supabase Storage are on a public CDN URL. |
| **Cold Starts** | Relevant for Supabase free tier (DB pauses after 7 days of inactivity). Mitigated by UptimeRobot ping + manual warm-up 1 hour before exam. |
| **TLS / Encryption in Transit** | Enforced automatically by Vercel (HTTPS) and Supabase (all connections over TLS). No plaintext traffic anywhere in the stack. |
| **SQL Injection** | Not possible — all DB interactions go through the Supabase client's parameterised query builder or the RPC, never raw string-interpolated SQL from the browser. |
| **CORS** | Supabase allows origins configured in the project dashboard. Lock allowed origins to the production Vercel domain before exam day. |
| **Secrets Management** | Supabase `anon` key is safe to expose (RLS restricts what it can do). The `service_role` key lives only in Vercel environment variables — never in client code. |
| **Health Checks** | Vercel provides deployment health checks out of the box. Add a `/api/health` route that pings Supabase and returns 200 — used by UptimeRobot to keep the DB warm. |
| **Logging** | Supabase logs all RPC calls and query errors in the dashboard. Add `console.error` logging on the submit handler to surface client-side failures during the exam. |
| **Database Migrations** | Use the Supabase SQL editor and version the schema SQL file in the project repo. Each schema change gets its own numbered migration file (e.g., `001_initial_schema.sql`, `002_add_blur_count.sql`). |
| **Backups** | Supabase free tier keeps 7 days of daily backups. Export a manual CSV of `attempts` after every exam as an extra safety net. |
| **API Versioning** | The RPC function name (`submit_quiz_attempt`) is the implicit version. If the signature changes, deploy `submit_quiz_attempt_v2` and update the client — never change a live function's parameters in place. |
| **Webhooks (optional)** | Supabase can fire a webhook on `INSERT` to `attempts` — useful for a future Slack or email notification when a student submits. Not needed for MVP. |

### Not Needed at This Scale — Why

| Concept | Why it doesn't apply |
| --- | --- |
| Rate Limiting | 30 known students on a fixed time window. Supabase's connection limit is the natural ceiling. Add Supabase's built-in rate limiting on the RPC if abuse becomes a concern. |
| Load Balancing | Vercel and Supabase handle this internally. Not a concern until traffic is orders of magnitude higher. |
| Reverse Proxies / API Gateways | Vercel Edge is the proxy. No custom gateway needed for this traffic level. |
| Docker / Kubernetes | No self-hosted servers. Everything runs on managed platforms. |
| Message Queues / Pub-Sub / Event-Driven Architecture | Submissions are synchronous RPC calls that complete in < 500 ms. No async processing pipeline needed. |
| WebSockets / Server-Sent Events / Long Polling | The exam is a one-way, student-driven flow. No real-time push from server to client is needed. |
| Read Replicas / Sharding / Partitioning | Supabase free tier's single Postgres instance handles this workload comfortably. |
| Distributed Transactions / Saga Pattern / Deadlocks | All writes happen in a single Postgres function call within one transaction. No distributed system. |
| Horizontal / Vertical Scaling / Autoscaling | Upgrade to Supabase Pro if needed — no infrastructure to scale manually. |
| CI/CD | Optional but recommended: a simple GitHub Actions workflow that runs `eslint` and deploys to Vercel on push to `main`. Not required for MVP. |
| Monitoring / Distributed Tracing / SLOs | Supabase dashboard covers query monitoring for this scale. Formal SLO definitions are overkill for a single-institution tool. |
| Blue-Green / Canary / Rolling Deployments | Vercel previews serve this need — merge to `main` triggers production deploy; the previous deployment stays live until it completes. |
| Multi-Region Deployment / Disaster Recovery / Chaos Engineering | Well beyond the scope and budget of a free-tier student exam tool. |

## Build Roadmap & Milestones

The MVP is designed to be built and deployed in one focused weekend by a single developer comfortable with Next.js and Supabase.

### Phase 1 — Foundation (Day 1 Morning, \~3 hours)

- [ ] Create Supabase project; run the full SQL schema (4 tables + secure view)
- [ ] Enable Supabase Auth; create admin account
- [ ] Create `quiz-images` storage bucket (public)
- [ ] Deploy `submit_quiz_attempt` RPC function
- [ ] Set up Next.js project with Tailwind CSS; configure Supabase client
- [ ] Deploy to Vercel; confirm environment variables are set

### Phase 2 — Admin Builder (Day 1 Afternoon, \~4 hours)

- [ ] Admin login page (`/admin/login`)
- [ ] Quiz creation form (`/admin/builder/new`)
- [ ] `SectionCard` component with Add Question button
- [ ] `QuestionCard` with text, options, correct-answer selector, marks field
- [ ] `ImageUploader` with client-side compression and Supabase Storage upload
- [ ] Quiz activate/deactivate toggle
- [ ] Admin nav sidebar (dark rail)

### Phase 3 — Student Test Runner (Day 2 Morning, \~4 hours)

- [ ] Identity gate page — name + reg number + duplicate check
- [ ] Single-fetch quiz loader (sections + `student_questions`)
- [ ] `SectionStepper` with Previous / Next navigation
- [ ] `ProgressBar` component (sections completed / total)
- [ ] `CountdownTimer` (turns red at 5 minutes; auto-submits at 0)
- [ ] `localStorage` draft save on every radio-button selection
- [ ] `RadioOption` component with blue selected state
- [ ] Image display inside question card (max-height 240 px)

### Phase 4 — Submission & Results (Day 2 Afternoon, \~3 hours)

- [ ] Submit handler calling `submit_quiz_attempt` RPC
- [ ] Error handling for duplicate submissions (show prior scorecard)
- [ ] Scorecard page — total score + 10-section breakdown table
- [ ] CSS confetti burst animation (score ≥ 70%)
- [ ] Admin results table (`/admin/results/[quizId]`)
- [ ] CSV export via PapaParse
- [ ] Admin delete-attempt modal

### Phase 5 — Polish & Launch Prep (Day 2 Evening, \~2 hours)

- [ ] Mobile responsiveness audit (test on Android Chrome)
- [ ] RLS policy verification (confirm anon role cannot query `questions` base table)
- [ ] UptimeRobot ping configured
- [ ] Manual exam-day warm-up checklist documented
- [ ] Favicon and meta tags set
- [ ] Final end-to-end test: build quiz → sit as student → check admin CSV export

### Recommended Tech Stack Summary

| Layer | Technology | Version / Notes |
| --- | --- | --- |
| Frontend framework | Next.js | 14 (App Router) |
| Styling | Tailwind CSS | 3.x |
| Database / Auth / Storage | Supabase | Free tier |
| CSV export | PapaParse | 5.x, client-side |
| Image compression | browser-image-compression | 2.x |
| Hosting | Vercel | Hobby plan (free) |
| DB keep-alive | UptimeRobot | Free (1 monitor) |

## Success Metrics & Launch Checklist

### Version 1.0 Success Metrics

| Metric | Target | How to Measure |
| --- | --- | --- |
| Exam creation time | < 30 minutes for a 10-section, 50-question exam | Timed by admin during dry run |
| Concurrent students supported | 30 without errors | Manual load test: 30 browser tabs submitting simultaneously |
| Submission-to-scorecard latency | < 3 seconds | Browser DevTools network tab on RPC call |
| Duplicate submission block rate | 100% (zero bypasses) | Attempt to submit twice with same reg number via UI and direct RPC call |
| Answer exposure test | 0 correct\_option values in network responses | DevTools network inspection on student\_questions fetch |
| CSV accuracy | 100% match between scorecard and CSV export | Manual spot-check of 5 submissions |

### Pre-Exam Day Checklist

Run this checklist 24 hours before every exam:

- [ ] Confirm Supabase project is not paused (open dashboard; check green status)
- [ ] Ping the project manually or confirm UptimeRobot last check was ≤ 5 days ago
- [ ] Do a full end-to-end dry run: create a 2-section test quiz, sit it as a student, verify scorecard, export CSV
- [ ] Confirm `is_active` is set to `true` on the exam quiz
- [ ] Share the student link (`/quiz/[quizId]`) with students — do NOT share the admin link
- [ ] Brief students: Chrome or Firefox recommended; stable internet; note their reg number format exactly (e.g., STU/2026/001)
- [ ] Keep admin dashboard open during the exam to monitor attempt count in real time
- [ ] After exam closes: set `is_active` to `false` → export CSV → archive results

### Known Limitations (v1.0)

| Limitation | Impact | Planned Fix |
| --- | --- | --- |
| No question randomisation | Students in the same room see the same order | v1.1: shuffle `order_index` per session |
| No per-question time limits | Student can spend all 60 min on Section 1 | v1.1: optional per-section timers |
| No tab-switch detection | Student can switch to another browser tab | v1.1: `visibilitychange` blur counter stored in attempt metadata |
| Single admin account | No multi-lecturer support | v1.2: Supabase team roles |
| No bulk question import | Admin types every question manually | v1.2: CSV/Excel import for questions |

### Open Questions for Stakeholders

- What is the official reg number format used by the institution? (determines input validation regex)
- Should students see which individual questions they got wrong after submission, or only section totals?
- Is a 60-minute default time limit appropriate, or does it vary per exam?
- Who manages the admin account credentials and how are they reset if lost?
