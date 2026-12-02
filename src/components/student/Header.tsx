import Logo from "@/components/Logo";

export default function Header({ right, progress }: { right?: React.ReactNode; progress?: number }) {
  return (
    <header className="sticky top-0 z-10 border-b border-n300 bg-n50/95 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-3xl items-center justify-between px-4">
        <Logo />
        {right}
      </div>
      {progress !== undefined && (
        <div className="h-1 w-full bg-n300" role="progressbar" aria-valuenow={Math.round(progress)} aria-valuemin={0} aria-valuemax={100}>
          <div className="h-1 bg-primary transition-all" style={{ width: `${progress}%` }} />
        </div>
      )}
    </header>
  );
}
