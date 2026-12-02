import Link from "next/link";
import {
  ArrowRight, CaretDown, Check, ClockCountdown, FileText, ListChecks, ShieldCheck, Shuffle, Student, UsersThree,
} from "@phosphor-icons/react/dist/ssr";
import Logo, { LogoFull } from "@/components/Logo";
import { BuildIllustration, HeroIllustration, ResultsIllustration, SitIllustration } from "@/components/illustrations";

const steps = [
  { n: "01", t: "Build the exam", d: "Create sections, type your questions or import them from a Word document, and mark the right answers.", points: ["Question pools: each student gets their own draw", "Images, marks and 2 to 6 options per question", "Import a .docx and review before it is added"], Art: BuildIllustration },
  { n: "02", t: "Share one link", d: "Activate the exam and send students a single link. They enter their name and registration number and start.", points: ["Only students on your roster can enter", "Every student gets a shuffled paper", "Warnings and auto-submit if rules are broken"], Art: SitIllustration },
  { n: "03", t: "Read the results", d: "Scores are marked on the server the moment a student submits. Open the results page or export a spreadsheet.", points: ["Section-by-section scorecards for students", "Warnings and submit reason for every attempt", "One-click CSV for your records"], Art: ResultsIllustration },
];

const features = [
  { Icon: Shuffle, t: "A different paper for everyone", d: "Questions are drawn from a larger pool and shuffled per student, so neighbours cannot copy.", bg: "bg-tint-blue", fg: "text-primary" },
  { Icon: ShieldCheck, t: "Answers never leave the server", d: "Correct answers are never sent to the browser, so there is nothing to find in developer tools.", bg: "bg-tint-teal", fg: "text-teal" },
  { Icon: ListChecks, t: "Marked instantly", d: "Grading runs on the server and the scorecard appears in seconds, with a review of every question.", bg: "bg-tint-amber", fg: "text-amber-600" },
  { Icon: FileText, t: "Import from Word", d: "Upload a document with questions and answers. The system finds each option and the correct one.", bg: "bg-tint-violet", fg: "text-violet-600" },
  { Icon: Student, t: "A roster you control", d: "Add, edit or bulk-import students. Nobody outside the list can sit the exam, and nobody sits twice.", bg: "bg-tint-rose", fg: "text-rose-600" },
  { Icon: UsersThree, t: "Built for teams", d: "Several admins can work at once, and an activity log shows who changed what.", bg: "bg-tint-blue", fg: "text-primary" },
];

const faqs = [
  { q: "Do students need to install anything?", a: "No. The exam runs in the browser on a phone or laptop. Chrome or Firefox with a stable connection works best." },
  { q: "What if a student's connection drops?", a: "Answers are saved on the device as they click, and the clock is kept on the server. They can reopen the link, enter the same details, and carry on with their saved answers." },
  { q: "Can students cheat?", a: "It is hard to do and easy to spot. Copy and paste, right-click and developer tools are blocked, leaving the page counts as a warning, and every student has a different paper. No website can stop a second phone, so this deters and records rather than guarantees." },
  { q: "Can a student submit twice?", a: "No. Each registration number can submit once. To allow a retake, an administrator deletes that attempt from the results page." },
  { q: "How do I get my results?", a: "Open the exam's results page to see every score and warning, then export a CSV file in one click." },
];

