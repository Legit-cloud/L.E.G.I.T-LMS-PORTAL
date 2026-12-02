"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { AttemptResult, Quiz, Section, StudentQuestion } from "@/lib/types";
import Header from "./Header";
import CountdownTimer from "./CountdownTimer";
import { clearDeadline, clearDraft, getDeadline, loadDraft, saveDraft, saveResult } from "./storage";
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
  const [sections, setSections] = useState<Section[]>([]);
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
    clearDeadline(quizId, identity.current.reg);
    saveResult(quizId, result);
    router.push(`/quiz/${quizId}/result`);
  }, [quizId, router]);

  async function start(e: React.FormEvent) {
    e.preventDefault();
    setGateError("");
    setPhase("starting");
    const regNorm = reg.trim().toUpperCase();
    try {
      const { data: student, error: vErr } = await supabase.rpc("verify_student", { p_reg_number: regNorm });
      if (vErr) throw vErr;
      if (!student) {
        setGateError("This registration number is not on the approved list. Check it and try again.");
        return setPhase("gate");
      }
      // Already submitted? Show the previous scorecard, no re-entry.
      const { data: prior, error: pErr } = await supabase.rpc("get_attempt_result", { p_quiz_id: quizId, p_reg_number: regNorm });
      if (pErr) throw pErr;
      if (prior) {
        identity.current = { name: name.trim(), reg: regNorm };
        return finish(prior as AttemptResult);
      }
      // One fetch: sections + questions (no answers) in parallel.
      const [{ data: secs, error: sErr }, { data: qs, error: qErr }] = await Promise.all([
        supabase.from("sections").select("*").eq("quiz_id", quizId).order("order_index"),
        supabase.from("student_questions").select("*").eq("quiz_id", quizId).order("order_index"),
      ]);
      if (sErr || qErr) throw sErr || qErr;
      if (!secs?.length) {
        setGateError("This exam has no questions yet.");
        return setPhase("gate");
      }
      identity.current = { name: name.trim(), reg: regNorm };
      const draft = loadDraft(quizId);
      setAnswers(draft && draft.reg === regNorm ? draft.answers : {});
      setSections(secs as Section[]);
      setQuestions(qs as StudentQuestion[]);
      setDeadline(getDeadline(quizId, regNorm, quiz!.time_limit_minutes));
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
            <input id="reg" className="input font-mono uppercase" required placeholder="LEGIT-S3-148" value={reg} onChange={(e) => setReg(e.target.value)} autoCapitalize="characters" autoComplete="off" />
          </div>
          {gateError && <p role="alert" className="mt-4 flex items-start gap-2 rounded-xl bg-tint-rose px-3.5 py-2.5 text-sm text-danger"><Warning size={18} weight="fill" className="mt-0.5 shrink-0" />{gateError}</p>}
          <button className="btn-primary mt-6 w-full py-3" disabled={phase === "starting"}>{phase === "starting" ? "Checking" : "Start Exam"}</button>
        </form>
      </Shell>
    );
  }

  // running / submitting
  const sec = sections[step];
  const secQs = questions.filter((q) => q.section_id === sec.id);
  const isLast = step === sections.length - 1;
  const answered = questions.filter((q) => answers[q.id] !== undefined).length;
  const unanswered = questions.length - answered;
  const busy = phase === "submitting";

  function confirmSubmit() {
    const msg = unanswered > 0 ? `You have ${unanswered} unanswered question${unanswered === 1 ? "" : "s"}. Submit anyway?` : "Submit your exam now? You cannot change your answers afterwards.";
    if (confirm(msg)) submit();
  }

  return (
    <div className="page-wash min-h-screen">
      <Header progress={(step / sections.length) * 100} right={<CountdownTimer deadline={deadline} onExpire={submit} />} />
      <main className="mx-auto max-w-4xl px-4 py-6">
        <div className="card p-4 sm:p-5">
          <div className="flex items-center justify-between gap-3">
            <p className="eyebrow">Section {step + 1} of {sections.length}</p>
            <p className="text-[13px]">{answered} of {questions.length} answered</p>
          </div>
          <div className="mt-3 flex gap-1.5" aria-hidden="true">
            {sections.map((s, i) => <span key={s.id} className={`h-1.5 flex-1 rounded-full ${i < step ? "bg-primary" : i === step ? "bg-primary/50" : "bg-n300/70"}`} />)}
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-2" aria-label="Sections">
            {sections.map((s, i) => {
              const qs = questions.filter((q) => q.section_id === s.id);
              const done = qs.length > 0 && qs.every((q) => answers[q.id] !== undefined);
              return (
                <button
                  key={s.id}
                  onClick={() => { setStep(i); window.scrollTo({ top: 0 }); }}
                  aria-current={i === step ? "step" : undefined}
                  aria-label={`Go to section ${i + 1}${done ? " (complete)" : ""}`}
                  className={`h-10 min-w-10 rounded-full text-sm font-semibold transition ${
                    i === step ? "bg-primary text-white shadow-lift" : done ? "bg-tint-teal text-teal ring-1 ring-teal/40" : "bg-n100 text-n700 hover:bg-n300/60"
                  }`}
                >
                  {done && i !== step ? <Check size={16} weight="bold" className="mx-auto" /> : i + 1}
                </button>
              );
            })}
          </div>
        </div>

        <h2 className="mb-3 mt-7 text-2xl">{sec.title}</h2>

        <ol className="space-y-5">
          {secQs.map((q, qi) => (
            <li key={q.id} className="section-card p-5 sm:p-7">
              <p className="eyebrow">Question {String(qi + 1).padStart(2, "0")}</p>
              <p className="mt-2 whitespace-pre-wrap text-lg font-semibold leading-snug text-n900">{q.text}</p>
              {q.image_url && (
                <div className="mt-4 rounded-xl border border-n300/60 bg-n50 p-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={q.image_url} alt="Question diagram" className="mx-auto max-h-60 object-contain" />
                </div>
              )}
              <p className="eyebrow mt-6">Select only one</p>
              <div role="radiogroup" className="mt-3 space-y-2.5">
                {q.options.map((opt, oi) => {
                  const selected = answers[q.id] === oi;
                  return (
                    <label
                      key={oi}
                      className={`flex cursor-pointer items-center gap-3.5 rounded-xl border px-4 py-3.5 transition ${
                        selected ? "border-primary bg-primary text-white shadow-lift" : "border-n300 bg-white hover:border-primary/50 hover:bg-tint-blue"
                      }`}
                    >
                      <input type="radio" name={q.id} className="sr-only" checked={selected} onChange={() => choose(q.id, oi)} />
                      <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-sm font-bold ${selected ? "bg-white/20 text-white" : "bg-n100 text-n700"}`}>{"ABCDEF"[oi]}</span>
                      <span className={`flex-1 ${selected ? "font-medium" : "text-n900"}`}>{opt}</span>
                      {selected && <CheckCircle size={22} weight="fill" />}
                    </label>
                  );
                })}
              </div>
            </li>
          ))}
          {secQs.length === 0 && <li className="card p-6">This section has no questions.</li>}
        </ol>

        {submitError && <p role="alert" className="mt-5 rounded-xl bg-tint-rose px-4 py-3 text-sm text-danger">{submitError}</p>}

        <div className="sticky bottom-0 -mx-4 mt-6 border-t border-n300/60 bg-white/90 px-4 py-3 backdrop-blur">
          <div className="mx-auto flex max-w-4xl items-center justify-between gap-3">
            <button className="btn-secondary gap-2" disabled={step === 0 || busy} onClick={() => { setStep(step - 1); window.scrollTo({ top: 0 }); }}><ArrowLeft size={16} weight="bold" /> Previous Section</button>
            <p className="hidden text-[13px] sm:block">Answers are saved on this device as you go.</p>
            {isLast ? (
              <button className="btn-primary gap-2" disabled={busy} onClick={confirmSubmit}>{busy ? "Submitting" : <>Submit Exam <Check size={16} weight="bold" /></>}</button>
            ) : (
              <button className="btn-primary gap-2" disabled={busy} onClick={() => { setStep(step + 1); window.scrollTo({ top: 0 }); }}>Next Section <ArrowRight size={16} weight="bold" /></button>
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
