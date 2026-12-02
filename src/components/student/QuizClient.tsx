"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { getActiveQuiz, rpc } from "@/lib/sb";
import type { AttemptResult, Quiz, StudentPaper, StudentQuestion } from "@/lib/types";
import Header from "./Header";
import CountdownTimer from "./CountdownTimer";
import { clearDraft, loadDraft, saveDraft, saveResult } from "./storage";
import { ArrowLeft, ArrowRight, Check, CheckCircle, Warning, Lock, Timer, ShieldWarning, Prohibit, SquaresFour } from "@phosphor-icons/react/dist/ssr";
import { KIND_LABEL, useExamGuard, type ViolationKind } from "./useExamGuard";
import WarningBar from "./WarningBar";
import SiteFooter from "@/components/SiteFooter";
import QuestionImage from "@/components/QuestionImage";
import QuestionMenu from "./QuestionMenu";
import { parseImg } from "@/lib/images";

type Phase = "loading" | "unavailable" | "gate" | "starting" | "running" | "submitting";
type QuizMeta = Pick<Quiz, "id" | "title" | "description" | "time_limit_minutes" | "max_violations" | "require_fullscreen">;
type Submit = "manual" | "time" | "violations";

/** Faint repeating registration number behind the exam, as one SVG background instead of hundreds of elements. */
const watermark = (reg: string) => {
  const safe = reg.replace(/[^A-Z0-9-]/gi, "");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="130"><text x="20" y="75" font-family="sans-serif" font-size="13" font-weight="600" letter-spacing="2" fill="rgba(15,23,42,0.05)" transform="rotate(-14 120 65)">${safe}</text></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
};

