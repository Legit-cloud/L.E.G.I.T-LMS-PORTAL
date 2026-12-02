"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CaretDown, CaretUp, CheckCircle, MinusCircle, Trophy, XCircle } from "@phosphor-icons/react/dist/ssr";
import type { AttemptResult } from "@/lib/types";
import Header from "./Header";
import { loadResult } from "./storage";
import SiteFooter from "@/components/SiteFooter";

const COLORS = ["#2563EB", "#0D9488", "#1D4ED8", "#CBD5E1", "#334155"];

function Confetti() {
  const pieces = Array.from({ length: 48 }, (_, i) => ({
    left: (i * 37) % 100, delay: (i % 12) * 0.16, w: 6 + (i % 3) * 3, h: 10 + (i % 4) * 3, c: COLORS[i % COLORS.length],
  }));
  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
      {pieces.map((p, i) => (
        <span key={i} className="absolute top-0 animate-confetti opacity-0" style={{ left: `${p.left}%`, width: p.w, height: p.h, background: p.c, animationDelay: `${p.delay}s` }} />
      ))}
    </div>
  );
}

const pctOf = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);
const tone = (p: number) => (p >= 70 ? { bar: "bg-teal", text: "text-teal" } : p >= 50 ? { bar: "bg-primary", text: "text-primary" } : { bar: "bg-danger", text: "text-danger" });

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

  if (!result) return <div className="page-wash min-h-screen"><Header /></div>;

  const pct = pctOf(result.total_score, result.max_score);
  const correct = result.review.flatMap((s) => s.questions).filter((q) => q.selected === q.correct).length;
  const total = result.review.flatMap((s) => s.questions).length;
  const skipped = result.review.flatMap((s) => s.questions).filter((q) => q.selected === null).length;

  return (
    <div className="page-wash min-h-screen">
      <Header />
      {pct >= 70 && <Confetti />}
      <main className="mx-auto max-w-4xl px-4 py-8">
        <section className="card p-6 sm:p-8">
          <div className="flex flex-col items-center gap-5 text-center sm:flex-row sm:flex-wrap sm:text-left">
            <div
              className="relative flex h-40 w-40 shrink-0 items-center justify-center rounded-full"
              style={{ background: `conic-gradient(#0D9488 ${pct * 3.6}deg, #E2E8F0 0deg)` }}
              role="img" aria-label={`${pct} percent`}
            >
              <div className="flex h-[8.6rem] w-[8.6rem] flex-col items-center justify-center rounded-full bg-white">
                <span className="text-[34px] font-bold leading-none text-teal">{pct}%</span>
                <span className="mt-1 text-[12px]">overall</span>
              </div>
            </div>
            <div className="min-w-0 sm:flex-1">
              <span className="chip gap-1.5 bg-tint-teal text-teal"><Trophy size={14} weight="fill" />Exam submitted</span>
              <h1 className="mt-2 break-words text-2xl sm:text-3xl">{result.student_name}</h1>
              <p className="font-mono text-sm">{result.reg_number}</p>
              <p className="mt-3 text-[48px] font-bold leading-none text-teal">{result.total_score}<span className="text-n300"> / </span>{result.max_score}</p>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-3 gap-3 text-center">
            <div className="rounded-xl bg-tint-teal p-3"><CheckCircle size={22} weight="fill" className="mx-auto text-teal" /><div className="mt-1 text-xl font-bold text-n900">{correct}</div><div className="text-[12px]">Correct</div></div>
            <div className="rounded-xl bg-tint-rose p-3"><XCircle size={22} weight="fill" className="mx-auto text-danger" /><div className="mt-1 text-xl font-bold text-n900">{total - correct - skipped}</div><div className="text-[12px]">Incorrect</div></div>
            <div className="rounded-xl bg-n100 p-3"><MinusCircle size={22} weight="fill" className="mx-auto text-slate-400" /><div className="mt-1 text-xl font-bold text-n900">{skipped}</div><div className="text-[12px]">Skipped</div></div>
          </div>
        </section>

        <section className="card mt-5 overflow-hidden">
          <h2 className="px-6 pt-5 text-lg">Section breakdown</h2>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-[13px] sm:text-sm">
              <thead className="bg-n100 text-n900">
                <tr>
                  <th className="px-4 py-2.5 text-left font-medium sm:px-6">Section</th>
                  <th className="px-2 py-2.5 text-right font-medium">Your Score</th>
                  <th className="px-2 py-2.5 text-right font-medium">Max Score</th>
                  <th className="px-4 py-2.5 text-right font-medium sm:px-6">Percentage</th>
                </tr>
              </thead>
              <tbody>
                {result.section_scores.map((s) => {
                  const p = pctOf(s.score, s.max_score), t = tone(p);
                  return (
                    <tr key={s.section_id} className="border-t border-n300/60">
                      <td className="px-4 py-3 sm:px-6">
                        <div className="text-n900">{s.section_title}</div>
                        <div className="mt-1.5 h-1.5 w-full max-w-[12rem] rounded-full bg-n100"><div className={`h-1.5 rounded-full ${t.bar}`} style={{ width: `${p}%` }} /></div>
                      </td>
                      <td className="px-2 py-3 text-right font-bold text-n900">{s.score}</td>
                      <td className="px-2 py-3 text-right">{s.max_score}</td>
                      <td className={`px-4 py-3 text-right font-bold sm:px-6 ${t.text}`}>{p}%</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        <div className="mt-5 text-center">
          <button className="btn-secondary gap-2" onClick={() => setShowReview((v) => !v)}>
            {showReview ? <>Hide Review <CaretUp size={16} weight="bold" /></> : <>Review Answers <CaretDown size={16} weight="bold" /></>}
          </button>
        </div>

        {showReview && (
          <div className="mt-6 space-y-5">
            {result.review.map((sec, si) => (
              <section key={sec.section_id} className="section-card p-5 sm:p-7">
                <p className="eyebrow">Section {si + 1}</p>
                <h2 className="mt-1">{sec.section_title}</h2>
                <ol className="mt-5 space-y-7">
                  {sec.questions.map((q, qi) => {
                    const right = q.selected === q.correct;
                    return (
                      <li key={q.question_id}>
                        <div className="flex items-center justify-between gap-3">
                          <p className="eyebrow">Question {String(qi + 1).padStart(2, "0")}</p>
                          {q.selected === null ? (
                            <span className="chip gap-1 bg-n100 text-n700"><MinusCircle size={14} weight="fill" />Not answered</span>
                          ) : right ? (
                            <span className="chip gap-1 bg-tint-teal text-teal"><CheckCircle size={14} weight="fill" />Correct, {q.marks} mark{q.marks === 1 ? "" : "s"}</span>
                          ) : (
                            <span className="chip gap-1 bg-tint-rose text-danger"><XCircle size={14} weight="fill" />Incorrect, 0 marks</span>
                          )}
                        </div>
                        <p className="mt-2 whitespace-pre-wrap text-lg font-semibold leading-snug text-n900">{q.text}</p>
                        {q.image_url && (
                          <div className="mt-3 rounded-xl border border-n300/60 bg-n50 p-3">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={q.image_url} alt="Question diagram" className="mx-auto max-h-60 object-contain" />
                          </div>
                        )}
                        <ul className="mt-4 space-y-2">
                          {q.options.map((o, oi) => {
                            const isCorrect = oi === q.correct, isSel = oi === q.selected;
                            return (
                              <li key={oi} className={`flex items-center gap-3 rounded-xl border px-3.5 py-3 ${isCorrect ? "border-teal bg-tint-teal" : isSel ? "border-danger bg-tint-rose" : "border-n300 bg-white"}`}>
                                <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${isCorrect ? "bg-teal text-white" : isSel ? "bg-danger text-white" : "bg-n100 text-n700"}`}>{"ABCDEF"[oi]}</span>
                                <span className="flex-1 text-n900">{o}</span>
                                <span className="shrink-0 text-[12px] font-semibold">
                                  {isCorrect && <span className="inline-flex items-center gap-1 text-teal"><CheckCircle size={16} weight="fill" />{isSel ? "Your answer" : "Correct"}</span>}
                                  {isSel && !isCorrect && <span className="inline-flex items-center gap-1 text-danger"><XCircle size={16} weight="fill" />Your answer</span>}
                                </span>
                              </li>
                            );
                          })}
                        </ul>
                      </li>
                    );
                  })}
                </ol>
              </section>
            ))}
          </div>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
