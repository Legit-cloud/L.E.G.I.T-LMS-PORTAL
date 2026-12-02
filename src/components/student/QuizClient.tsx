"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { AttemptResult, Quiz, Section, StudentQuestion } from "@/lib/types";
import Header from "./Header";
import CountdownTimer from "./CountdownTimer";
import { clearDeadline, clearDraft, getDeadline, loadDraft, saveDraft, saveResult } from "./storage";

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
        <div className="card p-6">
          <h2>Exam unavailable</h2>
          <p className="mt-2">This exam link is not active. Check with your instructor that the exam has started.</p>
        </div>
      </Shell>
    );

  if (phase === "gate" || phase === "starting") {
    return (
      <Shell>
        <form onSubmit={start} className="card p-6">
          <p className="font-mono text-[13px] uppercase tracking-wide">Exam</p>
          <h1 className="mt-1">{quiz!.title}</h1>
          {quiz!.description && <p className="mt-2">{quiz!.description}</p>}
          <p className="mt-3 text-sm">Time allowed: <b className="text-n900">{quiz!.time_limit_minutes} minutes</b>. You can submit once only.</p>
          <div className="mt-5">
            <label className="label" htmlFor="name">Full Name</label>
            <input id="name" className="input" required value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
          </div>
          <div className="mt-4">
            <label className="label" htmlFor="reg">Registration Number</label>
            <input id="reg" className="input font-mono uppercase" required placeholder="LEGIT-S3-148" value={reg} onChange={(e) => setReg(e.target.value)} autoCapitalize="characters" autoComplete="off" />
          </div>
          {gateError && <p role="alert" className="mt-3 rounded-md bg-red-50 px-3 py-2 text-sm text-danger">{gateError}</p>}
          <button className="btn-primary mt-5 w-full" disabled={phase === "starting"}>{phase === "starting" ? "Checking" : "Start Exam"}</button>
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
    <div className="min-h-screen">
      <Header progress={(step / sections.length) * 100} right={<CountdownTimer deadline={deadline} onExpire={submit} />} />
      <main className="mx-auto max-w-3xl px-4 py-6">
        <div className="flex flex-wrap items-center gap-2" aria-label="Sections">
          {sections.map((s, i) => {
            const qs = questions.filter((q) => q.section_id === s.id);
            const done = qs.length > 0 && qs.every((q) => answers[q.id] !== undefined);
            return (
              <button
                key={s.id}
                onClick={() => setStep(i)}
                aria-current={i === step ? "step" : undefined}
                aria-label={`Go to section ${i + 1}`}
                className={`h-9 min-w-9 rounded-full border px-3 text-sm font-medium ${
                  i === step ? "border-primary bg-primary text-white" : done ? "border-teal bg-teal-50 text-teal" : "border-n300 bg-white text-n700 hover:bg-n100"
                }`}
              >
                {i + 1}
              </button>
            );
          })}
        </div>

        <section className="section-card mt-5 p-5">
          <p className="font-mono text-[13px] uppercase tracking-wide">Section {step + 1} of {sections.length}</p>
          <h2 className="mt-1">{sec.title}</h2>

          <ol className="mt-5 space-y-8">
            {secQs.map((q, qi) => (
              <li key={q.id}>
                <p className="font-mono text-[13px] uppercase text-n700">Question {String(qi + 1).padStart(2, "0")}</p>
                <p className="mt-1 whitespace-pre-wrap text-n900">{q.text}</p>
                {q.image_url && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={q.image_url} alt="Question diagram" className="mt-3 max-h-60 object-contain" />
                )}
                <p className="mt-4 font-mono text-[12px] uppercase tracking-wide text-slate-400">Select only one</p>
                <div role="radiogroup" className="mt-2 space-y-2">
                  {q.options.map((opt, oi) => {
                    const selected = answers[q.id] === oi;
                    return (
                      <label
                        key={oi}
                        className={`flex cursor-pointer items-start gap-3 rounded-md border px-3 py-2.5 ${selected ? "border-primary bg-teal-50" : "border-n300 bg-white hover:bg-n100"}`}
                      >
                        <input type="radio" name={q.id} className="mt-1 h-4 w-4 accent-primary" checked={selected} onChange={() => choose(q.id, oi)} />
                        <span className="text-n900">{opt}</span>
                      </label>
                    );
                  })}
                </div>
              </li>
            ))}
            {secQs.length === 0 && <li>This section has no questions.</li>}
          </ol>
        </section>

        {submitError && <p role="alert" className="mt-4 rounded-md bg-red-50 px-3 py-2 text-sm text-danger">{submitError}</p>}

        <div className="mt-6 flex items-center justify-between gap-3">
          <button className="btn-secondary" disabled={step === 0 || busy} onClick={() => { setStep(step - 1); window.scrollTo({ top: 0 }); }}>‹ Previous Section</button>
          {isLast ? (
            <button className="btn-primary" disabled={busy} onClick={confirmSubmit}>{busy ? "Submitting" : "Submit Exam"}</button>
          ) : (
            <button className="btn-primary" disabled={busy} onClick={() => { setStep(step + 1); window.scrollTo({ top: 0 }); }}>Next Section ›</button>
          )}
        </div>
        <p className="mt-4 text-center text-[13px]">{answered} of {questions.length} questions answered. Answers are saved on this device as you go.</p>
      </main>
    </div>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen">
      <Header />
      <main className="mx-auto max-w-md px-4 py-10">{children}</main>
    </div>
  );
}
