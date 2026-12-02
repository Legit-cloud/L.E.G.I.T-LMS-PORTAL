"use client";
import { useMemo, useState } from "react";
import { CheckCircle, FileText, UploadSimple, Warning, X } from "@phosphor-icons/react/dist/ssr";
import { parseQuestions, type ParseResult } from "@/lib/importParser";

const LETTERS = "ABCDEF";

export default function ImportModal({
  defaultTitle,
  onImport,
  onClose,
}: {
  defaultTitle: string;
  onImport: (sections: ParseResult["sections"]) => void;
  onClose: () => void;
}) {
  const [text, setText] = useState("");
  const [fileName, setFileName] = useState("");
  const [result, setResult] = useState<ParseResult | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const unresolved = useMemo(() => result?.sections.flatMap((s) => s.questions).filter((q) => q.correct === null).length ?? 0, [result]);
  const total = useMemo(() => result?.sections.reduce((n, s) => n + s.questions.length, 0) ?? 0, [result]);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setError(""); setResult(null); setBusy(true);
    try {
      const name = file.name.toLowerCase();
      let t = "";
      if (name.endsWith(".docx")) t = await (await import("@/lib/docxToText")).docxToText(await file.arrayBuffer());
      else if (/\.(txt|md|csv)$/.test(name)) t = await file.text();
      else if (name.endsWith(".doc")) throw new Error("Old .doc files are not supported. In Word choose Save As, then .docx.");
      else if (name.endsWith(".pdf")) throw new Error("PDF import is not supported yet. Save the document as .docx, or copy its text into the box below.");
      else throw new Error("Upload a .docx, .txt or .md file, or paste the text below.");
      setFileName(file.name);
      setText(t);
      read(t, file.name.replace(/\.[^.]+$/, ""));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not read that file.");
    } finally { setBusy(false); }
  }

  function read(t = text, title = fileName.replace(/\.[^.]+$/, "") || defaultTitle) {
    setError("");
    const r = parseQuestions(t, title || defaultTitle);
    if (!r.sections.length) { setResult(null); return setError("No questions were found. Check the format guide below."); }
    setResult(r);
  }

  function setCorrect(si: number, qi: number, oi: number) {
    setResult((r) => r && { ...r, sections: r.sections.map((s, a) => (a !== si ? s : { ...s, questions: s.questions.map((q, b) => (b !== qi ? q : { ...q, correct: oi })) })) });
  }
  function skipUnresolved() {
    setResult((r) => r && { ...r, sections: r.sections.map((s) => ({ ...s, questions: s.questions.filter((q) => q.correct !== null) })).filter((s) => s.questions.length) });
  }

  return (
    <div className="fixed inset-0 z-30 flex items-start justify-center overflow-y-auto bg-n900/50 p-4 sm:p-8" role="dialog" aria-modal="true" aria-label="Import questions from a document">
      <div className="card w-full max-w-3xl p-5 sm:p-7">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2"><FileText size={22} weight="duotone" className="text-primary" />Import questions from a document</h2>
            <p className="mt-1 text-sm">Upload a Word file (.docx) or a text file, or paste the text. The system finds the questions, options and correct answers for you to check.</p>
          </div>
          <button className="btn-ghost px-2 py-2" onClick={onClose} aria-label="Close"><X size={18} weight="bold" /></button>
        </div>

        {!result && (
          <>
            <label className="btn-secondary mt-5 cursor-pointer gap-2">
              <UploadSimple size={16} weight="bold" />{busy ? "Reading" : "Upload .docx, .txt or .md"}
              <input type="file" accept=".docx,.txt,.md,.csv,.doc,.pdf" className="sr-only" onChange={onFile} disabled={busy} />
            </label>
            <p className="eyebrow mt-4">Or paste the text</p>
            <textarea className="input mt-2 font-mono text-[13px]" rows={10} value={text} onChange={(e) => setText(e.target.value)} placeholder={"1. What is 2 + 2?\nA. 3\nB. 4\nC. 5\nD. 6\nAnswer: B"} />
            {error && <p role="alert" className="mt-3 flex items-start gap-2 rounded-xl bg-tint-rose px-3.5 py-2.5 text-sm text-danger"><Warning size={18} weight="fill" className="mt-0.5 shrink-0" />{error}</p>}
            <button className="btn-primary mt-4" disabled={!text.trim() || busy} onClick={() => read()}>Read questions</button>

            <details className="mt-5 rounded-xl bg-n100 p-4 text-sm">
              <summary className="cursor-pointer font-medium text-n900">How should the document be written?</summary>
              <ul className="mt-3 list-disc space-y-1.5 pl-5">
                <li>Number each question: <code className="font-mono">1.</code> <code className="font-mono">2)</code> <code className="font-mono">Q3.</code></li>
                <li>Label options <code className="font-mono">A.</code> <code className="font-mono">B.</code> <code className="font-mono">C.</code> <code className="font-mono">D.</code>, one per line (or all on one line).</li>
                <li>Mark the right answer in any one of these ways: a line <code className="font-mono">Answer: B</code>, a star or tick after the option, <b>bold</b> the option in Word, or an <code className="font-mono">Answers</code> list at the end (<code className="font-mono">1. B</code>, <code className="font-mono">2. D</code>).</li>
                <li>Start a new section with a line like <code className="font-mono">Section 2: English</code>.</li>
                <li>Add marks with <code className="font-mono">[2 marks]</code> at the end of a question (otherwise 1).</li>
                <li>You can fix anything the system could not read on the next screen, before it is added.</li>
              </ul>
            </details>
          </>
        )}

        {result && (
          <>
            <div className="mt-5 flex flex-wrap items-center gap-2 text-sm">
              <span className="chip bg-tint-teal text-teal">{total} question{total === 1 ? "" : "s"} found</span>
              <span className="chip bg-tint-blue text-primary">{result.sections.length} section{result.sections.length === 1 ? "" : "s"}</span>
              {unresolved > 0 && <span className="chip bg-tint-amber text-amber-700">{unresolved} need a correct answer</span>}
              <button className="ml-auto text-primary hover:underline" onClick={() => setResult(null)}>Back</button>
            </div>
            {result.warnings.filter((w) => !/no detected correct/.test(w)).length > 0 && (
              <ul className="mt-3 space-y-1 rounded-xl bg-tint-amber p-3 text-[13px]">
                {result.warnings.filter((w) => !/no detected correct/.test(w)).map((w, i) => <li key={i} className="flex gap-2"><Warning size={16} weight="fill" className="mt-0.5 shrink-0 text-amber-600" />{w}</li>)}
              </ul>
            )}

            <div className="mt-4 max-h-[50vh] space-y-5 overflow-y-auto pr-1">
              {result.sections.map((s, si) => (
                <div key={si}>
                  <p className="eyebrow">Section {si + 1}</p>
                  <h3 className="text-lg">{s.title}</h3>
                  <ol className="mt-2 space-y-3">
                    {s.questions.map((q, qi) => (
                      <li key={qi} className={`rounded-xl border p-3 ${q.correct === null ? "border-amber-300 bg-tint-amber" : "border-n300/60 bg-n50"}`}>
                        <p className="whitespace-pre-wrap font-medium text-n900">{qi + 1}. {q.text}{q.marks > 1 ? <span className="ml-2 text-[12px] font-normal">({q.marks} marks)</span> : null}</p>
                        <ul className="mt-2 space-y-1.5">
                          {q.options.map((o, oi) => {
                            const ok = q.correct === oi;
                            return (
                              <li key={oi} className={`flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-sm ${ok ? "border-teal bg-tint-teal" : "border-n300 bg-white"}`}>
                                <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-xs font-bold ${ok ? "bg-teal text-white" : "bg-n100 text-n700"}`}>{LETTERS[oi]}</span>
                                <span className="flex-1 text-n900">{o}</span>
                                {ok ? <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-teal"><CheckCircle size={14} weight="fill" />Correct</span>
                                  : <button className="text-[12px] font-semibold text-n700 hover:text-teal" onClick={() => setCorrect(si, qi, oi)}>Mark correct</button>}
                              </li>
                            );
                          })}
                        </ul>
                      </li>
                    ))}
                  </ol>
                </div>
              ))}
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-end gap-2">
              {unresolved > 0 && <button className="btn-secondary" onClick={skipUnresolved}>Skip the {unresolved} without an answer</button>}
              <button className="btn-secondary" onClick={onClose}>Cancel</button>
              <button className="btn-primary" disabled={unresolved > 0 || total === 0} onClick={() => onImport(result.sections)}>Add {total} question{total === 1 ? "" : "s"} to exam</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