export default function QuizClient({ quizId }: { quizId: string }) {
  const router = useRouter();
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
  const [violations, setViolations] = useState(0);
  const [maxViolations, setMaxViolations] = useState(5);
  const [needFs, setNeedFs] = useState(false);
  const [isFs, setIsFs] = useState(false);
  const [agree, setAgree] = useState(false);
  const [alertKind, setAlertKind] = useState<string | null>(null);
  const [toast, setToast] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [autoSubmit, setAutoSubmit] = useState(false);
  const violationsRef = useRef(0);
  const toastTimer = useRef<ReturnType<typeof setTimeout>>();
  const identity = useRef({ name: "", reg: "" });
  const answersRef = useRef(answers);
  answersRef.current = answers;
  const submitting = useRef(false);

  useEffect(() => {
    (async () => {
      const data = await getActiveQuiz<QuizMeta>(quizId);
      if (!data) return setPhase("unavailable");
      setQuiz(data);
      const d = loadDraft(quizId);
      if (d) setReg(d.reg);
      setPhase("gate");
    })().catch(() => setPhase("unavailable"));
  }, [quizId]);

  const finish = useCallback((result: AttemptResult) => {
    clearDraft(quizId);
    saveResult(quizId, result);
    router.push(`/quiz/${quizId}/result`);
  }, [quizId, router]);

  async function start(e: React.FormEvent) {
    e.preventDefault();
    setGateError("");
    setPhase("starting");
    // Fullscreen must be requested straight from the click, before any waiting.
    const wantFs = !!quiz?.require_fullscreen && !!document.fullscreenEnabled;
    if (wantFs) document.documentElement.requestFullscreen?.().catch(() => {});
    const leaveFs = () => { if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {}); };
    const regNorm = reg.trim().toUpperCase();
    try {
      // One call: checks the roster, blocks repeat attempts, and returns THIS student's own paper
      // (random draw from the question pool, shuffled order, shuffled options). No answers included.
      const { data, error } = await rpc("start_exam", { p_quiz_id: quizId, p_reg_number: regNorm });
      if (error) {
        if (/not on the approved roster/i.test(error.message)) {
          setGateError("This registration number is not on the approved list. Check it and try again.");
          leaveFs();
          return setPhase("gate");
        }
        if (/not active|no questions/i.test(error.message)) {
          setGateError(error.message.replace(/^.*?:\s*/, ""));
          leaveFs();
          return setPhase("gate");
        }
        throw error;
      }
      identity.current = { name: name.trim(), reg: regNorm };
      const paper = data as StudentPaper;
      if (paper.already_submitted) {
        leaveFs();
        // Already submitted: show the previous scorecard, no re-entry.
        const { data: prior, error: pErr } = await rpc("get_attempt_result", { p_quiz_id: quizId, p_reg_number: regNorm });
        if (pErr) throw pErr;
        return finish(prior as AttemptResult);
      }
      const draft = loadDraft(quizId);
      setAnswers(draft && draft.reg === regNorm ? draft.answers : {});
      setSections(paper.sections.map((sc) => ({ id: sc.id, title: sc.title })));
      const allQuestions = paper.sections.flatMap((sc) => sc.questions);
      setQuestions(allQuestions);
      // Fetch every question image in the background now, so moving between questions never waits on the network.
      allQuestions.forEach((q) => { const im = parseImg(q.image_url); if (im) new Image().src = im.src; });
      // The clock comes from the server, so clearing browser storage cannot reset it.
      setDeadline(Date.now() + paper.seconds_left * 1000);
      setStep(0);
      violationsRef.current = paper.violations ?? 0;
      setViolations(paper.violations ?? 0);
      setMaxViolations(paper.max_violations ?? 0);
      setNeedFs(wantFs && paper.require_fullscreen);
      // Came back after already using up every warning: submit straight away.
      if (paper.max_violations > 0 && paper.violations >= paper.max_violations) setAutoSubmit(true);
      setPhase("running");
    } catch (err) {
      console.error("start failed", err);
      setGateError("Could not start the exam. Check your connection and try again.");
      leaveFs();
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

  const submit = useCallback(async (reason: Submit = "manual") => {
    if (submitting.current) return;
    submitting.current = true;
    setSubmitError("");
    setPhase("submitting");
    try {
      const { data, error } = await rpc("submit_quiz_attempt", {
        p_quiz_id: quizId,
        p_student_name: identity.current.name,
        p_reg_number: identity.current.reg,
        p_answers: answersRef.current,
        p_reason: reason,
      });
      if (error) {
        // Duplicate (e.g. retry after a lost response): show the stored scorecard instead.
        if (/already submitted/i.test(error.message)) {
          const { data: prior } = await rpc("get_attempt_result", { p_quiz_id: quizId, p_reg_number: identity.current.reg });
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
  }, [finish, quizId]);

  // ---- exam integrity
  const showToast = useCallback((t: string) => {
    setToast(t);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 2500);
  }, []);

  const onViolation = useCallback(async (kind: ViolationKind) => {
    if (submitting.current) return;
    violationsRef.current += 1; // count immediately; the server confirms below
    setViolations(violationsRef.current);
    setAlertKind(kind);
    const limitReached = (n: number, max: number) => max > 0 && n >= max;
    if (limitReached(violationsRef.current, maxViolations)) setAutoSubmit(true);
    try {
      const { data } = await rpc("report_violation", { p_quiz_id: quizId, p_reg_number: identity.current.reg, p_kind: kind });
      const r = data as { count: number; max: number; locked: boolean } | null;
      if (r && !r.hasOwnProperty("submitted")) {
        violationsRef.current = r.count;
        setViolations(r.count);
        if (r.locked) setAutoSubmit(true);
      }
    } catch (err) { console.error("could not report violation", err); }
  }, [maxViolations, quizId]);

  useExamGuard({ enabled: phase === "running", requireFullscreen: needFs, onViolation, onNotice: showToast });

  useEffect(() => {
    if (autoSubmit && phase === "running") submit("violations");
  }, [autoSubmit, phase, submit]);

  useEffect(() => {
    const onFs = () => setIsFs(!!document.fullscreenElement);
    onFs();
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  // Refreshing or closing mid-exam asks for confirmation (answers are kept, but the clock keeps running).
  useEffect(() => {
    if (phase !== "running") return;
    const h = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ""; };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [phase]);

  function returnToExam() {
    if (needFs && document.fullscreenEnabled && !document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
    setAlertKind(null);
  }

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
          <div className="mt-5 rounded-xl bg-tint-amber p-4 text-sm">
            <p className="flex items-center gap-2 font-semibold text-n900"><Prohibit size={18} weight="bold" />Exam rules</p>
            <ul className="mt-2 list-disc space-y-1 pl-5">
              <li>Copying, pasting, right-click, printing and developer tools are disabled.</li>
              <li>Do not leave this page, switch tabs or apps{quiz!.require_fullscreen ? ", or exit fullscreen" : ""}.</li>
              {quiz!.max_violations > 0
                ? <li>You get <b className="text-n900">{quiz!.max_violations} warnings</b>. After that your exam is submitted automatically.</li>
                : <li>Every attempt is recorded for your instructor.</li>}
            </ul>
            <label className="mt-3 flex cursor-pointer items-start gap-2.5 font-medium text-n900">
              <input type="checkbox" required className="mt-0.5 h-4 w-4 accent-primary" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
              I have read and agree to follow these rules.
            </label>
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
  const isLast = step === flat.length - 1;
  const answered = flat.filter((q) => answers[q.id] !== undefined).length;
  const unanswered = flat.length - answered;
  const busy = phase === "submitting";
  const go = (i: number) => { setStep(Math.max(0, Math.min(flat.length - 1, i))); window.scrollTo({ top: 0 }); };
  const selected = answers[cur.id];

  const confirmSubmit = () => setConfirming(true);

  return (
    <div className="exam-guard page-wash min-h-screen select-none">
      <div className="pointer-events-none fixed inset-0 z-0" aria-hidden="true" style={{ backgroundImage: watermark(identity.current.reg) }} />
      <Header linkLogo={false} progress={(step / flat.length) * 100} right={<CountdownTimer deadline={deadline} onExpire={() => submit("time")} />} />
      <main className="mx-auto max-w-4xl px-4 py-6 pb-28">
        <div className="card p-4 sm:p-5">
          <div className="flex items-center justify-between gap-3">
            <p className="eyebrow">Section {sectionIdx + 1} of {sections.length}: {sec.title}</p>
            <button onClick={() => setMenuOpen(true)} className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-n100 px-2.5 py-1.5 text-[13px] font-medium text-n900 transition hover:bg-n300/60" aria-label={`${answered} of ${flat.length} answered. Open the question list`}>
              <SquaresFour size={16} weight="bold" />{answered}/{flat.length} answered
            </button>
          </div>
          {maxViolations > 0 && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-n50 px-3 py-2">
              <span className="text-[12px] font-medium uppercase tracking-[0.12em] text-n700">Warnings</span>
              <WarningBar count={violations} max={maxViolations} />
            </div>
          )}
          <div className="mt-3 flex gap-1.5" aria-hidden="true">
            {sections.map((sc, i) => (
              <button key={sc.id} tabIndex={-1} onClick={() => { const f = flat.find((q) => q.section_id === sc.id); if (f) go(flat.indexOf(f)); }}
                className={`h-1.5 flex-1 rounded-full ${i < sectionIdx ? "bg-primary" : i === sectionIdx ? "bg-primary/50" : "bg-n300/70"}`} />
            ))}
          </div>
        </div>

        <div key={cur.id} className="section-card mt-5 p-5 sm:p-8">
          <p className="eyebrow">Question {step + 1} of {flat.length}<span className="ml-2 normal-case tracking-normal text-slate-400">({sec.title}, {posInSection + 1} of {secQs.length})</span></p>
          <p className="mt-2 whitespace-pre-wrap text-xl font-semibold leading-snug text-n900">{cur.text}</p>
          {cur.image_url && (
            <div className="mt-4 rounded-xl border border-n300/60 bg-n50 p-3">
              <QuestionImage url={cur.image_url} />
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

        <div className="fixed inset-x-0 bottom-0 z-10 border-t border-n300/60 bg-white px-4 py-3">
          <div className="mx-auto flex max-w-4xl items-center justify-between gap-3">
            <button className="btn-secondary gap-2 px-3 sm:px-5" disabled={step === 0 || busy} onClick={() => go(step - 1)} aria-label="Previous question"><ArrowLeft size={16} weight="bold" /><span className="hidden sm:inline">Previous</span></button>
            <button className="btn-secondary gap-2 px-3 sm:px-5" onClick={() => setMenuOpen(true)} aria-label="Open the question list"><SquaresFour size={18} weight="bold" />Questions <span className="tabular-nums text-slate-500">{step + 1}/{flat.length}</span></button>
            {isLast ? (
              <button className="btn-primary gap-2" disabled={busy} onClick={confirmSubmit}>{busy ? "Submitting" : <>Submit Exam <Check size={16} weight="bold" /></>}</button>
            ) : (
              <button className="btn-primary gap-2" disabled={busy} onClick={() => go(step + 1)}>Next <ArrowRight size={16} weight="bold" /></button>
            )}
          </div>
        </div>
      </main>

      {toast && <div role="status" className="fixed left-1/2 top-20 z-40 -translate-x-1/2 rounded-xl bg-n900 px-4 py-2.5 text-sm font-medium text-white shadow-lift">{toast}</div>}

      {/* Fullscreen is required but the student is not in it (denied, or never granted) */}
      {needFs && !isFs && !alertKind && !busy && !confirming && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-n900/80 p-5" role="alertdialog" aria-modal="true">
          <div className="card w-full max-w-md p-7 text-center">
            <h2>Fullscreen required</h2>
            <p className="mt-2 text-sm">This exam must be taken in fullscreen. Your timer is still running.</p>
            <button className="btn-primary mt-5 w-full py-3" onClick={returnToExam}>Return to fullscreen</button>
          </div>
        </div>
      )}

      {alertKind && !busy && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-n900/80 p-5" role="alertdialog" aria-modal="true" aria-labelledby="warn-title">
          <div className="card w-full max-w-md p-7">
            <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-tint-rose text-danger"><ShieldWarning size={28} weight="fill" /></span>
            <h2 id="warn-title" className="mt-4">{maxViolations > 0 ? `Warning ${Math.min(violations, maxViolations)} of ${maxViolations}` : "Warning"}</h2>
            <p className="mt-2 text-n900">You {KIND_LABEL[alertKind] ?? KIND_LABEL.other}.</p>
            <p className="mt-1 text-sm">
              {maxViolations > 0
                ? `Stay on this page. After ${maxViolations} warnings your exam is submitted automatically with the answers you have so far. This is recorded for your instructor.`
                : "Stay on this page. This is recorded for your instructor."}
            </p>
            {maxViolations > 0 && <div className="mt-4"><WarningBar count={violations} max={maxViolations} /></div>}
            <button className="btn-primary mt-6 w-full py-3" onClick={returnToExam}>Return to exam</button>
          </div>
        </div>
      )}

      {menuOpen && !busy && !alertKind && (
        <QuestionMenu
          sections={sections}
          questions={flat}
          answers={answers}
          current={step}
          onJump={(i) => { setMenuOpen(false); go(i); }}
          onClose={() => setMenuOpen(false)}
          onSubmit={() => { setMenuOpen(false); setConfirming(true); }}
        />
      )}

      {confirming && !busy && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-n900/60 p-5" role="dialog" aria-modal="true">
          <div className="card w-full max-w-md p-7">
            <h2>Submit your exam?</h2>
            <p className="mt-2 text-sm">
              {unanswered > 0 ? <>You have <b className="text-danger">{unanswered}</b> unanswered question{unanswered === 1 ? "" : "s"}. </> : null}
              You cannot change your answers after submitting.
            </p>
            {unanswered > 0 && (
              <div className="mt-3">
                <p className="text-[12px] font-medium uppercase tracking-[0.1em]">Not answered</p>
                <div className="mt-2 flex max-h-28 flex-wrap gap-1.5 overflow-y-auto">
                  {flat.map((q, i) => answers[q.id] === undefined && (
                    <button key={q.id} onClick={() => { setConfirming(false); go(i); }} className="h-9 min-w-9 rounded-lg border-2 border-n300 bg-white px-2 text-sm font-bold text-n900 hover:border-primary" aria-label={`Go to question ${i + 1}`}>{i + 1}</button>
                  ))}
                </div>
              </div>
            )}
            <div className="mt-6 flex justify-end gap-2">
              <button className="btn-secondary" onClick={() => setConfirming(false)}>Keep working</button>
              <button className="btn-primary" onClick={() => { setConfirming(false); submit("manual"); }}>Submit now</button>
            </div>
          </div>
        </div>
      )}

      {busy && autoSubmit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-n900/80 p-5" role="alert">
          <div className="card w-full max-w-md p-7 text-center">
            <h2>Exam submitted automatically</h2>
            <p className="mt-2 text-sm">You reached the maximum number of warnings. Your answers are being sent.</p>
          </div>
        </div>
      )}
    </div>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="page-wash min-h-screen">
      <Header />
      <main className="mx-auto max-w-lg px-4 py-10">{children}</main>
      <SiteFooter />
    </div>
  );
}
