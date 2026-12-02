"use client";
import { useMemo, useState } from "react";
import type { Attempt } from "@/lib/types";
import { EmptyResults } from "@/components/illustrations";
import { DownloadSimple, Trash, Users, Trophy, ChartLineUp, CaretLeft } from "@phosphor-icons/react/dist/ssr";

type SortKey = "reg_number" | "student_name" | "total_score" | "submitted_at" | "violations";
const REASON: Record<string, string> = { manual: "Student", time: "Time ran out", violations: "Too many warnings" };
const KIND: Record<string, string> = { copy: "copy", paste: "paste", cut: "cut", print: "print/screenshot", devtools_key: "dev-tools key", devtools_open: "dev tools open", tab_hidden: "tab switch", window_blur: "left window", fullscreen_exit: "left fullscreen", other: "other" };

export default function ResultsClient({ initial, sectionTitles, quizId }: { initial: Attempt[]; sectionTitles: string[]; quizId: string }) {
  const [rows, setRows] = useState(initial);
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: "submitted_at", dir: -1 });
  const [toDelete, setToDelete] = useState<Attempt | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // Column set = union of section titles from the quiz and any seen in attempts (handles later edits).
  const cols = useMemo(() => {
    const seen = new Set(sectionTitles);
    rows.forEach((r) => r.section_scores.forEach((s) => seen.add(s.section_title)));
    return Array.from(seen);
  }, [rows, sectionTitles]);

  const sorted = useMemo(() => {
    return [...rows].sort((a, b) => {
      const x = a[sort.key], y = b[sort.key];
      return (x < y ? -1 : x > y ? 1 : 0) * sort.dir;
    });
  }, [rows, sort]);

  const scoreFor = (r: Attempt, title: string) => r.section_scores.find((s) => s.section_title === title);

  async function exportCsv() {
    const Papa = (await import("papaparse")).default;
    const data = sorted.map((r) => {
      const row: Record<string, string | number> = {
        "Reg Number": r.reg_number, "Full Name": r.student_name, "Total Score": r.total_score,
        "Max Score": r.max_score, "Submitted At": new Date(r.submitted_at).toISOString(),
        "Warnings": r.violations, "Submitted By": REASON[r.submit_reason] ?? r.submit_reason,
      };
      cols.forEach((c, i) => { const s = scoreFor(r, c); row[`S${i + 1} ${c}`] = s ? `${s.score}/${s.max_score}` : ""; });
      return row;
    });
    const blob = new Blob([Papa.unparse(data)], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "LEGIT_Innovation_Hub_Results.csv";
    a.click();
    URL.revokeObjectURL(a.href);
  }

  async function confirmDelete() {
    if (!toDelete) return;
    setBusy(true);
    setError("");
    const res = await fetch(`/api/admin/attempt/${toDelete.id}`, { method: "DELETE" });
    setBusy(false);
    if (!res.ok) return setError("Could not delete this attempt.");
    setRows((r) => r.filter((x) => x.id !== toDelete.id));
    setToDelete(null);
  }

  const th = (key: SortKey, label: string) => (
    <th className="px-3 py-2 text-left font-medium">
      <button onClick={() => setSort((s) => ({ key, dir: s.key === key ? (s.dir === 1 ? -1 : 1) : 1 }))} className="hover:text-primary">
        {label}{sort.key === key ? (sort.dir === 1 ? " (asc)" : " (desc)") : ""}
      </button>
    </th>
  );

  return (
    <div className="mt-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm"><a className="text-primary hover:underline" href={`/admin/results/${quizId}`}>Refresh</a></p>
        <button className="btn-primary gap-2" onClick={exportCsv} disabled={!rows.length}><DownloadSimple size={16} weight="bold" />Export CSV</button>
      </div>

      <div className="mt-5 grid grid-cols-3 gap-2 sm:gap-3">
        {[{ l: "Submissions", v: rows.length, I: Users, bg: "bg-tint-blue", fg: "text-primary" },
          { l: "Average score", v: rows.length ? `${Math.round(rows.reduce((a, r) => a + (r.max_score ? r.total_score / r.max_score : 0), 0) / rows.length * 100)}%` : "-", I: ChartLineUp, bg: "bg-tint-amber", fg: "text-amber-600" },
          { l: "Highest score", v: rows.length ? Math.max(...rows.map((r) => r.total_score)) : "-", I: Trophy, bg: "bg-tint-teal", fg: "text-teal" }].map(({ l, v, I, bg, fg }) => (
          <div key={l} className="card flex flex-col items-start gap-2 p-3 sm:flex-row sm:items-center sm:gap-3 sm:p-4"><span className={`flex h-11 w-11 items-center justify-center rounded-xl ${bg} ${fg}`}><I size={24} weight="duotone" /></span><div><div className="text-xl font-bold leading-none text-n900">{v}</div><div className="mt-1 text-[12px]">{l}</div></div></div>
        ))}
      </div>

      <ul className="mt-4 space-y-3 md:hidden">
        {sorted.map((r) => (
          <li key={r.id} className="card p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-semibold text-n900">{r.student_name}</p>
                <p className="font-mono text-[13px]">{r.reg_number}</p>
              </div>
              <span className="chip shrink-0 bg-tint-teal text-base text-teal">{r.total_score}<span className="font-normal text-n700">/{r.max_score}</span></span>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[12px]">
              {r.violations > 0 && (
                <span className={`chip ${r.submit_reason === "violations" ? "bg-tint-rose text-danger" : "bg-tint-amber text-amber-700"}`}>
                  {r.violations} warning{r.violations === 1 ? "" : "s"}{r.submit_reason === "violations" ? ", auto-submitted" : ""}
                </span>
              )}
              {r.submit_reason === "time" && <span className="chip bg-n100 text-n700">Time up</span>}
              <span className="text-slate-500">{new Date(r.submitted_at).toLocaleString()}</span>
            </div>
            {cols.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {cols.map((c, i) => { const s = scoreFor(r, c); return <span key={c} className="rounded-lg bg-n100 px-2 py-1 text-[12px]" title={c}><span className="text-slate-500">S{i + 1}</span> <b className="text-n900">{s ? `${s.score}/${s.max_score}` : "-"}</b></span>; })}
              </div>
            )}
            <button className="mt-3 inline-flex items-center gap-1 text-sm text-danger hover:underline" onClick={() => setToDelete(r)}><Trash size={14} weight="bold" />Delete attempt</button>
          </li>
        ))}
        {!rows.length && <li className="card flex flex-col items-center p-8 text-center"><EmptyResults className="h-32 w-auto" /><p className="mt-2 font-medium text-n900">No submissions yet</p><p className="mt-1 text-sm">Results appear here as students finish.</p></li>}
      </ul>

      <div className="card mt-4 hidden overflow-x-auto md:block">
        <table className="min-w-full text-sm">
          <thead className="bg-n100 text-n900">
            <tr>
              {th("reg_number", "Reg Number")}{th("student_name", "Full Name")}{th("total_score", "Score")}
              <th className="px-3 py-2 text-left font-medium">Max</th>
              {th("violations", "Warnings")}{th("submitted_at", "Submitted At")}
              {cols.map((c, i) => <th key={c} className="whitespace-nowrap px-3 py-2 text-left font-medium" title={c}>S{i + 1}</th>)}
              <th className="px-3 py-2" />
            </tr>
          </thead>
          <tbody>
            {sorted.map((r) => (
              <tr key={r.id} className="border-t border-n300">
                <td className="whitespace-nowrap px-3 py-2 font-mono text-[14px]">{r.reg_number}</td>
                <td className="px-3 py-2">{r.student_name}</td>
                <td className="px-3 py-2"><span className="chip bg-tint-teal text-teal">{r.total_score}</span></td>
                <td className="px-3 py-2">{r.max_score}</td>
                <td className="px-3 py-2">
                  {r.violations > 0 ? (
                    <span className={`chip ${r.submit_reason === "violations" ? "bg-tint-rose text-danger" : "bg-tint-amber text-amber-700"}`}
                      title={(r.violation_log ?? []).map((v) => `${new Date(v.at).toLocaleTimeString()}: ${KIND[v.kind] ?? v.kind}`).join("\n")}>
                      {r.violations}{r.submit_reason === "violations" ? " (auto-submitted)" : ""}
                    </span>
                  ) : <span className="text-slate-400">0</span>}
                </td>
                <td className="whitespace-nowrap px-3 py-2">{new Date(r.submitted_at).toLocaleString()}{r.submit_reason === "time" ? <span className="ml-1 text-[12px] text-slate-500">(time up)</span> : null}</td>
                {cols.map((c) => { const s = scoreFor(r, c); return <td key={c} className="whitespace-nowrap px-3 py-2">{s ? `${s.score}/${s.max_score}` : "-"}</td>; })}
                <td className="px-3 py-2 text-right"><button className="inline-flex items-center gap-1 text-danger hover:underline" onClick={() => setToDelete(r)}><Trash size={14} weight="bold" />Delete</button></td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan={7 + cols.length}><div className="flex flex-col items-center px-3 py-10 text-center"><EmptyResults className="h-36 w-auto" /><p className="mt-2 font-medium text-n900">No submissions yet</p><p className="mt-1 text-sm">Results appear here as students finish.</p></div></td></tr>}
          </tbody>
        </table>
      </div>
      {cols.length > 0 && (
        <p className="mt-3 text-[13px]">{cols.map((c, i) => `S${i + 1} = ${c}`).join("   ")}</p>
      )}

      {toDelete && (
        <div className="fixed inset-0 z-20 flex items-center justify-center bg-n900/50 p-5" role="dialog" aria-modal="true">
          <div className="card w-full max-w-md p-6">
            <h3>Delete this attempt?</h3>
            <p className="mt-2 text-sm">
              {toDelete.student_name} ({toDelete.reg_number}) will be able to sit this exam again. This cannot be undone.
            </p>
            {error && <p className="mt-2 text-sm text-danger">{error}</p>}
            <div className="mt-5 flex justify-end gap-2">
              <button className="btn-secondary" onClick={() => { setToDelete(null); setError(""); }}>Cancel</button>
              <button className="btn-danger" onClick={confirmDelete} disabled={busy}>{busy ? "Deleting" : "Delete attempt"}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
