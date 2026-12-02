import QuizClient from "@/components/student/QuizClient";

export default function QuizPage({ params }: { params: { quizId: string } }) {
  return <QuizClient quizId={params.quizId} />;
}
