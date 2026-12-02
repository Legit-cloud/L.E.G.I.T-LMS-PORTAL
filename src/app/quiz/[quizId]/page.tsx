import type { Metadata } from "next";
import QuizClient from "@/components/student/QuizClient";

export const metadata: Metadata = { title: "Exam" };

export default function QuizPage({ params }: { params: { quizId: string } }) {
  return <QuizClient quizId={params.quizId} />;
}
