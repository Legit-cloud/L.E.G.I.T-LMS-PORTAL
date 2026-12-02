import Link from "next/link";
import Logo, { LogoFull } from "@/components/Logo";
import { ListChecks, ShieldCheck, Lightning, FileCsv, ArrowRight, Clock, Check } from "@phosphor-icons/react/dist/ssr";

const features = [
  { t: "Multi-section exams", d: "Build papers with 10 or more sections, images and per-question marks.", bg: "bg-tint-blue", Icon: ListChecks, fg: "text-primary" },
  { t: "Answers stay hidden", d: "Correct answers never reach the browser. Grading happens on the server.", bg: "bg-tint-teal", Icon: ShieldCheck, fg: "text-teal" },
  { t: "Instant scorecards", d: "Students see a section-by-section breakdown within seconds of submitting.", bg: "bg-tint-amber", Icon: Lightning, fg: "text-amber-600" },
  { t: "One-click CSV", d: "Export every student and every section score as a single spreadsheet.", bg: "bg-tint-violet", Icon: FileCsv, fg: "text-violet-600" },
];
const steps = [
  { n: "1", t: "Build", d: "Create sections and questions in the exam builder." },
  { n: "2", t: "Share", d: "Activate the exam and send students one link." },
  { n: "3", t: "Sit", d: "Students enter their registration number and sit the timed exam." },
  { n: "4", t: "Review", d: "Scores appear instantly. Export results when the exam closes." },
];

