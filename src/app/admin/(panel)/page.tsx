import type { Metadata } from "next";
import Link from "next/link";
import { ClipboardText, CheckCircle, Users, ListChecks, PencilSimple, ChartBar } from "@phosphor-icons/react/dist/ssr";
import { createServerSupabase } from "@/lib/supabase/server";
import NewQuizForm from "@/components/NewQuizForm";
import type { Quiz } from "@/lib/types";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Exams" };

type QuizRow = Quiz & { sections: { count: number }[]; attempts: { count: number }[] };

const TINTS = ["bg-tint-blue", "bg-tint-amber", "bg-tint-teal", "bg-tint-violet", "bg-tint-rose"];

export default async function AdminHome() {
  const supabase = createServerSupabase();
  // Two queries in parallel: exams with their section/submission counts embedded, and the roster size.
  const [{ data }, { count: studentCount }] = await Promise.all([
    supabase.from("quizzes").select("*, sections(count), attempts(count)").order("created_at", { ascending: false }),
    supabase.from("students").select("reg_number", { count: "exact", head: true }),
  ]);
  const quizzes = (data ?? []) as QuizRow[];
  const subs = (q: QuizRow) => q.attempts?.[0]?.count ?? 0;
  const secs = (q: QuizRow) => q.sections?.[0]?.count ?? 0;
  const totalSubs = quizzes.reduce((n, q) => n + subs(q), 0);

  const stats = [
    { label: "Total exams", value: quizzes.length, Icon: ClipboardText, bg: "bg-tint-blue", fg: "text-primary" },
    { label: "Active now", value: quizzes.filter((q) => q.is_active).length, Icon: CheckCircle, bg: "bg-tint-teal", fg: "text-teal" },
    { label: "Submissions", value: totalSubs, Icon: ListChecks, bg: "bg-tint-amber", fg: "text-amber-600" },
    { label: "Approved students", value: studentCount ?? 0, Icon: Users, bg: "bg-tint-violet", fg: "text-violet-600" },
  ];

  return (
    <div>
      <p className="eyebrow">Overview</p>
      <h1 className="mt-1 text-3xl">Exams</h1>
      <p className="mt-1">Build an exam, activate it, and share the student link.</p>

      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map(({ label, value, Icon, bg, fg }) => (
          <div key={label} className="card flex items-center gap-4 p-4">
            <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${bg} ${fg}`}><Icon size={26} weight="duotone" /></span>
            <div>
              <div className="text-2xl font-bold leading-none text-n900">{value}</div>
              <div className="mt-1 text-[13px]">{label}</div>
            </div>
          </div>
        ))}
      </div>

      <NewQuizForm />

      <h2 className="mb-4 mt-9 text-lg">Your exams</h2>
      {quizzes.length === 0 && <div className="card p-8 text-center">No exams yet. Create your first one above.</div>}
      <div className="grid gap-4 md:grid-cols-2">
        {quizzes.map((q, i) => (
          <div key={q.id} className={`${TINTS[i % TINTS.length]} rounded-2xl border border-white p-5 shadow-card`}>
            <div className="flex items-start justify-between gap-3">
              <h3 className="text-lg leading-snug">{q.title}</h3>
              <span className={`chip shrink-0 ${q.is_active ? "bg-teal text-white" : "bg-white text-n700"}`}>{q.is_active ? "Active" : "Inactive"}</span>
            </div>
            <dl className="mt-4 flex gap-6 text-sm">
              <div><dt className="text-[12px]">Sections</dt><dd className="font-bold text-n900">{secs(q)}</dd></div>
              <div><dt className="text-[12px]">Time</dt><dd className="font-bold text-n900">{q.time_limit_minutes} min</dd></div>
              <div><dt className="text-[12px]">Submissions</dt><dd className="font-bold text-n900">{subs(q)}</dd></div>
            </dl>
            <div className="mt-5 flex gap-2">
              <Link href={`/admin/builder/${q.id}`} className="btn-secondary gap-2 px-4 py-2"><PencilSimple size={16} weight="bold" />Edit</Link>
              <Link href={`/admin/results/${q.id}`} className="btn-secondary gap-2 px-4 py-2"><ChartBar size={16} weight="bold" />Results</Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
