"use client";
import { ArrowDown, ArrowUp, CheckCircle, Plus, Trash, X } from "@phosphor-icons/react/dist/ssr";
import type { AdminQuestion } from "@/lib/types";
import ImageUploader from "@/components/ImageUploader";

type Props = {
  quizId: string;
  q: AdminQuestion;
  number: number;
  isFirst: boolean;
  isLast: boolean;
  onChange: (patch: Partial<AdminQuestion>) => void;
  onMove: (dir: -1 | 1) => void;
  onDelete: () => void;
};

const LETTERS = "ABCDEF";

export default function QuestionCard({ quizId, q, number, isFirst, isLast, onChange, onMove, onDelete }: Props) {
  const setOption = (i: number, v: string) => onChange({ options: q.options.map((o, idx) => (idx === i ? v : o)) });
  const correctText = q.options[q.correct_option]?.trim();

  return (
    <div className="rounded-xl border border-n300/60 bg-n50 p-4 sm:p-5">
      <div className="flex flex-wrap items-center gap-2">
        <span className="eyebrow">Question {String(number).padStart(2, "0")}</span>
        <div className="ml-auto flex gap-1 text-sm">
          <button className="btn-ghost gap-1 px-2 py-1" disabled={isFirst} onClick={() => onMove(-1)}><ArrowUp size={14} weight="bold" />Up</button>
          <button className="btn-ghost gap-1 px-2 py-1" disabled={isLast} onClick={() => onMove(1)}><ArrowDown size={14} weight="bold" />Down</button>
          <button className="btn-ghost gap-1 px-2 py-1 text-danger" onClick={onDelete}><Trash size={14} weight="bold" />Remove</button>
        </div>
      </div>

      <textarea
        aria-label="Question text"
        rows={2}
        className="input mt-2"
        placeholder="Type the question"
        value={q.text}
        onChange={(e) => onChange({ text: e.target.value })}
      />

      <div className="mt-3">
        <ImageUploader quizId={quizId} value={q.image_url} onChange={(url) => onChange({ image_url: url })} />
      </div>

      <fieldset className="mt-5">
        <legend className="label">Answer options</legend>
        <p className="mb-2 text-[13px]">Type each option, then press <b className="text-n900">Mark correct</b> on the right one. Every other option counts as wrong.</p>
        <div className="space-y-2">
          {q.options.map((o, i) => {
            const correct = q.correct_option === i;
            return (
              <div
                key={i}
                className={`flex flex-wrap items-center gap-2 rounded-xl border p-2 transition sm:flex-nowrap ${correct ? "border-teal bg-tint-teal" : "border-n300 bg-white"}`}
              >
                <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-sm font-bold ${correct ? "bg-teal text-white" : "bg-n100 text-n700"}`}>{LETTERS[i]}</span>
                <input
                  aria-label={`Option ${LETTERS[i]}`}
                  className="input min-w-0 flex-1 border-transparent bg-transparent px-2 shadow-none focus:bg-white"
                  placeholder={`Option ${LETTERS[i]}`}
                  value={o}
                  onChange={(e) => setOption(i, e.target.value)}
                />
                <button
                  type="button"
                  aria-pressed={correct}
                  onClick={() => onChange({ correct_option: i })}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-[13px] font-semibold transition ${
                    correct ? "bg-teal text-white" : "border border-n300 bg-white text-n700 hover:border-teal hover:text-teal"
                  }`}
                >
                  {correct ? <><CheckCircle size={16} weight="fill" />Correct answer</> : "Mark correct"}
                </button>
                {q.options.length > 2 && (
                  <button
                    type="button"
                    className="btn-ghost px-2 py-2"
                    aria-label={`Remove option ${LETTERS[i]}`}
                    onClick={() => {
                      const options = q.options.filter((_, idx) => idx !== i);
                      const c = q.correct_option === i ? 0 : q.correct_option > i ? q.correct_option - 1 : q.correct_option;
                      onChange({ options, correct_option: c });
                    }}
                  >
                    <X size={14} weight="bold" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
          {q.options.length < 6 ? (
            <button type="button" className="btn-ghost gap-1 px-2 py-1 text-[13px]" onClick={() => onChange({ options: [...q.options, ""] })}>
              <Plus size={14} weight="bold" /> Add option
            </button>
          ) : <span />}
          <p className={`text-[13px] font-medium ${correctText ? "text-teal" : "text-danger"}`}>
            {correctText ? `Correct answer: ${LETTERS[q.correct_option]}. ${correctText}` : "Correct answer is empty. Mark one with text."}
          </p>
        </div>
      </fieldset>

      <div className="mt-3 w-28">
        <label className="label" htmlFor={`marks-${q.id}`}>Marks</label>
        <input id={`marks-${q.id}`} type="number" min={1} className="input" value={q.marks} onChange={(e) => onChange({ marks: Math.max(1, Number(e.target.value) || 1) })} />
      </div>
    </div>
  );
}
