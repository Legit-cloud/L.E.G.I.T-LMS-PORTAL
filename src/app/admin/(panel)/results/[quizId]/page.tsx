import { notFound } from "next/navigation";
import Link from "next/link";
import { createServerSupabase } from "@/lib/supabase/server";
import ResultsClient from "@/components/ResultsClient";
import type { Attempt, Quiz } from "@/lib/types";
import { CaretLeft } from "@phosphor-icons/react/dist/ssr";

export const dynamic = "force-dynamic";

export default async function ResultsPage({ params }: { params: { quizId: string } }) {
  const supabase = createServerSupabase();
  const { data: quiz } = await supabase.from("quizzes").select("*").eq("id", params.quizId).maybeSingle();
  if (!quiz) notFound();
  const [{ data: attempts }, { data: sections }] = await Promise.all([
    supabase.from("attempts").select("id,quiz_id,student_name,reg_number,total_score,max_score,section_scores,submitted_at,violations,violation_log,submit_reason")
      .eq("quiz_id", params.quizId).order("submitted_at", { ascending: false }),
    supabase.from("sections").select("id,title").eq("quiz_id", params.quizId).order("order_index"),
  ]);
  return (
    <div className="mx-auto max-w-6xl">
      <Link href="/admin" className="text-sm text-primary hover:underline"><span className="inline-flex items-center gap-1"><CaretLeft size={14} weight="bold" />All exams</span></Link>
      <h1 className="mt-1 text-3xl">{(quiz as Quiz).title}: results</h1>
      <ResultsClient
        initial={(attempts ?? []) as Attempt[]}
        sectionTitles={(sections ?? []).map((s) => s.title as string)}
        quizId={params.quizId}
      />
    </div>
  );
}
