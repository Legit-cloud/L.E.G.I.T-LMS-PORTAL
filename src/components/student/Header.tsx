import Logo from "@/components/Logo";

export default function Header({ right, progress, linkLogo = true }: { right?: React.ReactNode; progress?: number; linkLogo?: boolean }) {
  return (
    <header className="sticky top-0 z-10 border-b border-n300/60 bg-white/80 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-4">
        <Logo href={linkLogo ? "/" : undefined} />
        {right}
      </div>
      {progress !== undefined && (
        <div className="h-1 w-full bg-n300/60" role="progressbar" aria-valuenow={Math.round(progress)} aria-valuemin={0} aria-valuemax={100}>
          <div className="h-1 bg-primary transition-all duration-500" style={{ width: `${progress}%` }} />
        </div>
      )}
    </header>
  );
}
