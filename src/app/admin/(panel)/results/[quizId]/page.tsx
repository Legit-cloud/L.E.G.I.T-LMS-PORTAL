import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Crumbs from "@/components/Crumbs";
import { createServerSupabase } from "@/lib/supabase/server";
import ResultsClient from "@/components/ResultsClient";
import type { Attempt, Quiz } from "@/lib/types";
import { CaretLeft } from "@phosphor-icons/react/dist/ssr";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Results" };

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
    <div>
      <Crumbs items={[{ label: "Exams", href: "/admin" }, { label: (quiz as Quiz).title, href: `/admin/builder/${params.quizId}` }, { label: "Results" }]} />
      <h1 className="mt-1 text-3xl">{(quiz as Quiz).title}: results</h1>
      <ResultsClient
        initial={(attempts ?? []) as Attempt[]}
        sectionTitles={(sections ?? []).map((s) => s.title as string)}
        quizId={params.quizId}
      />
    </div>
  );
}
