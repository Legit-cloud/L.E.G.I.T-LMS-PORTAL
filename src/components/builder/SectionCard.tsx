"use client";
import type { AdminQuestion, Section } from "@/lib/types";
import QuestionCard from "./QuestionCard";
import { ArrowUp, ArrowDown, Trash, Plus } from "@phosphor-icons/react/dist/ssr";

type Props = {
  quizId: string;
  section: Section;
  index: number;
  count: number;
  questions: AdminQuestion[];
  onSection: (patch: Partial<Section>) => void;
  onMoveSection: (dir: -1 | 1) => void;
  onDeleteSection: () => void;
  onAddQuestion: () => void;
  onQuestion: (id: string, patch: Partial<AdminQuestion>) => void;
  onMoveQuestion: (id: string, dir: -1 | 1) => void;
  onDeleteQuestion: (id: string) => void;
};

export default function SectionCard(p: Props) {
  return (
    <section className="section-card p-5 sm:p-6">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-mono text-[13px] uppercase tracking-wide text-n700">Section {p.index + 1}</span>
        <div className="ml-auto flex gap-1 text-sm">
          <button className="btn-ghost gap-1 px-2 py-1" disabled={p.index === 0} onClick={() => p.onMoveSection(-1)}><ArrowUp size={14} weight="bold" /><span className="sr-only">Move section</span> Up</button>
          <button className="btn-ghost gap-1 px-2 py-1" disabled={p.index === p.count - 1} onClick={() => p.onMoveSection(1)}><ArrowDown size={14} weight="bold" /><span className="sr-only">Move section</span> Down</button>
          <button className="btn-ghost gap-1 px-2 py-1 text-danger" onClick={p.onDeleteSection}><Trash size={14} weight="bold" /> Delete</button>
        </div>
      </div>
      <input
        aria-label="Section title"
        className="input mt-2 text-lg font-bold"
        value={p.section.title}
        onChange={(e) => p.onSection({ title: e.target.value })}
      />

      <div className="mt-3 flex flex-wrap items-center gap-3 rounded-xl bg-tint-blue px-4 py-3 text-sm">
        <label htmlFor={`draw-${p.section.id}`} className="font-medium text-n900">Fixed number from this section</label>
        <input
          id={`draw-${p.section.id}`}
          type="number"
          min={1}
          max={Math.max(1, p.questions.length)}
          placeholder="All"
          className="input w-24 py-1.5"
          value={p.section.draw_count ?? ""}
          onChange={(e) => p.onSection({ draw_count: e.target.value === "" ? null : Math.max(1, Number(e.target.value)) })}
        />
        <span className="text-[13px]">
          {p.section.draw_count
            ? `Always ${Math.min(p.section.draw_count, p.questions.length)} random questions from this section, whatever the exam limit is.`
            : `Optional. Empty means this section takes its share of the exam limit (or all ${p.questions.length} questions if there is no limit).`}
        </span>
      </div>

      <div className="mt-4 space-y-4">
        {p.questions.map((q, i) => (
          <QuestionCard
            key={q.id}
            quizId={p.quizId}
            q={q}
            number={i + 1}
            isFirst={i === 0}
            isLast={i === p.questions.length - 1}
            onChange={(patch) => p.onQuestion(q.id, patch)}
            onMove={(dir) => p.onMoveQuestion(q.id, dir)}
            onDelete={() => p.onDeleteQuestion(q.id)}
          />
        ))}
        {p.questions.length === 0 && <p className="text-sm">No questions in this section yet.</p>}
      </div>
      <button className="btn-secondary mt-4 gap-2" onClick={p.onAddQuestion}><Plus size={16} weight="bold" />Add question</button>
    </section>
  );
}
