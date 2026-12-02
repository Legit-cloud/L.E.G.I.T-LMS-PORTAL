import Logo from "@/components/Logo";

/** Slim footer for the student-facing pages. */
export default function SiteFooter() {
  return (
    <footer className="mt-10 border-t border-n300/60 bg-white/70">
      <div className="mx-auto flex max-w-4xl flex-col items-center justify-between gap-3 px-4 py-5 text-center text-[13px] sm:flex-row sm:text-left">
        <Logo size={28} href="/" />
        <p>&copy; {new Date().getFullYear()} L.E.G.I.T Innovation Hub. Set the exam. Share the link. Scores in seconds.</p>
      </div>
    </footer>
  );
}
