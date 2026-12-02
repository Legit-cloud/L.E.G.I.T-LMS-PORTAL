"use client";
import { useEffect, useRef } from "react";
import { Check, SquaresFour, X } from "@phosphor-icons/react/dist/ssr";

type Q = { id: string; section_id: string };
type Props = {
  sections: { id: string; title: string }[];
  questions: Q[];                    // every question, in the order the student sees them
  answers: Record<string, number>;
  current: number;
  onJump: (index: number) => void;
  onClose: () => void;
  onSubmit: () => void;
};

/**
 * A small map of the whole exam: just the question numbers, coloured by answered / not answered.
 * Tap a number to go straight to that question. A bottom sheet on phones, a centred card on larger screens.
 */
export default function QuestionMenu({ sections, questions, answers, current, onJump, onClose, onSubmit }: Props) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const answered = questions.filter((q) => answers[q.id] !== undefined).length;
  const nextUnanswered = questions.findIndex((q, i) => i > current && answers[q.id] === undefined);
  const firstUnanswered = questions.findIndex((q) => answers[q.id] === undefined);
  const jumpTarget = nextUnanswered >= 0 ? nextUnanswered : firstUnanswered;

  useEffect(() => { closeRef.current?.focus(); }, []);

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-n900/60 sm:items-center sm:p-5" role="dialog" aria-modal="true" aria-label="All questions" onClick={onClose}>
      <div className="flex max-h-[88vh] w-full max-w-2xl flex-col rounded-t-3xl bg-white shadow-lift sm:rounded-3xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-3 border-b border-n300/60 px-5 py-4">
          <div>
            <h2 className="flex items-center gap-2 text-lg"><SquaresFour size={22} weight="duotone" className="text-primary" />Questions</h2>
            <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
              <span className="inline-flex items-center gap-1.5"><span className="h-3 w-3 rounded-[4px] bg-teal" />Answered <b className="text-n900">{answered}</b></span>
              <span className="inline-flex items-center gap-1.5"><span className="h-3 w-3 rounded-[4px] border-2 border-n300 bg-white" />Not answered <b className="text-n900">{questions.length - answered}</b></span>
            </p>
          </div>
          <button ref={closeRef} onClick={onClose} className="btn-ghost -mr-2 px-2 py-2" aria-label="Close question list"><X size={20} weight="bold" /></button>
        </div>

        <div className="overflow-y-auto px-5 py-4">
          {sections.map((sec) => {
            const items = questions.map((q, i) => ({ q, i })).filter((x) => x.q.section_id === sec.id);
            if (!items.length) return null;
            const done = items.filter((x) => answers[x.q.id] !== undefined).length;
            return (
              <section key={sec.id} className="mb-5 last:mb-0">
                <div className="mb-2 flex items-baseline justify-between gap-3">
                  <h3 className="truncate text-[13px] font-semibold uppercase tracking-[0.1em] text-slate-500">{sec.title}</h3>
                  <span className="shrink-0 text-[12px]">{done}/{items.length}</span>
                </div>
                <div className="grid grid-cols-6 gap-2 sm:grid-cols-8 md:grid-cols-10">
                  {items.map(({ q, i }) => {
                    const isDone = answers[q.id] !== undefined, isCur = i === current;
                    return (
                      <button
                        key={q.id}
                        onClick={() => onJump(i)}
                        aria-label={`Question ${i + 1}, ${isDone ? "answered" : "not answered"}${isCur ? ", current" : ""}`}
                        aria-current={isCur ? "step" : undefined}
                        className={`relative flex h-11 items-center justify-center rounded-xl text-sm font-bold transition active:scale-95 ${
                          isDone ? "bg-teal text-white" : "border-2 border-n300 bg-white text-n900 hover:border-primary"
                        } ${isCur ? "ring-4 ring-primary/40 ring-offset-1" : ""}`}
                      >
                        {i + 1}
                        {isDone && <Check size={10} weight="bold" className="absolute right-1 top-1 opacity-80" />}
                      </button>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-n300/60 px-5 py-3">
          <button className="btn-secondary px-4 py-2" disabled={jumpTarget < 0} onClick={() => onJump(jumpTarget)}>
            {jumpTarget < 0 ? "All answered" : "Go to next unanswered"}
          </button>
          <button className="btn-primary px-5 py-2" onClick={onSubmit}>Finish and submit</button>
        </div>
      </div>
    </div>
  );
}
