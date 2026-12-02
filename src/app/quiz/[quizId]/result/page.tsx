import ResultClient from "@/components/student/ResultClient";

export default function ResultPage({ params }: { params: { quizId: string } }) {
  return <ResultClient quizId={params.quizId} />;
}
