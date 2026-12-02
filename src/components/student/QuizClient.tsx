"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { AttemptResult, Quiz, StudentPaper, StudentQuestion } from "@/lib/types";
import Header from "./Header";
import CountdownTimer from "./CountdownTimer";
import { clearDraft, loadDraft, saveDraft, saveResult } from "./storage";
import { ArrowLeft, ArrowRight, Check, CheckCircle, Warning, Lock, Timer } from "@phosphor-icons/react/dist/ssr";

type Phase = "loading" | "unavailable" | "gate" | "starting" | "running" | "submitting";
type QuizMeta = Pick<Quiz, "id" | "title" | "description" | "time_limit_minutes">;

export default function QuizClient({ quizId }: { quizId: string }) {
  const router = useRouter();
  const [supabase] = useState(() => createClient());
  const [phase, setPhase] = useState<Phase>("loading");
  const [quiz, setQuiz] = useState<QuizMeta | null>(null);
  const [name, setName] = useState("");
  const [reg, setReg] = useState("");
  const [gateError, setGateError] = useState("");
  const [sections, setSections] = useState<{ id: string; title: string }[]>([]);
  const [questions, setQuestions] = useState<StudentQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [step, setStep] = useState(0);
  const [deadline, setDeadline] = useState(0);
  const [submitError, setSubmitError] = useState("");
  const identity = useRef({ name: "", reg: "" });
  const answersRef = useRef(answers);
  answersRef.current = answers;
  const submitting = useRef(false);

  useEffect(() => {
    (async () => {
      const { data } = await supabase
        .from("quizzes").select("id,title,description,time_limit_minutes")
        .eq("id", quizId).eq("is_active", true).maybeSingle();
      if (!data) return setPhase("unavailable");
      setQuiz(data as QuizMeta);
      const d = loadDraft(quizId);
      if (d) setReg(d.reg);
      setPhase("gate");
    })().catch(() => setPhase("unavailable"));
  }, [quizId, supabase]);

  const finish = useCallback((result: AttemptResult) => {
    clearDraft(quizId);
    saveResult(quizId, result);
    router.push(`/quiz/${quizId}/result`);
  }, [quizId, router]);

  async function start(e: React.FormEvent) {
    e.preventDefault();
    setGateError("");
    setPhase("starting");
    const regNorm = reg.trim().toUpperCase();
    try {
      // One call: checks the roster, blocks repeat attempts, and returns THIS student's own paper
      // (random draw from the question pool, shuffled order, shuffled options). No answers included.
      const { data, error } = await supabase.rpc("start_exam", { p_quiz_id: quizId, p_reg_number: regNorm });
      if (error) {
        if (/not on the approved roster/i.test(error.message)) {
          setGateError("This registration number is not on the approved list. Check it and try again.");
          return setPhase("gate");
        }
        if (/not active|no questions/i.test(error.message)) {
          setGateError(error.message.replace(/^.*?:\s*/, ""));
          return setPhase("gate");
        }
        throw error;
      }
      identity.current = { name: name.trim(), reg: regNorm };
      const paper = data as StudentPaper;
      if (paper.already_submitted) {
        // Already submitted: show the previous scorecard, no re-entry.
        const { data: prior, error: pErr } = await supabase.rpc("get_attempt_result", { p_quiz_id: quizId, p_reg_number: regNorm });
        if (pErr) throw pErr;
        return finish(prior as AttemptResult);
      }
      const draft = loadDraft(quizId);
      setAnswers(draft && draft.reg === regNorm ? draft.answers : {});
      setSections(paper.sections.map((sc) => ({ id: sc.id, title: sc.title })));
      setQuestions(paper.sections.flatMap((sc) => sc.questions));
      // The clock comes from the server, so clearing browser storage cannot reset it.
      setDeadline(Date.now() + paper.seconds_left * 1000);
      setStep(0);
      setPhase("running");
    } catch (err) {
      console.error("start failed", err);
      setGateError("Could not start the exam. Check your connection and try again.");
      setPhase("gate");
    }
  }

  function choose(qid: string, idx: number) {
    setAnswers((a) => {
      const next = { ...a, [qid]: idx };
      saveDraft(quizId, { reg: identity.current.reg, answers: next });
      return next;
    });
  }

  const submit = useCallback(async () => {
    if (submitting.current) return;
    submitting.current = true;
    setSubmitError("");
    setPhase("submitting");
    try {
      const { data, error } = await supabase.rpc("submit_quiz_attempt", {
        p_quiz_id: quizId,
        p_student_name: identity.current.name,
        p_reg_number: identity.current.reg,
        p_answers: answersRef.current,
      });
      if (error) {
        // Duplicate (e.g. retry after a lost response): show the stored scorecard instead.
        if (/already submitted/i.test(error.message)) {
          const { data: prior } = await supabase.rpc("get_attempt_result", { p_quiz_id: quizId, p_reg_number: identity.current.reg });
          if (prior) return finish(prior as AttemptResult);
        }
        throw error;
      }
      finish(data as AttemptResult);
    } catch (err) {
      console.error("submit failed", err);
      submitting.current = false;
      setSubmitError("Your answers are saved on this device but could not be sent. Check your connection and try again.");
      setPhase("running");
    }
  }, [finish, quizId, supabase]);

  if (phase === "loading") return <Shell><p>Loading</p></Shell>;
  if (phase === "unavailable")
    return (
      <Shell>
        <div className="card p-8">
          <h2>Exam unavailable</h2>
          <p className="mt-2">This exam link is not active. Check with your instructor that the exam has started.</p>
        </div>
      </Shell>
    );

  if (phase === "gate" || phase === "starting") {
    return (
      <Shell>
        <form onSubmit={start} className="card p-6 sm:p-8">
          <span className="chip bg-tint-blue text-primary">Online exam</span>
          <h1 className="mt-3 text-3xl leading-tight">{quiz!.title}</h1>
          {quiz!.description && <p className="mt-2">{quiz!.description}</p>}
          <dl className="mt-5 grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-xl bg-tint-blue p-3"><dt className="eyebrow flex items-center gap-1.5"><Timer size={14} weight="bold" />Time allowed</dt><dd className="mt-1 text-lg font-bold text-n900">{quiz!.time_limit_minutes} min</dd></div>
            <div className="rounded-xl bg-tint-amber p-3"><dt className="eyebrow flex items-center gap-1.5"><Lock size={14} weight="bold" />Attempts</dt><dd className="mt-1 text-lg font-bold text-n900">One only</dd></div>
          </dl>
          <div className="mt-6">
            <label className="label" htmlFor="name">Full Name</label>
            <input id="name" className="input" required value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
          </div>
          <div className="mt-4">
            <label className="label" htmlFor="reg">Registration Number</label>
            <input id="reg" className="input font-mono uppercase" required placeholder="LEGIT-S3-000" value={reg} onChange={(e) => setReg(e.target.value)} autoCapitalize="characters" autoComplete="off" />
            <p className="mt-1.5 text-[12px]">Format: <span className="font-mono">LEGIT</span>, your class (<span className="font-mono">S3</span>), then 3 digits. Example: <span className="font-mono">LEGIT-S3-000</span></p>
          </div>
          {gateError && <p role="alert" className="mt-4 flex items-start gap-2 rounded-xl bg-tint-rose px-3.5 py-2.5 text-sm text-danger"><Warning size={18} weight="fill" className="mt-0.5 shrink-0" />{gateError}</p>}
          <button className="btn-primary mt-6 w-full py-3" disabled={phase === "starting"}>{phase === "starting" ? "Checking" : "Start Exam"}</button>
        </form>
      </Shell>
    );
  }

  // running / submitting: one question at a time, in section order
  const flat = sections.flatMap((sc) => questions.filter((q) => q.section_id === sc.id));
  if (flat.length === 0) return <Shell><div className="card p-8">This exam has no questions yet.</div></Shell>;
  const cur = flat[Math.min(step, flat.length - 1)];
  const sectionIdx = sections.findIndex((sc) => sc.id === cur.section_id);
  const sec = sections[sectionIdx];
  const secQs = flat.filter((q) => q.section_id === sec.id);
  const posInSection = secQs.findIndex((q) => q.id === cur.id);
  const firstOfSection = flat.indexOf(secQs[0]);
  const isLast = step === flat.length - 1;
  const answered = flat.filter((q) => answers[q.id] !== undefined).length;
  const unanswered = flat.length - answered;
  const busy = phase === "submitting";
  const go = (i: number) => { setStep(Math.max(0, Math.min(flat.length - 1, i))); window.scrollTo({ top: 0 }); };
  const selected = answers[cur.id];

  function confirmSubmit() {
    const msg = unanswered > 0 ? `You have ${unanswered} unanswered question${unanswered === 1 ? "" : "s"}. Submit anyway?` : "Submit your exam now? You cannot change your answers afterwards.";
    if (confirm(msg)) submit();
  }

  return (
    <div className="page-wash min-h-screen">
      <Header progress={(step / flat.length) * 100} right={<CountdownTimer deadline={deadline} onExpire={submit} />} />
      <main className="mx-auto max-w-4xl px-4 py-6 pb-28">
        <div className="card p-4 sm:p-5">
          <div className="flex items-center justify-between gap-3">
            <p className="eyebrow">Section {sectionIdx + 1} of {sections.length}: {sec.title}</p>
            <p className="shrink-0 text-[13px]">{answered} of {flat.length} answered</p>
          </div>
          <div className="mt-3 flex gap-1.5" aria-hidden="true">
            {sections.map((sc, i) => (
              <button key={sc.id} tabIndex={-1} onClick={() => { const f = flat.find((q) => q.section_id === sc.id); if (f) go(flat.indexOf(f)); }}
                className={`h-1.5 flex-1 rounded-full ${i < sectionIdx ? "bg-primary" : i === sectionIdx ? "bg-primary/50" : "bg-n300/70"}`} />
            ))}
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-2" aria-label="Questions in this section">
            {secQs.map((q, i) => {
              const done = answers[q.id] !== undefined, active = q.id === cur.id;
              return (
                <button
                  key={q.id}
                  onClick={() => go(firstOfSection + i)}
                  aria-current={active ? "step" : undefined}
                  aria-label={`Go to question ${i + 1}${done ? " (answered)" : ""}`}
                  className={`h-10 min-w-10 rounded-full text-sm font-semibold transition ${
                    active ? "bg-primary text-white shadow-lift" : done ? "bg-tint-teal text-teal ring-1 ring-teal/40" : "bg-n100 text-n700 hover:bg-n300/60"
                  }`}
                >
                  {i + 1}
                </button>
              );
            })}
          </div>
        </div>

        <div key={cur.id} className="section-card mt-5 p-5 sm:p-8">
          <p className="eyebrow">Question {String(posInSection + 1).padStart(2, "0")} of {secQs.length}</p>
          <p className="mt-2 whitespace-pre-wrap text-xl font-semibold leading-snug text-n900">{cur.text}</p>
          {cur.image_url && (
            <div className="mt-4 rounded-xl border border-n300/60 bg-n50 p-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={cur.image_url} alt="Question diagram" className="mx-auto max-h-60 object-contain" />
            </div>
          )}
          <p className="eyebrow mt-6">Select only one</p>
          <div role="radiogroup" className="mt-3 space-y-2.5">
            {cur.options.map((opt, oi) => {
              const isSel = selected === opt.i;
              return (
                <label
                  key={oi}
                  className={`flex cursor-pointer items-center gap-3.5 rounded-xl border px-4 py-3.5 transition ${
                    isSel ? "border-primary bg-primary text-white shadow-lift" : "border-n300 bg-white hover:border-primary/50 hover:bg-tint-blue"
                  }`}
                >
                  <input type="radio" name={cur.id} className="sr-only" checked={isSel} onChange={() => choose(cur.id, opt.i)} />
                  <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-sm font-bold ${isSel ? "bg-white/20 text-white" : "bg-n100 text-n700"}`}>{"ABCDEF"[oi]}</span>
                  <span className={`flex-1 ${isSel ? "font-medium" : "text-n900"}`}>{opt.t}</span>
                  {isSel && <CheckCircle size={22} weight="fill" />}
                </label>
              );
            })}
          </div>
        </div>

        {submitError && <p role="alert" className="mt-5 rounded-xl bg-tint-rose px-4 py-3 text-sm text-danger">{submitError}</p>}

        <div className="fixed inset-x-0 bottom-0 z-10 border-t border-n300/60 bg-white/90 px-4 py-3 backdrop-blur">
          <div className="mx-auto flex max-w-4xl items-center justify-between gap-3">
            <button className="btn-secondary gap-2" disabled={step === 0 || busy} onClick={() => go(step - 1)}><ArrowLeft size={16} weight="bold" /> Previous</button>
            <p className="hidden text-[13px] sm:block">Question {step + 1} of {flat.length}. Answers are saved on this device.</p>
            {isLast ? (
              <button className="btn-primary gap-2" disabled={busy} onClick={confirmSubmit}>{busy ? "Submitting" : <>Submit Exam <Check size={16} weight="bold" /></>}</button>
            ) : (
              <button className="btn-primary gap-2" disabled={busy} onClick={() => go(step + 1)}>Next <ArrowRight size={16} weight="bold" /></button>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="page-wash min-h-screen">
      <Header />
      <main className="mx-auto max-w-lg px-4 py-10">{children}</main>
    </div>
  );
}
