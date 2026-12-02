import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ChartBar, ClipboardText, ShieldCheck, Users } from "@phosphor-icons/react/dist/ssr";
import Logo, { LogoFull } from "@/components/Logo";
import LoginForm from "@/components/LoginForm";

export const metadata: Metadata = { title: "Administrator sign in" };

const points = [
  { Icon: ClipboardText, t: "Build exams", d: "Sections, question pools, images, or import a Word document." },
  { Icon: Users, t: "Manage students", d: "Add, edit and bulk-import the approved roster." },
  { Icon: ChartBar, t: "Results in seconds", d: "Section scores, warnings and a one-click CSV." },
];

export default function AdminLogin({ searchParams }: { searchParams: { error?: string } }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      {/* Brand panel (large screens) */}
      <aside className="relative hidden flex-col justify-between bg-gradient-to-br from-rail to-[#16213a] p-10 text-slate-200 lg:flex xl:p-14">
        <Link href="/" className="inline-flex w-fit items-center gap-2 text-sm text-slate-300 hover:text-white"><ArrowLeft size={16} weight="bold" />Back to the home page</Link>
        <div>
          <div className="w-fit rounded-2xl bg-white p-4 shadow-lift"><LogoFull width={120} href="/" /></div>
          <h2 className="mt-8 max-w-md text-3xl leading-tight text-white">Administrator portal</h2>
          <p className="mt-3 max-w-md text-slate-300">Set the exam. Share the link. Scores in seconds. Sign in to manage exams, students and results.</p>
          <ul className="mt-8 space-y-5">
            {points.map(({ Icon, t, d }) => (
              <li key={t} className="flex gap-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10 text-white"><Icon size={22} weight="duotone" /></span>
                <span><span className="block font-semibold text-white">{t}</span><span className="text-sm text-slate-400">{d}</span></span>
              </li>
            ))}
          </ul>
        </div>
        <p className="text-sm text-slate-400">&copy; {new Date().getFullYear()} L.E.G.I.T Innovation Hub</p>
      </aside>

      {/* Form */}
      <main className="page-wash flex flex-col">
        <header className="flex h-16 items-center justify-between px-4 sm:px-8">
          <div className="text-[15px] lg:invisible"><Logo href="/" /></div>
          <Link href="/" className="inline-flex items-center gap-1.5 text-sm font-medium text-n700 hover:text-primary lg:hidden"><ArrowLeft size={16} weight="bold" />Home</Link>
        </header>
        <div className="flex flex-1 items-center justify-center px-4 pb-10 sm:px-8">
          <div className="w-full max-w-md">
            <nav aria-label="Breadcrumb" className="mb-4 text-[13px]">
              <Link href="/" className="hover:text-primary">Home</Link><span className="mx-1.5 text-slate-400">/</span><span className="text-n900">Administrator sign in</span>
            </nav>
            <div className="card p-6 shadow-lift sm:p-8">
              <span className="chip gap-1.5 bg-tint-blue text-primary"><ShieldCheck size={14} weight="bold" />Administrators only</span>
              <h1 className="mt-3 text-3xl">Welcome back</h1>
              <p className="mt-1 text-sm">Sign in to build exams, manage students and view results.</p>
              <LoginForm error={searchParams.error} />
            </div>
            <div className="mt-5 space-y-2 text-center text-[13px]">
              <p>Forgot your password? Ask the system owner to reset it.</p>
              <p>Are you a student? Open the exam link your instructor shared with you.</p>
              <p className="lg:hidden">&copy; {new Date().getFullYear()} L.E.G.I.T Innovation Hub</p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
