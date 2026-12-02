"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { AttemptResult } from "@/lib/types";
import Header from "./Header";
import { loadResult } from "./storage";

const COLORS = ["#2563EB", "#0D9488", "#1D4ED8", "#CBD5E1", "#334155"];

function Confetti() {
  const pieces = Array.from({ length: 40 }, (_, i) => ({
    left: (i * 37) % 100, delay: (i % 10) * 0.18, w: 6 + (i % 3) * 3, h: 10 + (i % 4) * 3, c: COLORS[i % COLORS.length],
  }));
  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
      {pieces.map((p, i) => (
        <span key={i} className="absolute top-0 animate-confetti opacity-0" style={{ left: `${p.left}%`, width: p.w, height: p.h, background: p.c, animationDelay: `${p.delay}s` }} />
      ))}
    </div>
  );
}

export default function ResultClient({ quizId }: { quizId: string }) {
  const router = useRouter();
  const [result, setResult] = useState<AttemptResult | null>(null);
  const [showReview, setShowReview] = useState(false);

  useEffect(() => {
    const r = loadResult(quizId);
    // No completed submission: send the student back to the test.
    if (!r?.attempt_id) router.replace(`/quiz/${quizId}`);
    else setResult(r);
  }, [quizId, router]);

  if (!result) return <div className="min-h-screen"><Header /></div>;

  const pct = result.max_score ? Math.round((result.total_score / result.max_score) * 100) : 0;
  const LETTERS = "ABCDEF";

  return (
    <div className="min-h-screen">
      <Header />
      {pct >= 70 && <Confetti />}
      <main className="mx-auto max-w-3xl px-4 py-8">
        <section className="card p-4 text-center sm:p-6">
          <p className="font-mono text-[13px] uppercase tracking-wide">Your result</p>
          <h1 className="mt-1">{result.student_name}</h1>
          <p className="font-mono text-sm">{result.reg_number}</p>
          <p className="mt-5 text-[48px] font-bold leading-none text-teal">{result.total_score} / {result.max_score}</p>
          <p className="mt-2 text-n900">{pct}%</p>

          <div className="mt-6 overflow-x-auto text-left">
            <table className="w-full text-[13px] sm:text-sm">
              <thead className="bg-n100 text-n900">
                <tr>
                  <th className="px-2 py-2 sm:px-3 text-left font-medium">Section</th>
                  <th className="px-2 py-2 sm:px-3 text-right font-medium">Your Score</th>
                  <th className="px-2 py-2 sm:px-3 text-right font-medium">Max Score</th>
                  <th className="px-2 py-2 sm:px-3 text-right font-medium">Percentage</th>
                </tr>
              </thead>
              <tbody>
                {result.section_scores.map((s) => (
                  <tr key={s.section_id} className="border-t border-n300">
                    <td className="px-2 py-2 sm:px-3">{s.section_title}</td>
                    <td className="px-2 py-2 sm:px-3 text-right font-bold text-n900">{s.score}</td>
                    <td className="px-2 py-2 sm:px-3 text-right">{s.max_score}</td>
                    <td className="px-2 py-2 sm:px-3 text-right">{s.max_score ? Math.round((s.score / s.max_score) * 100) : 0}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <button className="btn-secondary mt-6" onClick={() => setShowReview((v) => !v)}>
            {showReview ? "Hide Review" : "Review Answers"}
          </button>
        </section>

        {showReview && (
          <div className="mt-6 space-y-5">
            {result.review.map((sec, si) => (
              <section key={sec.section_id} className="section-card p-5">
                <p className="font-mono text-[13px] uppercase tracking-wide">Section {si + 1}</p>
                <h2>{sec.section_title}</h2>
                <ol className="mt-4 space-y-6">
                  {sec.questions.map((q, qi) => {
                    const right = q.selected === q.correct;
                    return (
                      <li key={q.question_id}>
                        <p className="font-mono text-[13px] uppercase">Question {String(qi + 1).padStart(2, "0")}</p>
                        <p className="mt-1 whitespace-pre-wrap text-n900">{q.text}</p>
                        {q.image_url && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={q.image_url} alt="Question diagram" className="mt-3 max-h-60 object-contain" />
                        )}
                        <ul className="mt-3 space-y-1.5">
                          {q.options.map((o, oi) => {
                            const isCorrect = oi === q.correct, isSel = oi === q.selected;
                            return (
                              <li key={oi} className={`flex justify-between gap-3 rounded-md border px-2 py-2 sm:px-3 ${isCorrect ? "border-teal bg-teal-50" : isSel ? "border-danger bg-red-50" : "border-n300 bg-white"}`}>
                                <span className="text-n900"><span className="mr-2 font-mono text-[13px]">{LETTERS[oi]}</span>{o}</span>
                                <span className="shrink-0 text-[13px] font-medium">
                                  {isCorrect && <span className="text-teal">Correct answer</span>}
                                  {isSel && !isCorrect && <span className="text-danger">Your answer</span>}
                                  {isSel && isCorrect && <span className="text-teal"> (your answer)</span>}
                                </span>
                              </li>
                            );
                          })}
                        </ul>
                        <p className={`mt-2 text-sm font-medium ${right ? "text-teal" : "text-danger"}`}>
                          {q.selected === null ? "Not answered" : right ? `Correct (${q.marks} mark${q.marks === 1 ? "" : "s"})` : "Incorrect (0 marks)"}
                        </p>
                      </li>
                    );
                  })}
                </ol>
              </section>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
