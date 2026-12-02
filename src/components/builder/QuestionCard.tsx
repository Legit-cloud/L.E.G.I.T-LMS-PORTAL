"use client";
import type { AdminQuestion } from "@/lib/types";
import ImageUploader from "@/components/ImageUploader";
import { ArrowUp, ArrowDown, Trash, Plus, X } from "@phosphor-icons/react/dist/ssr";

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

  return (
    <div className="rounded-xl border border-n300/60 bg-n50 p-4 sm:p-5">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-mono text-[13px] uppercase text-n700">Question {String(number).padStart(2, "0")}</span>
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

      <fieldset className="mt-4">
        <legend className="label">Options (select the radio next to the correct answer)</legend>
        <div className="space-y-2">
          {q.options.map((o, i) => (
            <div key={i} className="flex items-center gap-2">
              <input
                type="radio"
                name={`correct-${q.id}`}
                aria-label={`Mark option ${LETTERS[i]} as correct`}
                className="h-4 w-4 accent-teal"
                checked={q.correct_option === i}
                onChange={() => onChange({ correct_option: i })}
              />
              <span className="w-5 font-mono text-[13px]">{LETTERS[i]}</span>
              <input
                aria-label={`Option ${LETTERS[i]}`}
                className="input"
                value={o}
                onChange={(e) => setOption(i, e.target.value)}
              />
              {q.options.length > 2 && (
                <button
                  className="btn-ghost px-2 py-1 text-[13px]"
                  aria-label={`Remove option ${LETTERS[i]}`}
                  onClick={() => {
                    const options = q.options.filter((_, idx) => idx !== i);
                    const correct = q.correct_option === i ? 0 : q.correct_option > i ? q.correct_option - 1 : q.correct_option;
                    onChange({ options, correct_option: correct });
                  }}
                >
                  <X size={14} weight="bold" />
                </button>
              )}
            </div>
          ))}
        </div>
        {q.options.length < 6 && (
          <button className="btn-ghost mt-2 gap-1 px-2 py-1 text-[13px]" onClick={() => onChange({ options: [...q.options, ""] })}>
            <Plus size={14} weight="bold" /> Add option
          </button>
        )}
      </fieldset>

      <div className="mt-3 w-28">
        <label className="label" htmlFor={`marks-${q.id}`}>Marks</label>
        <input id={`marks-${q.id}`} type="number" min={1} className="input" value={q.marks} onChange={(e) => onChange({ marks: Math.max(1, Number(e.target.value) || 1) })} />
      </div>
    </div>
  );
}
