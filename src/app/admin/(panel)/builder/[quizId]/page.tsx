import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { createServerSupabase } from "@/lib/supabase/server";
import BuilderClient from "@/components/builder/BuilderClient";
import type { AdminQuestion, Quiz, Section } from "@/lib/types";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Edit exam" };

export default async function BuilderPage({ params }: { params: { quizId: string } }) {
  const supabase = createServerSupabase();
  const { data: quiz } = await supabase.from("quizzes").select("*").eq("id", params.quizId).maybeSingle();
  if (!quiz) notFound();
  const { data: sections } = await supabase.from("sections").select("*").eq("quiz_id", params.quizId).order("order_index");
  const ids = (sections ?? []).map((s) => s.id);
  const { data: questions } = ids.length
    ? await supabase.from("questions").select("*").in("section_id", ids).order("order_index")
    : { data: [] };

  return (
    <BuilderClient
      quiz={quiz as Quiz}
      initialSections={(sections ?? []) as Section[]}
      initialQuestions={(questions ?? []) as AdminQuestion[]}
    />
  );
}
