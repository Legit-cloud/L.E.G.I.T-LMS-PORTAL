"use client";
import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { FileText } from "@phosphor-icons/react/dist/ssr";
import { createClient } from "@/lib/supabase/client";
import type { AdminQuestion, Quiz, Section } from "@/lib/types";
import SectionCard from "./SectionCard";
import ImportModal from "./ImportModal";
import Crumbs from "@/components/Crumbs";
import { audit } from "@/lib/auditClient";
import QuizSettings from "./QuizSettings";
import { CaretLeft, ChartBar, Plus, FloppyDisk } from "@phosphor-icons/react/dist/ssr";

type Props = { quiz: Quiz; initialSections: Section[]; initialQuestions: AdminQuestion[] };

export function move<T>(list: T[], i: number, dir: -1 | 1): T[] {
  const j = i + dir;
  if (j < 0 || j >= list.length) return list;
  const copy = [...list];
  [copy[i], copy[j]] = [copy[j], copy[i]];
  return copy;
}

export default function BuilderClient({ quiz: initialQuiz, initialSections, initialQuestions }: Props) {
  const [quiz, setQuiz] = useState(initialQuiz);
  const [sections, setSections] = useState(initialSections);
  const [questions, setQuestions] = useState(initialQuestions);
  const [saved, setSaved] = useState({ s: initialSections.map((s) => s.id), q: initialQuestions.map((q) => q.id) });
  const [status, setStatus] = useState<{ kind: "idle" | "ok" | "error"; msg: string }>({ kind: "idle", msg: "" });
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [importing, setImporting] = useState(false);
  const importedSinceSave = useRef(0);

  const totalMarks = useMemo(() => questions.reduce((n, q) => n + q.marks, 0), [questions]);

  const touch = () => { setDirty(true); setStatus({ kind: "idle", msg: "" }); };

  function addSection() {
    setSections((s) => [...s, { id: crypto.randomUUID(), quiz_id: quiz.id, title: `Section ${s.length + 1}`, order_index: s.length, draw_count: null }]);
    touch();
  }

  function addQuestion(sectionId: string) {
    setQuestions((qs) => [
      ...qs,
      {
        id: crypto.randomUUID(), section_id: sectionId, text: "", image_url: null,
        options: ["", "", "", ""], correct_option: 0, marks: 1,
        order_index: qs.filter((q) => q.section_id === sectionId).length,
      },
    ]);
    touch();
  }

  function importParsed(parsed: { title: string; questions: { text: string; options: string[]; correct: number | null; marks: number }[] }[]) {
    const newSections: Section[] = [];
    const newQuestions: AdminQuestion[] = [];
    parsed.forEach((ps, i) => {
      const sid = crypto.randomUUID();
      newSections.push({ id: sid, quiz_id: quiz.id, title: ps.title, order_index: sections.length + i, draw_count: null });
      ps.questions.forEach((q, qi) => newQuestions.push({
        id: crypto.randomUUID(), section_id: sid, text: q.text, image_url: null, options: q.options,
        correct_option: q.correct ?? 0, marks: q.marks, order_index: qi,
      }));
    });
    setSections((all) => [...all, ...newSections]);
    setQuestions((all) => [...all, ...newQuestions]);
    importedSinceSave.current += newQuestions.length;
    setImporting(false);
    setDirty(true);
    setStatus({ kind: "ok", msg: `Imported ${newQuestions.length} questions in ${newSections.length} section${newSections.length === 1 ? "" : "s"}. Review them, then press Save changes.` });
  }

  function validate(): string | null {
    for (const s of sections) {
      if (!s.title.trim()) return "Every section needs a title.";
      const qs = questions.filter((q) => q.section_id === s.id);
      if (s.draw_count && s.draw_count > qs.length) return `${s.title}: questions per student (${s.draw_count}) is more than the ${qs.length} questions in the pool.`;
      for (let i = 0; i < qs.length; i++) {
        const q = qs[i];
        const label = `${s.title}, question ${i + 1}`;
        if (!q.text.trim()) return `${label}: question text is empty.`;
        const filled = q.options.filter((o) => o.trim());
        if (filled.length < 2) return `${label}: provide at least two options.`;
        if (!q.options[q.correct_option]?.trim()) return `${label}: the correct answer points at an empty option.`;
        if (!(q.marks > 0)) return `${label}: marks must be at least 1.`;
      }
    }
    return null;
  }

  async function save() {
    const problem = validate();
    if (problem) return setStatus({ kind: "error", msg: problem });
    setBusy(true);
    try {
      const supabase = createClient();
      const secRows = sections.map((s, i) => ({ id: s.id, quiz_id: quiz.id, title: s.title.trim(), order_index: i, draw_count: s.draw_count && s.draw_count > 0 ? s.draw_count : null }));
      const removedS = saved.s.filter((id) => !sections.some((s) => s.id === id));
      if (removedS.length) {
        const { error } = await supabase.from("sections").delete().in("id", removedS);
        if (error) throw error;
      }
      if (secRows.length) {
        const { error } = await supabase.from("sections").upsert(secRows);
        if (error) throw error;
      }
      // Questions: trailing empty options are trimmed; the correct index is remapped accordingly.
      const qRows = sections.flatMap((s) =>
        questions.filter((q) => q.section_id === s.id).map((q, i) => {
          const kept = q.options.map((o, idx) => ({ o: o.trim(), idx })).filter((x) => x.o);
          return {
            id: q.id, section_id: s.id, text: q.text.trim(), image_url: q.image_url,
            options: kept.map((x) => x.o),
            correct_option: kept.findIndex((x) => x.idx === q.correct_option),
            marks: q.marks, order_index: i,
          };
        })
      );
      const removedQ = saved.q.filter((id) => !qRows.some((q) => q.id === id));
      if (removedQ.length) {
        const { error } = await supabase.from("questions").delete().in("id", removedQ);
        if (error) throw error;
      }
      if (qRows.length) {
        const { error } = await supabase.from("questions").upsert(qRows);
        if (error) throw error;
      }
      setSections(secRows);
      setQuestions((prev) =>
        qRows.map((r) => ({ ...(prev.find((p) => p.id === r.id) as AdminQuestion), ...r, options: prev.find((p) => p.id === r.id)!.options }))
      );
      setSaved({ s: secRows.map((s) => s.id), q: qRows.map((q) => q.id) });
      setDirty(false);
      setStatus({ kind: "ok", msg: "All changes saved." });
      const imported = importedSinceSave.current; importedSinceSave.current = 0;
      audit({
        action: imported ? "quiz.import" : "quiz.content",
        summary: `Saved questions of “${quiz.title}”: ${secRows.length} section${secRows.length === 1 ? "" : "s"}, ${qRows.length} question${qRows.length === 1 ? "" : "s"}${imported ? `, ${imported} imported from a document` : ""}`,
        target_type: "quiz", target_id: quiz.id, target_label: quiz.title, details: { sections: secRows.length, questions: qRows.length, imported },
      });
    } catch (e) {
      console.error("save failed", e);
      setStatus({ kind: "error", msg: "Could not save. Check your connection and try again." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="max-w-4xl pb-24">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Crumbs items={[{ label: "Exams", href: "/admin" }, { label: quiz.title }]} />
          <h1 className="mt-1 text-3xl">{quiz.title}</h1>
        </div>
        <Link href={`/admin/results/${quiz.id}`} className="btn-secondary gap-2"><ChartBar size={16} weight="bold" />View results</Link>
      </div>

      <QuizSettings quiz={quiz} onChange={setQuiz} unsaved={dirty} sections={sections.map((s) => ({ title: s.title, pool: questions.filter((q) => q.section_id === s.id).length, draw: s.draw_count }))} />

      <div className="mt-6 space-y-5">
        {sections.map((s, si) => (
          <SectionCard
            key={s.id}
            quizId={quiz.id}
            section={s}
            index={si}
            count={sections.length}
            questions={questions.filter((q) => q.section_id === s.id)}
            onSection={(patch) => { setSections((all) => all.map((x) => (x.id === s.id ? { ...x, ...patch } : x))); touch(); }}
            onMoveSection={(dir) => { setSections((all) => move(all, si, dir)); touch(); }}
            onDeleteSection={() => {
              if (!confirm("Delete this section and all of its questions?")) return;
              setSections((all) => all.filter((x) => x.id !== s.id));
              setQuestions((all) => all.filter((q) => q.section_id !== s.id));
              touch();
            }}
            onAddQuestion={() => addQuestion(s.id)}
            onQuestion={(id, patch) => { setQuestions((all) => all.map((q) => (q.id === id ? { ...q, ...patch } : q))); touch(); }}
            onMoveQuestion={(id, dir) => {
              setQuestions((all) => {
                const inSec = all.filter((q) => q.section_id === s.id);
                const others = all.filter((q) => q.section_id !== s.id);
                const i = inSec.findIndex((q) => q.id === id);
                return [...others, ...move(inSec, i, dir)];
              });
              touch();
            }}
            onDeleteQuestion={(id) => { setQuestions((all) => all.filter((q) => q.id !== id)); touch(); }}
          />
        ))}
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        <button className="btn-secondary gap-2 border-dashed py-3" onClick={addSection}><Plus size={16} weight="bold" />Add section</button>
        <button className="btn-secondary gap-2 border-dashed py-3" onClick={() => setImporting(true)}><FileText size={16} weight="bold" />Import from document</button>
      </div>
      {importing && <ImportModal defaultTitle="Imported questions" onImport={importParsed} onClose={() => setImporting(false)} />}

      <div className="fixed inset-x-0 bottom-0 z-10 border-t border-n300/60 bg-white/90 px-4 py-3 backdrop-blur md:left-60 md:px-0">
        <div className="flex max-w-4xl items-center justify-between gap-3 md:px-8 xl:px-10">
          <p className={`min-w-0 truncate text-sm ${status.kind === "error" ? "text-danger" : status.kind === "ok" ? "text-teal" : ""}`} role="status">
            {status.msg || `${sections.length} sections, ${questions.length} questions, ${totalMarks} marks${dirty ? " (unsaved changes)" : ""}`}
          </p>
          <button className="btn-primary shrink-0 gap-2" onClick={save} disabled={busy || !dirty}><FloppyDisk size={16} weight="bold" />{busy ? "Saving" : "Save changes"}</button>
        </div>
      </div>
    </div>
  );
}