export default function Home() {
  return (
    <div className="page-wash min-h-screen">
      <header className="sticky top-0 z-30 border-b border-n300/50 bg-white/80 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-5">
          <div className="min-w-0 text-[15px] sm:text-lg"><Logo href="/" /></div>
          <nav className="flex items-center gap-1 sm:gap-2" aria-label="Main">
            <a href="#how" className="hidden rounded-lg px-3 py-2 text-sm font-medium text-n700 hover:bg-n100 hover:text-n900 md:inline-block">How it works</a>
            <a href="#features" className="hidden rounded-lg px-3 py-2 text-sm font-medium text-n700 hover:bg-n100 hover:text-n900 md:inline-block">Features</a>
            <a href="#faq" className="hidden rounded-lg px-3 py-2 text-sm font-medium text-n700 hover:bg-n100 hover:text-n900 md:inline-block">FAQ</a>
            <Link href="/admin/login" className="btn-primary px-4 py-2"><span className="sm:hidden">Admin</span><span className="hidden sm:inline">Administrator sign in</span></Link>
          </nav>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="mx-auto grid max-w-6xl items-center gap-8 px-4 pb-10 pt-10 sm:px-5 md:grid-cols-[1.05fr_1fr] md:pb-16 md:pt-16">
          <div>
            <span className="chip bg-white text-primary shadow-card">Computer-based tests for schools</span>
            <h1 className="mt-5 text-4xl font-bold leading-[1.05] sm:text-6xl">
              Set the exam.<br />Share the link.<br /><span className="text-primary">Scores in seconds.</span>
            </h1>
            <p className="mt-5 max-w-md text-base text-n700">Build a multi-section exam, send students one link, and get marked, section-by-section results the moment they submit. Fair, fast and free to run.</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/admin/login" className="btn-primary gap-2 px-6 py-3">Open the admin panel <ArrowRight size={18} weight="bold" /></Link>
              <a href="#how" className="btn-secondary px-6 py-3">See how it works</a>
            </div>
            <ul className="mt-7 flex flex-wrap gap-x-5 gap-y-2 text-sm text-n700">
              {["Nothing to install", "Works on phones", "Marked on the server"].map((t) => <li key={t} className="inline-flex items-center gap-1.5"><Check size={16} weight="bold" className="text-teal" />{t}</li>)}
            </ul>
            <p className="mt-6 text-sm">Student? Open the exam link your instructor shared with you.</p>
          </div>
          <HeroIllustration className="mx-auto h-auto w-full max-w-[34rem]" />
        </section>

        {/* Facts strip */}
        <section className="mx-auto max-w-6xl px-4 sm:px-5" aria-label="Highlights">
          <div className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-n300/60 bg-n300/60 shadow-card md:grid-cols-4">
            {[["10+", "sections per exam"], ["1 link", "to share with students"], ["Per student", "shuffled papers"], ["1 click", "CSV export"]].map(([n, l]) => (
              <div key={l} className="bg-white px-4 py-6 text-center"><div className="text-2xl font-bold text-n900 sm:text-3xl">{n}</div><div className="mt-1 text-[13px]">{l}</div></div>
            ))}
          </div>
        </section>

        {/* How it works */}
        <section id="how" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-16 sm:px-5 md:py-20">
          <p className="eyebrow">How it works</p>
          <h2 className="mt-1 max-w-xl text-3xl">From a blank page to results in three steps</h2>
          <div className="mt-10 space-y-14 md:space-y-20">
            {steps.map(({ n, t, d, points, Art }, i) => (
              <div key={n} className="grid items-center gap-8 md:grid-cols-2 md:gap-14">
                <div className={i % 2 ? "md:order-2" : ""}>
                  <span className="font-mono text-sm text-primary">{n}</span>
                  <h3 className="mt-1 text-2xl">{t}</h3>
                  <p className="mt-2 max-w-md">{d}</p>
                  <ul className="mt-5 space-y-2.5">
                    {points.map((p) => <li key={p} className="flex items-start gap-2.5 text-n900"><span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-tint-teal text-teal"><Check size={12} weight="bold" /></span>{p}</li>)}
                  </ul>
                </div>
                <Art className={`mx-auto h-auto w-full max-w-md ${i % 2 ? "md:order-1" : ""}`} />
              </div>
            ))}
          </div>
        </section>

        {/* Features */}
        <section id="features" className="border-y border-n300/50 bg-white/70 py-16 md:py-20">
          <div className="mx-auto max-w-6xl scroll-mt-20 px-4 sm:px-5">
            <p className="eyebrow">Features</p>
            <h2 className="mt-1 max-w-xl text-3xl">Everything you need to run a fair exam</h2>
            <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {features.map(({ Icon, t, d, bg, fg }) => (
                <div key={t} className="card p-6 transition hover:shadow-lift">
                  <span className={`flex h-12 w-12 items-center justify-center rounded-xl ${bg} ${fg}`}><Icon size={26} weight="duotone" /></span>
                  <h3 className="mt-4 text-lg">{t}</h3><p className="mt-1.5 text-sm">{d}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Fairness */}
        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-5 md:py-20">
          <div className="grid items-center gap-10 overflow-hidden rounded-3xl bg-gradient-to-br from-rail to-[#16213a] p-6 text-slate-300 sm:p-10 md:grid-cols-2 md:p-14">
            <div>
              <p className="eyebrow text-slate-400">Built to be fair</p>
              <h2 className="mt-1 text-3xl text-white">Everyone sits the same rules</h2>
              <p className="mt-3">The exam keeps students on the page and records what happens, so results can be trusted.</p>
              <ul className="mt-6 space-y-3">
                {["Copy, paste and developer tools are blocked", "Leaving the page counts as a warning", "Reach the limit and the exam submits itself", "Your team sees every warning in the results"].map((t) => <li key={t} className="flex items-start gap-2.5"><Check size={18} weight="bold" className="mt-0.5 shrink-0 text-teal" /><span className="text-slate-200">{t}</span></li>)}
              </ul>
            </div>
            {/* A faithful mock of the warning students see */}
            <div className="mx-auto w-full max-w-sm rounded-2xl bg-white p-6 text-n700 shadow-lift" aria-hidden="true">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-tint-rose text-danger"><ClockCountdown size={26} weight="fill" /></span>
              <p className="mt-3 text-xl font-bold text-n900">Warning 2 of 5</p>
              <p className="mt-1 text-n900">You switched to another tab or app.</p>
              <p className="mt-1 text-sm">Stay on this page. After 5 warnings your exam is submitted automatically.</p>
              <div className="mt-4 flex gap-1.5">{[0, 1, 2, 3, 4].map((i) => <span key={i} className={`h-2 flex-1 rounded-full ${i < 2 ? "bg-amber-400" : "bg-n300"}`} />)}</div>
              <div className="mt-5 rounded-xl bg-primary py-2.5 text-center text-sm font-semibold text-white">Return to exam</div>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="mx-auto max-w-3xl scroll-mt-20 px-4 pb-16 sm:px-5 md:pb-20">
          <p className="eyebrow text-center">Questions</p>
          <h2 className="mt-1 text-center text-3xl">Good to know</h2>
          <div className="mt-8 space-y-3">
            {faqs.map(({ q, a }) => (
              <details key={q} className="group card px-5 py-4 open:shadow-lift">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-n900 [&::-webkit-details-marker]:hidden">
                  {q}<CaretDown size={18} weight="bold" className="shrink-0 text-slate-500 transition group-open:rotate-180" />
                </summary>
                <p className="mt-3 text-sm">{a}</p>
              </details>
            ))}
          </div>
        </section>

        {/* Call to action */}
        <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-5">
          <div className="rounded-3xl bg-gradient-to-r from-primary-hover to-primary px-6 py-10 text-white shadow-lift sm:px-10 md:flex md:items-center md:justify-between">
            <div><h2 className="text-2xl text-white sm:text-3xl">Ready to run your next exam?</h2><p className="mt-1 text-blue-100">Sign in as an administrator to build and activate it.</p></div>
            <Link href="/admin/login" className="btn mt-5 gap-2 bg-white px-6 py-3 text-primary hover:bg-blue-50 md:mt-0">Administrator sign in <ArrowRight size={16} weight="bold" /></Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-n300/60 bg-white">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-5 md:grid-cols-[1.4fr_1fr_1.2fr]">
          <div>
            <LogoFull width={120} href="/" />
            <p className="mt-4 max-w-xs text-sm">Set the exam. Share the link. Scores in seconds. A computer-based test platform for structured, multi-section exams.</p>
          </div>
          <div>
            <h3 className="text-sm">Platform</h3>
            <ul className="mt-3 space-y-2 text-sm">
              <li><a className="hover:text-primary" href="#how">How it works</a></li>
              <li><a className="hover:text-primary" href="#features">Features</a></li>
              <li><a className="hover:text-primary" href="#faq">FAQ</a></li>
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