export default function Home() {
  return (
    <div className="page-wash min-h-screen">
      <header className="sticky top-0 z-30 border-b border-n300/50 bg-white/80 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-5">
          <Link href="/" aria-label="L.E.G.I.T Innovation Hub LMS home" className="min-w-0 text-[15px] sm:text-lg"><Logo /></Link>
          <nav className="flex items-center gap-1 sm:gap-2" aria-label="Main">
            <a href="#features" className="hidden rounded-lg px-3 py-2 text-sm font-medium text-n700 hover:bg-n100 hover:text-n900 md:inline-block">Features</a>
            <a href="#how" className="hidden rounded-lg px-3 py-2 text-sm font-medium text-n700 hover:bg-n100 hover:text-n900 md:inline-block">How it works</a>
            <Link href="/admin/login" className="btn-primary px-4 py-2"><span className="sm:hidden">Admin</span><span className="hidden sm:inline">Administrator sign in</span></Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 sm:px-5">
        <section className="grid items-center gap-10 py-14 md:grid-cols-[1.1fr_0.9fr] md:py-20">
          <div>
            <span className="chip bg-white text-primary shadow-card">L.E.G.I.T Innovation Hub LMS Portal</span>
            <h1 className="mt-5 text-4xl font-bold leading-[1.05] sm:text-6xl">
              Set the exam.<br />Share the link.<br /><span className="text-primary">Scores in seconds.</span>
            </h1>
            <p className="mt-5 max-w-md text-base text-n700">
              A computer-based test platform for structured, multi-section exams. Built for the classroom,
              graded on the server, and tamper-proof by design.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/admin/login" className="btn-primary gap-2 px-6 py-3">Open the admin panel <ArrowRight size={18} weight="bold" /></Link>
              <a href="#how" className="btn-secondary px-6 py-3">How it works</a>
            </div>
            <p className="mt-6 text-sm">Students: open the exam link your instructor shared with you.</p>
          </div>

          {/* Product preview built from real UI parts (no images, no icons) */}
          <div className="card p-5 shadow-lift" aria-hidden="true">
            <div className="flex items-center justify-between">
              <span className="eyebrow">Section 2 of 10</span>
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-tint-rose px-3 py-1 text-sm font-bold tabular-nums text-danger"><Clock size={16} weight="bold" />04:59</span>
            </div>
            <div className="mt-3 flex gap-1.5">
              {Array.from({ length: 10 }, (_, i) => <span key={i} className={`h-1.5 flex-1 rounded-full ${i < 2 ? "bg-primary" : "bg-n300"}`} />)}
            </div>
            <p className="eyebrow mt-6">Question 04</p>
            <p className="mt-1 text-lg font-semibold text-n900">What is the derivative of x squared?</p>
            <div className="mt-4 space-y-2.5">
              {["x", "2x", "x squared", "2"].map((o, i) => (
                <div key={o} className={`flex items-center gap-3 rounded-xl px-3.5 py-3 ${i === 1 ? "bg-primary text-white shadow-lift" : "border border-n300 bg-white text-n900"}`}>
                  <span className={`flex h-7 w-7 items-center justify-center rounded-lg text-xs font-bold ${i === 1 ? "bg-white/20" : "bg-n100"}`}>{"ABCD"[i]}</span><span className="flex-1">{o}</span>{i === 1 && <Check size={18} weight="bold" />}
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-n300/60 bg-n300/60 shadow-card md:grid-cols-4">
          {[["10+", "Sections per exam"], ["30", "Concurrent students"], ["3 sec", "To a scorecard"], ["0", "Answers sent to the browser"]].map(([n, l]) => (
            <div key={l} className="bg-white px-5 py-6 text-center">
              <div className="text-3xl font-bold text-n900">{n}</div>
              <div className="mt-1 text-[13px]">{l}</div>
            </div>
          ))}
        </section>

        <section id="features" className="scroll-mt-20 py-16">
          <p className="eyebrow">Features</p>
          <h2 className="mt-1 text-3xl">Everything you need to run an exam</h2>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((f) => (
              <div key={f.t} className={`${f.bg} rounded-2xl border border-white p-6 shadow-card`}>
                <span className={`flex h-11 w-11 items-center justify-center rounded-xl bg-white shadow-card ${f.fg}`}><f.Icon size={24} weight="duotone" /></span>
                <h3 className="mt-4 text-lg">{f.t}</h3>
                <p className="mt-2 text-sm">{f.d}</p>
              </div>
            ))}
          </div>
        </section>

        <section id="how" className="scroll-mt-20 pb-16">
          <p className="eyebrow">How it works</p>
          <h2 className="mt-1 text-3xl">From blank page to results in four steps</h2>
          <ol className="mt-8 grid gap-4 md:grid-cols-4">
            {steps.map((s) => (
              <li key={s.n} className="card p-6">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-sm font-bold text-white">{s.n}</span>
                <h3 className="mt-4 text-lg">{s.t}</h3>
                <p className="mt-1 text-sm">{s.d}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="mb-16 rounded-3xl bg-gradient-to-r from-primary-hover to-primary px-8 py-10 text-white shadow-lift md:flex md:items-center md:justify-between">
          <div>
            <h2 className="text-2xl text-white">Ready to run your next exam?</h2>
            <p className="mt-1 text-blue-100">Sign in as administrator to build and activate an exam.</p>
          </div>
          <Link href="/admin/login" className="btn mt-5 bg-white text-primary hover:bg-blue-50 md:mt-0">Administrator sign in</Link>
        </section>
      </main>

      <footer className="border-t border-n300/60 bg-white">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-5 md:grid-cols-[1.4fr_1fr_1.2fr]">
          <div>
            <LogoFull width={120} />
            <p className="mt-4 max-w-xs text-sm">Set the exam. Share the link. Scores in seconds. A computer-based test platform for structured, multi-section exams.</p>
          </div>
          <div>
            <h3 className="text-sm">Platform</h3>
            <ul className="mt-3 space-y-2 text-sm">
              <li><a className="hover:text-primary" href="#features">Features</a></li>
              <li><a className="hover:text-primary" href="#how">How it works</a></li>
              <li><Link className="hover:text-primary" href="/admin/login">Administrator sign in</Link></li>
            </ul>
          </div>
          <div>
            <h3 className="text-sm">For students</h3>
            <p className="mt-3 text-sm">Open the exam link your instructor shared with you. You will need your full name and your registration number, which looks like <span className="font-mono text-[13px] text-n900">LEGIT-S3-000</span>.</p>
          </div>
        </div>
        <div className="border-t border-n300/60">
          <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-1 px-4 py-4 text-[13px] sm:flex-row sm:px-5">
            <p>&copy; {new Date().getFullYear()} L.E.G.I.T Innovation Hub. All rights reserved.</p>
            <p>L.E.G.I.T Innovation Hub LMS Portal</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
