import Link from "next/link";
import { createServerSupabase } from "@/lib/supabase/server";
import NewQuizForm from "@/components/NewQuizForm";
import type { Quiz } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function AdminHome() {
  const supabase = createServerSupabase();
  const { data } = await supabase.from("quizzes").select("*").order("created_at", { ascending: false });
  const quizzes = (data ?? []) as Quiz[];

  return (
    <div className="mx-auto max-w-4xl">
      <h1>Exams</h1>
      <p className="mt-1">Build an exam, activate it, and share the student link.</p>

      <NewQuizForm />

      <div className="mt-8 space-y-3">
        {quizzes.length === 0 && <p className="text-sm">No exams yet. Create your first one above.</p>}
        {quizzes.map((q) => (
          <div key={q.id} className="card flex flex-wrap items-center justify-between gap-3 p-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="truncate">{q.title}</h3>
                <span className={`rounded px-2 py-0.5 text-xs font-medium ${q.is_active ? "bg-teal-50 text-teal" : "bg-n100 text-n700"}`}>
                  {q.is_active ? "Active" : "Inactive"}
                </span>
              </div>
              <p className="mt-0.5 text-[13px]">{q.time_limit_minutes} minutes</p>
            </div>
            <div className="flex gap-2">
              <Link href={`/admin/builder/${q.id}`} className="btn-secondary">Edit</Link>
              <Link href={`/admin/results/${q.id}`} className="btn-secondary">Results</Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
