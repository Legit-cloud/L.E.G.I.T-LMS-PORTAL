"use client";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

/**
 * A thin bar that starts the instant an internal link is clicked, so a click never feels dead while the
 * next page is fetched. It finishes when the new page arrives.
 */
export default function NavProgress() {
  const pathname = usePathname();
  const [phase, setPhase] = useState<"idle" | "loading" | "done">("idle");
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const later = (fn: () => void, ms: number) => { timers.current.push(setTimeout(fn, ms)); };

  useEffect(() => {
    if (phaseRef.current !== "loading") return;
    setPhase("done");
    later(() => setPhase("idle"), 350);
  }, [pathname]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as HTMLElement | null)?.closest?.("a");
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
      const href = a.getAttribute("href");
      if (!href || href.startsWith("#")) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin || (url.pathname === location.pathname && url.search === location.search)) return;
      setPhase("loading");
      later(() => { if (phaseRef.current === "loading") setPhase("idle"); }, 12000); // never get stuck
    };
    document.addEventListener("click", onClick, true);
    const pending = timers.current;
    return () => { document.removeEventListener("click", onClick, true); pending.forEach(clearTimeout); };
  }, []);

  if (phase === "idle") return null;
  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-[3px]" role="progressbar" aria-label="Loading page">
      <div className={`h-full bg-primary shadow-[0_0_8px_rgba(37,99,235,.6)] ${phase === "loading" ? "nav-progress-run" : "w-full opacity-0 transition-all duration-300"}`} />
    </div>
  );
}
