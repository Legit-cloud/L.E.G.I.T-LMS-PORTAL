import { GraduationCap } from "@phosphor-icons/react/dist/ssr";

/**
 * Wordmark. `stacked` puts the full name on a second line so it fits narrow spaces such as the admin sidebar.
 * Otherwise: full name on desktop, short name on mobile.
 */
export default function Logo({ dark = false, stacked = false }: { dark?: boolean; stacked?: boolean }) {
  const base = dark ? "text-white" : "text-n900";
  const light = dark ? "text-slate-300" : "text-n700";
  const dot = <span className="text-primary">.</span>;
  const mark = (
    <span className="font-bold">L{dot}E{dot}G{dot}I{dot}T</span>
  );
  return (
    <span className={`inline-flex items-center gap-2 ${stacked ? "" : "whitespace-nowrap"} ${base}`}>
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary text-white"><GraduationCap size={20} weight="fill" /></span>
      {stacked ? (
        <span className="min-w-0 leading-tight">
          <span className="block">{mark}</span>
          <span className={`block text-[12px] font-normal ${light}`}>Innovation Hub LMS</span>
        </span>
      ) : (
        <span>
          {mark}
          <span className={`ml-1.5 font-normal ${light}`}><span className="hidden sm:inline">Innovation Hub </span>LMS</span>
        </span>
      )}
    </span>
  );
}
