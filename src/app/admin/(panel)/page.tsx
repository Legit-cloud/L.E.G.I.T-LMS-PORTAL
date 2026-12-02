import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { ArrowRight, CheckCircle, Circle, ClipboardText, ListChecks, Plus, Users } from "@phosphor-icons/react/dist/ssr";
import { createServerSupabase } from "@/lib/supabase/server";
import { ADMIN_NAME_HEADER } from "@/lib/adminHeader";
import { timeAgo } from "@/lib/time";
import ExamCard from "@/components/ExamCard";
import NewQuizForm from "@/components/NewQuizForm";
import { EmptyExams } from "@/components/illustrations";
import type { Quiz } from "@/lib/types";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Exams" };

type QuizRow = Quiz & { sections: { count: number }[]; attempts: { count: number }[] };
type Activity = { id: number; at: string; actor_name: string; summary: string };

const greeting = () => {
  const h = Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Lagos", hour: "numeric", hour12: false }).format(new Date()));
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
};

export default async function AdminHome() {
  const supabase = createServerSupabase();
  let name = "";
  try { name = decodeURIComponent(headers().get(ADMIN_NAME_HEADER) ?? ""); } catch { /* ignore */ }

  // Three queries in parallel: exams (with section/submission counts embedded), roster size, recent activity.
  const [{ data }, { count: studentCount }, activityRes] = await Promise.all([
    supabase.from("quizzes").select("*, sections(count), attempts(count)").order("created_at", { ascending: false }),
    supabase.from("students").select("reg_number", { count: "exact", head: true }),
    supabase.from("audit_log").select("id,at,actor_name,summary").order("at", { ascending: false }).limit(6),
  ]);
  const quizzes = (data ?? []) as QuizRow[];
  const subs = (q: QuizRow) => q.attempts?.[0]?.count ?? 0;
  const secs = (q: QuizRow) => q.sections?.[0]?.count ?? 0;
  const totalSubs = quizzes.reduce((n, q) => n + subs(q), 0);
  const live = quizzes.filter((q) => q.is_active).length;
  const activity = (activityRes.data ?? []) as Activity[];
  const withQuestions = quizzes.find((q) => secs(q) > 0);

  const steps = [
    { done: (studentCount ?? 0) > 0, title: "Add your students", hint: "Only students on the roster can sit an exam.", href: "/admin/students", cta: "Open roster" },
    { done: quizzes.length > 0, title: "Create an exam", hint: "Give it a title and a time limit.", href: "#new", cta: "Create exam" },
    { done: !!withQuestions, title: "Add questions", hint: "Type them in, or import a Word document.", href: quizzes[0] ? `/admin/builder/${quizzes[0].id}` : "#new", cta: "Open builder" },
    { done: live > 0, title: "Activate and share the link", hint: "Switch the exam on, then copy its link.", href: quizzes[0] ? `/admin/builder/${quizzes[0].id}` : "#new", cta: "Activate" },
    { done: totalSubs > 0, title: "Watch the results arrive", hint: "Scores appear the moment a student submits.", href: quizzes[0] ? `/admin/results/${quizzes[0].id}` : "#new", cta: "View results" },
  ];
  const doneCount = steps.filter((s) => s.done).length;
  const next = steps.find((s) => !s.done);

  const stats = [
    { label: "Exams", value: quizzes.length, Icon: ClipboardText, bg: "bg-tint-blue", fg: "text-primary" },
    { label: "Live now", value: live, Icon: CheckCircle, bg: "bg-tint-teal", fg: "text-teal" },
    { label: "Submissions", value: totalSubs, Icon: ListChecks, bg: "bg-tint-amber", fg: "text-amber-600" },
    { label: "Students", value: studentCount ?? 0, Icon: Users, bg: "bg-tint-violet", fg: "text-violet-600" },
  ];

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">{greeting()}</p>
          <h1 className="mt-1 text-3xl">{name ? `Hello, ${name}` : "Dashboard"}</h1>
          <p className="mt-1">Here is what is happening with your exams.</p>
        </div>
        <Link href="#new" className="btn-primary gap-2"><Plus size={16} weight="bold" />New exam</Link>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {stats.map(({ label, value, Icon, bg, fg }) => (
          <div key={label} className="card flex items-center gap-3 p-4">
            <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${bg} ${fg}`}><Icon size={24} weight="duotone" /></span>
            <div><div className="text-2xl font-bold leading-none text-n900">{value}</div><div className="mt-1 text-[13px]">{label}</div></div>
          </div>
        ))}
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1fr_20rem]">
        <div className="min-w-0 space-y-6">
          {doneCount < steps.length && (
            <section className="card overflow-hidden p-5 sm:p-6" aria-label="Getting started">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div><h2 className="text-lg">Getting started</h2><p className="text-sm">{doneCount} of {steps.length} steps done</p></div>
                {next && <Link href={next.href} className="btn-primary gap-2 px-4 py-2">{next.cta}<ArrowRight size={15} weight="bold" /></Link>}
              </div>
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-n100"><div className="h-full rounded-full bg-teal transition-all" style={{ width: `${(doneCount / steps.length) * 100}%` }} /></div>
              <ol className="mt-4 space-y-1">
                {steps.map((s) => (
                  <li key={s.title} className={`flex items-start gap-3 rounded-xl px-2 py-2 ${s === next ? "bg-tint-blue" : ""}`}>
                    {s.done ? <CheckCircle size={22} weight="fill" className="mt-0.5 shrink-0 text-teal" /> : <Circle size={22} className="mt-0.5 shrink-0 text-slate-300" />}
                    <div className="min-w-0"><p className={`font-medium ${s.done ? "text-slate-500 line-through" : "text-n900"}`}>{s.title}</p>{!s.done && <p className="text-[13px]">{s.hint}</p>}</div>
                  </li>
                ))}
              </ol>
            </section>
          )}

          <NewQuizForm />

          <section aria-label="Your exams">
            <h2 className="mb-3 text-lg">Your exams <span className="ml-1 text-sm font-normal text-slate-500">{quizzes.length}</span></h2>
            {quizzes.length === 0 ? (
              <div className="card flex flex-col items-center p-10 text-center">
                <EmptyExams className="h-40 w-auto" />
                <h3 className="mt-2 text-lg">No exams yet</h3>
                <p className="mt-1 max-w-sm text-sm">Create your first exam above. You can type the questions or import them from a Word document.</p>
              </div>
            ) : (
              <ul className="space-y-3">
                {quizzes.map((q) => <ExamCard key={q.id} id={q.id} title={q.title} active={q.is_active} sections={secs(q)} minutes={q.time_limit_minutes} submissions={subs(q)} />)}
              </ul>
            )}
          </section>
        </div>

        <aside className="space-y-6">
          <section className="card p-5" aria-label="Recent activity">
            <div className="flex items-center justify-between"><h2 className="text-base">Recent activity</h2><Link href="/admin/audit" className="text-sm text-primary hover:underline">View all</Link></div>
            {activityRes.error ? (
              <p className="mt-3 text-sm">The activity log is not set up yet. Open the Activity page for the one-time setup.</p>
            ) : activity.length === 0 ? (
              <p className="mt-3 text-sm">Nothing yet. Actions your team takes will show up here.</p>
            ) : (
              <ul className="mt-4 space-y-4">
                {activity.map((a) => (
                  <li key={a.id} className="flex gap-3 text-sm">
                    <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-[12px] font-bold text-white">{a.actor_name[0]?.toUpperCase()}</span>
                    <div className="min-w-0"><p className="break-words text-n900"><b>{a.actor_name}</b> {a.summary.charAt(0).toLowerCase() + a.summary.slice(1)}</p><p className="text-[12px]">{timeAgo(new Date(a.at))}</p></div>
                  </li>
                ))}
              </ul>
            )}
          </section>
          <section className="card bg-gradient-to-br from-rail to-[#16213a] p-5 text-slate-300" aria-label="Tip">
            <h2 className="text-base text-white">Before exam day</h2>
            <ul className="mt-3 space-y-2 text-sm">
              <li>Do a dry run with one test student.</li>
              <li>Open the Supabase dashboard so the database is awake.</li>
              <li>Share the student link, never the admin one.</li>
            </ul>
          </section>
        </aside>
      </div>
    </div>
  );
}
