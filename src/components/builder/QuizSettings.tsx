"use client";
import { useState } from "react";
import type { Quiz } from "@/lib/types";
import { allocate } from "@/lib/allocate";
import { Copy, Link, Check } from "@phosphor-icons/react/dist/ssr";

type Props = { quiz: Quiz; onChange: (q: Quiz) => void; unsaved: boolean; sections: { title: string; pool: number; draw: number | null }[] };

export default function QuizSettings({ quiz, onChange, unsaved, sections }: Props) {
  const [title, setTitle] = useState(quiz.title);
  const [description, setDescription] = useState(quiz.description);
  const [minutes, setMinutes] = useState(quiz.time_limit_minutes);
  const [shuffleQ, setShuffleQ] = useState(quiz.shuffle_questions);
  const [shuffleO, setShuffleO] = useState(quiz.shuffle_options);
  const [maxV, setMaxV] = useState(quiz.max_violations);
  const [limitStr, setLimitStr] = useState(quiz.question_limit ? String(quiz.question_limit) : "");
  const [fullscreen, setFullscreen] = useState(quiz.require_fullscreen);
  const [busy, setBusy] = useState(false);
  const [what, setWhat] = useState<"save" | "toggle" | null>(null);
  const [msg, setMsg] = useState("");
  const [copied, setCopied] = useState(false);

  const limitValue = limitStr.trim() === "" ? null : Math.max(1, Math.floor(Number(limitStr)) || 1);
  const total = sections.reduce((n, s) => n + s.pool, 0);
  const quotas = allocate(limitValue, sections.map((s) => ({ pool: s.pool, draw: s.draw })));
  const perStudent = quotas.reduce((a, b) => a + b, 0);
  const fixedTotal = sections.reduce((n, s, i) => (s.draw != null ? n + quotas[i] : n), 0);
  const limitSummary = total === 0 ? "Add questions first, then set a limit."
    : limitValue !== null && fixedTotal > limitValue ? `Sections with their own fixed number already use ${fixedTotal} questions, which is more than your limit of ${limitValue}. Those fixed numbers win, and the other sections get none. Raise the limit or clear a fixed number.`
    : limitValue === null ? `No limit: every student gets all ${total} questions.`
    : perStudent >= total ? `Your limit (${limitValue}) is not lower than the ${total} questions you have, so every student gets all of them.`
    : `Each student gets ${perStudent} of your ${total} questions: ${sections.map((s, i) => `${s.title || "Untitled"} ${quotas[i]}`).join(", ")}.${sections.some((s) => s.draw != null) ? " Sections with their own count keep it." : ""}${quotas.some((q, i) => q === 0 && sections[i].pool > 0) ? " Some sections get none because the limit is smaller than the number of sections." : ""}`;

  async function patch(body: Record<string, unknown>, kind: "save" | "toggle" = "save") {
    setBusy(true); setWhat(kind);
    setMsg("");
    const res = await fetch(`/api/admin/quiz/${quiz.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    setBusy(false); setWhat(null);
    if (!res.ok) return setMsg(/question_limit/.test(data.error ?? "") ? "Run the database update in supabase/migrations/008_question_limit.sql first, then try again." : data.error ?? "Update failed");
    onChange(data as Quiz);
    setMsg("Saved.");
  }

  const link = typeof window !== "undefined" ? `${window.location.origin}/quiz/${quiz.id}` : `/quiz/${quiz.id}`;

  return (
    <section className="card mt-5 p-5 sm:p-6">
      <h3>Exam settings</h3>
      <div className="mt-4 grid gap-4 sm:grid-cols-[1fr_9rem]">
        <div>
          <label className="label" htmlFor="st">Title</label>
          <input id="st" className="input" value={title} onChange={(e) => setTitle(e.target.value)} />
        </div>
        <div>
          <label className="label" htmlFor="sm">Time limit (minutes)</label>
          <input id="sm" type="number" min={1} className="input" value={minutes} onChange={(e) => setMinutes(Number(e.target.value))} />
        </div>
        <div className="sm:col-span-2">
          <label className="label" htmlFor="sd">Description</label>
          <textarea id="sd" rows={2} className="input" value={description} onChange={(e) => setDescription(e.target.value)} />
        </div>
      </div>
      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-n300 p-3 text-sm">
          <input type="checkbox" className="mt-0.5 h-4 w-4 accent-primary" checked={shuffleQ} onChange={(e) => setShuffleQ(e.target.checked)} />
          <span><span className="block font-medium text-n900">Shuffle question order</span>Every student sees the questions in a different order.</span>
        </label>
        <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-n300 p-3 text-sm">
          <input type="checkbox" className="mt-0.5 h-4 w-4 accent-primary" checked={shuffleO} onChange={(e) => setShuffleO(e.target.checked)} />
          <span><span className="block font-medium text-n900">Shuffle answer options</span>Option A for one student is not option A for the next.</span>
        </label>
      </div>
      <div className="mt-4 rounded-xl border border-n300 p-4">
        <p className="text-sm font-medium text-n900">Question limit</p>
        <p className="mt-1 text-[13px]">Upload as many questions as you like, then choose how many each student actually sees. Every student gets a different random selection.</p>
        <div className="mt-3 grid gap-3 sm:grid-cols-[11rem_1fr] sm:items-start">
          <div>
            <label className="label" htmlFor="ql">Questions per student</label>
            <input id="ql" type="number" min={1} max={2000} placeholder="All" className="input" value={limitStr} onChange={(e) => setLimitStr(e.target.value)} />
          </div>
          <p className="text-[13px] sm:pt-7" aria-live="polite">{limitSummary}</p>
        </div>
      </div>

      <div className="mt-4 rounded-xl border border-n300 p-4">
        <p className="text-sm font-medium text-n900">Anti-cheating</p>
        <p className="mt-1 text-[13px]">Copy, paste, right-click, printing and developer-tool shortcuts are always blocked. Leaving the page counts as a warning.</p>
        <div className="mt-3 grid gap-3 sm:grid-cols-[11rem_1fr] sm:items-center">
          <div>
            <label className="label" htmlFor="mv">Warnings before auto-submit</label>
            <input id="mv" type="number" min={0} max={50} className="input" value={maxV} onChange={(e) => setMaxV(Math.max(0, Number(e.target.value) || 0))} />
          </div>
          <p className="text-[13px]">{maxV > 0 ? `After ${maxV} warnings the student's exam is submitted automatically with the answers so far.` : "0 means no automatic submission. Violations are still recorded for you."}</p>
        </div>
        <label className="mt-3 flex cursor-pointer items-start gap-3 text-sm">
          <input type="checkbox" className="mt-0.5 h-4 w-4 accent-primary" checked={fullscreen} onChange={(e) => setFullscreen(e.target.checked)} />
          <span><span className="block font-medium text-n900">Require fullscreen</span>Leaving fullscreen counts as a warning (not available on iPhones, where it is skipped).</span>
        </label>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button className="btn-secondary" disabled={busy} onClick={() => patch({ title, description, time_limit_minutes: minutes, shuffle_questions: shuffleQ, shuffle_options: shuffleO, max_violations: maxV, require_fullscreen: fullscreen, ...(limitValue !== (quiz.question_limit ?? null) ? { question_limit: limitValue } : {}) })}>{busy && what === "save" ? "Saving..." : "Save settings"}</button>
        <button
          className={quiz.is_active ? "btn-danger" : "btn-primary"}
          disabled={busy || (!quiz.is_active && unsaved)}
          title={!quiz.is_active && unsaved ? "Save your changes before activating" : undefined}
          onClick={() => patch({ is_active: !quiz.is_active }, "toggle")}
        >
          {busy && what === "toggle" ? (quiz.is_active ? "Deactivating..." : "Activating...") : quiz.is_active ? "Deactivate exam" : "Activate exam"}
        </button>
        <span className="text-sm">{msg}</span>
      </div>
      <div className="mt-4 rounded-xl bg-tint-blue p-4 text-sm">
        <div className="flex items-center justify-between gap-3">
          <span className="inline-flex items-center gap-1.5 font-medium text-n900"><Link size={16} weight="bold" />Student link {quiz.is_active ? "" : "(inactive, students cannot open it yet)"}</span>
          <button
            className="text-primary hover:underline"
            onClick={() => { navigator.clipboard?.writeText(link); setCopied(true); setTimeout(() => setCopied(false), 1500); }}
          >
            {copied ? <span className="inline-flex items-center gap-1"><Check size={14} weight="bold" />Copied</span> : <span className="inline-flex items-center gap-1"><Copy size={14} weight="bold" />Copy link</span>}
          </button>
        </div>
        <code className="mt-1 block break-all font-mono text-[13px]">{link}</code>
      </div>
    </section>
  );
}
