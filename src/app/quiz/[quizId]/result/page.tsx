import type { Metadata } from "next";
import ResultClient from "@/components/student/ResultClient";

export const metadata: Metadata = { title: "Your result" };

export default function ResultPage({ params }: { params: { quizId: string } }) {
  return <ResultClient quizId={params.quizId} />;
}
